import { useEffect, useState } from "react";
import {
    AlertTriangle,
    Check,
    Copy,
    Eye,
    Loader2,
    RefreshCw,
    ShieldCheck,
    Sparkles,
    Wand2,
} from "lucide-react";
import { runReportAiTriage } from "../../services/adminReport.service";

const SEVERITY_STYLES = {
    low: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    medium: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
    high: "bg-orange-50 text-orange-700 ring-1 ring-orange-200",
    critical: "bg-red-50 text-red-700 ring-1 ring-red-200",
};

const ALIGNMENT_LABELS = {
    supported: {
        label: "Evidence Supported",
        style: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    },
    partially_supported: {
        label: "Partially Supported",
        style: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
    },
    unclear: {
        label: "Evidence Unclear",
        style: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
    },
    not_supported: {
        label: "Not Supported",
        style: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
    },
    no_evidence: {
        label: "No Visual Evidence",
        style: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
    },
};

const ACTION_LABELS = {
    dismiss: "Dismiss Report",
    warning: "Issue Warning",
    final_warning: "Issue Final Warning",
    temporary_suspension: "Temporary Suspension",
    permanent_ban: "Permanent Ban",
};

const AiTriagePanel = ({ report, onApplyDraft, onTriageComplete }) => {
    const [triage, setTriage] = useState(
        report?.aiTriage?.status && report.aiTriage.status !== "not_analyzed"
            ? report.aiTriage
            : null
    );
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        setTriage(
            report?.aiTriage?.status && report.aiTriage.status !== "not_analyzed"
                ? report.aiTriage
                : null
        );
        setError("");
        setCopied(false);
    }, [report?._id, report?.aiTriage]);

    const handleAnalyze = async (forceRefresh = false) => {
        if (!report?._id || isLoading) return;

        setIsLoading(true);
        setError("");

        try {
            const response = await runReportAiTriage(report._id, forceRefresh);
            const nextTriage = response?.data?.aiTriage || null;
            setTriage(nextTriage);
            if (onTriageComplete && nextTriage) {
                onTriageComplete(report._id, nextTriage);
            }
        } catch (err) {
            setError(err.message || "AI triage failed. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleCopyDraft = async () => {
        if (!triage?.draftReason) return;
        try {
            await navigator.clipboard.writeText(triage.draftReason);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            // Clipboard blocked
        }
    };

    const alignmentMeta =
        ALIGNMENT_LABELS[triage?.evidenceAlignment] || ALIGNMENT_LABELS.unclear;

    return (
        <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/60 via-white to-slate-50 p-4 shadow-2xs">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                        <Sparkles size={15} />
                    </div>
                    <div>
                        <h4 className="text-sm font-semibold text-slate-900">
                            AI Trust &amp; Safety Triage
                        </h4>
                        <p className="text-[11px] text-slate-500">
                            Multimodal review of report text, screenshots &amp; history
                        </p>
                    </div>
                </div>

                {triage ? (
                    <button
                        type="button"
                        onClick={() => handleAnalyze(true)}
                        disabled={isLoading}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-60"
                    >
                        <RefreshCw
                            size={13}
                            className={isLoading ? "animate-spin" : ""}
                        />
                        <span>{isLoading ? "Re-analyzing..." : "Re-analyze"}</span>
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={() => handleAnalyze(false)}
                        disabled={isLoading}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-60"
                    >
                        {isLoading ? (
                            <Loader2 size={14} className="animate-spin" />
                        ) : (
                            <Sparkles size={14} />
                        )}
                        <span>
                            {isLoading ? "Analyzing Evidence..." : "Analyze with AI"}
                        </span>
                    </button>
                )}
            </div>

            {error && (
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    <AlertTriangle size={14} className="shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            {isLoading && !triage && (
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-indigo-100 bg-white px-3.5 py-3 text-xs text-slate-600">
                    <Loader2 size={15} className="animate-spin text-indigo-600" />
                    <span>
                        Inspecting report details and evidence screenshots with Gemini Vision...
                    </span>
                </div>
            )}

            {/* Triage Result */}
            {triage && (
                <div className="mt-4 space-y-3.5">
                    {/* Badges Row */}
                    <div className="flex flex-wrap items-center gap-2">
                        {triage.severity && (
                            <span
                                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${
                                    SEVERITY_STYLES[triage.severity] ||
                                    SEVERITY_STYLES.medium
                                }`}
                            >
                                {triage.severity} Severity
                            </span>
                        )}

                        <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${alignmentMeta.style}`}
                        >
                            {alignmentMeta.label}
                        </span>

                        {triage.evidenceImagesAnalyzed > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700 ring-1 ring-indigo-200">
                                <Eye size={12} />
                                <span>
                                    {triage.evidenceImagesAnalyzed} screenshot
                                    {triage.evidenceImagesAnalyzed > 1 ? "s" : ""} inspected
                                </span>
                            </span>
                        )}

                        {triage.recommendedAction && (
                            <span className="rounded-full bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white">
                                Suggested:{" "}
                                {ACTION_LABELS[triage.recommendedAction] ||
                                    triage.recommendedAction}
                            </span>
                        )}
                    </div>

                    {/* Summary */}
                    {triage.summary && (
                        <p className="text-xs leading-5 text-slate-700">
                            {triage.summary}
                        </p>
                    )}

                    {/* Objective Findings */}
                    {triage.findings?.length > 0 && (
                        <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                Key Findings
                            </p>
                            <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                                {triage.findings.map((finding, idx) => (
                                    <li key={idx}>• {finding}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Draft Notice Box */}
                    {triage.draftReason && (
                        <div className="rounded-xl border border-indigo-100 bg-white p-3">
                            <div className="flex items-center justify-between gap-2">
                                <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
                                    Draft Moderation Reason
                                </p>

                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={handleCopyDraft}
                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50"
                                    >
                                        {copied ? (
                                            <Check size={12} className="text-emerald-600" />
                                        ) : (
                                            <Copy size={12} />
                                        )}
                                        <span>{copied ? "Copied" : "Copy"}</span>
                                    </button>

                                    {onApplyDraft && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onApplyDraft({
                                                    recommendedAction:
                                                        triage.recommendedAction,
                                                    draftReason: triage.draftReason,
                                                })
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-indigo-500"
                                        >
                                            <Wand2 size={12} />
                                            <span>Apply to Form</span>
                                        </button>
                                    )}
                                </div>
                            </div>

                            <p className="mt-1.5 text-xs leading-5 text-slate-700">
                                {triage.draftReason}
                            </p>
                        </div>
                    )}

                    {/* Human-in-the-Loop Footer */}
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <ShieldCheck size={13} className="shrink-0 text-indigo-500" />
                        <span>
                            Advisory brief only — human admins make all final moderation
                            decisions.
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AiTriagePanel;