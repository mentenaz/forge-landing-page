import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-admin";

// POST /api/releases/counts — called on a schedule by the Forge Super
// release_download_counts workflow. It records GitHub's download count for each file of each
// release — edge `dev-vN` and stable `v<version>` alike (see
// supabase/migrations/20261202090000_release_download_counts.sql). It is
// separate from /api/releases/sync on purpose: that one replaces a release's file rows, which
// would reset a count kept with them.
//
// Auth: the same shared secret as the release sync (FORGE_RELEASE_SYNC_SECRET).

type CountEntry = {
	tag: string;
	filename: string;
	count: number;
};

const MAX_BODY_BYTES = 200_000;
const MAX_ENTRIES = 1000;
const CHUNK = 500;
const TAG = /^(?:dev-v[0-9]{1,6}|v[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+)$/;
const FILENAME = /^[A-Za-z0-9._+-]{1,160}$/;
const MAX_COUNT = 1_000_000_000;

function isValidEntry(value: unknown): value is CountEntry {
	if (typeof value !== "object" || value === null) return false;
	const entry = value as Record<string, unknown>;
	return (
		typeof entry.tag === "string" &&
		TAG.test(entry.tag) &&
		typeof entry.filename === "string" &&
		FILENAME.test(entry.filename) &&
		typeof entry.count === "number" &&
		Number.isInteger(entry.count) &&
		entry.count >= 0 &&
		entry.count <= MAX_COUNT
	);
}

function authorised(req: NextRequest, secret: string): boolean {
	const expected = Buffer.from(`Bearer ${secret}`);
	const given = Buffer.from(req.headers.get("authorization") ?? "");
	return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

export async function POST(req: NextRequest) {
	const secret = process.env.FORGE_RELEASE_SYNC_SECRET;
	if (!secret) {
		console.error("[release-counts] FORGE_RELEASE_SYNC_SECRET not set");
		return NextResponse.json({ error: "server not configured" }, { status: 500 });
	}
	if (!authorised(req, secret)) {
		return NextResponse.json({ error: "unauthorized" }, { status: 401 });
	}

	let text: string;
	try {
		text = await req.text();
	} catch {
		return NextResponse.json({ error: "unreadable body" }, { status: 400 });
	}
	if (text.length > MAX_BODY_BYTES) {
		return NextResponse.json({ error: "body too large" }, { status: 413 });
	}

	let body: unknown;
	try {
		body = JSON.parse(text);
	} catch {
		return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
	}
	const counts = (body as { counts?: unknown } | null)?.counts;
	if (!Array.isArray(counts) || counts.length > MAX_ENTRIES || !counts.every(isValidEntry)) {
		return NextResponse.json({ error: "invalid payload" }, { status: 400 });
	}

	const countedAt = new Date().toISOString();
	const rows = counts.map((entry) => ({
		version: entry.tag,
		filename: entry.filename,
		download_count: entry.count,
		counted_at: countedAt,
	}));

	const admin = createAdminClient();
	for (let at = 0; at < rows.length; at += CHUNK) {
		const { error } = await admin
			.from("release_download_counts")
			.upsert(rows.slice(at, at + CHUNK), { onConflict: "version,filename" });
		if (error) {
			console.error("[release-counts] failed to upsert counts:", error);
			return NextResponse.json({ error: "database error" }, { status: 500 });
		}
	}

	return NextResponse.json({ ok: true, upserted: rows.length });
}
