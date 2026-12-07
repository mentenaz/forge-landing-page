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

/** One release's counts by file kind, for the admin page. */
export type ReleaseCounts = {
	version: string;
	windows: number;
	macArm: number;
	macIntel: number;
	linuxTarball: number;
	/** Mostly the release builds themselves (see the top of this file): shown, but not in the total. */
	linuxDeb: number;
	/** The app's remote server file: not something people download by hand, and not in the total. */
	remoteServer: number;
	/** Windows, macOS and the Linux tarball: what a person is likely to have downloaded. */
	total: number;
	/** The latest time any of the release's counts was refreshed. */
	countedAt: string | null;
};

type ReleaseCountRow = CountRow & { version: string; counted_at?: string };

function tagNumber(version: string): number {
	const edge = /^dev-v([0-9]+)$/.exec(version);
	if (edge) return Number(edge[1]);
	const stable = /^v[0-9]+\.[0-9]+\.[0-9]+\.([0-9]+)$/.exec(version);
	return stable ? Number(stable[1]) : 0;
}

/** Every release's counts, newest release first. */
export function countsByRelease(rows: ReleaseCountRow[] | null | undefined): ReleaseCounts[] {
	const releases = new Map<string, ReleaseCounts>();
	for (const row of rows ?? []) {
		let entry = releases.get(row.version);
		if (!entry) {
			entry = {
				version: row.version,
				windows: 0,
				macArm: 0,
				macIntel: 0,
				linuxTarball: 0,
				linuxDeb: 0,
				remoteServer: 0,
				total: 0,
				countedAt: null,
			};
			releases.set(row.version, entry);
		}
		const name = row.filename.toLowerCase();
		const count = row.download_count;
		if (name.endsWith(".exe")) entry.windows += count;
		else if (name.endsWith(".dmg") && name.includes("aarch64")) entry.macArm += count;
		else if (name.endsWith(".dmg") && name.includes("x86_64")) entry.macIntel += count;
		else if (name.endsWith(".deb")) entry.linuxDeb += count;
		else if (name.includes("remote-server")) entry.remoteServer += count;
		else if (name.endsWith(".tar.gz")) entry.linuxTarball += count;
		if (row.counted_at && (!entry.countedAt || row.counted_at > entry.countedAt)) {
			entry.countedAt = row.counted_at;
		}
	}
	const list = [...releases.values()];
	for (const entry of list) {
		entry.total = entry.windows + entry.macArm + entry.macIntel + entry.linuxTarball;
	}
	return list.sort((a, b) => tagNumber(b.version) - tagNumber(a.version));
}
