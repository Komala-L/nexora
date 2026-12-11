import { Router } from "express";

import {
    getAdminReportsController,
    updateAdminReportController,
    getAdminReportEvidenceController,
    triageReportWithAiController,
} from "../../controllers/admin/adminReport.controller.js";

import { adminAuthMiddleware } from "../../middleware/adminAuth.middleware.js";
import { aiLimiter } from "../../middleware/rateLimit.middleware.js";

const router = Router();

// GET /api/v1/admin/reports
router.get("/", adminAuthMiddleware, getAdminReportsController);

// POST /api/v1/admin/reports/:reportId/ai-triage
router.post(
    "/:reportId/ai-triage",
    adminAuthMiddleware,
    aiLimiter,
    triageReportWithAiController
);

// PATCH /api/v1/admin/reports/:reportId
router.patch("/:reportId", adminAuthMiddleware, updateAdminReportController);

// GET /api/v1/admin/reports/:reportId/evidence/:evidenceIndex
router.get(
    "/:reportId/evidence/:evidenceIndex",
    adminAuthMiddleware,
    getAdminReportEvidenceController
);

export default router;