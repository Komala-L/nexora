import { z } from "zod";
import { v2 as cloudinary } from "cloudinary";
import Report from "../../models/report.model.js";
import User from "../../models/user.model.js";
import ApiError from "../../utils/apiError.js";
import logger from "../../utils/logger.js";
import {
    aiClient,
    GEMINI_TEXT_MODEL,
    isGeminiConfigured,
} from "../../config/gemini.js";

const MAX_EVIDENCE_IMAGES = 3;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB safety cap

const triageOutputSchema = z.object({
    severity: z.enum(["low", "medium", "high", "critical"]),
    evidenceAlignment: z.enum([
        "supported",
        "partially_supported",
        "unclear",
        "not_supported",
        "no_evidence",
    ]),
    summary: z.string().trim().min(10).max(600),
    findings: z.array(z.string().trim().min(3).max(240)).min(1).max(4),
    recommendedAction: z.enum([
        "dismiss",
        "warning",
        "final_warning",
        "temporary_suspension",
        "permanent_ban",
    ]),
    draftReason: z.string().trim().min(10).max(1000),
});

/**
 * Extract evidence items flexibly regardless of single-object vs array schema shape.
 */
const extractEvidenceItems = (report) => {
    const rawItems = [];

    if (Array.isArray(report?.evidence)) {
        rawItems.push(...report.evidence);
    } else if (report?.evidence && typeof report.evidence === "object") {
        rawItems.push(report.evidence);
    } else if (typeof report?.evidence === "string") {
        rawItems.push({ url: report.evidence });
    }

    if (Array.isArray(report?.evidenceImages)) {
        rawItems.push(...report.evidenceImages);
    }

    if (Array.isArray(report?.screenshots)) {
        rawItems.push(...report.screenshots);
    }

    if (typeof report?.evidenceUrl === "string" && report.evidenceUrl.trim()) {
        rawItems.push({ url: report.evidenceUrl.trim() });
    }

    return rawItems.slice(0, MAX_EVIDENCE_IMAGES);
};

/**
 * Fetch an image buffer safely, falling back to a signed Cloudinary URL if authenticated.
 */
const fetchEvidenceInlinePart = async (item) => {
    const directUrl =
        typeof item === "string"
            ? item
            : item?.url || item?.secure_url || item?.imageUrl || null;
    const publicId =
        typeof item === "object"
            ? item?.publicId || item?.public_id || item?.fileId || null
            : null;

    const candidateUrls = [];
    if (directUrl && /^https?:\/\//i.test(directUrl)) {
        candidateUrls.push(directUrl);
    }

    if (publicId && process.env.CLOUDINARY_API_SECRET) {
        try {
            const signedAuthUrl = cloudinary.url(publicId, {
                type: "authenticated",
                resource_type: "image",
                sign_url: true,
                secure: true,
            });
            if (signedAuthUrl) candidateUrls.push(signedAuthUrl);
        } catch (err) {
            logger.warn("Could not build signed Cloudinary URL for triage", {
                message: err.message,
            });
        }
    }

    for (const url of candidateUrls) {
        try {
            const response = await fetch(url, {
                signal: AbortSignal.timeout(6000),
            });

            if (!response.ok) continue;

            const contentType = (response.headers.get("content-type") || "").split(";")[0].trim();
            if (!contentType.startsWith("image/")) continue;

            const arrayBuffer = await response.arrayBuffer();
            if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > MAX_IMAGE_BYTES) {
                continue;
            }

            return {
                inlineData: {
                    mimeType: contentType,
                    data: Buffer.from(arrayBuffer).toString("base64"),
                },
            };
        } catch (err) {
            logger.warn("Evidence image fetch failed during AI triage", {
                message: err.message,
            });
        }
    }

    return null;
};

/**
 * Deterministic policy fallback when Gemini API is unavailable or rate-limited.
 */
const buildFallbackTriage = ({ report, reportedUser, evidenceCount }) => {
    const text = `${report?.reason || ""} ${report?.description || ""}`.toLowerCase();
    const violations = reportedUser?.confirmedViolationCount || 0;
    const warnings = reportedUser?.warningCount || 0;

    let severity = "medium";
    if (/\b(threat|violence|scam|fraud|explicit|nude|blackmail|dox|hate)\b/.test(text)) {
        severity = "high";
    } else if (/\b(spam|annoying|rude)\b/.test(text)) {
        severity = "low";
    }

    let recommendedAction = "warning";
    if (severity === "high" && violations >= 1) {
        recommendedAction = "permanent_ban";
    } else if (severity === "high" || violations >= 2) {
        recommendedAction = "temporary_suspension";
    } else if (warnings >= 1) {
        recommendedAction = "final_warning";
    }

    const findings = [
        `Reported category: ${report?.reason || "Unspecified"}.`,
        `Reported account history: ${warnings} prior warning(s), ${violations} confirmed violation(s).`,
        evidenceCount > 0
            ? `${evidenceCount} evidence screenshot(s) attached — manual visual verification recommended.`
            : "No visual evidence screenshots were attached to this report.",
    ];

    return {
        status: "fallback",
        severity,
        evidenceAlignment: evidenceCount > 0 ? "unclear" : "no_evidence",
        summary:
            "Automated rule-based triage generated while Gemini Vision was unavailable. Please review the report description and evidence before taking action.",
        findings,
        recommendedAction,
        draftReason: `Your account was reported for ${
            report?.reason || "a community guidelines violation"
        }. After reviewing the report and your account history, please adhere to Nexora's Community Guidelines to avoid further restrictions.`,
        evidenceImagesAnalyzed: 0,
        aiPowered: false,
    };
};

/**
 * Run (or return cached) Multimodal AI Trust & Safety triage for an Admin report.
 */
export const triageReportWithAi = async ({
    reportId,
    adminId = null,
    forceRefresh = false,
}) => {
    if (!/^[a-fA-F0-9]{24}$/.test(String(reportId))) {
        throw new ApiError(400, "Invalid report ID.");
    }

    const report = await Report.findById(reportId);
    if (!report) {
        throw new ApiError(404, "Report not found.");
    }

    // Return cached analysis unless admin explicitly requested a re-run
    if (
        !forceRefresh &&
        report.aiTriage &&
        report.aiTriage.status === "completed" &&
        report.aiTriage.analyzedAt
    ) {
        return {
            reportId: report._id,
            aiTriage: report.aiTriage,
            cached: true,
        };
    }

    const reportedUserId =
        report.reportedUser || report.reported || report.targetUser || null;

    const reportedUser = reportedUserId
        ? await User.findById(reportedUserId)
              .select("name accountStatus warningCount confirmedViolationCount")
              .lean()
        : null;

    const evidenceItems = extractEvidenceItems(report);
    const imageParts = [];

    if (isGeminiConfigured() && evidenceItems.length > 0) {
        const fetched = await Promise.all(
            evidenceItems.map((item) => fetchEvidenceInlinePart(item))
        );
        for (const part of fetched) {
            if (part) imageParts.push(part);
        }
    }

    let triagePayload;

    if (!isGeminiConfigured()) {
        triagePayload = buildFallbackTriage({
            report,
            reportedUser,
            evidenceCount: evidenceItems.length,
        });
    } else {
        const systemInstruction = `You are a Trust & Safety Triage Assistant for Nexora, a location-based social and professional networking platform.
Your role is ADVISORY ONLY — a human admin makes the final moderation decision.

Analyze the user report text, the reported user's moderation history, and any attached screenshot evidence.
Be objective, cautious against false reports, and avoid exaggerating what is not directly visible in the evidence.

Action escalation guide:
- "dismiss": No policy violation evident or complaint is unsupported/trivial.
- "warning": First-time minor violation (mild spam, unsolicited promotion, minor rudeness).
- "final_warning": Repeat minor violation (1+ prior warnings) or moderate misconduct.
- "temporary_suspension": Serious harassment, repeated confirmed violations, impersonation, or abusive messages.
- "permanent_ban": Severe threats, hate speech, explicit/non-consensual content, fraud/scams, or persistent violations after prior suspension.

Return ONLY valid JSON matching:
{
  "severity": "low" | "medium" | "high" | "critical",
  "evidenceAlignment": "supported" | "partially_supported" | "unclear" | "not_supported" | "no_evidence",
  "summary": string (2-3 crisp sentences summarizing the incident and evidence strength),
  "findings": string[] (2 to 4 short, factual bullet points about the report text, attached image(s), and offender history),
  "recommendedAction": "dismiss" | "warning" | "final_warning" | "temporary_suspension" | "permanent_ban",
  "draftReason": string (polite, policy-grounded moderation message ready for the admin to review and send)
}`;

        const promptText = `Report Details:
- Reason / Category: ${report.reason || "Not specified"}
- Reporter Description: ${report.description || report.details || "No additional text provided."}
- Current Report Status: ${report.status || "pending"}
- Evidence Screenshots Attached: ${imageParts.length}

Reported Account Moderation History:
- Account Status: ${reportedUser?.accountStatus || "unknown"}
- Prior Warnings: ${reportedUser?.warningCount ?? 0}
- Confirmed Violations: ${reportedUser?.confirmedViolationCount ?? 0}

${
    imageParts.length > 0
        ? "Inspect the attached screenshot(s) carefully and state whether the visual evidence supports the reporter's claim."
        : "No screenshots could be loaded. Set evidenceAlignment to 'no_evidence' unless the text itself is self-explanatory, and note that visual proof is absent."
}`;

        try {
            const response = await aiClient.models.generateContent({
                model: GEMINI_TEXT_MODEL,
                contents: [{ text: promptText }, ...imageParts],
                config: {
                    systemInstruction,
                    responseMimeType: "application/json",
                    temperature: 0.15,
                },
            });

            const rawJson = JSON.parse(response.text || "{}");
            const validated = triageOutputSchema.safeParse(rawJson);

            if (!validated.success) {
                triagePayload = buildFallbackTriage({
                    report,
                    reportedUser,
                    evidenceCount: evidenceItems.length,
                });
            } else {
                triagePayload = {
                    status: "completed",
                    ...validated.data,
                    evidenceImagesAnalyzed: imageParts.length,
                    aiPowered: true,
                };
            }
        } catch (error) {
            logger.warn("Gemini Vision report triage failed, using fallback", {
                reportId: report._id,
                message: error.message,
            });
            triagePayload = buildFallbackTriage({
                report,
                reportedUser,
                evidenceCount: evidenceItems.length,
            });
        }
    }

    report.aiTriage = {
        ...triagePayload,
        analyzedAt: new Date(),
        analyzedBy: adminId || null,
    };

    await report.save();

    return {
        reportId: report._id,
        aiTriage: report.aiTriage,
        cached: false,
    };
};