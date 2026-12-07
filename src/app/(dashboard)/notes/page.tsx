"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Plus, Trash2, Pin, Maximize2, Minimize2, Link2, FolderPlus } from "lucide-react";
import { useVaultData } from "@/context/VaultDataContext";
import { TiptapEditor } from "@/components/TiptapEditor";
import type { Note } from "@/lib/types";

const SUBJECT_COLORS = ["#2563EB", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899"];

export default function NotesPage() {
  const { subjects, notes, saveSubject, saveNote, deleteNote, recordActivity } = useVaultData();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [tagInput, setTagInput] = useState("");

  const [draftTitle, setDraftTitle] = useState("");
  const [draftContent, setDraftContent] = useState("");

  useEffect(() => {
    const idParam = searchParams.get("id");
    const subParam = searchParams.get("subject");
    const isNew = searchParams.get("new");
    if (subParam) setSelectedSubjectId(subParam);
    if (idParam) setActiveNoteId(idParam);
    if (isNew === "1") {
      const id = `note-${Date.now()}`;
      const newNote: Note = {
        id,
        title: "Untitled Note",
        content: "",
        subjectIds: subParam ? [subParam] : [],
        tags: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      saveNote(newNote);
      recordActivity("note");
      setActiveNoteId(id);
      router.replace(`/notes?id=${id}`);
    }
  }, [searchParams]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setFocusMode((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filteredNotes = useMemo(() => {
    if (!selectedSubjectId) return notes;
    return notes.filter((n) => n.subjectIds.includes(selectedSubjectId));
  }, [notes, selectedSubjectId]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeNoteId) || filteredNotes[0] || null,
    [notes, activeNoteId, filteredNotes]
  );

  useEffect(() => {
    if (activeNote) {
      setDraftTitle(activeNote.title);
      setDraftContent(activeNote.content);
    }
  }, [activeNote?.id]);

  // 600ms debounced auto-save
  useEffect(() => {
    if (!activeNote) return;
    if (draftTitle === activeNote.title && draftContent === activeNote.content) return;
    const t = setTimeout(() => {
      saveNote({
        ...activeNote,
        title: draftTitle,
        content: draftContent,
        updatedAt: Date.now(),
      });
    }, 600);
    return () => clearTimeout(t);
  }, [draftTitle, draftContent, activeNote, saveNote]);

  const createNote = () => {
    const id = `note-${Date.now()}`;
    saveNote({
      id,
      title: "Untitled Note",
      content: "",
      subjectIds: selectedSubjectId ? [selectedSubjectId] : [],
      tags: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    recordActivity("note");
    setActiveNoteId(id);
  };

  const createSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    saveSubject({
      id: `sub-${Date.now()}`,
      name: newSubjectName.trim(),
      color: SUBJECT_COLORS[subjects.length % SUBJECT_COLORS.length],
      pinned: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    setNewSubjectName("");
  };

  const toggleNoteSubject = (subId: string) => {
    if (!activeNote) return;
    const exists = activeNote.subjectIds.includes(subId);
    const next = exists
      ? activeNote.subjectIds.filter((id) => id !== subId)
      : [...activeNote.subjectIds, subId];
    saveNote({ ...activeNote, subjectIds: next, updatedAt: Date.now() });
  };

  const addTag = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter" || !tagInput.trim() || !activeNote) return;
    e.preventDefault();
    const clean = tagInput.trim().replace(/^#/, "");
    if (!activeNote.tags.includes(clean)) {
      saveNote({ ...activeNote, tags: [...activeNote.tags, clean], updatedAt: Date.now() });
    }
    setTagInput("");
  };

  const backlinks = useMemo(() => {
    if (!activeNote) return [];
    const title = activeNote.title || "Untitled";
    return notes.filter(
      (n) =>
        n.id !== activeNote.id &&
        (n.content.includes(`[[${title}]]`) ||
          n.subjectIds.some((sid) => activeNote.subjectIds.includes(sid)))
    );
  }, [notes, activeNote]);

  return (
    <div className="h-[calc(100vh-3rem)] flex">
      {!focusMode && (
        <div className="w-64 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col shrink-0">
          <div className="p-3 border-b border-[var(--border-hairline)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-secondary)]">
                Subjects
              </span>
              <button
                onClick={createNote}
                className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--accent)] cursor-pointer"
                title="New Note"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={createSubject} className="flex gap-1">
              <input
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                placeholder="New subject..."
                className="flex-1 h-7 px-2 text-[12px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded focus:outline-none"
              />
              <button type="submit" className="h-7 px-2 border border-[var(--border-hairline)] rounded hover:bg-[var(--bg-hover)] cursor-pointer">
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
            </form>
            <div className="space-y-0.5 max-h-36 overflow-y-auto">
              <button
                onClick={() => setSelectedSubjectId(null)}
                className={`w-full text-left px-2 py-1 text-[12px] rounded cursor-pointer ${
                  selectedSubjectId === null ? "bg-[var(--bg-hover)] font-medium" : "text-[var(--ink-secondary)]"
                }`}
              >
                All Notes ({notes.length})
              </button>
              {subjects.map((s) => (
                <div key={s.id} className="flex items-center group">
                  <button
                    onClick={() => setSelectedSubjectId(s.id)}
                    className={`flex-1 flex items-center gap-2 text-left px-2 py-1 text-[12px] rounded cursor-pointer truncate ${
                      selectedSubjectId === s.id ? "bg-[var(--bg-hover)] font-medium" : "text-[var(--ink-secondary)]"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                    <span className="truncate">{s.name}</span>
                  </button>
                  <button
                    onClick={() => saveSubject({ ...s, pinned: !s.pinned })}
                    className={`p-1 opacity-0 group-hover:opacity-100 cursor-pointer ${s.pinned ? "opacity-100 text-[var(--accent)]" : "text-[var(--ink-secondary)]"}`}
                  >
                    <Pin className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
            {filteredNotes.map((n) => (
              <button
                key={n.id}
                onClick={() => setActiveNoteId(n.id)}
                className={`w-full text-left px-2.5 py-2 rounded-md text-[13px] cursor-pointer ${
                  activeNote?.id === n.id
                    ? "bg-[var(--bg-hover)] font-medium text-[var(--ink-primary)]"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
                }`}
              >
                <div className="truncate">{n.title || "Untitled Note"}</div>
                <div className="text-[10px] font-mono opacity-70 mt-0.5">
                  {new Date(n.updatedAt).toLocaleDateString()}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Editor Area */}
      <div className="flex-1 overflow-y-auto p-6 md:p-10">
        {!activeNote ? (
          <div className="h-full flex flex-col items-center justify-center text-[var(--ink-secondary)] text-[14px]">
            <p>Select or create a note to start writing.</p>
          </div>
        ) : (
          <div className="max-w-[72ch] mx-auto space-y-6">
            {/* Top Metadata Bar */}
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
              <div className="flex flex-wrap items-center gap-1.5">
                {subjects.map((s) => {
                  const active = activeNote.subjectIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      onClick={() => toggleNoteSubject(s.id)}
                      className={`px-2 py-0.5 text-[11px] rounded border cursor-pointer ${
                        active
                          ? "border-transparent text-white"
                          : "border-[var(--border-hairline)] text-[var(--ink-secondary)]"
                      }`}
                      style={active ? { backgroundColor: s.color } : undefined}
                    >
                      {s.name}
                    </button>
                  );
                })}
                {activeNote.tags.map((t) => (
                  <span key={t} className="px-2 py-0.5 text-[11px] font-mono bg-[var(--bg-hover)] rounded">
                    #{t}
                  </span>
                ))}
                <input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={addTag}
                  placeholder="+ #tag"
                  className="w-16 text-[11px] font-mono bg-transparent focus:outline-none text-[var(--ink-secondary)]"
                />
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => setFocusMode((v) => !v)}
                  className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-[var(--ink-secondary)] cursor-pointer"
                  title="Focus Mode (Cmd+Shift+F)"
                >
                  {focusMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => {
                    deleteNote(activeNote.id);
                    setActiveNoteId(null);
                  }}
                  className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-red-500 cursor-pointer"
                  title="Delete Note"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <input
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="Note Title"
              className="w-full text-[28px] font-semibold tracking-tight bg-transparent focus:outline-none"
            />

            <TiptapEditor
              content={draftContent}
              onChange={setDraftContent}
              allNotes={notes}
              onNavigateNote={(id) => setActiveNoteId(id)}
            />

            {/* Obsidian-Style Backlinks Footer */}
            {backlinks.length > 0 && (
              <div className="pt-6 mt-10 border-t border-[var(--border-hairline)]">
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[var(--ink-secondary)] mb-2">
                  <Link2 className="w-3.5 h-3.5" />
                  Connected Notes ({backlinks.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {backlinks.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => setActiveNoteId(b.id)}
                      className="px-2.5 py-1 text-[12px] border border-[var(--border-hairline)] rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      {b.title || "Untitled"}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
