-- Baseline Drizzle migration journal for production Supabase DB.
-- Production state: 0000_giant_blink is present; has_0001 = false; 0002-0006 never ran.
-- Hash matches node_modules/drizzle-orm/migrator.js (SHA-256 hex of canonical LF SQL)
-- and created_at matches db/migrations/meta/_journal.json `when`.

BEGIN;

CREATE SCHEMA IF NOT EXISTS drizzle;

CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
  id serial PRIMARY KEY,
  hash text NOT NULL,
  created_at bigint
);

DO $$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM drizzle.__drizzle_migrations;
  IF v_count > 0 THEN
    RAISE EXCEPTION 'drizzle.__drizzle_migrations already contains % row(s); aborting baseline — inspect existing rows before migrating', v_count;
  END IF;
END $$;

INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
VALUES (
  'cd56c31305c0bd02c9e8ac9d88c1f4a5e94728c99365f693097c31830cd8e95a',
  1777544733284
);

COMMIT;
