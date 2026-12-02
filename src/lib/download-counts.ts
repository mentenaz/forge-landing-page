// What the homepage shows of GitHub's download counts (see
// supabase/migrations/20261202090000_release_download_counts.sql).
//
// The counts are real, but they count every request for a file, from people and from automation.
// So: the .deb is left out (the release builds download recent .deb files to rebuild the apt
// repository, so that count mostly counts the builds), and nothing is shown until the total is
// worth showing.

/** Nothing is shown until the newest release's counted downloads reach this. */
export const MIN_PUBLIC_DOWNLOADS = 100;

export type PlatformCount = { label: string; count: number };

type CountRow = { filename: string; download_count: number };

const GROUPS: { label: string; matches: (filename: string) => boolean }[] = [
	{ label: "Windows", matches: (f) => f.endsWith(".exe") },
	{ label: "macOS", matches: (f) => f.endsWith(".dmg") },
	// The tarball only: not the .deb (see above) and not the remote server's file.
	{ label: "Linux", matches: (f) => f.endsWith(".tar.gz") && !f.includes("remote-server") },
];

/**
 * The counts of one release by platform, for the page. Empty (so nothing is shown) when there are
 * none yet or their total is below MIN_PUBLIC_DOWNLOADS.
 */
export function publicCountsByPlatform(rows: CountRow[] | null | undefined): PlatformCount[] {
	const counts: PlatformCount[] = [];
	for (const group of GROUPS) {
		const count = (rows ?? [])
			.filter((row) => group.matches(row.filename.toLowerCase()))
			.reduce((sum, row) => sum + row.download_count, 0);
		if (count > 0) counts.push({ label: group.label, count });
	}
	const total = counts.reduce((sum, c) => sum + c.count, 0);
	return total >= MIN_PUBLIC_DOWNLOADS ? counts : [];
}
