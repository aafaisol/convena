import "server-only";

/** Set by /auth/confirm after a valid reset link, so only someone who followed one can set a new password here. */
export const RECOVERY_COOKIE = "cv_recovery";
export const RECOVERY_MAX_AGE = 15 * 60;
