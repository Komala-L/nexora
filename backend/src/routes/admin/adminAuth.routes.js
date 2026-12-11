import { Router } from "express";
import {
    loginAdminController,
    refreshAdminAccessToken,
    logoutAdmin,
    getCurrentAdmin,
} from "../../controllers/admin/adminAuth.controller.js";
import { adminAuthMiddleware } from "../../middleware/adminAuth.middleware.js";
import { authLimiter } from "../../middleware/rateLimit.middleware.js";

const router = Router();

router.post("/login", authLimiter, loginAdminController);
router.post("/refresh-token", refreshAdminAccessToken);
router.post("/logout", adminAuthMiddleware, logoutAdmin);
router.get("/me", adminAuthMiddleware, getCurrentAdmin);

export default router;