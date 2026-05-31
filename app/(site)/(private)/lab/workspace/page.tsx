import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/lib/db";
import { workspaceDrafts, users } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { ScriptoriumWorkspaceClient } from "./ScriptoriumWorkspaceClient";

export const dynamic = "force-dynamic";

export default async function ScriptoriumWorkspacePage() {
  const cookieStore = await cookies();
  const supabase = await createClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || !user.email) {
    redirect("/login");
  }

  // 1. Resolve local user.id from our database
  const dbUser = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, user.email))
    .limit(1);

  const userId = dbUser[0]?.id;
  if (!userId) {
    redirect("/login");
  }

  // 2. Fetch all drafts ordered by last saved descending
  let drafts = await db
    .select()
    .from(workspaceDrafts)
    .where(eq(workspaceDrafts.userId, userId))
    .orderBy(desc(workspaceDrafts.lastSavedAt));

  // 3. Fallback: If no drafts exist in DB, insert a default welcome draft
  if (drafts.length === 0) {
    const welcomeJSON = JSON.stringify({
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "Welcome to your Scriptorium" }],
        },
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "This is a quiet, premium, distraction-free space for your long-form articles, projects case studies, and perspectives. Your progress is autosaved locally and synchronized with secure servers every 10 seconds.",
            },
          ],
        },
      ],
    });

    const defaultDraft = await db
      .insert(workspaceDrafts)
      .values({
        userId,
        title: "Welcome to Scriptorium",
        content: welcomeJSON,
        type: "free_write",
        status: "draft",
        lastSavedAt: new Date(),
      })
      .returning();

    drafts = [defaultDraft[0]!];
  }

  return (
    <div className="workspace-view fade-in" style={{ width: "100%", height: "calc(100vh - 64px)", background: "var(--bg)" }}>
      <ScriptoriumWorkspaceClient initialDrafts={drafts} />
    </div>
  );
}
