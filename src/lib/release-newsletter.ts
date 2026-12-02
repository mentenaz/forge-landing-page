// Asks the newsletter edge function to email a new release to the subscribers.
//
// Off unless NEWSLETTER_ON_RELEASE is "true" and NEWSLETTER_RELEASE_SECRET is set (the same value as
// the function's secret). A failure is logged and never fails the release sync. The function sends a
// release only once, so asking twice is harmless.

export async function announceRelease(release: { version: string; name: string; notes: string | null }) {
	if (process.env.NEWSLETTER_ON_RELEASE !== "true") return;
	const secret = process.env.NEWSLETTER_RELEASE_SECRET;
	const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
	const key = process.env.SUPABASE_SERVICE_KEY;
	if (!secret || !url || !key) {
		console.error("[release-newsletter] not configured");
		return;
	}
	try {
		const res = await fetch(`${url}/functions/v1/newsletter-email`, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${key}`,
				"Content-Type": "application/json",
				"x-newsletter-secret": secret,
			},
			body: JSON.stringify({ type: "release", ...release }),
			signal: AbortSignal.timeout(25_000),
		});
		if (!res.ok) console.error("[release-newsletter] function answered", res.status);
	} catch (error) {
		console.error("[release-newsletter] request failed:", error);
	}
}
