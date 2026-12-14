import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/lib/db";
import { goals, users } from "@/db/schema";
import { eq, desc, asc } from "drizzle-orm";
import { redirect } from "next/navigation";
import GoalsClient from "./GoalsClient";

export const dynamic = "force-dynamic";

export default async function LabGoalsPage() {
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

  // 2. Fetch all goals ordered by isCompleted ascending and createdAt descending
  const userGoals = await db
    .select()
    .from(goals)
    .where(eq(goals.userId, userId))
    .orderBy(asc(goals.isCompleted), desc(goals.createdAt));

  // Clean dates to prevent client hydration warnings
  const serializedGoals = userGoals.map((g) => {
    const linkedType: "articles" | "projects" | "diary" | null =
      g.linkedType === "articles" || g.linkedType === "projects" || g.linkedType === "diary"
        ? g.linkedType
        : null;
    return {
      ...g,
      linkedType,
      targetDate: g.targetDate ? g.targetDate.toISOString() : null,
      createdAt: g.createdAt.toISOString(),
    };
  });

  return (
    <div style={{ width: "100%", background: "var(--bg)", minHeight: "calc(100vh - 64px)" }}>
      <GoalsClient initialGoals={serializedGoals} />
    </div>
  );
}
