/**
 * Cloudflare Turnstile settings shared by the contact form (client) and the verifier (server).
 * Outside production, missing keys fall back to Cloudflare's documented always-pass test keys so
 * local runs and previews work. Production never falls back: a missing secret fails closed.
 */

export const TURNSTILE_SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js";
export const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export const TURNSTILE_TEST_SITE_KEY = "1x00000000000000000000AA";
export const TURNSTILE_TEST_SECRET_KEY = "1x0000000000000000000000000000000AA";

/** Turnstile tokens are at most 2048 characters. */
export const TURNSTILE_TOKEN_MAX = 2048;

export function turnstileSiteKey(raw: string | undefined): string {
  return raw?.trim() || TURNSTILE_TEST_SITE_KEY;
}

/** Shown to the visitor; never echoes Cloudflare's error codes. */
export const CAPTCHA_MESSAGES = {
  missing: "Please complete the quick verification check and try again.",
  invalid: "We couldn't confirm the verification check. Please try again.",
  unavailable: "The verification check isn't responding right now. Please try again in a moment.",
} as const;
