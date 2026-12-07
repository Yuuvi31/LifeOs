"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Plus, ArrowLeft, Pin, Trash2, Edit3, Palette, FileText, CalendarDays } from "lucide-react";
import { useVaultData } from "@/context/VaultDataContext";
import { ContextMenu, type ContextMenuItem } from "@/components/ContextMenu";
import { SubjectDatabaseView } from "@/components/SubjectDatabaseView";
import type { Subject } from "@/lib/types";

const COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899"];
const ICONS = ["📘", "⚡", "🧠", "📐", "💻", "🎯", "🔬", "📝"];

export default function SubjectsPage() {
  const { subjects, notes, events, saveSubject, deleteSubject } = useVaultData();
  const [activeSubjectId, setActiveSubjectId] = useState<string | null>(null);
  const [subView, setSubView] = useState<"notes" | "table" | "kanban">("notes");
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newIcon, setNewIcon] = useState("📘");
  const [ctx, setCtx] = useState<{ open: boolean; x: number; y: number; sub: Subject | null }>({
    open: false,
    x: 0,
    y: 0,
    sub: null,
  });

  const activeSubject = subjects.find((s) => s.id === activeSubjectId) || null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    saveSubject({
      id: `sub-${Date.now()}`,
      name: newName.trim(),
      icon: newIcon,
      color: COLORS[subjects.length % COLORS.length],
      pinned: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    setNewName("");
    setCreating(false);
  };

  const menuItems: ContextMenuItem[] = ctx.sub
    ? [
        {
          label: "Rename",
          icon: <Edit3 className="w-3.5 h-3.5" />,
          onClick: () => {
            const name = prompt("Rename subject:", ctx.sub?.name);
            if (name?.trim() && ctx.sub) saveSubject({ ...ctx.sub, name: name.trim(), updatedAt: Date.now() });
          },
        },
        {
          label: "Cycle Color",
          icon: <Palette className="w-3.5 h-3.5" />,
          onClick: () => {
            if (!ctx.sub) return;
            const nextColor = COLORS[(COLORS.indexOf(ctx.sub.color) + 1) % COLORS.length];
            saveSubject({ ...ctx.sub, color: nextColor, updatedAt: Date.now() });
          },
        },
        {
          label: ctx.sub.pinned ? "Unpin from Home" : "Pin to Command Home",
          icon: <Pin className="w-3.5 h-3.5" />,
          onClick: () => ctx.sub && saveSubject({ ...ctx.sub, pinned: !ctx.sub.pinned, updatedAt: Date.now() }),
        },
        {
          label: "Delete Subject",
          icon: <Trash2 className="w-3.5 h-3.5" />,
          danger: true,
          onClick: () => {
            if (ctx.sub) {
              if (activeSubjectId === ctx.sub.id) setActiveSubjectId(null);
              deleteSubject(ctx.sub.id);
            }
          },
        },
      ]
    : [];

  if (activeSubject) {
    const subNotes = notes.filter((n) => n.subjectIds.includes(activeSubject.id));
    const subEvents = events.filter((e) => e.subjectId === activeSubject.id);

    return (
      <div className="max-w-5xl mx-auto p-6 md:p-8 space-y-6">
        <button
          onClick={() => setActiveSubjectId(null)}
          className="flex items-center gap-1.5 text-[12px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Subjects Hub
        </button>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{activeSubject.icon || "📘"}</span>
            <div>
              <h1 className="text-[22px] font-semibold tracking-tight">{activeSubject.name}</h1>
              <p className="text-[12px] font-mono text-[var(--ink-secondary)]">
                {subNotes.length} notes · {subEvents.length} scheduled blocks
              </p>
            </div>
          </div>
          <Link
            href={`/notes?new=1&subject=${activeSubject.id}`}
            className="h-8 px-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-[12px] font-medium rounded-md flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Add Note to Subject
          </Link>
        </div>

        <div className="flex items-center gap-1 border-b border-[var(--border-hairline)] pb-2">
          {[
            { id: "notes" as const, label: "Notes" },
            { id: "table" as const, label: "Syllabus Table" },
            { id: "kanban" as const, label: "Kanban Board" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSubView(tab.id)}
              className={`px-3 py-1.5 text-[12px] rounded-md cursor-pointer ${
                subView === tab.id ? "bg-[var(--bg-hover)] font-medium text-[var(--ink-primary)]" : "text-[var(--ink-secondary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {subView === "notes" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subNotes.map((n) => (
              <Link
                key={n.id}
                href={`/notes?id=${n.id}`}
                className="p-4 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg hover:border-[var(--accent)] transition-all hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-medium truncate">{n.title || "Untitled Note"}</span>
                  {n.pinned && <Pin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />}
                </div>
                <div className="text-[11px] font-mono text-[var(--ink-secondary)] mt-1">
                  {new Date(n.updatedAt).toLocaleDateString()}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <SubjectDatabaseView subjectId={activeSubject.id} mode={subView} />
        )}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Subjects Hub</h1>
          <p className="text-[13px] text-[var(--ink-secondary)]">Modular workspaces for your courses, projects, and domains</p>
        </div>
      </div>

      <motion.div
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.04 } } }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {subjects.map((sub) => {
          const noteCount = notes.filter((n) => n.subjectIds.includes(sub.id)).length;
          const eventCount = events.filter((e) => e.subjectId === sub.id).length;
          return (
            <motion.div
              key={sub.id}
              variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}
              onClick={() => setActiveSubjectId(sub.id)}
              onContextMenu={(e) => {
                e.preventDefault();
                setCtx({ open: true, x: e.clientX, y: e.clientY, sub });
              }}
              className="group relative bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-5 cursor-pointer hover:border-[var(--accent)] hover:-translate-y-0.5 transition-all overflow-hidden"
            >
              <div className="absolute top-0 left-0 right-0 h-1" style={{ backgroundColor: sub.color }} />
              <div className="flex items-start justify-between mb-4">
                <span className="text-2xl">{sub.icon || "📘"}</span>
                {sub.pinned && <Pin className="w-3.5 h-3.5 text-[var(--accent)]" />}
              </div>
              <h3 className="text-[15px] font-semibold truncate">{sub.name}</h3>
              <div className="flex items-center gap-3 mt-3 text-[11px] font-mono text-[var(--ink-secondary)]">
                <span className="flex items-center gap-1"><FileText className="w-3 h-3" /> {noteCount} notes</span>
                <span className="flex items-center gap-1"><CalendarDays className="w-3 h-3" /> {eventCount} events</span>
              </div>
            </motion.div>
          );
        })}

        {/* + New Subject Card */}
        {creating ? (
          <form
            onSubmit={handleCreate}
            className="bg-[var(--bg-surface)] border border-[var(--accent)] rounded-lg p-5 space-y-3"
          >
            <div className="flex gap-1.5 flex-wrap">
              {ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setNewIcon(ic)}
                  className={`w-7 h-7 rounded text-sm cursor-pointer ${newIcon === ic ? "bg-[var(--bg-hover)] border border-[var(--border-hairline)]" : ""}`}
                >
                  {ic}
                </button>
              ))}
            </div>
            <input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Subject name..."
              className="w-full h-8 px-2.5 text-[13px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded focus:outline-none"
            />
            <div className="flex gap-2">
              <button type="submit" className="h-7 px-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-[12px] rounded cursor-pointer">
                Create
              </button>
              <button type="button" onClick={() => setCreating(false)} className="h-7 px-3 text-[12px] text-[var(--ink-secondary)] cursor-pointer">
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button
            onClick={() => setCreating(true)}
            className="min-h-[136px] border border-dashed border-[var(--border-hairline)] rounded-lg p-5 flex flex-col items-center justify-center gap-2 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--accent)] transition-colors cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            <span className="text-[13px] font-medium">New Subject</span>
          </button>
        )}
      </motion.div>

      <ContextMenu
        open={ctx.open}
        x={ctx.x}
        y={ctx.y}
        items={menuItems}
        onClose={() => setCtx((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
