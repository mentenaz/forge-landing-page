// What every newsletter email shares: the secret check, escaping, the unsubscribe link and the
// sending itself.

const SITE_URL = Deno.env.get("SITE_URL") || "https://forge.mentenaz-server.com";
// Resend accepts at most 100 emails in one batch request.
const BATCH = 100;
const NO_TOKEN = "00000000-0000-0000-0000-000000000000";

export type Subscriber = { id: string; email: string; name: string | null; unsubscribe_token: string };
export type Mail = { to: string; subject: string; html: string; headers: Record<string, string> };
export type Result = { status: number; body: Record<string, unknown> };

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sameSecret(given: string, expected: string): boolean {
  if (given.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < given.length; i++) difference |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}

/** Whether the request carries the server's secret; false when none is configured. */
export function hasNewsletterSecret(req: Request): boolean {
  const secret = Deno.env.get("NEWSLETTER_RELEASE_SECRET");
  return !!secret && sameSecret(req.headers.get("x-newsletter-secret") ?? "", secret);
}

/**
 * One email to one subscriber: a greeting, the given body (HTML the caller has made safe) and the
 * subscriber's own unsubscribe link, also as the one-click headers mail programs use.
 */
export function newsletterMail(sub: Subscriber, subject: string, heading: string, bodyHtml: string): Mail {
  const unsubscribe = `${SITE_URL}/api/newsletter/unsubscribe?token=${sub.unsubscribe_token}`;
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 2rem; color: #555; font-size: 16px;">
      <h1 style="color: #1a1a2e;">${escapeHtml(heading)}</h1>
      <p>Hi ${escapeHtml(sub.name || "there")},</p>
      ${bodyHtml}
      <hr style="border: none; border-top: 1px solid #eee; margin: 2rem 0;" />
      <p style="color: #999; font-size: 12px;">
        You get this because you subscribed to the Mentenaz Forge newsletter.
        <a href="${unsubscribe}">Unsubscribe</a>
      </p>
    </div>`;
  return {
    to: sub.email,
    subject,
    html,
    headers: {
      "List-Unsubscribe": `<${unsubscribe}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

export function isEmailAddress(value: unknown): value is string {
  return typeof value === "string" && value.length <= 254 && /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(value);
}

/**
 * Who a test email goes to: the address given, with its own unsubscribe link if it is a
 * subscriber (otherwise a link that reports itself as not valid).
 */
// deno-lint-ignore no-explicit-any
export async function testRecipient(supabase: any, email: string): Promise<Subscriber> {
  const { data } = await supabase
    .from("newsletter_subscribers")
    .select("id, email, name, unsubscribe_token")
    .eq("email", email.toLowerCase())
    .maybeSingle();
  return data ?? { id: "", email, name: null, unsubscribe_token: NO_TOKEN };
}

/** Sends the mails through Resend, a batch at a time; `record` is told how each batch went. */
export async function sendMails(
  mails: Mail[],
  resendKey: string,
  from: string,
  idempotencyKey: string | null,
  record?: (start: number, count: number, ok: boolean) => Promise<void>,
): Promise<{ sent: number; failed: number }> {
  let sent = 0;
  let failed = 0;
  for (let at = 0; at < mails.length; at += BATCH) {
    const group = mails.slice(at, at + BATCH);
    let ok = false;
    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      };
      if (idempotencyKey) headers["Idempotency-Key"] = `${idempotencyKey}-${at}`;
      const res = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers,
        body: JSON.stringify(group.map((mail) => ({ from, ...mail }))),
      });
      ok = res.ok;
      if (!ok) console.error("Resend batch error:", res.status, await res.text());
    } catch (err) {
      console.error("Resend batch failed:", err);
    }
    if (ok) sent += group.length;
    else failed += group.length;
    if (record) await record(at, group.length, ok);
    // Stay under Resend's request rate.
    if (at + BATCH < mails.length) await new Promise((resolve) => setTimeout(resolve, 600));
  }
  return { sent, failed };
}
