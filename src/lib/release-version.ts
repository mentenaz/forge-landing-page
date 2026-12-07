// What to call a release in the interface. A stable tag is `v1.33.0.72` and is
// shown as the four-part version people see on the installer, apt and winget.
// An edge tag is `dev-v72`; the crate version of that old build is not known
// from the tag alone, so it is shown as a build number instead of the raw tag.
export function releaseLabel(tag: string): string {
	if (tag.startsWith("v")) return tag.slice(1);
	const edge = /^dev-v([0-9]+)$/.exec(tag);
	return edge ? `build ${edge[1]}` : tag;
}

/** True for the two tag shapes the site records: edge `dev-vN` and stable `v<version>`. */
export function isReleaseTag(tag: string): boolean {
	return /^(dev-v[0-9]+|v[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+)$/.test(tag);
}
