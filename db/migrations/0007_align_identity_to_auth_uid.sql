-- Phase 7: Align all table identities to auth.users(id)
-- Note: Executed inside Drizzle's own migration transaction (no BEGIN/COMMIT here).
-- If running manually in Supabase SQL Editor, wrap the file in BEGIN; ... COMMIT;.

-- 1. Drop legacy FKs referencing public.users(id) FIRST so ID remapping never violates FKs
ALTER TABLE public.audit_log DROP CONSTRAINT IF EXISTS audit_log_user_id_users_id_fk;
ALTER TABLE public.diary_entries DROP CONSTRAINT IF EXISTS diary_entries_user_id_users_id_fk;
ALTER TABLE public.goals DROP CONSTRAINT IF EXISTS goals_user_id_users_id_fk;
ALTER TABLE public.workspace_drafts DROP CONSTRAINT IF EXISTS workspace_drafts_user_id_users_id_fk;
ALTER TABLE public.ideas DROP CONSTRAINT IF EXISTS ideas_user_id_users_id_fk;
ALTER TABLE public.lab_entries DROP CONSTRAINT IF EXISTS lab_entries_user_id_users_id_fk;
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_id_users_id_fk;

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

-- 4. Ensure ideas.user_id exists before remapping/backfill
ALTER TABLE public.ideas ADD COLUMN IF NOT EXISTS user_id uuid;

-- 5. Remap legacy public.users rows (incl. child rows), backfill NULLs, and fail on unknown/orphan users
DO $$
DECLARE
  v_primary_owner_id uuid := '7f9e9062-8577-4d1f-8766-e929b8dc59d0';
  v_owner_check uuid;
  v_auth record;
  v_legacy record;
  v_orphan_users integer;
BEGIN
  SELECT id INTO v_owner_check
  FROM auth.users
  WHERE id = v_primary_owner_id;

  IF v_owner_check IS NULL THEN
    RAISE EXCEPTION 'Owner auth user % not found; aborting migration', v_primary_owner_id;
  END IF;

  -- For each explicitly allowlisted owner auth user, remap any random-UUID public.users row
  -- created previously by resolveOwnerDbUserId(email -> users.id) and update child user_id refs.
  FOR v_auth IN
    SELECT id, email, raw_user_meta_data, created_at
    FROM auth.users
    WHERE id IN (
      '7f9e9062-8577-4d1f-8766-e929b8dc59d0',
      '29c5bd89-c6e0-4343-b67c-dddc9f717d1d'
    )
    AND email IS NOT NULL
  LOOP
    FOR v_legacy IN
      SELECT id
      FROM public.users
      WHERE lower(email) = lower(v_auth.email)
        AND id <> v_auth.id
    LOOP
      UPDATE public.diary_entries SET user_id = v_auth.id WHERE user_id = v_legacy.id;
      UPDATE public.ideas SET user_id = v_auth.id WHERE user_id = v_legacy.id;
      UPDATE public.lab_entries SET user_id = v_auth.id WHERE user_id = v_legacy.id;
      UPDATE public.goals SET user_id = v_auth.id WHERE user_id = v_legacy.id;
      UPDATE public.workspace_drafts SET user_id = v_auth.id WHERE user_id = v_legacy.id;
      UPDATE public.audit_log SET user_id = v_auth.id WHERE user_id = v_legacy.id;

      IF EXISTS (SELECT 1 FROM public.users WHERE id = v_auth.id) THEN
        DELETE FROM public.users WHERE id = v_legacy.id;
      ELSE
        UPDATE public.users
        SET id = v_auth.id, email = lower(v_auth.email)
        WHERE id = v_legacy.id;
      END IF;
    END LOOP;

    -- Update existing public.users row sharing v_auth.id (e.g. legacy admin@sumitkolgire.com email)
    UPDATE public.users
    SET email = lower(v_auth.email)
    WHERE id = v_auth.id
      AND lower(email) <> lower(v_auth.email);

    -- Insert missing profile row for this allowlisted owner auth user
    INSERT INTO public.users (id, email, role, name, created_at)
    SELECT
      v_auth.id,
      lower(v_auth.email),
      'OWNER',
      COALESCE(v_auth.raw_user_meta_data->>'full_name', 'Sumit Kolgire'),
      COALESCE(v_auth.created_at, now())
    WHERE NOT EXISTS (SELECT 1 FROM public.users u WHERE u.id = v_auth.id);
  END LOOP;

  -- Abort if any public.users row still lacks a matching auth.users row
  SELECT count(*) INTO v_orphan_users
  FROM public.users u
  WHERE NOT EXISTS (SELECT 1 FROM auth.users a WHERE a.id = u.id);

  IF v_orphan_users > 0 THEN
    RAISE EXCEPTION 'Found % public.users row(s) whose id is not in auth.users; aborting migration', v_orphan_users;
  END IF;

  -- Backfill nullable ideas/goals user_id to verified primary owner UUID
  UPDATE public.ideas SET user_id = v_primary_owner_id WHERE user_id IS NULL;
  UPDATE public.goals SET user_id = v_primary_owner_id WHERE user_id IS NULL;

  ALTER TABLE public.ideas ALTER COLUMN user_id SET NOT NULL;
END $$;

CREATE INDEX IF NOT EXISTS ideas_user_id_idx ON public.ideas USING btree (user_id);

-- 6. Re-point all user_id FKs (and public.users.id) directly to auth.users(id) with ON DELETE RESTRICT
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
