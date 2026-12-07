"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Plus, Trash2, Pin, Maximize2, Minimize2, Link2, Copy, Search, FolderOpen } from "lucide-react";
import { useVaultData } from "@/context/VaultDataContext";
import { TiptapEditor } from "@/components/TiptapEditor";
import { ContextMenu, type ContextMenuItem } from "@/components/ContextMenu";
import { GhostConnections } from "@/components/GhostConnections";
import type { Note } from "@/lib/types";

const SUBJECT_COLORS = ["#2563EB", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899"];

export default function NotesPage() {
  const { subjects, notes, saveNote, deleteNote, recordActivity } = useVaultData();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [noteCtx, setNoteCtx] = useState<{ open: boolean; x: number; y: number; note: Note | null }>({
    open: false,
    x: 0,
    y: 0,
    note: null,
  });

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
    const noteMenuItems: ContextMenuItem[] = noteCtx.note
    ? [
        {
          label: "Open",
          icon: <FolderOpen className="w-3.5 h-3.5" />,
          onClick: () => noteCtx.note && setActiveNoteId(noteCtx.note.id),
        },
        {
          label: noteCtx.note.pinned ? "Unpin" : "Pin",
          icon: <Pin className="w-3.5 h-3.5" />,
          onClick: () =>
            noteCtx.note && saveNote({ ...noteCtx.note, pinned: !noteCtx.note.pinned, updatedAt: Date.now() }),
        },
        {
          label: "Duplicate",
          icon: <Copy className="w-3.5 h-3.5" />,
          onClick: () => {
            if (!noteCtx.note) return;
            const id = `note-${Date.now()}`;
            saveNote({
              ...noteCtx.note,
              id,
              title: `${noteCtx.note.title} (Copy)`,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            });
            setActiveNoteId(id);
          },
        },
        {
          label: "Delete",
          icon: <Trash2 className="w-3.5 h-3.5" />,
          danger: true,
          onClick: () => {
            if (noteCtx.note) {
              if (activeNoteId === noteCtx.note.id) setActiveNoteId(null);
              deleteNote(noteCtx.note.id);
            }
          },
        },
      ]
    : [];

  return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return notes.filter((n) => {
      if (selectedSubjectId && !n.subjectIds.includes(selectedSubjectId)) return false;
      if (!q) return true;
      return n.title.toLowerCase().includes(q) || n.tags.some((t) => t.toLowerCase().includes(q));
    });
  }, [notes, selectedSubjectId, searchQuery]);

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
    const noteMenuItems: ContextMenuItem[] = noteCtx.note
    ? [
        {
          label: "Open",
          icon: <FolderOpen className="w-3.5 h-3.5" />,
          onClick: () => noteCtx.note && setActiveNoteId(noteCtx.note.id),
        },
        {
          label: noteCtx.note.pinned ? "Unpin" : "Pin",
          icon: <Pin className="w-3.5 h-3.5" />,
          onClick: () =>
            noteCtx.note && saveNote({ ...noteCtx.note, pinned: !noteCtx.note.pinned, updatedAt: Date.now() }),
        },
        {
          label: "Duplicate",
          icon: <Copy className="w-3.5 h-3.5" />,
          onClick: () => {
            if (!noteCtx.note) return;
            const id = `note-${Date.now()}`;
            saveNote({
              ...noteCtx.note,
              id,
              title: `${noteCtx.note.title} (Copy)`,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            });
            setActiveNoteId(id);
          },
        },
        {
          label: "Delete",
          icon: <Trash2 className="w-3.5 h-3.5" />,
          danger: true,
          onClick: () => {
            if (noteCtx.note) {
              if (activeNoteId === noteCtx.note.id) setActiveNoteId(null);
              deleteNote(noteCtx.note.id);
            }
          },
        },
      ]
    : [];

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

  const noteMenuItems: ContextMenuItem[] = noteCtx.note
    ? [
        {
          label: "Open",
          icon: <FolderOpen className="w-3.5 h-3.5" />,
          onClick: () => noteCtx.note && setActiveNoteId(noteCtx.note.id),
        },
        {
          label: noteCtx.note.pinned ? "Unpin" : "Pin",
          icon: <Pin className="w-3.5 h-3.5" />,
          onClick: () =>
            noteCtx.note && saveNote({ ...noteCtx.note, pinned: !noteCtx.note.pinned, updatedAt: Date.now() }),
        },
        {
          label: "Duplicate",
          icon: <Copy className="w-3.5 h-3.5" />,
          onClick: () => {
            if (!noteCtx.note) return;
            const id = `note-${Date.now()}`;
            saveNote({
              ...noteCtx.note,
              id,
              title: `${noteCtx.note.title} (Copy)`,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            });
            setActiveNoteId(id);
          },
        },
        {
          label: "Delete",
          icon: <Trash2 className="w-3.5 h-3.5" />,
          danger: true,
          onClick: () => {
            if (noteCtx.note) {
              if (activeNoteId === noteCtx.note.id) setActiveNoteId(null);
              deleteNote(noteCtx.note.id);
            }
          },
        },
      ]
    : [];

  return (
    <div className="h-[calc(100vh-3rem)] flex">
      {!focusMode && (
        <div className="w-64 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col shrink-0">
          <div className="p-3 border-b border-[var(--border-hairline)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-secondary)]">
                All Notes ({filteredNotes.length})
              </span>
              <button
                onClick={createNote}
                className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--accent)] cursor-pointer"
                title="New Note (Cmd+N)"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2 top-2 text-[var(--ink-secondary)]" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by title or #tag..."
                className="w-full h-7 pl-7 pr-2 text-[12px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
              <button
                onClick={() => setSelectedSubjectId(null)}
                className={`px-2 py-0.5 text-[11px] rounded cursor-pointer border ${
                  selectedSubjectId === null
                    ? "bg-[var(--bg-hover)] border-[var(--accent)] font-medium"
                    : "border-[var(--border-hairline)] text-[var(--ink-secondary)]"
                }`}
              >
                All
              </button>
              {subjects.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedSubjectId(s.id)}
                  className={`px-2 py-0.5 text-[11px] rounded cursor-pointer border truncate max-w-[100px] ${
                    selectedSubjectId === s.id
                      ? "bg-[var(--bg-hover)] border-[var(--accent)] font-medium"
                      : "border-[var(--border-hairline)] text-[var(--ink-secondary)]"
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
            {filteredNotes.map((n) => (
              <button
                key={n.id}
                onClick={() => setActiveNoteId(n.id)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setNoteCtx({ open: true, x: e.clientX, y: e.clientY, note: n });
                }}
                className={`w-full text-left px-2.5 py-2 rounded-md text-[13px] cursor-pointer ${
                  activeNote?.id === n.id
                    ? "bg-[var(--bg-hover)] font-medium text-[var(--ink-primary)]"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate">{n.title || "Untitled Note"}</span>
                  {n.pinned && <Pin className="w-3 h-3 text-[var(--accent)] shrink-0" />}
                </div>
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
                  const noteMenuItems: ContextMenuItem[] = noteCtx.note
    ? [
        {
          label: "Open",
          icon: <FolderOpen className="w-3.5 h-3.5" />,
          onClick: () => noteCtx.note && setActiveNoteId(noteCtx.note.id),
        },
        {
          label: noteCtx.note.pinned ? "Unpin" : "Pin",
          icon: <Pin className="w-3.5 h-3.5" />,
          onClick: () =>
            noteCtx.note && saveNote({ ...noteCtx.note, pinned: !noteCtx.note.pinned, updatedAt: Date.now() }),
        },
        {
          label: "Duplicate",
          icon: <Copy className="w-3.5 h-3.5" />,
          onClick: () => {
            if (!noteCtx.note) return;
            const id = `note-${Date.now()}`;
            saveNote({
              ...noteCtx.note,
              id,
              title: `${noteCtx.note.title} (Copy)`,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            });
            setActiveNoteId(id);
          },
        },
        {
          label: "Delete",
          icon: <Trash2 className="w-3.5 h-3.5" />,
          danger: true,
          onClick: () => {
            if (noteCtx.note) {
              if (activeNoteId === noteCtx.note.id) setActiveNoteId(null);
              deleteNote(noteCtx.note.id);
            }
          },
        },
      ]
    : [];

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

            <GhostConnections
              activeNote={activeNote}
              allNotes={notes}
              onLinkNote={(title) => setDraftContent((prev) => `${prev}<p>[[${title}]]</p>`)}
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
      <ContextMenu
        open={noteCtx.open}
        x={noteCtx.x}
        y={noteCtx.y}
        items={noteMenuItems}
        onClose={() => setNoteCtx((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
