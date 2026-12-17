-- Emergency rollback script for migration 0008_enable_rls.sql
-- Kept in docs/sql/ (outside db/migrations/) so Drizzle migrator never runs it automatically.
-- Note: For full 0002-0008 database rollback (removing new tables/constraints), restore from
-- the pre-migration encrypted backup (docs/RESTORE.md) rather than relying on this script alone.

BEGIN;

DROP POLICY IF EXISTS content_embeddings_public_read ON public.content_embeddings;
DROP POLICY IF EXISTS resources_public_read ON public.resources;
DROP POLICY IF EXISTS diary_entries_public_read ON public.diary_entries;
DROP POLICY IF EXISTS diary_entries_owner_all ON public.diary_entries;
DROP POLICY IF EXISTS ideas_public_read ON public.ideas;
DROP POLICY IF EXISTS ideas_owner_all ON public.ideas;
DROP POLICY IF EXISTS lab_entries_public_read ON public.lab_entries;
DROP POLICY IF EXISTS lab_entries_owner_all ON public.lab_entries;
DROP POLICY IF EXISTS reactions_anon_insert ON public.reactions;

DROP FUNCTION IF EXISTS public.is_owner();

ALTER TABLE public.users              DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscribers        DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log          DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_cache           DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheduled_posts    DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.graph_edges        DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals              DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_drafts   DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.draft_versions     DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.collections        DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_items   DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_views         DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_config        DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_embeddings DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources          DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.diary_entries      DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.ideas              DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_entries        DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.reactions          DISABLE ROW LEVEL SECURITY;

COMMIT;
