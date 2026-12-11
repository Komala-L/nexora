import { Router } from "express";
import { verifyJWT } from "../middleware/auth.middleware.js";
import { aiLimiter } from "../middleware/rateLimit.middleware.js";
import {
    askNexoraSearchController,
    orbitConciergeChatController,
    refreshMyEmbeddingController,
    openDirectChatController,
} from "../controllers/ai.controller.js";

const router = Router();

router.post("/discover-search", verifyJWT, aiLimiter, askNexoraSearchController);
router.post("/chat", verifyJWT, aiLimiter, orbitConciergeChatController);
router.post("/sync-embedding", verifyJWT, aiLimiter, refreshMyEmbeddingController);
router.post("/direct-chat/:targetUserId", verifyJWT, openDirectChatController);

export default router;