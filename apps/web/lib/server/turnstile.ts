import "server-only";
import { TURNSTILE_TEST_SECRET_KEY, TURNSTILE_TOKEN_MAX, TURNSTILE_VERIFY_URL } from "@/lib/turnstile";

export type TurnstileResult = { ok: true } | { ok: false; reason: "missing" | "invalid" | "unavailable" };

const VERIFY_TIMEOUT_MS = 8_000;

/** True on the production deployment (and on a production build outside Vercel). */
export function isProductionDeployment(): boolean {
  const vercelEnv = process.env.VERCEL_ENV;
  return vercelEnv ? vercelEnv === "production" : process.env.NODE_ENV === "production";
}

function secretKey(): string | null {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (secret) return secret;
  return isProductionDeployment() ? null : TURNSTILE_TEST_SECRET_KEY;
}

/**
 * Checks a Turnstile token with Cloudflare's siteverify endpoint. Tokens are single use. Any
 * failure to get a clear yes (missing secret, network error, bad status) is a refusal.
 */
export async function verifyTurnstileToken(token: string | undefined, remoteIp?: string): Promise<TurnstileResult> {
  const response = token?.trim();
  if (!response || response.length > TURNSTILE_TOKEN_MAX) return { ok: false, reason: "missing" };

  const secret = secretKey();
  if (!secret) {
    console.error("[contact] TURNSTILE_SECRET_KEY is not set in production");
    return { ok: false, reason: "unavailable" };
  }

  const body = new URLSearchParams({ secret, response });
  if (remoteIp && remoteIp !== "unknown") body.set("remoteip", remoteIp);

  try {
    const res = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
    });
    if (!res.ok) return { ok: false, reason: "unavailable" };
    const data = (await res.json()) as { success?: boolean; "error-codes"?: string[] };
    if (data.success === true) return { ok: true };
    const codes = data["error-codes"] ?? [];
    return { ok: false, reason: codes.includes("internal-error") ? "unavailable" : "invalid" };
  } catch (err) {
    console.error("[contact] turnstile verify failed", err instanceof Error ? err.message : err);
    return { ok: false, reason: "unavailable" };
  }
}
