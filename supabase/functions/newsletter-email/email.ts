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

// The website's colours (src/app/globals.css). Email programs ignore stylesheets and variables to
// varying degrees, so they are written into each element, and the layout is plain tables.
export const COLORS = {
  page: "#0a0a0f",
  card: "#1e1e1e",
  cardAlt: "#2a2a2a",
  border: "#3a3a3a",
  accent: "#9333ea",
  link: "#c084fc",
  text: "#c8c8c8",
  muted: "#9a9a9a",
  heading: "#ffffff",
};
// Some mail apps' dark mode (Outlook on a phone, for one) rewrites background colours, turning
// near-black into grey. They leave background images alone, so each fill is given both ways.
const fill = (color: string) => `background-color: ${color}; background-image: linear-gradient(${color}, ${color});`;

const HEADING_FONT = "Oxanium, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const BODY_FONT = "Outfit, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

/** A button that also works where only table cells can be coloured. `primary` is the filled one. */
export function button(label: string, url: string, primary: boolean): string {
  const background = primary ? COLORS.accent : COLORS.cardAlt;
  const color = primary ? "#ffffff" : COLORS.text;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="display: inline-block; border-collapse: separate; margin: 0 8px 12px 0;"><tr>
    <td bgcolor="${background}" style="${fill(background)} border-radius: 8px;">
      <a href="${url}" style="display: inline-block; padding: 12px 24px; border-radius: 8px; font-family: ${BODY_FONT}; font-size: 15px; font-weight: 600; color: ${color}; text-decoration: none;">${escapeHtml(label)}</a>
    </td></tr></table>`;
}

function layout(heading: string, name: string, bodyHtml: string, unsubscribe: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<style>
  a { color: ${COLORS.link}; }
  img { max-width: 100%; }
  @media only screen and (max-width: 480px) {
    .outer { padding: 16px 6px !important; }
    .card { padding: 20px 16px 12px !important; }
    .title { font-size: 20px !important; }
    .card ul, .card ol { padding-left: 20px !important; }
  }
</style>
</head>
<body style="margin: 0; padding: 0; ${fill(COLORS.page)}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLORS.page}" style="${fill(COLORS.page)}">
  <tr><td class="outer" align="center" style="padding: 32px 12px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; border-collapse: separate;">
      <tr><td align="center" style="padding: 0 0 20px;">
        <a href="${SITE_URL}"><img src="${SITE_URL}/email-logo.png" width="140" height="135" alt="Mentenaz Forge" style="display: block; border: 0; color: ${COLORS.heading}; font-family: ${HEADING_FONT}; font-size: 20px;"></a>
      </td></tr>
      <tr><td bgcolor="${COLORS.accent}" height="4" style="${fill(COLORS.accent)} height: 4px; line-height: 4px; font-size: 4px; border-radius: 10px 10px 0 0;">&nbsp;</td></tr>
      <tr><td class="card" bgcolor="${COLORS.card}" style="${fill(COLORS.card)} border-radius: 0 0 10px 10px; padding: 28px 28px 20px; font-family: ${BODY_FONT}; font-size: 16px; line-height: 1.6; color: ${COLORS.text};">
        <h1 class="title" style="margin: 0 0 20px; font-family: ${HEADING_FONT}; font-size: 24px; line-height: 1.3; color: ${COLORS.heading};">${escapeHtml(heading)}</h1>
        <p>Hi ${escapeHtml(name || "there")},</p>
        ${bodyHtml}
      </td></tr>
      <tr><td align="center" style="padding: 20px 16px 0; font-family: ${BODY_FONT}; font-size: 12px; line-height: 1.7; color: ${COLORS.muted};">
        You get this because you subscribed to the Mentenaz Forge newsletter.<br>
        <a href="${SITE_URL}" style="color: ${COLORS.link};">forge.mentenaz-server.com</a> &middot;
        <a href="${unsubscribe}" style="color: ${COLORS.link};">Unsubscribe</a>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

/**
 * One email to one subscriber: a greeting, the given body (HTML the caller has made safe) and the
 * subscriber's own unsubscribe link, also as the one-click headers mail programs use.
 */
export function newsletterMail(sub: Subscriber, subject: string, heading: string, bodyHtml: string): Mail {
  const unsubscribe = `${SITE_URL}/api/newsletter/unsubscribe?token=${sub.unsubscribe_token}`;
  return {
    to: sub.email,
    subject,
    html: layout(heading, sub.name ?? "", bodyHtml, unsubscribe),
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
