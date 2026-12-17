# RLS Access Matrix & Verification Guide

All 19 PostgreSQL tables in `public` have Row-Level Security enabled via [0008_enable_rls.sql](../db/migrations/0008_enable_rls.sql) after identity alignment to `auth.users(id)` in [0007_align_identity_to_auth_uid.sql](../db/migrations/0007_align_identity_to_auth_uid.sql).

`FORCE ROW LEVEL SECURITY` is intentionally **omitted** so server-side Drizzle routes (connecting via `DATABASE_URL` as table owner) and `SUPABASE_SERVICE_ROLE_KEY` scripts bypass RLS as intended, while Supabase REST calls using the public anon key or user sessions are strictly constrained.

## Table Access Matrix

| Table / RPC | Callers & Clients | Operations | Caller Role | RLS Policy |
|---|---|---|---|---|
| `users` | Drizzle (`db/schema.ts`) | N/A directly in runtime routes after auth UID alignment | Server only | RLS enabled, **no** `anon`/`authenticated` policies |
| `subscribers` | Server-only Drizzle | N/A | Server only | RLS enabled, **no** policies |
| `audit_log` | `app/api/ai/feedback/route.ts`, `app/api/publish/route.ts` (Drizzle) | `INSERT` | Server only | RLS enabled, **no** policies |
| `ai_cache` | Server-only Drizzle | N/A | Server only | RLS enabled, **no** policies |
| `scheduled_posts` | `app/api/publish/route.ts`, `lab/calendar/page.tsx`, `api/lab/calendar` (Drizzle) | `SELECT`, `UPDATE` | Cron / Owner server | RLS enabled, **no** policies |
| `graph_edges` | Server-only Drizzle | N/A | Server only | RLS enabled, **no** policies |
| `goals` | `lab/page.tsx`, `lab/goals/page.tsx`, `api/lab/goals/route.ts` (Drizzle) | `SELECT`, `INSERT`, `UPDATE`, `DELETE` | Owner server | RLS enabled, **no** policies |
| `workspace_drafts` | `lab/workspace/page.tsx`, `api/lab/workspace/route.ts`, `versions/route.ts` (Drizzle) | `SELECT`, `INSERT`, `UPDATE`, `DELETE` | Owner server | RLS enabled, **no** policies |
| `draft_versions` | `api/lab/workspace/versions/route.ts` (Drizzle) | `SELECT`, `INSERT`, `DELETE` | Owner server | RLS enabled, **no** policies |
| `collections`, `collection_items` | Server-only Drizzle | Server-only | Owner server | RLS enabled, **no** policies |
| `page_views` | `lab/[section]/page.tsx` (Drizzle), `supabase-keepalive.yml` (`service_role` REST) | `SELECT` | Owner server / Service role | RLS enabled, **no** policies |
| `site_config` | `api/site/config/route.ts`, `lab/page.tsx`, `embeddings/health` (Drizzle); `generate-embeddings.ts` (`service_role`) | `SELECT`, `INSERT`, `UPDATE` | Public GET (API filtered) / Owner PATCH / Service role | RLS enabled, **no** policies |
| `content_embeddings` & `rpc("match_embeddings")` | `api/ai/ask/route.ts`, `api/search/semantic/route.ts` (Supabase anon), `lab/page.tsx` & `health` (Drizzle), `generate-embeddings.ts` (`service_role`) | `SELECT` (anon/auth), `DELETE`/`INSERT` (`service_role`) | Public read | `SELECT` for `anon, authenticated` (`USING (true)`). Only `is_public = true` + published docs are indexed. |
| `resources` | `lib/public-data.ts` (Supabase anon), `lab/page.tsx` (`owner.supabase`) | `SELECT` | Public / Owner | `SELECT` for `anon, authenticated` (`USING (is_active = true)`) |
| `diary_entries` | `lib/public-data.ts` (anon), `lab-diary/actions.ts` (`owner.supabase`), `generate-embeddings.ts` (`service_role`) | `SELECT` (public + owner), `INSERT` (owner) | Public / Owner | `SELECT` where `is_public = true AND deleted_at IS NULL`; `ALL` to `authenticated` where `user_id = (select auth.uid())` |
| `ideas` | `lib/public-data.ts` (anon), `ideas/actions.ts` & `lab/page.tsx` (`owner.supabase`), `generate-embeddings.ts` (`service_role`) | `SELECT` (public + owner), `INSERT` (owner) | Public / Owner | `SELECT` where `is_public = true`; `ALL` to `authenticated` where `user_id = (select auth.uid())` |
| `lab_entries` | `(private)/layout.tsx`, `lab/*`, `lab/actions.ts`, `api/lab/calendar/route.ts` (`owner.supabase`) | `SELECT`, `INSERT`, `UPDATE`, `DELETE` | Owner | `SELECT` where `visibility = 'public' AND deleted_at IS NULL`; `ALL` to `authenticated` where `user_id = (select auth.uid())` |
| `reactions` | `app/(site)/(public)/actions.ts` (Supabase client) | `INSERT` only | Public visitor | `INSERT` for `anon, authenticated` (`WITH CHECK (type IN ('like', 'idea', 'fire'))`); **no** `SELECT` policy (`ip_hash` protected) |

## Manual Verification Script (Run After Applying Migrations to Staging / Prod)

Replace `$SUPABASE_URL` and `$ANON` with your project URL and public anon key, then verify each call returns `[]` or a permission error (`401`/`403`/RLS rejection):

```bash
curl -s "$SUPABASE_URL/rest/v1/subscribers?select=*" -H "apikey: $ANON" -H "Authorization: Bearer $ANON"
curl -s "$SUPABASE_URL/rest/v1/users?select=*"       -H "apikey: $ANON" -H "Authorization: Bearer $ANON"
curl -s "$SUPABASE_URL/rest/v1/diary_entries?select=*&is_public=eq.false" -H "apikey: $ANON" -H "Authorization: Bearer $ANON"
curl -s -X PATCH "$SUPABASE_URL/rest/v1/site_config?key=eq.currently_building" \
  -H "apikey: $ANON" -H "Authorization: Bearer $ANON" \
  -H "Content-Type: application/json" -d '{"value":"pwned"}'
```

Also verify in **Supabase Dashboard → Advisors → Security** that zero "RLS Disabled in Public" warnings remain.
