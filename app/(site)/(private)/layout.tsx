import { redirect } from "next/navigation";
import { checkOwner } from "@/lib/auth";
import { LabNav } from "@/components/lab/LabNav";
import { LabTopBar } from "@/components/lab/LabTopBar";
import { calculateStreak, computeHeatmap } from "./utils";
import "@/app/lab.css";

import { LabShellClient } from "@/components/lab/LabShellClient";

export const dynamic = "force-dynamic";

export default async function PrivateLayout({ children }: { children: React.ReactNode }) {
  const owner = await checkOwner();

  // Layer 2 guard — redirect if unauthenticated or not an OWNER
  if (!owner.ok) {
    redirect(owner.status === 401 ? "/login" : "/");
  }

  const { user, supabase } = owner;
  const initials = user.email?.slice(0, 2).toUpperCase() ?? "SK";

  let streak = 0;
  let heatmapLevels: number[] = Array(20).fill(0);

  try {
    const { data } = await supabase
      .from("lab_entries")
      .select("created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (data) {
      const dates = data.map((d) => d.created_at);
      streak = calculateStreak(dates);
      heatmapLevels = computeHeatmap(dates);
    }
  } catch (err) {
    console.warn("[PrivateLayout] Failed to load activity heatmap:", err);
  }

  return (
    <LabShellClient>
      <LabTopBar userInitial={initials} streak={streak} />
      <LabNav userEmail={user.email ?? ""} streak={streak} heatmapLevels={heatmapLevels} />
      {children}
    </LabShellClient>
  );
}
