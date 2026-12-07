// The `release` request of the newsletter function: emails what changed in a new release to every
// active subscriber, once per release.
//
// With dry_run it sends nothing and returns what would be sent. With test_to it sends one email to
// that address only, and does not count as the release having been sent.

import { button, COLORS, isEmailAddress, newsletterMail, Result, sendMails, Subscriber, testRecipient } from "./email.ts";
import { markdownToHtml } from "./markdown.ts";

const SITE_URL = Deno.env.get("SITE_URL") || "https://forge.mentenaz-server.com";
const RELEASES_URL = "https://github.com/mentenaz/mentenaz.Forge.Super/releases/tag";
// Far above a normal release's notes; only a guard against an enormous one.
const MAX_NOTES = 20000;

type ReleaseRequest = { version?: unknown; name?: unknown; notes?: unknown; dry_run?: unknown; test_to?: unknown };

/**
 * The list under the "What changed" heading, which the release build puts first in the notes. The
 * rest of the notes is the same text on every release, so it is left to the full notes. Empty when
 * a release has no such list (a manual run, or a tag without a summary).
 */
export function whatChanged(notes: string): string {
  const lines = notes.replace(/\r\n?/g, "\n").split("\n");
  const heading = lines.findIndex((line) => /^#{1,6}\s*what changed\s*$/i.test(line.trim()));
  if (heading < 0) return "";
  const list: string[] = [];
  let afterBlank = false;
  for (const line of lines.slice(heading + 1)) {
    if (!line.trim()) {
      afterBlank = true;
      continue;
    }
    const item = /^\s*[-*+]\s+/.test(line);
    // A line that carries on an item: indented, or directly under it.
    const carriesOn = list.length > 0 && !/^\s*(#|>|```)/.test(line) && (/^\s+/.test(line) || !afterBlank);
    if (!item && !carriesOn) break;
    list.push(line);
    afterBlank = false;
  }
  return list.join("\n");
}

function releaseMail(sub: Subscriber, version: string, title: string, notes: string, subject = title) {
  const changes = whatChanged(notes).slice(0, MAX_NOTES);
  const body = `
      <p>A new release of Mentenaz Forge Super is out.</p>
      ${changes ? `<h3 style="color: ${COLORS.heading};">What changed</h3>${markdownToHtml(changes)}` : ""}
      <div style="margin: 24px 0 0;">
        ${button("Download", `${SITE_URL}/#download`, true)}
        ${button("Full release notes", `${RELEASES_URL}/${version}`, false)}
      </div>`;
  return newsletterMail(sub, subject, title, body);
}

/**
 * The release's git tag: `dev-vN` for an edge build, `v1.33.0.73` for a stable one. A stable
 * version without its `v`, as the app shows it, means the same release. `null` for anything else.
 */
export function releaseTag(version: unknown): string | null {
  if (typeof version !== "string") return null;
  if (/^dev-v\d{1,6}$/.test(version)) return version;
  const stable = /^v?(\d{1,4}\.\d{1,4}\.\d{1,4}\.\d{1,6})$/.exec(version);
  return stable ? `v${stable[1]}` : null;
}

/** The caller has already checked the secret. */
export async function handleRelease(
  body: ReleaseRequest,
  // deno-lint-ignore no-explicit-any
  supabase: any,
  resendKey: string | undefined,
  from: string,
): Promise<Result> {
  const { name, notes, dry_run, test_to } = body;
  // The tag from here on: it names the release's page and records that it has been sent.
  const version = releaseTag(body.version);
  if (!version) {
    return { status: 400, body: { error: "invalid version" } };
  }
  const title = typeof name === "string" && name.trim()
    ? name.trim().slice(0, 150)
    : `Mentenaz Forge Super ${version}`;
  const text = typeof notes === "string" ? notes : "";

  if (test_to !== undefined) {
    if (!isEmailAddress(test_to)) return { status: 400, body: { error: "invalid test address" } };
    if (!resendKey) return { status: 500, body: { error: "email is not configured" } };
    const mail = releaseMail(await testRecipient(supabase, test_to), version, title, text, `[Test] ${title}`);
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
      version,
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
    subscribers.map((sub) => releaseMail(sub, version, title, text)),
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
