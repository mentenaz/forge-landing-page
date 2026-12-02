-- Removes the hourly newsletter job. When newsletter_config.next_send_at was due it emailed every
-- subscriber a placeholder ("Stay tuned for exciting updates"). Newsletters are now sent from the
-- admin page, and releases are announced by the release sync.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'check-newsletter-schedule') THEN
    PERFORM cron.unschedule('check-newsletter-schedule');
  END IF;
EXCEPTION
  -- pg_cron was never enabled, so there is no job to remove.
  WHEN undefined_table OR invalid_schema_name THEN NULL;
END;
$$;

DROP FUNCTION IF EXISTS check_newsletter_schedule();
