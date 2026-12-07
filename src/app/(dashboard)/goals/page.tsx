"use client";

import React, { useState, useEffect } from "react";
import { Target, Plus, Trash2, CheckCircle2, Circle } from "lucide-react";
import { useVaultData } from "@/context/VaultDataContext";

export default function GoalsPage() {
  const { goals, subjects, settings, saveGoal, deleteGoal } = useVaultData();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<"Milestone" | "Weekly Sprint">("Weekly Sprint");
  const [targetCount, setTargetCount] = useState(5);
  const [deadline, setDeadline] = useState(new Date().toISOString().slice(0, 10));

  const [ghPushedToday, setGhPushedToday] = useState(false);
  const [cfSolvedToday, setCfSolvedToday] = useState(false);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    fetch("/api/github")
      .then((r) => r.json())
      .then((d) => {
        if (d.repos?.some((r: { pushed_at: string }) => r.pushed_at?.startsWith(today))) {
          setGhPushedToday(true);
        }
      })
      .catch(() => {});

    if (settings.codeforcesHandle) {
      fetch(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(settings.codeforcesHandle)}&from=1&count=20`)
        .then((r) => r.json())
        .then((d) => {
          if (d.status === "OK") {
            const solved = d.result.some(
              (s: { verdict: string; creationTimeSeconds: number }) =>
                s.verdict === "OK" && new Date(s.creationTimeSeconds * 1000).toISOString().slice(0, 10) === today
            );
            setCfSolvedToday(solved);
          }
        })
        .catch(() => {});
    }
  }, [settings.codeforcesHandle]);

  const addGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    saveGoal({
      id: `goal-${Date.now()}`,
      title: title.trim(),
      kind,
      targetCount,
      currentCount: 0,
      deadline,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    setTitle("");
  };

  return (
    <div className="max-w-5xl mx-auto p-6 md:p-8 space-y-8">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">Goals & Auto-Verified Quests</h1>
        <p className="text-[13px] text-[var(--ink-secondary)]">Milestones, weekly sprints, and live coding quests</p>
      </div>

      {/* Auto-Verified Coding Quests */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className={`p-4 rounded-lg border flex items-center justify-between ${ghPushedToday ? "border-emerald-500/40 bg-emerald-500/5" : "border-[var(--border-hairline)] bg-[var(--bg-surface)]"}`}>
          <div>
            <div className="text-[13px] font-medium">Daily GitHub Commit Quest</div>
            <div className="text-[11px] font-mono text-[var(--ink-secondary)]">Push ≥ 1 commit today</div>
          </div>
          {ghPushedToday ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <Circle className="w-5 h-5 text-[var(--ink-secondary)]" />}
        </div>

        <div className={`p-4 rounded-lg border flex items-center justify-between ${cfSolvedToday ? "border-emerald-500/40 bg-emerald-500/5" : "border-[var(--border-hairline)] bg-[var(--bg-surface)]"}`}>
          <div>
            <div className="text-[13px] font-medium">Daily Codeforces Quest</div>
            <div className="text-[11px] font-mono text-[var(--ink-secondary)]">
              {settings.codeforcesHandle ? `Solve ≥ 1 AC (${settings.codeforcesHandle})` : "Set CF handle in Tracker"}
            </div>
          </div>
          {cfSolvedToday ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <Circle className="w-5 h-5 text-[var(--ink-secondary)]" />}
        </div>
      </div>

      {/* Add Goal Form */}
      <form onSubmit={addGoal} className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-4 flex flex-wrap gap-2 items-center">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New sprint or milestone..."
          className="flex-1 min-w-[200px] h-9 px-3 text-[13px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-md"
        />
        <select value={kind} onChange={(e) => setKind(e.target.value as "Milestone" | "Weekly Sprint")} className="h-9 px-2 text-[12px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-md">
          <option value="Weekly Sprint">Weekly Sprint</option>
          <option value="Milestone">Milestone</option>
        </select>
        <input type="number" min={1} value={targetCount} onChange={(e) => setTargetCount(Number(e.target.value))} className="w-16 h-9 px-2 text-[12px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-md font-mono" />
        <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="h-9 px-2 text-[12px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-md font-mono" />
        <button type="submit" className="h-9 px-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-[12px] font-medium rounded-md flex items-center gap-1 cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
      </form>

      {/* Goals List */}
      <div className="space-y-3">
        {goals.map((g) => {
          const pct = Math.min(100, Math.round((g.currentCount / Math.max(1, g.targetCount)) * 100));
          return (
            <div key={g.id} className="p-4 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-[var(--accent)]" />
                  <span className="text-[14px] font-medium">{g.title}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[var(--ink-secondary)]">{g.kind}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => saveGoal({ ...g, currentCount: Math.min(g.targetCount, g.currentCount + 1), updatedAt: Date.now() })}
                    className="px-2 py-1 text-[11px] font-mono border border-[var(--border-hairline)] rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    +1 ({g.currentCount}/{g.targetCount})
                  </button>
                  <button onClick={() => deleteGoal(g.id)} className="text-red-400 p-1 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="h-1.5 w-full bg-[var(--bg-hover)] rounded-full overflow-hidden">
                <div className="h-full bg-[var(--accent)] transition-all" style={{ width: `${pct}%` }} />
              </div>
              <div className="text-[11px] font-mono text-[var(--ink-secondary)] flex justify-between">
                <span>{pct}% complete</span>
                <span>Due {g.deadline} · {subjects.length} subjects</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
