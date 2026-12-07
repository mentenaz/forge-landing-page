-- Releases now have a channel:
--   'edge'   — every dev-vN build, published for each tag.
--   'stable' — a promoted v<major>.<minor>.<patch>.<build> release.
--
-- Only stable rows take is_latest once a stable release exists, so the homepage
-- and the in-app update check follow the stable line rather than every build.
ALTER TABLE releases
  ADD COLUMN channel TEXT NOT NULL DEFAULT 'edge'
  CHECK (channel IN ('stable', 'edge'));

-- Everything recorded so far is an edge build. The legacy Tauri app is a
-- different product and keeps the default too.
UPDATE releases SET channel = 'edge' WHERE product = 'forge-super';

CREATE INDEX idx_releases_product_channel ON releases(product, channel);

-- The homepage reads the latest release with a single-row query, so at most one
-- row per product may carry is_latest. Clear any extra flag (keeping the newest)
-- before the unique index makes it impossible to have two.
WITH keep AS (
  SELECT DISTINCT ON (product) id
  FROM releases
  WHERE is_latest
  ORDER BY product, release_date DESC, created_at DESC
)
UPDATE releases r SET is_latest = false
WHERE r.is_latest AND r.id NOT IN (SELECT id FROM keep);

CREATE UNIQUE INDEX idx_releases_one_latest_per_product
  ON releases(product) WHERE is_latest;
