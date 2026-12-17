# Database-First Release Runbook (`0001`–`0008`)

Production Supabase currently contains only the `0000_giant_blink` tables (`users`, `subscribers`, `audit_log`, `diary_entries`, `ideas`, `page_views`, `reactions`, `resources`), hand-created `lab_entries`, and nullable `ideas.user_id` — with no `drizzle.__drizzle_migrations` journal table (`has_0001 = false`, `has_pgvector = false`, and migrations `0002`–`0006` never applied).

Because Phase 7 code assumes all 19 tables, `auth.users(id)` identity alignment, and Drizzle `reactions` writes exist in PostgreSQL, **apply the database baseline and migrations `0001`–`0008` first, then merge the PR**.

> **Note on missing `0002`–`0006` tables:** Until this release runs against production, publish cron (`/api/publish`), site config (`/api/site/config`), goals, workspace drafts/versions, collections, graph similarity, AI cache, and Supabase-side semantic search (`content_embeddings` / `match_embeddings`) fail on missing relations in production.

---

## 1. Pre-Flight Diagnostics (Stop If Non-Zero Orphans or Project Mismatch)

1. Confirm the Supabase project ref in your Dashboard URL matches the `NEXT_PUBLIC_SUPABASE_URL` / `DATABASE_URL` configured in Vercel Production.
2. Check for orphan `user_id` rows before `0007` adds `ON DELETE RESTRICT` foreign keys to `auth.users(id)`:

```sql
select 'diary_entries' as tbl, count(*) as orphans from public.diary_entries where user_id not in (select id from auth.users)
union all
select 'ideas', count(*) from public.ideas where user_id is not null and user_id not in (select id from auth.users)
union all
select 'lab_entries', count(*) from public.lab_entries where user_id not in (select id from auth.users)
union all
select 'audit_log', count(*) from public.audit_log where user_id is not null and user_id not in (select id from auth.users);
```

If any count is `> 0`, inspect and reassign those `user_id` values before migrating (since `0007` will refuse to add the FKs while orphans exist).

---

## 2. Backup First & Test Restore

1. Trigger **Weekly Database Backup** (`.github/workflows/db-backup.yml`) manually in GitHub Actions.
2. Confirm the encrypted `backup.dump.gpg` artifact is produced cleanly.
3. Run a test restore into a scratch database following [docs/RESTORE.md](./RESTORE.md).

---

## 3. Rehearse on a Disposable Scratch Database First

Create a disposable Supabase branch, fresh free Supabase project, or local `supabase start` instance:

1. Recreate production's current state (`0000_giant_blink.sql` + hand-made `lab_entries` + nullable `ideas.user_id` + both owner `auth.users` rows).
2. Run [docs/sql/baseline_journal.sql](./sql/baseline_journal.sql).
3. Run `npx drizzle-kit migrate` (using Session pooler / port `5432`) and verify `npx drizzle-kit check` passes and all 19 tables + `public.is_owner()` + `public.match_embeddings` exist.
4. Run the anon-key curl checks in [docs/RLS_ACCESS_MATRIX.md](./RLS_ACCESS_MATRIX.md).
5. Run `npm run build && npm start` locally (or point the PR's Vercel preview) at the scratch DB and smoke-test:
   - `/login`, `/lab` (goals, workspace, calendar, collections), `/ideas`, `/lab-diary`
   - Reactions, `/api/ai/ask`, `/api/search/semantic`, `/api/site/config`, and `POST /api/publish` with `Authorization: Bearer <CRON_SECRET>`.

---

## 4. Baseline Journal & Migrate Production (Session Pooler Port `5432`)

1. Run [docs/sql/baseline_journal.sql](./sql/baseline_journal.sql) once in the **Supabase SQL Editor** (or `psql`). It creates `drizzle.__drizzle_migrations` and inserts only `0000_giant_blink` (`has_0001 = false`, so `0001` runs cleanly too). If the table already has rows, it aborts intentionally (`RAISE EXCEPTION`).
2. Set `DATABASE_URL` to Supabase's **Session pooler** connection string (**port `5432`**, not transaction mode `6543` and not IPv6-only `db.*`) and run:

```bash
npx drizzle-kit migrate
```

Drizzle executes `0001` → `0008` in a single transaction and records `0001`–`0008` in `drizzle.__drizzle_migrations`.

---

## 5. Verify Production RLS & Advisors

Immediately after `npx drizzle-kit migrate`:

1. Run every anon-key `curl` check listed in [docs/RLS_ACCESS_MATRIX.md](./RLS_ACCESS_MATRIX.md) (`subscribers`, `users`, `reactions`, private `diary_entries`, `PATCH site_config`) and confirm every call returns `[]` or an authorization/RLS denial.
2. Open **Supabase Dashboard → Advisors → Security** and confirm zero "RLS Disabled in Public" or mutable-`search_path` function warnings remain.

---

## 6. Merge PR & Smoke-Test Production

1. Confirm Vercel Production & Preview env vars are set (`OWNER_EMAIL` containing both kept owner emails comma-separated, `CRON_SECRET`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `IP_HASH_SALT`).
2. Merge the `security/phase7-8` PR into `main`.
3. Re-run the full smoke test list from Step 3 against production.

---

## 7. Rollback Procedure

- **Full database rollback (`0002`–`0008`):** Because `0002`–`0006` create new tables (`content_embeddings`, `scheduled_posts`, `ai_cache`, `graph_edges`, `site_config`, `goals`, `workspace_drafts`, `draft_versions`, `collections`, `collection_items`), `docs/sql/0008_rollback.sql` alone is **not** enough to restore the prior schema. To roll back the database completely, restore from the Step 2 encrypted backup via [docs/RESTORE.md](./RESTORE.md), then open a revert PR for the merge commit on `main`.
- **RLS-only emergency mitigation:** If only an RLS policy blocks an operation while keeping the `0002`–`0008` schema, execute [docs/sql/0008_rollback.sql](./sql/0008_rollback.sql) in the SQL Editor, diagnose, and follow up with a forward migration PR.
