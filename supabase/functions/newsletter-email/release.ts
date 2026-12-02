// The `release` request of the newsletter function: emails a new release's notes to every active
// subscriber, once per release.
//
// With dry_run it sends nothing and returns what would be sent. With test_to it sends one email to
// that address only, and does not count as the release having been sent.

import { escapeHtml, isEmailAddress, newsletterMail, Result, sendMails, Subscriber, testRecipient } from "./email.ts";

const SITE_URL = Deno.env.get("SITE_URL") || "https://forge.mentenaz-server.com";
const MAX_NOTES = 6000;

type ReleaseRequest = { version?: unknown; name?: unknown; notes?: unknown; dry_run?: unknown; test_to?: unknown };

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

function releaseMail(sub: Subscriber, title: string, notes: string, subject = title) {
  const body = `
      <p>A new release of Mentenaz Forge Super is out.</p>
      ${notesToHtml(notes)}
      <p><a href="${SITE_URL}/#download">Download it from the website</a></p>`;
  return newsletterMail(sub, subject, title, body);
}

/** The caller has already checked the secret. */
export async function handleRelease(
  body: ReleaseRequest,
  // deno-lint-ignore no-explicit-any
  supabase: any,
  resendKey: string | undefined,
  from: string,
): Promise<Result> {
  const { version, name, notes, dry_run, test_to } = body;
  if (typeof version !== "string" || !/^dev-v\d{1,6}$/.test(version)) {
    return { status: 400, body: { error: "invalid version" } };
  }
  const title = typeof name === "string" && name.trim()
    ? name.trim().slice(0, 150)
    : `Mentenaz Forge Super ${version}`;
  const text = typeof notes === "string" ? notes : "";

  if (test_to !== undefined) {
    if (!isEmailAddress(test_to)) return { status: 400, body: { error: "invalid test address" } };
    if (!resendKey) return { status: 500, body: { error: "email is not configured" } };
    const mail = releaseMail(await testRecipient(supabase, test_to), title, text, `[Test] ${title}`);
    const result = await sendMails([mail], resendKey, from, null);
    return { status: result.sent ? 200 : 502, body: { test: true, ...result } };
  }

  const { data, error } = await supabase
    .from("newsletter_subscribers")
    .select("id, email, name, unsubscribe_token")
    .eq("status", "active");
  if (error) throw error;
  const subscribers: Subscriber[] = data ?? [];

  if (dry_run === true) {
    const sample = releaseMail(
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

  const { sent, failed } = await sendMails(
    subscribers.map((sub) => releaseMail(sub, title, text)),
    resendKey,
    from,
    `release-${version}`,
    async (start, count, ok) => {
      await supabase.from("newsletter_sends").insert(
        subscribers.slice(start, start + count).map((sub) => ({
          subscriber_id: sub.id,
          subject: title,
          status: ok ? "sent" : "failed",
        })),
      );
    },
  );

  await supabase
    .from("newsletter_release_sends")
    .update({ sent, failed, finished_at: new Date().toISOString() })
    .eq("version", version);
  return { status: 200, body: { version, recipients: subscribers.length, sent, failed } };
}
