import { NextRequest, NextResponse } from "next/server";
import { createAdminClient, createTwinAdminClient } from "@/lib/supabase-admin";

// The admin page's "Release emails" card.
//
// GET  whether the website is set up to announce releases, and what has been sent.
// POST sends the latest release's email to the signed-in admin only, along the same path a real
//      release takes (the website's secret, the function), so it shows whether that path works. It
//      is the function's `release_test` type: it cannot reach the list and does not mark the release
//      as sent.

async function admin(req: NextRequest) {
	const token = req.headers.get("authorization")?.replace("Bearer ", "");
	if (!token) return null;
	const twinAdmin = createTwinAdminClient();
	const {
		data: { user },
		error,
	} = await twinAdmin.auth.getUser(token);
	if (error || !user) return null;
	const { data: profile } = await twinAdmin.from("profiles").select("is_admin").eq("id", user.id).single();
	return profile?.is_admin === "true" || profile?.is_admin === true ? user : null;
}

function setup() {
	return {
		switchedOn: process.env.NEWSLETTER_ON_RELEASE === "true",
		secretSet: !!process.env.NEWSLETTER_RELEASE_SECRET,
	};
}

export async function GET(req: NextRequest) {
	if (!(await admin(req))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	const { data, error } = await createAdminClient()
		.from("newsletter_release_sends")
		.select("version, recipients, sent, failed, started_at, finished_at")
		.order("started_at", { ascending: false })
		.limit(10);
	if (error) {
		console.error("[release-newsletter] failed to read sends:", error);
		return NextResponse.json({ error: "Could not read the send history" }, { status: 500 });
	}
	return NextResponse.json({ ...setup(), sends: data });
}

export async function POST(req: NextRequest) {
	const caller = await admin(req);
	if (!caller) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	if (!caller.email) return NextResponse.json({ error: "Your account has no email address" }, { status: 400 });

	const secret = process.env.NEWSLETTER_RELEASE_SECRET;
	const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
	const key = process.env.SUPABASE_SERVICE_KEY;
	if (!secret || !url || !key) {
		return NextResponse.json({ error: "Newsletter sending is not configured on the server" }, { status: 500 });
	}

	const { data: release, error } = await createAdminClient()
		.from("releases")
		.select("version, name, description")
		.eq("product", "forge-super")
		.eq("is_latest", true)
		.maybeSingle();
	if (error || !release) {
		return NextResponse.json({ error: "No latest release found" }, { status: 500 });
	}

	const res = await fetch(`${url}/functions/v1/newsletter-email`, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${key}`,
			"Content-Type": "application/json",
			"x-newsletter-secret": secret,
		},
		body: JSON.stringify({
			type: "release_test",
			version: release.version,
			name: release.name,
			notes: release.description,
			test_to: caller.email,
		}),
		signal: AbortSignal.timeout(25_000),
	}).catch(() => null);
	if (!res) return NextResponse.json({ error: "The newsletter function did not answer" }, { status: 502 });
	if (!res.ok) {
		const data = (await res.json().catch(() => null)) as { error?: string } | null;
		const reason =
			res.status === 401
				? "the secret on the website and on the function differ"
				: (data?.error ?? `the function answered ${res.status}`);
		return NextResponse.json({ error: `Not sent: ${reason}` }, { status: 502 });
	}
	return NextResponse.json({ message: `${release.version} release email sent to ${caller.email}` });
}

export const dynamic = "force-dynamic";
