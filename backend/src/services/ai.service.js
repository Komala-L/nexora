import { z } from "zod";
import User from "../models/user.model.js";
import Connection from "../models/connection.model.js";
import ApiError from "../utils/apiError.js";
import logger from "../utils/logger.js";
import {
    aiClient,
    GEMINI_TEXT_MODEL,
    GEMINI_EMBED_MODEL,
    isGeminiConfigured,
} from "../config/gemini.js";
import Conversation from "../models/conversation.model.js";

const parsedQuerySchema = z.object({
    category: z
        .enum(["nearby", "friends", "professional", "learning", "interests"])
        .default("nearby"),
    radiusKm: z.number().min(2).max(1000).default(25),
    keywords: z.array(z.string().trim().min(1)).max(8).default([]),
    semanticQuery: z.string().trim().min(1).max(300),
    interpretedSummary: z.string().trim().min(1).max(200),
});

const conciergeTurnSchema = z.object({
    intent: z.enum(["search", "compare_or_advise"]).default("search"),
    reply: z.string().trim().min(1).max(900),
    searchCriteria: parsedQuerySchema,
    followUpChips: z.array(z.string().trim().min(1).max(80)).min(1).max(3),
});

const getSandboxFilter = (isDemoAccount) =>
    isDemoAccount ? { isDemoAccount: true } : { isDemoAccount: { $ne: true } };

/**
 * Build a deterministic semantic profile summary used for vector embeddings.
 */
export const buildUserSemanticText = (user) => {
    const parts = [];

    if (user?.professional?.role || user?.professional?.company) {
        parts.push(
            `Role: ${[user.professional.role, user.professional.company]
                .filter(Boolean)
                .join(" at ")}`
        );
    }

    if (user?.professional?.industry) {
        parts.push(`Industry: ${user.professional.industry}`);
    }

    if (Array.isArray(user?.professional?.skills) && user.professional.skills.length) {
        parts.push(`Skills: ${user.professional.skills.join(", ")}`);
    }

    if (Array.isArray(user?.interests) && user.interests.length) {
        parts.push(`Interests: ${user.interests.join(", ")}`);
    }

    if (Array.isArray(user?.learning?.subjects) && user.learning.subjects.length) {
        parts.push(`Learning Subjects: ${user.learning.subjects.join(", ")}`);
    }

    if (user?.learning?.learningGoal) {
        parts.push(`Learning Goal: ${user.learning.learningGoal}`);
    }

    if (Array.isArray(user?.discoveryPreferences) && user.discoveryPreferences.length) {
        parts.push(`Looking For: ${user.discoveryPreferences.join(", ")}`);
    }

    if (user?.bio) {
        parts.push(`Bio: ${user.bio}`);
    }

    return parts.join(" | ").trim();
};

/**
 * Generate a dense embedding vector via Gemini Embeddings API.
 */
export const generateTextEmbedding = async (text) => {
    if (!text || !isGeminiConfigured()) {
        return null;
    }

    try {
        const response = await aiClient.models.embedContent({
            model: GEMINI_EMBED_MODEL,
            contents: text,
        });

        const values = response?.embeddings?.[0]?.values;
        return Array.isArray(values) && values.length > 0 ? values : null;
    } catch (error) {
        logger.warn("Gemini embedding generation skipped/failed", {
            message: error.message,
        });
        return null;
    }
};

/**
 * Regenerate and persist a user's embedding ONLY if semantic fields changed.
 */
export const syncUserEmbedding = async (userId) => {
    const user = await User.findById(userId).select(
        "bio interests discoveryPreferences professional learning +profileEmbeddingText"
    );

    if (!user) return false;

    const semanticText = buildUserSemanticText(user);

    if (!semanticText) {
        await User.findByIdAndUpdate(userId, {
            $unset: { profileEmbedding: 1, profileEmbeddingText: 1 },
        });
        return false;
    }

    if (user.profileEmbeddingText === semanticText) {
        return false;
    }

    const embedding = await generateTextEmbedding(semanticText);
    if (!embedding) {
        return false;
    }

    await User.findByIdAndUpdate(userId, {
        $set: {
            profileEmbedding: embedding,
            profileEmbeddingText: semanticText,
        },
    });

    return true;
};

/**
 * Compute cosine similarity between two numeric vectors of equal length.
 */
export const cosineSimilarity = (vecA, vecB) => {
    if (
        !Array.isArray(vecA) ||
        !Array.isArray(vecB) ||
        vecA.length === 0 ||
        vecA.length !== vecB.length
    ) {
        return null;
    }

    let dot = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i += 1) {
        dot += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }

    if (normA === 0 || normB === 0) return null;
    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
};

const findCaseInsensitiveOverlap = (arrA = [], arrB = []) => {
    const setB = new Map(
        (arrB || []).map((item) => [String(item).trim().toLowerCase(), String(item).trim()])
    );
    const matches = [];
    for (const raw of arrA || []) {
        const key = String(raw).trim().toLowerCase();
        if (setB.has(key)) {
            matches.push(setB.get(key));
        }
    }
    return [...new Set(matches)];
};

/**
 * Compute transparent qualitative match tier & verifiable reasons.
 */
export const evaluateOrbitCompatibility = (currentUser, candidate, queryEmbedding = null) => {
    const sharedSkills = findCaseInsensitiveOverlap(
        currentUser?.professional?.skills,
        candidate?.professional?.skills
    );
    const sharedInterests = findCaseInsensitiveOverlap(
        currentUser?.interests,
        candidate?.interests
    );
    const sharedSubjects = findCaseInsensitiveOverlap(
        [
            ...(currentUser?.learning?.subjects || []),
            ...(currentUser?.professional?.skills || []),
        ],
        candidate?.learning?.subjects
    );
    const sharedIntents = findCaseInsensitiveOverlap(
        currentUser?.discoveryPreferences,
        candidate?.discoveryPreferences
    );

    const reasons = [];

    if (sharedSkills.length > 0) {
        reasons.push(`Shared skills: ${sharedSkills.slice(0, 3).join(", ")}`);
    }
    if (sharedSubjects.length > 0) {
        reasons.push(`Learning focus: ${sharedSubjects.slice(0, 2).join(", ")}`);
    }
    if (sharedInterests.length > 0) {
        reasons.push(`Shared interests: ${sharedInterests.slice(0, 3).join(", ")}`);
    }
    if (reasons.length === 0 && sharedIntents.length > 0) {
        const formatted = sharedIntents
            .map((i) => i.charAt(0).toUpperCase() + i.slice(1))
            .join(" & ");
        reasons.push(`Both open to ${formatted}`);
    }

    const referenceVector = queryEmbedding || currentUser?.profileEmbedding;
    const similarity = cosineSimilarity(referenceVector, candidate?.profileEmbedding);

    const overlapPoints =
        sharedSkills.length * 2 +
        sharedSubjects.length * 2 +
        sharedInterests.length * 1.5 +
        sharedIntents.length;

    let rankScore = overlapPoints;
    if (typeof similarity === "number") {
        rankScore += similarity * 10;
    }

    let matchTier = null;
    if ((typeof similarity === "number" && similarity >= 0.72) || overlapPoints >= 4) {
        matchTier = "Strong Match";
    } else if ((typeof similarity === "number" && similarity >= 0.58) || overlapPoints >= 2) {
        matchTier = "Good Match";
    }

    if (!matchTier && reasons.length === 0 && typeof similarity === "number" && similarity >= 0.65) {
        reasons.push("Aligned background & goals");
    }

    return {
        matchTier,
        reasons: reasons.slice(0, 3),
        rankScore,
    };
};

/**
 * Fallback parser if Gemini API is unavailable.
 */
const fallbackParsePrompt = (prompt) => {
    const lower = prompt.toLowerCase();

    let category = "nearby";
    if (/\b(learn|study|mentor|dsa|course|prepare)\b/.test(lower)) {
        category = "learning";
    } else if (/\b(engineer|developer|job|startup|work|professional|hiring|founder)\b/.test(lower)) {
        category = "professional";
    } else if (/\b(friend|hangout|meetup|buddy|coffee)\b/.test(lower)) {
        category = "friends";
    }

    const kmMatch = lower.match(/(\d{1,3})\s*km/);
    const radiusKm = kmMatch ? Math.min(1000, Math.max(2, Number(kmMatch[1]))) : 25;

    const stopWords = new Set([
        "find", "show", "people", "near", "me", "who", "want", "to", "learn",
        "and", "or", "with", "in", "within", "km", "the", "a", "for", "looking",
        "developers", "engineers", "around", "bengaluru", "bangalore", "narrow",
        "down", "only", "know", "knows",
    ]);

    const keywords = lower
        .replace(/[^a-z0-9.+#\s-]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length >= 2 && !stopWords.has(w) && !/^\d+$/.test(w))
        .slice(0, 6);

    return {
        category,
        radiusKm,
        keywords,
        semanticQuery: prompt.trim(),
        interpretedSummary: `Searching ${category} profiles within ${radiusKm} km`,
    };
};

/**
 * Parse a natural-language search prompt into validated database search criteria.
 */
export const parseNaturalLanguageSearch = async (prompt) => {
    if (!isGeminiConfigured()) {
        return fallbackParsePrompt(prompt);
    }

    const systemInstruction = `You convert a user's natural-language people-discovery prompt on Nexora into structured search parameters.
Return ONLY valid JSON matching:
{
  "category": "nearby" | "friends" | "professional" | "learning" | "interests",
  "radiusKm": number (between 2 and 1000, default 25 unless user specifies a distance),
  "keywords": string[] (up to 6 core tech skills, domains, or hobbies mentioned, e.g. ["React", "Node.js", "System Design"]),
  "semanticQuery": string (clean descriptive phrase representing the ideal matching profile),
  "interpretedSummary": string (short 1-sentence human explanation of how the query was understood)
}`;

    try {
        const response = await aiClient.models.generateContent({
            model: GEMINI_TEXT_MODEL,
            contents: `User prompt: "${prompt.trim()}"`,
            config: {
                systemInstruction,
                responseMimeType: "application/json",
                temperature: 0.1,
            },
        });

        const rawJson = JSON.parse(response.text || "{}");
        const validated = parsedQuerySchema.safeParse(rawJson);

        if (!validated.success) {
            return fallbackParsePrompt(prompt);
        }

        return validated.data;
    } catch (error) {
        logger.warn("Gemini query parse failed, using fallback parser", {
            message: error.message,
        });
        return fallbackParsePrompt(prompt);
    }
};

/**
 * Shared MongoDB + Vector retrieval helper given validated search filters.
 */
const queryRankedCandidates = async (currentUser, userId, filters, limit = 12) => {
    const queryEmbedding = await generateTextEmbedding(filters.semanticQuery);

    const categoryFilter =
        filters.category === "nearby" || filters.category === "interests"
            ? {}
            : { discoveryPreferences: filters.category };

    const candidates = await User.find({
        _id: { $ne: userId },
        isDiscoverable: { $ne: false },
        ...getSandboxFilter(currentUser.isDemoAccount),
        ...categoryFilter,
        discoveryLocation: {
            $near: {
                $geometry: {
                    type: "Point",
                    coordinates: currentUser.discoveryLocation.coordinates,
                },
                $maxDistance: filters.radiusKm * 1000,
            },
        },
    })
        .select(
            "name gender profilePic bio interests discoveryPreferences professional learning locationDetails +profileEmbedding"
        )
        .limit(40)
        .lean();

    const candidateIds = candidates.map((c) => c._id);
    const connections = await Connection.find({
        $or: [
            { requester: userId, recipient: { $in: candidateIds } },
            { recipient: userId, requester: { $in: candidateIds } },
        ],
    })
        .select("requester recipient status")
        .lean();

    const connectionMap = new Map();
    for (const conn of connections) {
        const otherId =
            conn.requester.toString() === userId.toString()
                ? conn.recipient.toString()
                : conn.requester.toString();
        connectionMap.set(
            otherId,
            conn.status === "accepted"
                ? "accepted"
                : conn.requester.toString() === userId.toString()
                ? "pending_sent"
                : "pending_received"
        );
    }

    const keywordsLower = filters.keywords.map((k) => k.toLowerCase());

    return candidates
        .map((candidate) => {
            const compatibility = evaluateOrbitCompatibility(
                currentUser,
                candidate,
                queryEmbedding
            );

            const searchableBlob = buildUserSemanticText(candidate).toLowerCase();
            const matchedKeywords = filters.keywords.filter((kw) =>
                searchableBlob.includes(kw.toLowerCase())
            );

            const keywordBoost = matchedKeywords.length * 3;
            const reasons = [...compatibility.reasons];

            if (matchedKeywords.length > 0) {
                reasons.unshift(`Matches: ${matchedKeywords.slice(0, 3).join(", ")}`);
            }

            const { profileEmbedding: _omit, ...safeCandidate } = candidate;

            return {
                ...safeCandidate,
                connectionStatus: connectionMap.get(candidate._id.toString()) || "none",
                matchTier:
                    matchedKeywords.length > 0 && !compatibility.matchTier
                        ? "Strong Match"
                        : compatibility.matchTier,
                matchReasons: [...new Set(reasons)].slice(0, 3),
                _totalScore: compatibility.rankScore + keywordBoost,
                _hasKeywordHit: keywordsLower.length === 0 || matchedKeywords.length > 0,
            };
        })
        .filter((item) => item._hasKeywordHit || item._totalScore >= 5)
        .sort((a, b) => b._totalScore - a._totalScore)
        .slice(0, limit)
        .map(({ _totalScore, _hasKeywordHit, ...cleanUser }) => cleanUser);
};

/**
 * Execute single-turn "Ask Nexora" semantic + geospatial search (Discover page).
 */
export const semanticOrbitSearch = async (userId, prompt) => {
    const cleanedPrompt = String(prompt || "").trim();
    if (!cleanedPrompt) {
        throw new ApiError(400, "Please enter a search prompt.");
    }

    const currentUser = await User.findById(userId)
        .select(
            "discoveryLocation interests discoveryPreferences professional learning isDemoAccount +profileEmbedding"
        )
        .lean();

    if (!currentUser) {
        throw new ApiError(404, "User not found.");
    }

    if (
        !Array.isArray(currentUser?.discoveryLocation?.coordinates) ||
        currentUser.discoveryLocation.coordinates.length !== 2
    ) {
        throw new ApiError(
            400,
            "Please set your location before using AI Orbit Search."
        );
    }

    const parsedFilters = await parseNaturalLanguageSearch(cleanedPrompt);
    const rankedUsers = await queryRankedCandidates(currentUser, userId, parsedFilters, 12);

    return {
        users: rankedUsers,
        interpretedFilters: parsedFilters,
        aiPowered: isGeminiConfigured(),
    };
};

/**
 * Multi-turn Interactive "Orbit AI Concierge" conversation.
 */
export const orbitConciergeChat = async (
    userId,
    { message, history = [], lastCandidateIds = [] } = {}
) => {
    const cleanedMessage = String(message || "").trim();
    if (!cleanedMessage) {
        throw new ApiError(400, "Message cannot be empty.");
    }
    if (cleanedMessage.length > 500) {
        throw new ApiError(400, "Message cannot exceed 500 characters.");
    }

    const currentUser = await User.findById(userId)
        .select(
            "name discoveryLocation interests discoveryPreferences professional learning isDemoAccount +profileEmbedding"
        )
        .lean();

    if (!currentUser) {
        throw new ApiError(404, "User not found.");
    }

    if (
        !Array.isArray(currentUser?.discoveryLocation?.coordinates) ||
        currentUser.discoveryLocation.coordinates.length !== 2
    ) {
        throw new ApiError(
            400,
            "Please set your location before using the Orbit AI Concierge."
        );
    }

    const validPrevIds = Array.isArray(lastCandidateIds)
        ? lastCandidateIds.filter((id) => /^[a-fA-F0-9]{24}$/.test(String(id))).slice(0, 6)
        : [];

    const previousCandidates = validPrevIds.length
        ? await User.find({
              _id: { $in: validPrevIds, $ne: userId },
              ...getSandboxFilter(currentUser.isDemoAccount),
          })
              .select("name bio interests discoveryPreferences professional learning")
              .lean()
        : [];

    const safeHistory = Array.isArray(history)
        ? history
              .slice(-6)
              .map(
                  (h) =>
                      `${h.role === "assistant" ? "Assistant" : "User"}: ${String(
                          h.content || ""
                      ).slice(0, 300)}`
              )
              .join("\n")
        : "";

    const prevCandidateContext = previousCandidates.length
        ? previousCandidates
              .map(
                  (c, idx) =>
                      `${idx + 1}. ${c.name} (${c.professional?.role || "Member"}${
                          c.professional?.company ? ` at ${c.professional.company}` : ""
                      }) | Skills: ${(c.professional?.skills || []).join(", ")} | Learning: ${(
                          c.learning?.subjects || []
                      ).join(", ")} | Bio: ${c.bio || ""}`
              )
              .join("\n")
        : "None yet.";

    if (!isGeminiConfigured()) {
        const parsed = fallbackParsePrompt(cleanedMessage);
        const users = await queryRankedCandidates(currentUser, userId, parsed, 4);
        return {
            reply:
                users.length > 0
                    ? `Here are the top ${users.length} people in your orbit matching "${cleanedMessage}". You can connect directly or narrow down by skill or distance.`
                    : `I couldn't find an exact match for "${cleanedMessage}" right now. Try broadening your skills or increasing the distance.`,
            users,
            followUpChips: [
                "Show people interested in System Design",
                "Find AI & Python engineers within 25 km",
                "Who is looking for hackathon teammates?",
            ],
            aiPowered: false,
        };
    }

    const systemInstruction = `You are Orbit AI, Nexora's intelligent people-discovery concierge.
Your job is to help the user find, filter, and compare nearby connections (friends, professional peers, or learning partners) based on real profiles in Nexora.

Current User Profile:
- Name: ${currentUser.name}
- Role: ${currentUser.professional?.role || "Not specified"}
- Skills: ${(currentUser.professional?.skills || []).join(", ") || "None"}
- Interests: ${(currentUser.interests || []).join(", ") || "None"}
- Learning: ${(currentUser.learning?.subjects || []).join(", ") || "None"}

Previously Shown Candidates:
${prevCandidateContext}

Recent Conversation:
${safeHistory || "No prior turns."}

Rules:
1. If the user asks to find, filter, narrow down, or broaden people (e.g., "Find React devs", "Narrow that to Docker", "Anyone within 10 km?"), set "intent": "search" and combine the conversation context into "searchCriteria".
2. If the user asks to compare or get advice on the Previously Shown Candidates (e.g., "Compare top 2", "Who is best for a hackathon?"), set "intent": "compare_or_advise" and answer concisely using ONLY facts from Previously Shown Candidates (never invent profiles).
3. Keep "reply" warm, concise (2-3 sentences max), and helpful.
4. Provide 3 short, clickable "followUpChips" tailored to what the user might ask next.

Return ONLY valid JSON matching:
{
  "intent": "search" | "compare_or_advise",
  "reply": string,
  "searchCriteria": {
    "category": "nearby" | "friends" | "professional" | "learning" | "interests",
    "radiusKm": number (2 to 1000, default 25),
    "keywords": string[] (up to 6 skills/topics),
    "semanticQuery": string,
    "interpretedSummary": string
  },
  "followUpChips": [string, string, string]
}`;

    try {
        const response = await aiClient.models.generateContent({
            model: GEMINI_TEXT_MODEL,
            contents: `Latest User Message: "${cleanedMessage}"`,
            config: {
                systemInstruction,
                responseMimeType: "application/json",
                temperature: 0.25,
            },
        });

        const rawJson = JSON.parse(response.text || "{}");
        const parsed = conciergeTurnSchema.safeParse(rawJson);

        if (!parsed.success) {
            const fallbackFilters = fallbackParsePrompt(cleanedMessage);
            const users = await queryRankedCandidates(currentUser, userId, fallbackFilters, 4);
            return {
                reply: `Here are the closest matches I found in your orbit for "${cleanedMessage}".`,
                users,
                followUpChips: [
                    "Narrow down by specific tech stack",
                    "Show learning partners nearby",
                    "Expand search radius to 50 km",
                ],
                aiPowered: true,
            };
        }

        const turn = parsed.data;

        if (turn.intent === "compare_or_advise" && previousCandidates.length > 0) {
            return {
                reply: turn.reply,
                users: [],
                followUpChips: turn.followUpChips,
                aiPowered: true,
            };
        }

        const matchedUsers = await queryRankedCandidates(
            currentUser,
            userId,
            turn.searchCriteria,
            4
        );

        const finalReply =
            matchedUsers.length > 0
                ? turn.reply
                : `I searched your orbit (${turn.searchCriteria.interpretedSummary.toLowerCase()}) but didn't find an exact match yet. Try one of the broader suggestions below!`;

        return {
            reply: finalReply,
            users: matchedUsers,
            interpretedFilters: turn.searchCriteria,
            followUpChips: turn.followUpChips,
            aiPowered: true,
        };
    } catch (error) {
        logger.warn("Orbit AI concierge chat failed, using fallback", {
            message: error.message,
        });
        const fallbackFilters = fallbackParsePrompt(cleanedMessage);
        const users = await queryRankedCandidates(currentUser, userId, fallbackFilters, 4);
        return {
            reply: `Here are the top matches in your orbit for "${cleanedMessage}".`,
            users,
            followUpChips: [
                "Show backend & system design peers",
                "Find AI & Python builders nearby",
                "Show people open to learning together",
            ],
            aiPowered: false,
        };
    }
};

/**
 * Find or create a direct 1-to-1 conversation with an accepted connection.
 */
export const openDirectChatConversation = async (userId, targetUserId) => {
    if (!/^[a-fA-F0-9]{24}$/.test(String(targetUserId))) {
        throw new ApiError(400, "Invalid user ID.");
    }

    if (userId.toString() === targetUserId.toString()) {
        throw new ApiError(400, "You cannot start a chat with yourself.");
    }

    const pairKey = [userId.toString(), targetUserId.toString()]
        .sort()
        .join(":");

    const connection = await Connection.findOne({
        pairKey,
        status: "accepted",
    }).lean();

    if (!connection) {
        throw new ApiError(
            403,
            "You can only message users you are connected with."
        );
    }

    let conversation = await Conversation.findOne({ pairKey })
        .select("_id")
        .lean();

    if (!conversation) {
        try {
            const created = await Conversation.create({
                participants: [userId, targetUserId],
                pairKey,
                lastMessageAt: new Date(),
            });
            conversation = { _id: created._id };
        } catch (error) {
            if (error?.code === 11000) {
                conversation = await Conversation.findOne({ pairKey })
                    .select("_id")
                    .lean();
            } else {
                throw error;
            }
        }
    }

    return {
        conversationId: conversation._id,
    };
};