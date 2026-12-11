import rateLimit from "express-rate-limit";

const createLimiter = (windowMs, max, message) =>
    rateLimit({
        windowMs,
        max,
        standardHeaders: "draft-7",
        legacyHeaders: false,
        message: {
            success: false,
            message,
        },
    });

export const apiLimiter = createLimiter(
    15 * 60 * 1000,
    300,
    "Too many requests from this IP. Please try again shortly."
);

export const authLimiter = createLimiter(
    15 * 60 * 1000,
    25,
    "Too many authentication attempts. Please wait 15 minutes."
);

export const aiLimiter = createLimiter(
    15 * 60 * 1000,
    40,
    "AI query limit reached. Please wait a few minutes before retrying."
);