const isProduction = process.env.NODE_ENV === "production";

const baseCookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "strict",
};

export const accessCookieOptions = {
    ...baseCookieOptions,
    maxAge: 24 * 60 * 60 * 1000, // 1 day
};

export const refreshCookieOptions = {
    ...baseCookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

export const clearCookieOptions = {
    ...baseCookieOptions,
};

export default accessCookieOptions;