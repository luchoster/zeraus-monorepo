import { createHash } from "node:crypto";
import { Resend } from "resend";
import { contactRequestSchema } from "@/schemas/contact";
import { CAPTCHA_MESSAGES } from "@/lib/turnstile";
import { verifyTurnstileToken } from "@/lib/server/turnstile";
import { clientIp, consumeRateLimit } from "@/lib/server/rate-limit";
import { saveContactSubmission } from "@/lib/server/sanity-write";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16 * 1024;
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const IDEMPOTENCY_BUCKET_MS = 10 * 60 * 1000;

function json(body: Record<string, unknown>, status: number, headers?: Record<string, string>) {
  return Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Header values must not carry line breaks. */
function oneLine(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return json({ error: "Request not allowed." }, 403);

  const ip = clientIp(req);
  const limit = consumeRateLimit(`contact:${ip}`, RATE_LIMIT, RATE_WINDOW_MS);
  if (!limit.ok) {
    return json({ error: "Too many messages. Please try again later." }, 429, {
      "retry-after": String(limit.retryAfterSec),
    });
  }

  const raw = await req.text();
  if (Buffer.byteLength(raw) > MAX_BODY_BYTES) return json({ error: "Message is too large." }, 413);

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  const parsed = contactRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message ?? "Please check the form and try again." }, 422);
  }
  const { turnstileToken, website, ...fields } = parsed.data;

  // Honeypot: people never see this field. Answer like a success so a bot learns nothing, send nothing.
  if (website?.trim()) return json({ ok: true }, 200);

  const captcha = await verifyTurnstileToken(turnstileToken, ip);
  if (!captcha.ok) {
    const status = captcha.reason === "missing" ? 400 : captcha.reason === "invalid" ? 403 : 503;
    return json({ error: CAPTCHA_MESSAGES[captcha.reason] }, status);
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  const to = process.env.CONTACT_TO?.trim();
  if (!apiKey || !from || !to) {
    console.error("[contact] RESEND_API_KEY, EMAIL_FROM or CONTACT_TO is not set");
    return json({ error: "Messages can't be sent right now. Please email us directly." }, 503);
  }

  const name = oneLine(fields.Name);
  const email = fields["E-mail"];
  const company = fields.Company ? oneLine(fields.Company) : "";
  const phone = fields.Phone ? oneLine(fields.Phone) : "";
  const message = fields.Message;

  const rows: Array<[string, string]> = [
    ["Name", name],
    ["Email", email],
    ...(company ? ([["Company", company]] as Array<[string, string]>) : []),
    ...(phone ? ([["Phone", phone]] as Array<[string, string]>) : []),
  ];
  const text = [...rows.map(([k, v]) => `${k}: ${v}`), "", message].join("\n");
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#111">
<table cellpadding="0" cellspacing="0" style="margin-bottom:16px">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:2px 16px 2px 0;color:#666">${escapeHtml(k)}</td><td style="padding:2px 0">${escapeHtml(v)}</td></tr>`,
    )
    .join("")}</table>
<div style="white-space:pre-wrap">${escapeHtml(message)}</div>
</div>`;

  const bucket = Math.floor(Date.now() / IDEMPOTENCY_BUCKET_MS);
  const idempotencyKey = `contact-form/${createHash("sha256")
    .update(`${email.toLowerCase()}\n${message}\n${bucket}`)
    .digest("hex")
    .slice(0, 48)}`;

  // Save first (Leads / contactForm), then email. Honeypot hits never reach here; the token is not stored.
  // Company and phone are not on the contactForm schema, so they go in the email only.
  try {
    await saveContactSubmission({
      name,
      email,
      message,
      ...(company ? { company } : {}),
      ...(phone ? { phone } : {}),
    });
  } catch (err) {
    console.error("[contact] sanity create failed", err instanceof Error ? err.message : err);
  }

  const resend = new Resend(apiKey);
  const { data, error } = await resend.emails.send(
    {
      from,
      to: [to],
      replyTo: email,
      subject: oneLine(`New message from ${name}${company ? ` (${company})` : ""}`).slice(0, 200),
      text,
      html,
      tags: [{ name: "category", value: "contact-form" }],
    },
    { idempotencyKey },
  );

  if (error || !data?.id) {
    console.error("[contact] resend send failed", error?.name, error?.message);
    return json({ error: "We couldn't send your message. Please try again in a moment." }, 502);
  }

  return json({ ok: true }, 200);
}
