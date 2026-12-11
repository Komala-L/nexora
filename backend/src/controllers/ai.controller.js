import ApiResponse from "../utils/apiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
    semanticOrbitSearch,
    orbitConciergeChat,
    syncUserEmbedding,
    openDirectChatConversation,
} from "../services/ai.service.js";

export const askNexoraSearchController = asyncHandler(async (req, res) => {
    const { query } = req.body;
    const result = await semanticOrbitSearch(req.user._id, query);

    return res.status(200).json(
        new ApiResponse(200, result, "AI Orbit search completed successfully")
    );
});

export const orbitConciergeChatController = asyncHandler(async (req, res) => {
    const { message, history, lastCandidateIds } = req.body;
    const result = await orbitConciergeChat(req.user._id, {
        message,
        history,
        lastCandidateIds,
    });

    return res.status(200).json(
        new ApiResponse(200, result, "Orbit AI response generated successfully")
    );
});

export const refreshMyEmbeddingController = asyncHandler(async (req, res) => {
    const updated = await syncUserEmbedding(req.user._id);

    return res.status(200).json(
        new ApiResponse(
            200,
            { updated },
            updated
                ? "Semantic profile embedding refreshed"
                : "Semantic profile already up to date"
        )
    );
});

export const openDirectChatController = asyncHandler(async (req, res) => {
    const result = await openDirectChatConversation(
        req.user._id,
        req.params.targetUserId
    );

    return res.status(200).json(
        new ApiResponse(200, result, "Direct conversation ready")
    );
});