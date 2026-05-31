"use client";

import { useEffect, useRef, useState } from "react";
import { Calendar, CheckCircle2, Circle, Trash2, Trophy, Plus, X, Award, AlertCircle } from "lucide-react";

interface Goal {
  id: string;
  title: string;
  targetDate: string | null;
  isCompleted: boolean;
  linkedType: "articles" | "projects" | "diary" | null;
  createdAt: string;
}

export default function GoalsClient({ initialGoals }: { initialGoals: Goal[] }) {
  const [goalsList, setGoalsList] = useState<Goal[]>(initialGoals);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [linkedType, setLinkedType] = useState<"articles" | "projects" | "diary" | "">("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Stats calculation
  const totalGoals = goalsList.length;
  const completedGoals = goalsList.filter((g) => g.isCompleted).length;
  const activeGoals = totalGoals - completedGoals;
  const progressPercent = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

  // Celebrate ink wash animation
  const triggerInkSplash = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas dimensions
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // Draw ink particles
    interface InkParticle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      alpha: number;
      decay: number;
      color: string;
    }

    const particles: InkParticle[] = [];
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    // Create central splash particles
    for (let i = 0; i < 40; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 8;
      particles.push({
        x: centerX,
        y: centerY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 4 + Math.random() * 12,
        alpha: 0.85,
        decay: 0.015 + Math.random() * 0.015,
        color: Math.random() > 0.3 ? "rgba(43, 34, 30, " : "rgba(107, 43, 30, ", // Wabi-sabi brown/sepia & red seal stamps
      });
    }

    // Create floating drift particles
    for (let i = 0; i < 15; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.5 + Math.random() * 2;
      particles.push({
        x: centerX + (Math.random() - 0.5) * 100,
        y: centerY + (Math.random() - 0.5) * 100,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 1 + Math.random() * 3,
        alpha: 0.6,
        decay: 0.005 + Math.random() * 0.01,
        color: "rgba(43, 34, 30, ",
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Render overlay background wash
      ctx.fillStyle = `rgba(247, 245, 240, ${Math.max(0, 0.15 - (1.5 - particles[0]?.alpha || 0) * 0.1)})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      let alive = false;
      particles.forEach((p) => {
        if (p.alpha > 0) {
          alive = true;
          // Apply gravity/friction
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.95;
          p.vy *= 0.95;
          p.alpha -= p.decay;

          // Draw ink droplet
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = `${p.color}${Math.max(0, p.alpha)})`;
          ctx.fill();

          // Render ink wash bleeding ring
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 1.6, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(43, 34, 30, ${Math.max(0, p.alpha * 0.12)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      });

      if (alive) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    animate();
  };

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, []);

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/lab/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          targetDate: targetDate || null,
          linkedType: linkedType || null,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to create goal.");
      }

      const newGoal = await res.json();
      setGoalsList([newGoal, ...goalsList]);
      setTitle("");
      setTargetDate("");
      setLinkedType("");
      setIsModalOpen(false);
    } catch (err: any) {
      setErrorMsg(err.message || "An error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleComplete = async (goal: Goal) => {
    const updatedStatus = !goal.isCompleted;

    // Trigger celebration optimistic splash
    if (updatedStatus) {
      triggerInkSplash();
    }

    // Optimistic Update
    setGoalsList(
      goalsList.map((g) => (g.id === goal.id ? { ...g, isCompleted: updatedStatus } : g))
    );

    try {
      const res = await fetch("/api/lab/goals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: goal.id,
          isCompleted: updatedStatus,
        }),
      });

      if (!res.ok) {
        throw new Error();
      }
    } catch {
      // Revert on fail
      setGoalsList(
        goalsList.map((g) => (g.id === goal.id ? { ...g, isCompleted: !updatedStatus } : g))
      );
    }
  };

  const handleDeleteGoal = async (id: string) => {
    // Optimistic delete
    const previousList = [...goalsList];
    setGoalsList(goalsList.filter((g) => g.id !== id));

    try {
      const res = await fetch(`/api/lab/goals?id=${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error();
      }
    } catch {
      setGoalsList(previousList);
    }
  };

  const formatGoalDate = (dStr: string | null) => {
    if (!dStr) return null;
    const d = new Date(dStr);
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).toUpperCase();
  };

  return (
    <div className="lab-view fade-in" style={{ padding: "1.5rem" }}>
      {/* Expanding Ink Wash Canvas */}
      <canvas
        ref={canvasRef}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          pointerEvents: "none",
          zIndex: 9999,
        }}
      />

      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "2rem",
          borderBottom: "1px solid var(--border)",
          paddingBottom: "1rem",
        }}
      >
        <div>
          <h1
            style={{
              fontFamily: "var(--serif)",
              fontSize: "1.8rem",
              fontWeight: 400,
              color: "var(--text)",
            }}
          >
            Milestone Goals
          </h1>
          <p style={{ fontFamily: "var(--mono)", fontSize: "0.68rem", color: "var(--text3)", marginTop: "0.25rem" }}>
            Aligning content targets & build sprints.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="btn btn-primary"
          style={{ display: "flex", alignItems: "center", gap: "6px" }}
        >
          <Plus size={14} /> Add Goal
        </button>
      </div>

      {/* Metrics Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "1rem",
          marginBottom: "2.5rem",
        }}
      >
        <div
          style={{
            background: "var(--bg2)",
            border: "1px solid var(--border)",
            borderRadius: "4px",
            padding: "1rem 1.25rem",
            display: "flex",
            alignItems: "center",
            gap: "1rem",
          }}
        >
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "50%",
              background: "var(--bg)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid var(--border)",
            }}
          >
            <Trophy size={18} style={{ color: "var(--gold)" }} />
          </div>
          <div>
            <div style={{ fontFamily: "var(--mono)", fontSize: "0.58rem", color: "var(--text3)", textTransform: "uppercase" }}>
              Milestone Progress
            </div>
            <div style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", color: "var(--text)" }}>
              {progressPercent}% <span style={{ fontSize: "0.75rem", fontFamily: "var(--mono)", color: "var(--text3)" }}>({completedGoals}/{totalGoals})</span>
            </div>
          </div>
        </div>

        <div
          style={{
            background: "var(--bg2)",
            border: "1px solid var(--border)",
            borderRadius: "4px",
            padding: "1rem 1.25rem",
            display: "flex",
            alignItems: "center",
            gap: "1rem",
          }}
        >
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "50%",
              background: "var(--bg)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid var(--border)",
            }}
          >
            <Award size={18} style={{ color: "var(--moss)" }} />
          </div>
          <div>
            <div style={{ fontFamily: "var(--mono)", fontSize: "0.58rem", color: "var(--text3)", textTransform: "uppercase" }}>
              Active Goals
            </div>
            <div style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", color: "var(--text)" }}>
              {activeGoals}
            </div>
          </div>
        </div>

        <div
          style={{
            background: "var(--bg2)",
            border: "1px solid var(--border)",
            borderRadius: "4px",
            padding: "1rem 1.25rem",
            display: "flex",
            alignItems: "center",
            gap: "1rem",
          }}
        >
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "50%",
              background: "var(--bg)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid var(--border)",
            }}
          >
            <Calendar size={18} style={{ color: "var(--sky)" }} />
          </div>
          <div>
            <div style={{ fontFamily: "var(--mono)", fontSize: "0.58rem", color: "var(--text3)", textTransform: "uppercase" }}>
              Streaks Preserved
            </div>
            <div style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", color: "var(--text)" }}>
              ✓ STABLE
            </div>
          </div>
        </div>
      </div>

      {/* Tri-Pane List */}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "2rem" }}>
        {/* Main List */}
        <div>
          <h2
            style={{
              fontFamily: "var(--serif)",
              fontSize: "1.1rem",
              marginBottom: "1rem",
              borderBottom: "1px solid var(--border)",
              paddingBottom: "0.5rem",
            }}
          >
            Active Milestones
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {goalsList.filter((g) => !g.isCompleted).length === 0 ? (
              <div
                style={{
                  padding: "3rem",
                  textAlign: "center",
                  border: "1px dashed var(--border)",
                  borderRadius: "4px",
                  background: "var(--bg2)",
                }}
              >
                <div style={{ fontFamily: "var(--mono)", fontSize: "0.68rem", color: "var(--text3)" }}>
                  No active milestones. Plant a new goal above.
                </div>
              </div>
            ) : (
              goalsList
                .filter((g) => !g.isCompleted)
                .map((goal) => (
                  <div
                    key={goal.id}
                    style={{
                      background: "var(--bg)",
                      border: "1px solid var(--border)",
                      borderRadius: "4px",
                      padding: "1rem",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      transition: "border-color 0.2s ease",
                    }}
                    className="goal-row"
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", flex: 1 }}>
                      <button
                        onClick={() => handleToggleComplete(goal)}
                        style={{ background: "none", border: "none", color: "var(--text3)", cursor: "pointer", padding: 0 }}
                        title="Mark Completed"
                      >
                        <Circle size={18} className="hover:text-moss" />
                      </button>
                      <div>
                        <div style={{ fontFamily: "var(--serif)", fontSize: "1rem", color: "var(--text)" }}>
                          {goal.title}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "0.25rem" }}>
                          {goal.targetDate && (
                            <span style={{ fontFamily: "var(--mono)", fontSize: "0.58rem", color: "var(--text3)", display: "flex", alignItems: "center", gap: "4px" }}>
                              <Calendar size={10} /> TARGET: {formatGoalDate(goal.targetDate)}
                            </span>
                          )}
                          {goal.linkedType && (
                            <span
                              style={{
                                fontFamily: "var(--mono)",
                                fontSize: "0.52rem",
                                background: "var(--bg2)",
                                padding: "1px 5px",
                                borderRadius: "2px",
                                color: "var(--seal)",
                                border: "1px solid var(--border)",
                              }}
                            >
                              Linked: {goal.linkedType}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteGoal(goal.id)}
                      style={{ background: "none", border: "none", color: "var(--text4)", cursor: "pointer", padding: 4 }}
                      className="hover:text-red-seal"
                      title="Delete Milestone"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
            )}
          </div>
        </div>

        {/* Archives Sidebar */}
        <div>
          <h2
            style={{
              fontFamily: "var(--serif)",
              fontSize: "1.1rem",
              marginBottom: "1rem",
              borderBottom: "1px solid var(--border)",
              paddingBottom: "0.5rem",
            }}
          >
            Completed Log
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            {goalsList.filter((g) => g.isCompleted).length === 0 ? (
              <div style={{ fontFamily: "var(--mono)", fontSize: "0.62rem", color: "var(--text3)", padding: "1rem", textAlign: "center" }}>
                No completed goals logged.
              </div>
            ) : (
              goalsList
                .filter((g) => g.isCompleted)
                .map((goal) => (
                  <div
                    key={goal.id}
                    style={{
                      background: "var(--bg2)",
                      border: "1px solid var(--border)",
                      borderRadius: "4px",
                      padding: "0.75rem 1rem",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      opacity: 0.65,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flex: 1 }}>
                      <button
                        onClick={() => handleToggleComplete(goal)}
                        style={{ background: "none", border: "none", color: "var(--moss)", cursor: "pointer", padding: 0 }}
                        title="Mark Uncompleted"
                      >
                        <CheckCircle2 size={16} />
                      </button>
                      <div>
                        <div style={{ fontFamily: "var(--serif)", fontSize: "0.85rem", color: "var(--text2)", textDecoration: "line-through" }}>
                          {goal.title}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteGoal(goal.id)}
                      style={{ background: "none", border: "none", color: "var(--text4)", cursor: "pointer", padding: 2 }}
                      title="Delete"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))
            )}
          </div>
        </div>
      </div>

      {/* Sepia Add Goal Modal */}
      {isModalOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            background: "rgba(0, 0, 0, 0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 999,
            backdropFilter: "blur(2px)",
          }}
        >
          <div
            style={{
              background: "var(--bg)",
              border: "1px solid var(--border)",
              borderRadius: "4px",
              padding: "1.5rem",
              width: "100%",
              maxWidth: "400px",
              boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
              animation: "fadeInUp 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "1.25rem",
                borderBottom: "1px solid var(--border)",
                paddingBottom: "0.5rem",
              }}
            >
              <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.1rem" }}>Plant New Milestone</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: "none", border: "none", color: "var(--text3)", cursor: "pointer" }}
              >
                <X size={16} />
              </button>
            </div>

            {errorMsg && (
              <div
                style={{
                  background: "var(--amber-light)",
                  border: "1px solid var(--amber)",
                  color: "var(--seal)",
                  borderRadius: "2px",
                  padding: "6px 10px",
                  fontSize: "0.68rem",
                  fontFamily: "var(--mono)",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  marginBottom: "1rem",
                }}
              >
                <AlertCircle size={12} /> {errorMsg}
              </div>
            )}

            <form onSubmit={handleAddGoal} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label
                  style={{
                    display: "block",
                    fontFamily: "var(--mono)",
                    fontSize: "0.58rem",
                    color: "var(--text3)",
                    textTransform: "uppercase",
                    marginBottom: "4px",
                  }}
                >
                  Milestone Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Publish Ryu case study"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  style={{
                    width: "100%",
                    background: "var(--bg2)",
                    border: "1px solid var(--border)",
                    borderRadius: "2px",
                    padding: "8px 10px",
                    fontFamily: "var(--serif)",
                    fontSize: "0.95rem",
                    color: "var(--text)",
                    outline: "none",
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    fontFamily: "var(--mono)",
                    fontSize: "0.58rem",
                    color: "var(--text3)",
                    textTransform: "uppercase",
                    marginBottom: "4px",
                  }}
                >
                  Target Completion Date
                </label>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  style={{
                    width: "100%",
                    background: "var(--bg2)",
                    border: "1px solid var(--border)",
                    borderRadius: "2px",
                    padding: "8px 10px",
                    fontFamily: "var(--mono)",
                    fontSize: "0.8rem",
                    color: "var(--text)",
                    outline: "none",
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    fontFamily: "var(--mono)",
                    fontSize: "0.58rem",
                    color: "var(--text3)",
                    textTransform: "uppercase",
                    marginBottom: "4px",
                  }}
                >
                  Linked Content Type
                </label>
                <select
                  value={linkedType}
                  onChange={(e) => setLinkedType(e.target.value as any)}
                  style={{
                    width: "100%",
                    background: "var(--bg2)",
                    border: "1px solid var(--border)",
                    borderRadius: "2px",
                    padding: "8px 10px",
                    fontFamily: "var(--mono)",
                    fontSize: "0.8rem",
                    color: "var(--text)",
                    outline: "none",
                  }}
                >
                  <option value="">None (Custom Goal)</option>
                  <option value="articles">Articles</option>
                  <option value="projects">Projects Sprints</option>
                  <option value="diary">Daily Diary</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary"
                style={{ width: "100%", padding: "10px", marginTop: "0.5rem" }}
              >
                {isSubmitting ? "Syncing..." : "Sync Milestone"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
