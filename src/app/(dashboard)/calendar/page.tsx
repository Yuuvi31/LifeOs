"use client";

import React, { useState, useMemo } from "react";
import { Plus, Check, Trash2, CalendarClock } from "lucide-react";
import { useVaultData } from "@/context/VaultDataContext";
import { ContextMenu, type ContextMenuItem } from "@/components/ContextMenu";
import type { CalendarEvent, CalendarEventType } from "@/lib/types";

const EVENT_TYPES: CalendarEventType[] = ["Study Block", "Deadline", "Exam / Contest", "Personal"];

export default function CalendarPage() {
  const { events, subjects, saveEvent, deleteEvent, recordActivity } = useVaultData();
  const [view, setView] = useState<"month" | "week">("month");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:30");
  const [subjectId, setSubjectId] = useState("");
  const [type, setType] = useState<CalendarEventType>("Study Block");

  const [ctx, setCtx] = useState<{ open: boolean; x: number; y: number; ev: CalendarEvent | null }>({
    open: false,
    x: 0,
    y: 0,
    ev: null,
  });

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const monthDays = useMemo(() => {
    const now = new Date(selectedDate + "T00:00:00");
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (string | null)[] = Array(firstDay).fill(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(`${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
    }
    return cells;
  }, [selectedDate]);

  const weekDays = useMemo(() => {
    const base = new Date(selectedDate + "T00:00:00");
    const day = base.getDay();
    const start = new Date(base);
    start.setDate(base.getDate() - day);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d.toISOString().slice(0, 10);
    });
  }, [selectedDate]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    saveEvent({
      id: `ev-${Date.now()}`,
      title: title.trim(),
      date: selectedDate,
      startTime,
      endTime,
      subjectId: subjectId || undefined,
      type,
      completed: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    setTitle("");
    setModalOpen(false);
  };

  const toggleComplete = (ev: CalendarEvent) => {
    saveEvent({ ...ev, completed: !ev.completed, updatedAt: Date.now() });
    if (!ev.completed) recordActivity("focus");
  };

  const menuItems: ContextMenuItem[] = ctx.ev
    ? [
        {
          label: "Reschedule to Tomorrow",
          icon: <CalendarClock className="w-3.5 h-3.5" />,
          onClick: () => {
            if (!ctx.ev) return;
            const d = new Date(ctx.ev.date + "T00:00:00");
            d.setDate(d.getDate() + 1);
            saveEvent({ ...ctx.ev, date: d.toISOString().slice(0, 10), updatedAt: Date.now() });
          },
        },
        {
          label: "Delete Event",
          icon: <Trash2 className="w-3.5 h-3.5" />,
          danger: true,
          onClick: () => ctx.ev && deleteEvent(ctx.ev.id),
        },
      ]
    : [];

  return (
    <div className="max-w-6xl mx-auto p-6 md:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Schedule & Planner</h1>
          <p className="text-[12px] font-mono text-[var(--ink-secondary)]">Encrypted time-blocks & deadlines</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex border border-[var(--border-hairline)] rounded-md overflow-hidden text-[12px]">
            <button
              onClick={() => setView("month")}
              className={`px-3 py-1.5 cursor-pointer ${view === "month" ? "bg-[var(--bg-hover)] font-medium" : "text-[var(--ink-secondary)]"}`}
            >
              Month
            </button>
            <button
              onClick={() => setView("week")}
              className={`px-3 py-1.5 cursor-pointer ${view === "week" ? "bg-[var(--bg-hover)] font-medium" : "text-[var(--ink-secondary)]"}`}
            >
              Week
            </button>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="h-8 px-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-[12px] font-medium rounded-md flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> New Block
          </button>
        </div>
      </div>

      {view === "month" ? (
        <div className="grid grid-cols-7 gap-px bg-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-lg overflow-hidden">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="bg-[var(--bg-surface)] px-2 py-1.5 text-[11px] font-mono text-[var(--ink-secondary)] text-center">
              {d}
            </div>
          ))}
          {monthDays.map((iso, i) => {
            if (!iso) return <div key={`empty-${i}`} className="bg-[var(--bg-canvas)] min-h-[96px]" />;
            const dayEvents = events.filter((e) => e.date === iso);
            const isSelected = iso === selectedDate;
            return (
              <div
                key={iso}
                onClick={() => {
                  setSelectedDate(iso);
                  setModalOpen(true);
                }}
                className={`bg-[var(--bg-surface)] min-h-[96px] p-1.5 cursor-pointer hover:bg-[var(--bg-hover)] transition-colors ${
                  isSelected ? "ring-1 ring-inset ring-[var(--accent)]" : ""
                }`}
              >
                <div className="text-[11px] font-mono text-[var(--ink-secondary)] mb-1">{iso.slice(8)}</div>
                <div className="space-y-1">
                  {dayEvents.slice(0, 3).map((ev) => {
                    const sub = ev.subjectId ? subjectMap.get(ev.subjectId) : undefined;
                    return (
                      <div
                        key={ev.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleComplete(ev);
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setCtx({ open: true, x: e.clientX, y: e.clientY, ev });
                        }}
                        className={`px-1.5 py-0.5 rounded text-[10px] truncate flex items-center gap-1 border border-[var(--border-hairline)] ${
                          ev.completed ? "opacity-50 line-through" : ""
                        }`}
                        style={{ borderLeftColor: sub?.color || "var(--accent)", borderLeftWidth: 2 }}
                      >
                        {ev.completed && <Check className="w-2.5 h-2.5 shrink-0" />}
                        <span className="truncate">{ev.title}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map((iso) => {
            const dayEvents = events.filter((e) => e.date === iso);
            return (
              <div key={iso} className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-3 min-h-[260px] space-y-2">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-1.5">
                  <span className="text-[11px] font-mono text-[var(--ink-secondary)]">{iso.slice(5)}</span>
                  <button
                    onClick={() => {
                      setSelectedDate(iso);
                      setModalOpen(true);
                    }}
                    className="p-0.5 hover:bg-[var(--bg-hover)] rounded cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                {dayEvents.map((ev) => {
                  const sub = ev.subjectId ? subjectMap.get(ev.subjectId) : undefined;
                  return (
                    <div
                      key={ev.id}
                      onClick={() => toggleComplete(ev)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setCtx({ open: true, x: e.clientX, y: e.clientY, ev });
                      }}
                      className={`p-2 rounded border border-[var(--border-hairline)] text-[12px] cursor-pointer hover:bg-[var(--bg-hover)] ${
                        ev.completed ? "opacity-50 line-through" : ""
                      }`}
                      style={{ borderLeftColor: sub?.color || "var(--accent)", borderLeftWidth: 3 }}
                    >
                      <div className="font-medium truncate">{ev.title}</div>
                      <div className="text-[10px] font-mono text-[var(--ink-secondary)] mt-0.5">
                        {ev.startTime}–{ev.endTime}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModalOpen(false)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreate}
            className="w-full max-w-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-5 space-y-3"
          >
            <h2 className="text-[14px] font-semibold">New Schedule Block ({selectedDate})</h2>
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Event or study block title..."
              required
              className="w-full h-9 px-3 text-[13px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-md"
            />
            <div className="grid grid-cols-2 gap-2">
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="h-8 px-2 text-[12px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded" />
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="h-8 px-2 text-[12px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="h-8 px-2 text-[12px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded">
                <option value="">No Subject</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select value={type} onChange={(e) => setType(e.target.value as CalendarEventType)} className="h-8 px-2 text-[12px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded">
                {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="h-8 px-3 text-[12px] text-[var(--ink-secondary)] cursor-pointer">Cancel</button>
              <button type="submit" className="h-8 px-4 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-[12px] font-medium rounded-md cursor-pointer">Save</button>
            </div>
          </form>
        </div>
      )}

      <ContextMenu open={ctx.open} x={ctx.x} y={ctx.y} items={menuItems} onClose={() => setCtx((p) => ({ ...p, open: false }))} />
    </div>
  );
}
