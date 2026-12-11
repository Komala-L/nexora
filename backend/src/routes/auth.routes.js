import { Router } from "express";
import {
    registerUser,
    loginUser,
    demoLoginUser,
    refreshAccessToken,
    logoutUser,
} from "../controllers/auth.controller.js";
import validate from "../middleware/validation.middleware.js";
import { loginSchema, registerSchema } from "../validations/auth.validation.js";
import { verifyJWT } from "../middleware/auth.middleware.js";
import { authLimiter } from "../middleware/rateLimit.middleware.js";

const router = Router();

router.post("/register", authLimiter, validate(registerSchema), registerUser);
router.post("/login", authLimiter, validate(loginSchema), loginUser);
router.post("/demo-login", authLimiter, demoLoginUser);
router.post("/refresh-token", refreshAccessToken);
router.post("/logout", verifyJWT, logoutUser);

export default router;