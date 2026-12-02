// The `release` request of the newsletter function: emails a new release's notes to every active
// subscriber, once per release.
//
// Unlike the other request types it needs its own secret (NEWSLETTER_RELEASE_SECRET, sent in the
// x-newsletter-secret header): it emails the whole list, and the project's public key must not be
// enough to do that. With dry_run it sends nothing and returns what would be sent.

const SITE_URL = Deno.env.get("SITE_URL") || "https://forge.mentenaz-server.com";
// Resend accepts at most 100 emails in one batch request.
const BATCH = 100;
const MAX_NOTES = 6000;

type Subscriber = { id: string; email: string; name: string | null; unsubscribe_token: string };
type ReleaseRequest = { version?: unknown; name?: unknown; notes?: unknown; dry_run?: unknown };

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// The notes are the release's Markdown. Everything is escaped; only headings and list items get
// a little shape, so nothing in the notes can add markup of its own.
function notesToHtml(notes: string): string {
  const parts: string[] = [];
  let items: string[] = [];
  const closeList = () => {
    if (items.length) parts.push(`<ul>${items.join("")}</ul>`);
    items = [];
  };
  for (const raw of notes.slice(0, MAX_NOTES).split(/\r?\n/)) {
    const line = raw.trim();
    const item = /^[-*] (.*)$/.exec(line);
    if (item) {
      items.push(`<li>${escapeHtml(item[1])}</li>`);
      continue;
    }
    closeList();
    if (!line) continue;
    const heading = /^#{1,6} (.*)$/.exec(line);
    parts.push(heading ? `<h3>${escapeHtml(heading[1])}</h3>` : `<p>${escapeHtml(line)}</p>`);
  }
  closeList();
  return parts.join("");
}

function releaseEmail(sub: Subscriber, title: string, notes: string) {
  const unsubscribe = `${SITE_URL}/api/newsletter/unsubscribe?token=${sub.unsubscribe_token}`;
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 2rem; color: #555;">
      <h1 style="color: #1a1a2e;">${escapeHtml(title)}</h1>
      <p>Hi ${escapeHtml(sub.name || "there")},</p>
      <p>A new release of Mentenaz Forge Super is out.</p>
      ${notesToHtml(notes)}
      <p><a href="${SITE_URL}/#download">Download it from the website</a></p>
      <hr style="border: none; border-top: 1px solid #eee; margin: 2rem 0;" />
      <p style="color: #999; font-size: 12px;">
        You get this because you subscribed to the Mentenaz Forge newsletter.
        <a href="${unsubscribe}">Unsubscribe</a>
      </p>
    </div>`;
  return {
    to: sub.email,
    subject: title,
    html,
    headers: {
      "List-Unsubscribe": `<${unsubscribe}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

/** Whether the request carries the server's secret; false when none is configured. */
export function hasNewsletterSecret(req: Request): boolean {
  const secret = Deno.env.get("NEWSLETTER_RELEASE_SECRET");
  return !!secret && sameSecret(req.headers.get("x-newsletter-secret") ?? "", secret);
}

function sameSecret(given: string, expected: string): boolean {
  if (given.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < given.length; i++) difference |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}

export async function handleRelease(
  req: Request,
  body: ReleaseRequest,
  // deno-lint-ignore no-explicit-any
  supabase: any,
  resendKey: string | undefined,
  from: string,
): Promise<{ status: number; body: Record<string, unknown> }> {
  const secret = Deno.env.get("NEWSLETTER_RELEASE_SECRET");
  if (!secret) return { status: 500, body: { error: "release emails are not configured" } };
  if (!sameSecret(req.headers.get("x-newsletter-secret") ?? "", secret)) {
    return { status: 401, body: { error: "unauthorized" } };
  }
  const { version, name, notes, dry_run } = body;
  if (typeof version !== "string" || !/^dev-v\d{1,6}$/.test(version)) {
    return { status: 400, body: { error: "invalid version" } };
  }
  const title = typeof name === "string" && name.trim()
    ? name.trim().slice(0, 150)
    : `Mentenaz Forge Super ${version}`;
  const text = typeof notes === "string" ? notes : "";

  const { data, error } = await supabase
    .from("newsletter_subscribers")
    .select("id, email, name, unsubscribe_token")
    .eq("status", "active");
  if (error) throw error;
  const subscribers: Subscriber[] = data ?? [];

  if (dry_run === true) {
    const sample = releaseEmail(
      { id: "", email: "someone@example.com", name: null, unsubscribe_token: "00000000-0000-0000-0000-000000000000" },
      title,
      text,
    );
    return { status: 200, body: { dry_run: true, recipients: subscribers.length, subject: title, html: sample.html } };
  }
  if (!resendKey) return { status: 500, body: { error: "email is not configured" } };

  // The claim: only the request that inserts the version's row sends it.
  const claim = await supabase
    .from("newsletter_release_sends")
    .insert({ version, subject: title, recipients: subscribers.length });
  if (claim.error) {
    if (claim.error.code === "23505") return { status: 200, body: { skipped: "already sent", version } };
    throw claim.error;
  }

  let sent = 0;
  let failed = 0;
  for (let at = 0; at < subscribers.length; at += BATCH) {
    const group = subscribers.slice(at, at + BATCH);
    let ok = false;
    try {
      const res = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `release-${version}-${at}`,
        },
        body: JSON.stringify(group.map((sub) => ({ from, ...releaseEmail(sub, title, text) }))),
      });
      ok = res.ok;
      if (!ok) console.error("Resend batch error:", res.status, await res.text());
    } catch (err) {
      console.error("Resend batch failed:", err);
    }
    if (ok) sent += group.length;
    else failed += group.length;
    await supabase.from("newsletter_sends").insert(
      group.map((sub) => ({ subscriber_id: sub.id, subject: title, status: ok ? "sent" : "failed" })),
    );
    // Stay under Resend's request rate.
    await new Promise((resolve) => setTimeout(resolve, 600));
  }

  await supabase
    .from("newsletter_release_sends")
    .update({ sent, failed, finished_at: new Date().toISOString() })
    .eq("version", version);
  return { status: 200, body: { version, recipients: subscribers.length, sent, failed } };
}
