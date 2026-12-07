"use client";

import React, { useState } from "react";
import { Plus, Trash2, ArrowRight } from "lucide-react";
import { useVaultData } from "@/context/VaultDataContext";
import type { SubjectItem, SubjectItemStatus, SubjectItemPriority } from "@/lib/types";

const STATUSES: SubjectItemStatus[] = ["Backlog", "In Progress", "Review", "Mastered"];

export function SubjectDatabaseView({
  subjectId,
  mode,
}: {
  subjectId: string;
  mode: "table" | "kanban";
}) {
  const { subjectItems, saveSubjectItem, deleteSubjectItem, saveEvent } = useVaultData();
  const [newTitle, setNewTitle] = useState("");
  const items = subjectItems.filter((i) => i.subjectId === subjectId);

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    saveSubjectItem({
      id: `si-${Date.now()}`,
      subjectId,
      title: newTitle.trim(),
      status: "Backlog",
      priority: "Med",
      confidence: 50,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    setNewTitle("");
  };

  const updateItem = (item: SubjectItem, patch: Partial<SubjectItem>) => {
    const updated = { ...item, ...patch, updatedAt: Date.now() };
    saveSubjectItem(updated);
    if (patch.dueDate) {
      saveEvent({
        id: `ev-si-${item.id}`,
        title: updated.title,
        date: patch.dueDate,
        startTime: "09:00",
        endTime: "10:00",
        subjectId,
        type: "Deadline",
        completed: updated.status === "Mastered",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={addItem} className="flex gap-2">
        <input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add syllabus topic, assignment, or milestone..."
          className="flex-1 h-9 px-3 text-[13px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-md"
        />
        <button
          type="submit"
          className="h-9 px-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-[12px] font-medium rounded-md flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
      </form>

      {mode === "table" ? (
        <div className="border border-[var(--border-hairline)] rounded-lg overflow-hidden bg-[var(--bg-surface)]">
          <table className="w-full text-[13px] text-left">
            <thead className="border-b border-[var(--border-hairline)] text-[11px] font-mono text-[var(--ink-secondary)]">
              <tr>
                <th className="p-3">Topic</th>
                <th className="p-3">Status</th>
                <th className="p-3">Priority</th>
                <th className="p-3">Due Date</th>
                <th className="p-3">Confidence</th>
                <th className="p-3 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {items.map((it) => (
                <tr key={it.id} className="hover:bg-[var(--bg-hover)]">
                  <td className="p-2.5">
                    <input
                      value={it.title}
                      onChange={(e) => updateItem(it, { title: e.target.value })}
                      className="w-full bg-transparent focus:outline-none"
                    />
                  </td>
                  <td className="p-2.5">
                    <select
                      value={it.status}
                      onChange={(e) => updateItem(it, { status: e.target.value as SubjectItemStatus })}
                      className="bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded px-2 py-1 text-[12px]"
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="p-2.5">
                    <select
                      value={it.priority}
                      onChange={(e) => updateItem(it, { priority: e.target.value as SubjectItemPriority })}
                      className="bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded px-2 py-1 text-[12px]"
                    >
                      {["Low", "Med", "High"].map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </td>
                  <td className="p-2.5">
                    <input
                      type="date"
                      value={it.dueDate || ""}
                      onChange={(e) => updateItem(it, { dueDate: e.target.value })}
                      className="bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded px-2 py-1 text-[12px] font-mono"
                    />
                  </td>
                  <td className="p-2.5 font-mono text-[12px]">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={it.confidence}
                      onChange={(e) => updateItem(it, { confidence: Number(e.target.value) })}
                      className="w-14 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded px-1.5 py-0.5"
                    />%
                  </td>
                  <td className="p-2.5">
                    <button onClick={() => deleteSubjectItem(it.id)} className="text-red-400 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {STATUSES.map((col) => (
            <div key={col} className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-3 space-y-2.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-secondary)] flex justify-between">
                <span>{col}</span>
                <span>{items.filter((i) => i.status === col).length}</span>
              </div>
              <div className="space-y-2">
                {items
                  .filter((i) => i.status === col)
                  .map((it) => {
                    const nextIdx = (STATUSES.indexOf(col) + 1) % STATUSES.length;
                    return (
                      <div key={it.id} className="p-3 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-md space-y-2">
                        <div className="text-[13px] font-medium">{it.title}</div>
                        <div className="flex items-center justify-between text-[11px] font-mono text-[var(--ink-secondary)]">
                          <span>{it.priority} · {it.confidence}%</span>
                          <button
                            onClick={() => updateItem(it, { status: STATUSES[nextIdx] })}
                            className="flex items-center gap-1 text-[var(--accent)] cursor-pointer"
                            title={`Move to ${STATUSES[nextIdx]}`}
                          >
                            Move <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
