import { db } from "@/lib/db";
import { goals } from "@/db/schema";
import { eq, desc, asc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { checkOwner, resolveOwnerDbUserId } from "@/lib/auth";
import GoalsClient from "./GoalsClient";

export const dynamic = "force-dynamic";

export default async function LabGoalsPage() {
  const owner = await checkOwner();
  if (!owner.ok) {
    redirect(owner.status === 401 ? "/login" : "/");
  }

  // 1. Resolve local user.id from our database
  const userId = await resolveOwnerDbUserId(owner.user);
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
