-- Phase 7: Enable Row-Level Security (RLS) across all 19 tables in public schema.
-- IMPORTANT: Do NOT use FORCE ROW LEVEL SECURITY. Drizzle connects as the table owner
-- and must bypass RLS for server-side operations, while Supabase REST (anon/authenticated)
-- and client sessions are strictly governed by the policies below.
-- Note: Executed inside Drizzle's own migration transaction (no BEGIN/COMMIT here).

-- 1. Enable RLS on every table (deny-by-default unless a policy grants access)
ALTER TABLE public.users              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscribers        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_cache           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheduled_posts    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.graph_edges        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_drafts   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.draft_versions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collections        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_items   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_views         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_config        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diary_entries      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ideas              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_entries        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reactions          ENABLE ROW LEVEL SECURITY;

-- Server-only tables (no anon/authenticated policies at all):
-- users, subscribers, audit_log, ai_cache, scheduled_posts, graph_edges,
-- goals, workspace_drafts, draft_versions, collections, collection_items,
-- page_views, site_config.

-- 2. Public read-only tables (published / indexed / active content only)
DROP POLICY IF EXISTS content_embeddings_public_read ON public.content_embeddings;
CREATE POLICY content_embeddings_public_read ON public.content_embeddings
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS resources_public_read ON public.resources;
CREATE POLICY resources_public_read ON public.resources
  FOR SELECT TO anon, authenticated
  USING (is_active = true);

-- 3. Public-readable-when-published + owner-full-access tables (keyed by auth.uid())
DROP POLICY IF EXISTS diary_entries_public_read ON public.diary_entries;
CREATE POLICY diary_entries_public_read ON public.diary_entries
  FOR SELECT TO anon, authenticated
  USING (is_public = true AND deleted_at IS NULL);

DROP POLICY IF EXISTS diary_entries_owner_all ON public.diary_entries;
CREATE POLICY diary_entries_owner_all ON public.diary_entries
  FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS ideas_public_read ON public.ideas;
CREATE POLICY ideas_public_read ON public.ideas
  FOR SELECT TO anon, authenticated
  USING (is_public = true);

DROP POLICY IF EXISTS ideas_owner_all ON public.ideas;
CREATE POLICY ideas_owner_all ON public.ideas
  FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS lab_entries_public_read ON public.lab_entries;
CREATE POLICY lab_entries_public_read ON public.lab_entries
  FOR SELECT TO anon, authenticated
  USING (visibility = 'public' AND deleted_at IS NULL);

DROP POLICY IF EXISTS lab_entries_owner_all ON public.lab_entries;
CREATE POLICY lab_entries_owner_all ON public.lab_entries
  FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- 4. Anonymous insert-only table (no SELECT policy so ip_hash cannot be read)
DROP POLICY IF EXISTS reactions_anon_insert ON public.reactions;
CREATE POLICY reactions_anon_insert ON public.reactions
  FOR INSERT TO anon, authenticated
  WITH CHECK (type IN ('like', 'idea', 'fire'));
