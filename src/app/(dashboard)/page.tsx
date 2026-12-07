"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { FileText, Pin, Plus, ArrowUpRight, Calendar, CalendarDays, Check } from "lucide-react";
import { useVaultData } from "@/context/VaultDataContext";

export default function CommandHomePage() {
  const { notes, subjects, events, activity, saveNote, saveEvent, recordActivity } = useVaultData();
  const today = new Date().toISOString().slice(0, 10);

  const dailyNote = useMemo(
    () => notes.find((n) => n.isDaily && n.dailyDate === today),
    [notes, today]
  );

  const [scratchText, setScratchText] = useState("");

  useEffect(() => {
    if (dailyNote) {
      setScratchText(dailyNote.content.replace(/<[^>]+>/g, ""));
    }
  }, [dailyNote?.id]);

  // Debounced auto-save for daily scratchpad
  useEffect(() => {
    if (!scratchText && !dailyNote) return;
    const t = setTimeout(() => {
      const existing = dailyNote;
      if (existing && existing.content === scratchText) return;
      saveNote({
        id: existing?.id || `daily-${today}`,
        title: `Daily · ${today}`,
        content: scratchText,
        subjectIds: existing?.subjectIds || [],
        tags: existing?.tags || ["daily"],
        isDaily: true,
        dailyDate: today,
        createdAt: existing?.createdAt || Date.now(),
        updatedAt: Date.now(),
      });
      if (!existing) recordActivity("note");
    }, 500);
    return () => clearTimeout(t);
  }, [scratchText, dailyNote, today, saveNote, recordActivity]);

  // 12-week (84 days) heatmap
  const heatmapDays = useMemo(() => {
    const days: { date: string; count: number }[] = [];
    const now = new Date();
    for (let i = 83; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const act = activity[iso];
      days.push({
        date: iso,
        count: act ? act.notesEdited + act.focusSessions : 0,
      });
    }
    return days;
  }, [activity]);

  const pinnedSubjects = subjects.filter((s) => s.pinned);
  const recentNotes = notes.slice(0, 6);
  const todayEvents = events.filter((e) => e.date === today);

  const formattedDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).toUpperCase();

  return (
    <div className="max-w-5xl mx-auto p-6 md:p-8 pt-14 space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-[var(--ink-secondary)]">{formattedDate}</p>
          <h1 className="text-[32px] font-bold tracking-[-0.025em] leading-tight mt-0.5">Journal</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/review"
            className="h-8 px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12px] font-medium flex items-center gap-1.5 hover:bg-[var(--bg-hover)]"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#30D158]" />
            Review Deck
          </Link>
          <Link
            href="/notes?new=1"
            className="h-8 px-3.5 rounded-full bg-[#0A84FF] text-white text-[12px] font-medium flex items-center gap-1.5 hover:opacity-90"
          >
            <Plus className="w-3.5 h-3.5" />
            New Entry
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Scratchpad */}
        <div className="lg:col-span-2 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--accent)]" />
              <span className="text-[13px] font-medium">Daily Scratchpad</span>
            </div>
            <span className="text-[11px] font-mono text-[var(--ink-secondary)]">AES-256 Auto-save</span>
          </div>
          <textarea
            value={scratchText}
            onChange={(e) => setScratchText(e.target.value)}
            placeholder="Capture thoughts, tasks, or quick formulas for today..."
            className="flex-1 min-h-[180px] w-full bg-transparent text-[14px] leading-relaxed resize-none focus:outline-none placeholder:text-[var(--ink-secondary)]"
          />
        </div>

        {/* 12-Week Study Heatmap */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[13px] font-medium">12-Week Activity</span>
            <span className="text-[11px] font-mono text-[var(--ink-secondary)]">84 days</span>
          </div>
          <div className="grid grid-cols-12 gap-1.5">
            {heatmapDays.map((d) => {
              let bg = "bg-[var(--bg-hover)]";
              if (d.count >= 4) bg = "bg-blue-600";
              else if (d.count >= 2) bg = "bg-blue-500/70";
              else if (d.count >= 1) bg = "bg-blue-500/35";
              return (
                <div
                  key={d.date}
                  title={`${d.date}: ${d.count} activities`}
                  className={`aspect-square rounded-[2px] ${bg} border border-[var(--border-hairline)]`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Today's Schedule */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[var(--accent)]" />
            <h2 className="text-[13px] font-medium">Today&apos;s Schedule</h2>
          </div>
          <Link href="/calendar" className="text-[11px] font-mono text-[var(--accent)] hover:underline">
            Open Planner →
          </Link>
        </div>
        {todayEvents.length === 0 ? (
          <p className="text-[13px] text-[var(--ink-secondary)]">No study blocks or events scheduled for today.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {todayEvents.map((ev) => (
              <button
                key={ev.id}
                onClick={() => {
                  saveEvent({ ...ev, completed: !ev.completed, updatedAt: Date.now() });
                  if (!ev.completed) recordActivity("focus");
                }}
                className={`p-2.5 rounded border border-[var(--border-hairline)] text-left flex items-center justify-between hover:bg-[var(--bg-hover)] cursor-pointer ${
                  ev.completed ? "opacity-50 line-through" : ""
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-medium truncate">{ev.title}</div>
                  <div className="text-[11px] font-mono text-[var(--ink-secondary)]">
                    {ev.startTime}–{ev.endTime} · {ev.type}
                  </div>
                </div>
                {ev.completed && <Check className="w-4 h-4 text-emerald-500 shrink-0" />}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Pinned Subjects & Recent Notes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-5">
          <div className="flex items-center gap-2 mb-3">
            <Pin className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
            <h2 className="text-[13px] font-medium">Pinned Subjects</h2>
          </div>
          {pinnedSubjects.length === 0 ? (
            <p className="text-[13px] text-[var(--ink-secondary)]">
              Pin subjects in Notes to see them here.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {pinnedSubjects.map((sub) => (
                <Link
                  key={sub.id}
                  href={`/notes?subject=${sub.id}`}
                  className="py-2.5 flex items-center justify-between hover:text-[var(--accent)] text-[13px]"
                >
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: sub.color }} />
                    {sub.name}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-5">
          <div className="flex items-center gap-2 mb-3">
            <FileText className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
            <h2 className="text-[13px] font-medium">Recent Notes</h2>
          </div>
          {recentNotes.length === 0 ? (
            <p className="text-[13px] text-[var(--ink-secondary)]">No notes yet. Create your first note.</p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {recentNotes.map((n) => (
                <Link
                  key={n.id}
                  href={`/notes?id=${n.id}`}
                  className="py-2.5 flex items-center justify-between hover:text-[var(--accent)] text-[13px]"
                >
                  <span className="truncate">{n.title || "Untitled Note"}</span>
                  <span className="text-[11px] font-mono text-[var(--ink-secondary)] shrink-0 ml-2">
                    {new Date(n.updatedAt).toLocaleDateString()}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
