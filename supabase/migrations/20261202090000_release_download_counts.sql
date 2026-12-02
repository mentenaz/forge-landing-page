-- GitHub's own download counts for the files of each release, refreshed on a schedule by a
-- workflow in the Forge Super repository (release_download_counts.yml) through
-- POST /api/releases/counts.
--
-- A table of its own, keyed by release and file name, and not a column on release_assets: the
-- release sync deletes and re-inserts a release's file rows every time it runs (for example when
-- the macOS image is attached later), which would reset a count stored there.
--
-- Counts include every request for the file, from people and from automation. The release builds
-- download recent .deb files to rebuild the apt repository, so the .deb count mostly counts the
-- builds; the site leaves it out of what it shows.
CREATE TABLE release_download_counts (
  version        text        NOT NULL,           -- the release tag, e.g. dev-v68 (releases.version)
  filename       text        NOT NULL,
  download_count integer     NOT NULL DEFAULT 0 CHECK (download_count >= 0),
  counted_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (version, filename)
);

ALTER TABLE release_download_counts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read release_download_counts"
  ON release_download_counts FOR SELECT USING (true);
CREATE POLICY "Service role full access release_download_counts"
  ON release_download_counts FOR ALL USING (auth.role() = 'service_role');
