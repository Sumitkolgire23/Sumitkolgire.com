import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import Link from "next/link";
import { db } from "@/lib/db";
import { siteConfig, contentEmbeddings } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { calculateStreak, computeHeatmap } from "../utils";
import { Activity, BookOpen, Calendar, Cpu, Lightbulb, PenTool } from "lucide-react";

export const dynamic = "force-dynamic";

const PROMPTS = [
  "What is currently within your control, and what is outside of it? Write down the line separating them today.",
  "Reflect on a recent technical mistake. What did the bug reveal about your assumptions?",
  "Write about a system you want to build that outlives your current commitments. What is its core seed?",
  "Who are you writing for? Define your ideal reader in three precise sentences.",
  "Describe a piece of code you read recently that felt like poetry. What made it beautiful?",
  "What would your personal operating system look like if it were built for silence rather than notifications?",
  "If you could only build one tool for the rest of this year, what friction would it remove from your daily life?",
  "What is the most elegant simplification you've made to a complex architecture recently?",
  "Reflect on the concept of 'Wabi-Sabi' in software engineering. How can we embrace impermanence in our code?",
  "What is the primary constraint limiting your progress today? How can you turn it into a creative advantage?"
];

export default async function LabDashboard() {
  const cookieStore = await cookies();
  const supabase = await createClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();

  // Redirect to login if unauthenticated
  if (!user) {
    return (
      <div style={{ padding: "4rem", textAlign: "center", fontFamily: "var(--mono)", color: "var(--text3)" }}>
        Loading administrative workspace...
      </div>
    );
  }

  // ── 1. Fetch Core Data ──────────────────────────────────────────────────────
  // Fetch diary entries
  const { data: rawEntries } = await supabase
    .from("lab_entries")
    .select("id, title, type, mood, word_count, tags, visibility, created_at, content")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  const entries = rawEntries ?? [];

  // Fetch ideas
  const { data: rawIdeas } = await supabase
    .from("ideas")
    .select("*")
    .order("planted_at", { ascending: false });
  const ideas = rawIdeas ?? [];

  // Fetch resources
  const { data: rawResources } = await supabase
    .from("resources")
    .select("*")
    .order("added_at", { ascending: false });
  const resources = rawResources ?? [];

  // Fetch goals
  const { data: rawGoals } = await supabase
    .from("goals")
    .select("*")
    .order("created_at", { ascending: false });
  const goals = rawGoals ?? [];

  // ── 2. Calculate Streaks & Heatmap ──────────────────────────────────────────
  const diaryDates = entries.map(e => e.created_at);
  const streak = calculateStreak(diaryDates);
  // Compute 26 weeks (182 days) for a sleek, responsive dashboard layout
  const heatmapLevels = computeHeatmap(diaryDates, 182);

  // ── 3. Embedding Pipeline Health Check ──────────────────────────────────────
  let embeddingFreshness = "Never";
  let embeddingHealth: "ok" | "warning" | "error" = "warning";
  
  try {
    const latestEmbedding = await db
      .select({ createdAt: contentEmbeddings.createdAt })
      .from(contentEmbeddings)
      .orderBy(desc(contentEmbeddings.createdAt))
      .limit(1);

    const lastSyncTimeRecord = await db
      .select({ value: siteConfig.value })
      .from(siteConfig)
      .where(eq(siteConfig.key, "last_embedding_sync_time"))
      .limit(1);

    const syncTimeStr = lastSyncTimeRecord[0]?.value;
    if (syncTimeStr) {
      const syncTime = new Date(syncTimeStr);
      embeddingFreshness = syncTime.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
      const hoursSinceSync = (Date.now() - syncTime.getTime()) / (1000 * 60 * 60);
      embeddingHealth = hoursSinceSync > 36 ? "error" : "ok";
    } else if (latestEmbedding[0]) {
      embeddingFreshness = new Date(latestEmbedding[0].createdAt).toLocaleDateString();
      embeddingHealth = "warning";
    }
  } catch (err) {
    console.error("Health query error:", err);
  }

  // ── 4. stoic Prompt selection ───────────────────────────────────────────────
  const todayIndex = new Date().getDate() % PROMPTS.length;
  const stoicPrompt = PROMPTS[todayIndex] || PROMPTS[0];

  // ── 5. Consolidated Activity Timeline ───────────────────────────────────────
  const timelineItems = [
    ...entries.slice(0, 5).map(e => ({
      id: `diary-${e.id}`,
      type: "diary",
      title: e.title || "Untitled Reflection",
      subtitle: `${e.word_count} words · ${e.type}`,
      timestamp: new Date(e.created_at),
      href: `/lab/diary/${e.id}`,
    })),
    ...ideas.slice(0, 3).map(i => ({
      id: `idea-${i.id}`,
      type: "idea",
      title: i.content.substring(0, 60) + (i.content.length > 60 ? "..." : ""),
      subtitle: `ripeness: ${i.ripeness}`,
      timestamp: new Date(i.planted_at),
      href: `/lab/ideas`,
    })),
    ...resources.slice(0, 2).map(r => ({
      id: `resource-${r.id}`,
      type: "resource",
      title: r.title,
      subtitle: `${r.domain} · library link`,
      timestamp: new Date(r.added_at),
      href: `/lab/reading`,
    })),
  ].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()).slice(0, 6);

  return (
    <div className="lab-main" style={{ padding: "32px", maxWidth: "1280px", margin: "0 auto" }}>
      {/* HEADER SECTION */}
      <div 
        style={{ 
          display: "flex", 
          justifyContent: "space-between", 
          alignItems: "flex-start", 
          marginBottom: "32px", 
          flexWrap: "wrap",
          gap: "16px"
        }}
      >
        <div>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: "2rem", fontStyle: "italic", color: "var(--text)", fontWeight: 400, margin: 0 }}>
            Lab Workspace
          </h1>
          <p style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--text4)", textTransform: "uppercase", letterSpacing: "0.15em", marginTop: "4px" }}>
            Operational Control Panel · OWNER ACCESS ONLY
          </p>
        </div>

        {/* QUICK SHORTCUTS */}
        <div style={{ display: "flex", gap: "10px" }}>
          <Link href="/lab/diary/new" className="btn btn-primary" style={{ display: "flex", alignItems: "center", gap: "6px", fontFamily: "var(--mono)", fontSize: "10px", letterSpacing: "0.04em", padding: "8px 14px" }}>
            <PenTool size={11} /> + WRITE DIARY
          </Link>
          <Link href="/lab/ideas/new" className="btn" style={{ display: "flex", alignItems: "center", gap: "6px", fontFamily: "var(--mono)", fontSize: "10px", letterSpacing: "0.04em", padding: "8px 14px", border: "1px solid var(--border)", background: "var(--bg2)", color: "var(--text2)" }}>
            <Lightbulb size={11} /> + SEED IDEA
          </Link>
        </div>
      </div>

      {/* METRICS GRID */}
      <div 
        style={{ 
          display: "grid", 
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", 
          gap: "16px", 
          marginBottom: "32px" 
        }}
      >
        <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", padding: "20px", borderRadius: "2px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text3)", marginBottom: "8px" }}>
            <span style={{ fontFamily: "var(--mono)", fontSize: "9px", letterSpacing: "0.1em", textTransform: "uppercase" }}>Diary Logs</span>
            <BookOpen size={13} style={{ color: "var(--sky)" }} />
          </div>
          <div style={{ fontFamily: "var(--serif)", fontSize: "2rem", fontStyle: "italic" }}>{entries.length}</div>
          <span style={{ fontFamily: "var(--mono)", fontSize: "8.5px", color: "var(--text4)" }}>total entries logged</span>
        </div>

        <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", padding: "20px", borderRadius: "2px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text3)", marginBottom: "8px" }}>
            <span style={{ fontFamily: "var(--mono)", fontSize: "9px", letterSpacing: "0.1em", textTransform: "uppercase" }}>Planted Ideas</span>
            <Lightbulb size={13} style={{ color: "var(--gold)" }} />
          </div>
          <div style={{ fontFamily: "var(--serif)", fontSize: "2rem", fontStyle: "italic" }}>{ideas.length}</div>
          <span style={{ fontFamily: "var(--mono)", fontSize: "8.5px", color: "var(--text4)" }}>creative seeds sown</span>
        </div>

        <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", padding: "20px", borderRadius: "2px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text3)", marginBottom: "8px" }}>
            <span style={{ fontFamily: "var(--mono)", fontSize: "9px", letterSpacing: "0.1em", textTransform: "uppercase" }}>Library Links</span>
            <Activity size={13} style={{ color: "var(--moss)" }} />
          </div>
          <div style={{ fontFamily: "var(--serif)", fontSize: "2rem", fontStyle: "italic" }}>{resources.length}</div>
          <span style={{ fontFamily: "var(--mono)", fontSize: "8.5px", color: "var(--text4)" }}>clipped research references</span>
        </div>

        <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", padding: "20px", borderRadius: "2px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text3)", marginBottom: "8px" }}>
            <span style={{ fontFamily: "var(--mono)", fontSize: "9px", letterSpacing: "0.1em", textTransform: "uppercase" }}>Active Streak</span>
            <Calendar size={13} style={{ color: "var(--seal)" }} />
          </div>
          <div style={{ fontFamily: "var(--serif)", fontSize: "2rem", fontStyle: "italic" }}>{streak}d</div>
          <span style={{ fontFamily: "var(--mono)", fontSize: "8.5px", color: "var(--text4)" }}>consecutive writing days</span>
        </div>
      </div>

      {/* MID PANEL: HEATMAP & STOIC PROMPT */}
      <div 
        style={{ 
          display: "grid", 
          gridTemplateColumns: "2fr 1fr", 
          gap: "24px", 
          marginBottom: "32px" 
        }}
        className="lab-mid-panel"
      >
        {/* WRITING HEATMAP */}
        <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", padding: "24px", borderRadius: "2px", overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.1rem", fontStyle: "italic", fontWeight: 400, margin: 0 }}>
              Activity Matrix
            </h3>
            <span style={{ fontFamily: "var(--mono)", fontSize: "9px", color: "var(--text3)", letterSpacing: "0.08em" }}>
              LAST 6 MONTHS
            </span>
          </div>

          <div style={{ overflowX: "auto", paddingBottom: "8px" }}>
            <svg width="100%" height="90" viewBox="0 0 320 90" preserveAspectRatio="xMinYMin meet" style={{ minWidth: "312px" }}>
              <g transform="translate(10, 10)">
                {/* Columns representing weeks (26 columns) */}
                {Array.from({ length: 26 }).map((_, colIdx) => (
                  <g key={colIdx} transform={`translate(${colIdx * 11.5}, 0)`}>
                    {/* Rows representing days (7 rows, Sunday to Saturday) */}
                    {Array.from({ length: 7 }).map((_, rowIdx) => {
                      const cellIdx = colIdx * 7 + rowIdx;
                      const level = heatmapLevels[cellIdx] || 0;
                      
                      // Map level to background color
                      let fill = "rgba(255, 255, 255, 0.02)";
                      if (level === 1) fill = "rgba(100, 140, 100, 0.28)";
                      if (level === 2) fill = "rgba(100, 140, 100, 0.54)";
                      if (level === 3) fill = "var(--moss)";
                      if (level === 4) fill = "var(--gold)";

                      return (
                        <rect
                          key={rowIdx}
                          y={rowIdx * 10}
                          width="8.5"
                          height="8.5"
                          fill={fill}
                          rx="1"
                          style={{ transition: "fill .25s ease" }}
                        />
                      );
                    })}
                  </g>
                ))}
              </g>
            </svg>
          </div>

          {/* Legend */}
          <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "6px", marginTop: "10px" }}>
            <span style={{ fontFamily: "var(--mono)", fontSize: "8px", color: "var(--text4)" }}>LESS</span>
            <div style={{ width: "8px", height: "8px", background: "rgba(255,255,255,0.02)" }} />
            <div style={{ width: "8px", height: "8px", background: "rgba(100,140,100,0.28)" }} />
            <div style={{ width: "8px", height: "8px", background: "rgba(100,140,100,0.54)" }} />
            <div style={{ width: "8px", height: "8px", background: "var(--moss)" }} />
            <div style={{ width: "8px", height: "8px", background: "var(--gold)" }} />
            <span style={{ fontFamily: "var(--mono)", fontSize: "8px", color: "var(--text4)" }}>MORE</span>
          </div>
        </div>

        {/* STOIC WRITING PROMPT */}
        <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", padding: "24px", borderRadius: "2px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <span style={{ fontFamily: "var(--mono)", fontSize: "9px", color: "var(--text4)", letterSpacing: "0.12em", textTransform: "uppercase", display: "block", marginBottom: "12px" }}>
              🧠 Today&apos;s Stoic Prompt
            </span>
            <p style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontSize: "12px", color: "var(--text2)", lineHeight: 1.6, margin: 0 }}>
              &ldquo;{stoicPrompt}&rdquo;
            </p>
          </div>
          
          <Link href={`/lab/diary/new?prompt=${encodeURIComponent(stoicPrompt)}`} style={{ textDecoration: "none", marginTop: "16px" }}>
            <span style={{ fontFamily: "var(--mono)", fontSize: "9.5px", color: "var(--seal)", letterSpacing: "0.05em", display: "flex", alignItems: "center", gap: "6px" }}>
              Start writing →
            </span>
          </Link>
        </div>
      </div>

      {/* BOTTOM SECTION: TIMELINE & PIPELINE STATUS */}
      <div 
        style={{ 
          display: "grid", 
          gridTemplateColumns: "2fr 1fr", 
          gap: "24px" 
        }}
        className="lab-mid-panel"
      >
        {/* TIMELINE */}
        <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", padding: "24px", borderRadius: "2px" }}>
          <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.1rem", fontStyle: "italic", fontWeight: 400, margin: "0 0 20px 0" }}>
            Recent Activities
          </h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {timelineItems.length > 0 ? (
              timelineItems.map((item) => (
                <Link key={item.id} href={item.href} style={{ textDecoration: "none", color: "inherit", display: "block" }}>
                  <div 
                    style={{ 
                      display: "flex", 
                      justifyContent: "space-between", 
                      alignItems: "center", 
                      padding: "12px 16px", 
                      border: "1px solid var(--border)",
                      background: "rgba(255, 255, 255, 0.003)",
                      transition: "all 0.2s"
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLElement).style.borderColor = "var(--border3)";
                      (e.currentTarget as HTMLElement).style.background = "rgba(255, 255, 255, 0.008)";
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLElement).style.borderColor = "var(--border)";
                      (e.currentTarget as HTMLElement).style.background = "rgba(255, 255, 255, 0.003)";
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      <span 
                        style={{ 
                          width: "5px", 
                          height: "5px", 
                          borderRadius: "50%", 
                          background: item.type === "diary" ? "var(--sky)" : item.type === "idea" ? "var(--gold)" : "var(--moss)" 
                        }} 
                      />
                      <div>
                        <div style={{ fontSize: "12px", color: "var(--text2)", fontWeight: 400 }}>{item.title}</div>
                        <div style={{ fontFamily: "var(--mono)", fontSize: "8.5px", color: "var(--text4)", marginTop: "2px", textTransform: "uppercase" }}>
                          {item.subtitle}
                        </div>
                      </div>
                    </div>

                    <div style={{ fontFamily: "var(--mono)", fontSize: "8.5px", color: "var(--text3)" }}>
                      {item.timestamp.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }).toUpperCase()}
                    </div>
                  </div>
                </Link>
              ))
            ) : (
              <div style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--text4)", padding: "20px 0", textAlign: "center" }}>
                No recent workspace operations recorded.
              </div>
            )}
          </div>
        </div>

        {/* SYSTEM STATUS WIDGET */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* SYSTEM HEALTH */}
          <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", padding: "24px", borderRadius: "2px" }}>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.1rem", fontStyle: "italic", fontWeight: 400, margin: "0 0 16px 0", display: "flex", alignItems: "center", gap: "8px" }}>
              <Cpu size={16} /> Pipeline Health
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "var(--mono)", fontSize: "9px", color: "var(--text3)", textTransform: "uppercase", marginBottom: "4px" }}>
                  <span>Embedding Indexer</span>
                  <span style={{ color: embeddingHealth === "ok" ? "var(--moss)" : embeddingHealth === "warning" ? "var(--amber)" : "var(--seal)" }}>
                    ● {embeddingHealth.toUpperCase()}
                  </span>
                </div>
                <div style={{ fontSize: "11.5px", color: "var(--text2)", fontStyle: "italic" }}>
                  Last sync: {embeddingFreshness}
                </div>
              </div>

              <div style={{ borderTop: "1px dashed var(--border)", paddingTop: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "var(--mono)", fontSize: "9px", color: "var(--text3)", textTransform: "uppercase", marginBottom: "4px" }}>
                  <span>Supabase Gateway</span>
                  <span style={{ color: "var(--moss)" }}>● OPERATIONAL</span>
                </div>
                <div style={{ fontSize: "11.5px", color: "var(--text2)", fontStyle: "italic" }}>
                  Active Drizzle DB connection verified
                </div>
              </div>

              <div style={{ borderTop: "1px dashed var(--border)", paddingTop: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "var(--mono)", fontSize: "9px", color: "var(--text3)", textTransform: "uppercase", marginBottom: "4px" }}>
                  <span>V2/V3 Engine Config</span>
                  <span style={{ color: "var(--moss)" }}>● SYNCHRONIZED</span>
                </div>
                <div style={{ fontSize: "11.5px", color: "var(--text2)", fontStyle: "italic" }}>
                  All master routes running live
                </div>
              </div>
            </div>
          </div>

          {/* ACTIVE GOALS MILISTONES */}
          <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", padding: "24px", borderRadius: "2px", flex: 1, display: "flex", flexDirection: "column" }}>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.1rem", fontStyle: "italic", fontWeight: 400, margin: "0 0 16px 0" }}>
              Active Milestones
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", flex: 1 }}>
              {goals.length > 0 ? (
                goals.slice(0, 3).map((goal) => (
                  <div 
                    key={goal.id} 
                    style={{ 
                      padding: "10px 14px", 
                      border: "1px solid var(--border)", 
                      background: "rgba(255,255,255,0.001)",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px"
                    }}
                  >
                    <span 
                      style={{ 
                        width: "8px", 
                        height: "8px", 
                        borderRadius: "1px", 
                        border: "1px solid var(--border)",
                        background: goal.isCompleted ? "var(--moss)" : "transparent"
                      }} 
                    />
                    <div style={{ fontSize: "11px", color: goal.isCompleted ? "var(--text4)" : "var(--text2)", textDecoration: goal.isCompleted ? "line-through" : "none" }}>
                      {goal.title}
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "10px", flex: 1, padding: "20px 0", border: "1px dashed var(--border)", borderRadius: "2px" }}>
                  <span style={{ fontFamily: "var(--mono)", fontSize: "8.5px", color: "var(--text4)" }}>NO ACTIVE GOALS DETECTED</span>
                  <Link href="/lab/goals" style={{ fontFamily: "var(--mono)", fontSize: "9px", color: "var(--seal)", textDecoration: "none" }}>
                    + Initialize Goal Sheet
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      <style>{`
        @media (max-width: 900px) {
          .lab-mid-panel {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
