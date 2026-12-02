import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { hasNewsletterSecret, isEmailAddress, newsletterMail, Result, sendMails, Subscriber, testRecipient } from "./email.ts";
import { handleRelease } from "./release.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const FROM_EMAIL = Deno.env.get("NEWSLETTER_FROM_EMAIL") || "Mentenaz Forge <newsletter@mentenaz-server.com>";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function reply({ status, body }: Result) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

const WELCOME_SUBJECT = "Welcome to Mentenaz Forge Newsletter!";
const WELCOME_BODY = `
  <p>Thank you for subscribing to the Mentenaz Forge newsletter. You'll receive updates about:</p>
  <ul>
    <li>New features and releases</li>
    <li>Product updates and improvements</li>
    <li>Community highlights</li>
    <li>Tips and tutorials</li>
  </ul>
  <p>Stay tuned for exciting updates!</p>`;

/** The welcome email, only ever to an address that is on the list. */
// deno-lint-ignore no-explicit-any
async function handleThankYou(email: unknown, supabase: any): Promise<Result> {
  if (!isEmailAddress(email)) return { status: 400, body: { error: "invalid email" } };
  const { data, error } = await supabase
    .from("newsletter_subscribers")
    .select("id, email, name, unsubscribe_token")
    .eq("email", email.toLowerCase())
    .eq("status", "active")
    .maybeSingle();
  if (error) throw error;
  if (!data) return { status: 404, body: { error: "not a subscriber" } };
  if (!RESEND_API_KEY) return { status: 500, body: { error: "email is not configured" } };
  const mail = newsletterMail(data, WELCOME_SUBJECT, WELCOME_SUBJECT, WELCOME_BODY);
  const { sent } = await sendMails([mail], RESEND_API_KEY, FROM_EMAIL, null);
  return sent
    ? { status: 200, body: { message: "Thank-you email sent" } }
    : { status: 502, body: { error: "Email send failed" } };
}

/**
 * A newsletter written on the admin page: to every active subscriber, or with test_to to that one
 * address. `content` is the admin's own HTML.
 */
async function handleBatch(
  body: { subject?: unknown; content?: unknown; test_to?: unknown },
  // deno-lint-ignore no-explicit-any
  supabase: any,
): Promise<Result> {
  const { subject, content, test_to } = body;
  if (typeof subject !== "string" || !subject.trim() || typeof content !== "string" || !content.trim()) {
    return { status: 400, body: { error: "subject and content required" } };
  }
  if (!RESEND_API_KEY) return { status: 500, body: { error: "email is not configured" } };
  const mailFor = (sub: Subscriber, mailSubject: string) =>
    newsletterMail(sub, mailSubject, subject, `<div>${content}</div>`);

  if (test_to !== undefined) {
    if (!isEmailAddress(test_to)) return { status: 400, body: { error: "invalid test address" } };
    const mail = mailFor(await testRecipient(supabase, test_to), `[Test] ${subject}`);
    const { sent } = await sendMails([mail], RESEND_API_KEY, FROM_EMAIL, null);
    return sent
      ? { status: 200, body: { message: `Test sent to ${test_to}` } }
      : { status: 502, body: { error: "Test send failed" } };
  }

  const { data, error } = await supabase
    .from("newsletter_subscribers")
    .select("id, email, name, unsubscribe_token")
    .eq("status", "active");
  if (error) throw error;
  const subscribers: Subscriber[] = data ?? [];
  if (subscribers.length === 0) return { status: 200, body: { message: "No active subscribers" } };

  const { sent, failed } = await sendMails(
    subscribers.map((sub) => mailFor(sub, subject)),
    RESEND_API_KEY,
    FROM_EMAIL,
    null,
    async (start, count, ok) => {
      await supabase.from("newsletter_sends").insert(
        subscribers.slice(start, start + count).map((sub) => ({
          subscriber_id: sub.id,
          subject,
          status: ok ? "sent" : "failed",
        })),
      );
    },
  );

  const { data: config } = await supabase.from("newsletter_config").select("id").limit(1).maybeSingle();
  if (config) {
    await supabase.from("newsletter_config").update({ last_sent_at: new Date().toISOString() }).eq("id", config.id);
  }
  return { status: 200, body: { message: `Sent: ${sent}, Failed: ${failed}` } };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Every request sends email, so the project's public key is never enough: only the site's
    // server has the secret.
    if (!hasNewsletterSecret(req)) return reply({ status: 401, body: { error: "unauthorized" } });

    const body = await req.json();
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    if (body.type === "thank_you") return reply(await handleThankYou(body.email, supabase));

    // A test is a request type of its own, never a flag on a real send: a version of this function
    // that does not know the type refuses it, where it would ignore a flag and mail the whole list.
    const isTest = body.type === "batch_test" || body.type === "release_test";
    if (isTest !== (body.test_to !== undefined)) {
      return reply({ status: 400, body: { error: "test_to belongs to batch_test and release_test, and they need it" } });
    }
    if (body.type === "release" || body.type === "release_test") {
      return reply(await handleRelease(body, supabase, RESEND_API_KEY, FROM_EMAIL));
    }
    if (body.type === "batch" || body.type === "batch_test") return reply(await handleBatch(body, supabase));
    return reply({ status: 400, body: { error: "Invalid type" } });
  } catch (err) {
    console.error("Newsletter email error:", err);
    return reply({ status: 500, body: { error: "Internal server error" } });
  }
});
