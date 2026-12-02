import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-admin";

// GET  /api/newsletter/unsubscribe?token=...  the link in every release email: unsubscribes and
//                                              shows a short confirmation page.
// POST /api/newsletter/unsubscribe?token=...  the one-click form of the same
//                                              (List-Unsubscribe-Post, RFC 8058).
// The token is the subscriber's private unsubscribe_token, not their email address.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function unsubscribe(req: NextRequest): Promise<boolean> {
	const token = req.nextUrl.searchParams.get("token") ?? "";
	if (!UUID.test(token)) return false;
	const admin = createAdminClient();
	const { data, error } = await admin
		.from("newsletter_subscribers")
		.update({ status: "unsubscribed", unsubscribed_at: new Date().toISOString() })
		.eq("unsubscribe_token", token)
		.select("id");
	if (error) {
		console.error("[newsletter-unsubscribe] update failed:", error);
		return false;
	}
	return (data?.length ?? 0) > 0;
}

function page(title: string, message: string, status: number) {
	const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body style="font-family:sans-serif;max-width:480px;margin:4rem auto;padding:0 1rem;color:#333"><h1 style="font-size:1.4rem">${title}</h1><p>${message}</p></body></html>`;
	return new NextResponse(html, { status, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

export async function GET(req: NextRequest) {
	return (await unsubscribe(req))
		? page("You are unsubscribed", "You will not receive the Mentenaz Forge newsletter any more.", 200)
		: page("Link not valid", "This unsubscribe link is not valid. Reply to any newsletter email and we will remove you by hand.", 400);
}

export async function POST(req: NextRequest) {
	return (await unsubscribe(req))
		? NextResponse.json({ ok: true })
		: NextResponse.json({ error: "invalid token" }, { status: 400 });
}
