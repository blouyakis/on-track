// #43: whether a session comes from a password reset link followed in the
// last few minutes. Only then may the reset page set a new password without
// the current one. The input is the session's `amr` claim, as Supabase Auth
// writes it: a list of { method, timestamp } in seconds.

export const RECOVERY_WINDOW_SECONDS = 15 * 60;

// Supabase records a PKCE reset link as "recovery". A token_hash reset link,
// verified with verifyOtp (the link the reset email sends), is recorded as
// "otp" (checked on the local stack on 2026-12-12).
const RECOVERY_METHODS: readonly string[] = ["recovery", "otp"];

function isRecoveryEntry(entry: unknown, nowSeconds: number): boolean {
  if (typeof entry !== "object" || entry === null) return false;
  const { method, timestamp } = entry as Record<string, unknown>;
  if (typeof method !== "string" || typeof timestamp !== "number") {
    return false;
  }
  const age = nowSeconds - timestamp;
  return (
    RECOVERY_METHODS.includes(method) &&
    age >= 0 &&
    age <= RECOVERY_WINDOW_SECONDS
  );
}

export function isRecentRecovery(amr: unknown, nowSeconds: number): boolean {
  return (
    Array.isArray(amr) &&
    amr.some((entry) => isRecoveryEntry(entry, nowSeconds))
  );
}
