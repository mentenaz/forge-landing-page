import { NextRequest, NextResponse } from "next/server";
import { createTwinAdminClient } from "@/lib/supabase-admin";

// POST /api/admin/send-newsletter — the admin page's "send newsletter" button.
//
// The newsletter function's `batch` request emails the whole list, so it only accepts the server's
// secret (NEWSLETTER_RELEASE_SECRET, the same value as the function's). This route holds it: it
// checks that the caller is signed in and an admin, then asks the function to send. With
// `test: true` it goes to the caller's own address only.

export async function POST(req: NextRequest) {
	const token = req.headers.get("authorization")?.replace("Bearer ", "");
	if (!token) {
		return NextResponse.json({ error: "Missing authorization header" }, { status: 401 });
	}

	const twinAdmin = createTwinAdminClient();
	const {
		data: { user: caller },
		error: authError,
	} = await twinAdmin.auth.getUser(token);
	if (authError || !caller) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}
	const { data: profile } = await twinAdmin.from("profiles").select("is_admin").eq("id", caller.id).single();
	if (profile?.is_admin !== "true" && profile?.is_admin !== true) {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	let body: { subject?: unknown; content?: unknown; test?: unknown };
	try {
		body = await req.json();
	} catch {
		return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
	}
	const { subject, content, test } = body ?? {};
	if (typeof subject !== "string" || !subject.trim() || typeof content !== "string" || !content.trim()) {
		return NextResponse.json({ error: "subject and content required" }, { status: 400 });
	}

	if (test === true && !caller.email) {
		return NextResponse.json({ error: "Your account has no email address" }, { status: 400 });
	}

	const secret = process.env.NEWSLETTER_RELEASE_SECRET;
	const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
	const key = process.env.SUPABASE_SERVICE_KEY;
	if (!secret || !url || !key) {
		return NextResponse.json({ error: "Newsletter sending is not configured on the server" }, { status: 500 });
	}

	const res = await fetch(`${url}/functions/v1/newsletter-email`, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${key}`,
			"Content-Type": "application/json",
			"x-newsletter-secret": secret,
		},
		body: JSON.stringify({
			// Its own type, so a function without test support refuses it instead of mailing everyone.
			type: test === true ? "batch_test" : "batch",
			subject,
			content,
			...(test === true ? { test_to: caller.email } : {}),
		}),
	});
	const data = (await res.json().catch(() => null)) as { message?: string; error?: string } | null;
	if (!res.ok && test === true && data?.error === "Invalid type") {
		return NextResponse.json(
			{ error: "Nothing was sent: the newsletter function is out of date and needs deploying." },
			{ status: 502 },
		);
	}
	if (!res.ok) {
		return NextResponse.json({ error: data?.error ?? "Failed to send newsletter" }, { status: 502 });
	}
	return NextResponse.json({ message: data?.message ?? "Newsletter sent!" });
}

export const dynamic = "force-dynamic";
