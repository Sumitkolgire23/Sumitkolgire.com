-- Phase 7: Align all table identities to auth.users(id)
-- Note: Executed inside Drizzle's own migration transaction (no BEGIN/COMMIT here).
-- If running manually in Supabase SQL Editor, wrap the file in BEGIN; ... COMMIT;.

-- 1. Sync public.users profile rows ONLY for explicitly allowlisted owner auth UUIDs
UPDATE public.users u
SET email = lower(a.email)
FROM auth.users a
WHERE u.id = a.id
  AND a.id IN (
    '7f9e9062-8577-4d1f-8766-e929b8dc59d0',
    '29c5bd89-c6e0-4343-b67c-dddc9f717d1d'
  )
  AND a.email IS NOT NULL
  AND lower(u.email) <> lower(a.email);

INSERT INTO public.users (id, email, role, name, created_at)
SELECT
  a.id,
  lower(a.email),
  'OWNER',
  COALESCE(a.raw_user_meta_data->>'full_name', 'Sumit Kolgire'),
  COALESCE(a.created_at, now())
FROM auth.users a
WHERE a.id IN (
    '7f9e9062-8577-4d1f-8766-e929b8dc59d0',
    '29c5bd89-c6e0-4343-b67c-dddc9f717d1d'
  )
  AND a.email IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.users u WHERE u.id = a.id)
  AND NOT EXISTS (SELECT 1 FROM public.users u WHERE lower(u.email) = lower(a.email));

-- 2. public.users.id is derived from auth.users(id), not random UUID generation
ALTER TABLE public.users ALTER COLUMN id DROP DEFAULT;

-- 3. Ensure lab_entries exists cleanly with all expected columns & indexes
CREATE TABLE IF NOT EXISTS public.lab_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  type text NOT NULL,
  title text,
  content jsonb,
  tags text[],
  visibility text DEFAULT 'private' NOT NULL,
  pinned boolean DEFAULT false,
  word_count integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  deleted_at timestamp with time zone
);

CREATE INDEX IF NOT EXISTS lab_entries_user_id_idx ON public.lab_entries USING btree (user_id);
CREATE INDEX IF NOT EXISTS lab_entries_type_idx ON public.lab_entries USING btree (type);
CREATE INDEX IF NOT EXISTS lab_entries_visibility_idx ON public.lab_entries USING btree (visibility);

-- 4. Ensure ideas.user_id exists, backfill NULLs ONLY to verified primary owner UUID, and enforce NOT NULL
ALTER TABLE public.ideas ADD COLUMN IF NOT EXISTS user_id uuid;

DO $$
DECLARE
  v_owner_id uuid;
BEGIN
  SELECT id INTO v_owner_id
  FROM auth.users
  WHERE id = '7f9e9062-8577-4d1f-8766-e929b8dc59d0';

  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION 'Owner auth user % not found; aborting migration', '7f9e9062-8577-4d1f-8766-e929b8dc59d0';
  END IF;

  UPDATE public.ideas SET user_id = v_owner_id WHERE user_id IS NULL;
  UPDATE public.goals SET user_id = v_owner_id WHERE user_id IS NULL;

  ALTER TABLE public.ideas ALTER COLUMN user_id SET NOT NULL;
END $$;

CREATE INDEX IF NOT EXISTS ideas_user_id_idx ON public.ideas USING btree (user_id);

-- 5. Re-point all user_id FKs (and public.users.id) directly to auth.users(id) with ON DELETE RESTRICT
ALTER TABLE public.audit_log DROP CONSTRAINT IF EXISTS audit_log_user_id_users_id_fk;
ALTER TABLE public.diary_entries DROP CONSTRAINT IF EXISTS diary_entries_user_id_users_id_fk;
ALTER TABLE public.goals DROP CONSTRAINT IF EXISTS goals_user_id_users_id_fk;
ALTER TABLE public.workspace_drafts DROP CONSTRAINT IF EXISTS workspace_drafts_user_id_users_id_fk;
ALTER TABLE public.ideas DROP CONSTRAINT IF EXISTS ideas_user_id_users_id_fk;
ALTER TABLE public.lab_entries DROP CONSTRAINT IF EXISTS lab_entries_user_id_users_id_fk;
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_id_users_id_fk;

ALTER TABLE public.users
  ADD CONSTRAINT users_id_users_id_fk
  FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE public.audit_log
  ADD CONSTRAINT audit_log_user_id_users_id_fk
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE public.diary_entries
  ADD CONSTRAINT diary_entries_user_id_users_id_fk
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE public.ideas
  ADD CONSTRAINT ideas_user_id_users_id_fk
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE public.lab_entries
  ADD CONSTRAINT lab_entries_user_id_users_id_fk
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE public.goals
  ADD CONSTRAINT goals_user_id_users_id_fk
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE public.workspace_drafts
  ADD CONSTRAINT workspace_drafts_user_id_users_id_fk
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE RESTRICT ON UPDATE NO ACTION;
