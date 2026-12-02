-- Release emails to newsletter subscribers.
--
-- 1. Every subscriber gets a private token for a one-click unsubscribe link (the newsletter had
--    no way to unsubscribe at all). Existing rows get a token when the column is added.
-- 2. newsletter_release_sends records which release has been emailed, so a release is sent once
--    even though the release sync runs several times per release (e.g. when the macOS image is
--    attached an hour later). The primary key on version is the guard.
ALTER TABLE newsletter_subscribers
  ADD COLUMN IF NOT EXISTS unsubscribe_token uuid NOT NULL DEFAULT gen_random_uuid();

CREATE UNIQUE INDEX IF NOT EXISTS idx_newsletter_subscribers_unsubscribe_token
  ON newsletter_subscribers(unsubscribe_token);

CREATE TABLE IF NOT EXISTS newsletter_release_sends (
  version     text        PRIMARY KEY,            -- release tag, e.g. dev-v69
  subject     text        NOT NULL,
  recipients  integer     NOT NULL DEFAULT 0,
  sent        integer     NOT NULL DEFAULT 0,
  failed      integer     NOT NULL DEFAULT 0,
  started_at  timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);

ALTER TABLE newsletter_release_sends ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role full access release sends"
  ON newsletter_release_sends FOR ALL USING (auth.role() = 'service_role');
