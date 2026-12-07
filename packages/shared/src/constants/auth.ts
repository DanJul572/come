/** Minimum length for a new password (docs/features/01-auth-admin.md §5). */
export const PASSWORD_MIN_LENGTH = 8;

/**
 * bcrypt only uses the first 72 BYTES of a password and silently ignores the rest,
 * so longer passwords are rejected instead of being truncated without notice.
 * Bytes, not characters: one emoji or accented letter can take up to 4 bytes.
 */
export const PASSWORD_MAX_BYTES = 72;
