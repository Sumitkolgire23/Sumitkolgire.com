# Phase 7 Database-First Release Runbook

Phase 7 code (`auth.users.id` identity alignment, deletion of `resolveOwnerDbUserId()`, Drizzle schema sync) assumes migrations `0007_align_identity_to_auth_uid` and `0008_enable_rls` have already been applied to PostgreSQL. Because the migrations are backward-compatible with current `main` (which still looks up owners by email after `sync` updates `public.users.email`), **apply the database changes first, then merge this PR**.

---

## 1. Check the Drizzle Migration Journal

Run this read-only query in the Supabase SQL Editor:

```sql
select id, hash, created_at from drizzle.__drizzle_migrations order by created_at;
```

- **If it lists all 7 entries for `0000`–`0006`:** apply `0007` and `0008` via `npx drizzle-kit migrate` (using the direct / Session pooler connection string, port `5432`) so `drizzle.__drizzle_migrations` records both `0007` and `0008`.
- **If `drizzle.__drizzle_migrations` is missing or incomplete** (for example, the database was initialized with `drizzle-kit push`): **STOP.** Do **not** run `npx drizzle-kit migrate`, because it would attempt to re-run `0000`. Instead, baseline `drizzle.__drizzle_migrations` for `0000`–`0006` first (matching each file's SHA-256 hash), confirm `0000`–`0006` are recorded, and only then run `npx drizzle-kit migrate`.

---

## 2. Backup First & Test Restore

1. Trigger **Weekly Database Backup** (`.github/workflows/db-backup.yml`) manually in GitHub Actions.
2. Confirm the encrypted `backup.dump.gpg` artifact is uploaded cleanly.
3. Run a test restore into a scratch database following [docs/RESTORE.md](./RESTORE.md).

---

## 3. Staging / Preview Verification

- **If using a Supabase branch or staging database:** apply `0007` → `0008` there, point this PR's Vercel Preview deployment at the staging database/keys, and smoke-test:
  - `/login`
  - `/lab`, `/lab/goals`, `/lab/workspace`, `/lab/calendar`, `/ideas`, `/lab-diary`
  - Public reactions, Nirvana chatbot (`/api/ai/ask`), semantic search (`/api/search/semantic`), public ideas and diary pages
- **If applying directly to production (no staging branch):** schedule a quiet window and keep [docs/sql/0008_rollback.sql](./sql/0008_rollback.sql) open and ready before running `0007` → `0008`.

---

## 4. Apply to Production & Verify RLS

After running `npx drizzle-kit migrate` against production (or applying `0007` then `0008` in explicit `BEGIN; ... COMMIT;` blocks if manually executed):

1. Run the anon-key verification checks from [docs/RLS_ACCESS_MATRIX.md](./RLS_ACCESS_MATRIX.md):

```bash
curl -s "$SUPABASE_URL/rest/v1/subscribers?select=*" -H "apikey: $ANON" -H "Authorization: Bearer $ANON"
curl -s "$SUPABASE_URL/rest/v1/users?select=*"       -H "apikey: $ANON" -H "Authorization: Bearer $ANON"
curl -s "$SUPABASE_URL/rest/v1/diary_entries?select=*&is_public=eq.false" -H "apikey: $ANON" -H "Authorization: Bearer $ANON"
curl -s -X PATCH "$SUPABASE_URL/rest/v1/site_config?key=eq.currently_building" \
  -H "apikey: $ANON" -H "Authorization: Bearer $ANON" \
  -H "Content-Type: application/json" -d '{"value":"pwned"}'
```

Each call must return `[]` or an authorization/RLS denial.

2. Open **Supabase Dashboard → Advisors → Security** and verify zero `RLS Disabled in Public` warnings remain.

---

## 5. Merge the PR & Smoke-Test Production

Once database checks pass and CI is green on `security/phase7-8`:

1. Ensure required production env vars are set in Vercel (`OWNER_EMAIL` listing both owner emails comma-separated, `CRON_SECRET`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `IP_HASH_SALT`).
2. Merge the PR into `main`.
3. Re-run the functional smoke test in step 3 against production.

---

## 6. Emergency Rollback

If any RLS issue disrupts production:

1. Immediately execute [docs/sql/0008_rollback.sql](./sql/0008_rollback.sql) in the Supabase SQL Editor to drop RLS policies and disable RLS while diagnosing.
2. Open a new revert PR against `main` (never force-push `main`).
