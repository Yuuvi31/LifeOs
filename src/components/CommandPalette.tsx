"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Search, FileText, Hash, Sparkles, Lock, Moon, Sun, Plus } from "lucide-react";
import { useVaultData } from "@/context/VaultDataContext";
import { useAuth } from "@/context/AuthContext";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onOpenAi: () => void;
}

export function CommandPalette({ open, onClose, onOpenAi }: CommandPaletteProps) {
  const { notes, subjects } = useVaultData();
  const { lockVault, toggleTheme, theme } = useAuth();
  const router = useRouter();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const results = useMemo(() => {
    const q = query.toLowerCase().trim();
    const matchedNotes = notes
      .filter((n) => {
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .slice(0, 8);

    const matchedSubjects = subjects
      .filter((s) => !q || s.name.toLowerCase().includes(q))
      .slice(0, 4);

    return { matchedNotes, matchedSubjects };
  }, [query, notes, subjects]);

  const go = (path: string) => {
    router.push(path);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
          className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center pt-[16vh] px-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[540px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg overflow-hidden"
          >
            <div className="flex items-center gap-2.5 px-3.5 h-11 border-b border-[var(--border-hairline)]">
              <Search className="w-4 h-4 text-[var(--ink-secondary)]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes, subjects, #tags, or actions..."
                className="flex-1 bg-transparent text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)] focus:outline-none"
              />
              <kbd className="text-[11px] font-mono text-[var(--ink-secondary)] border border-[var(--border-hairline)] px-1.5 py-0.5 rounded">
                ESC
              </kbd>
            </div>

            <div className="max-h-[360px] overflow-y-auto p-2 space-y-3">
              <div>
                <div className="px-2 py-1 text-[11px] font-mono uppercase tracking-wider text-[var(--ink-secondary)]">
                  Quick Actions
                </div>
                <button
                  onClick={() => go("/notes?new=1")}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 text-[13px] rounded-md hover:bg-[var(--bg-hover)] text-left cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[var(--accent)]" />
                  <span>New Encrypted Note</span>
                </button>
                <button
                  onClick={() => {
                    onClose();
                    onOpenAi();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 text-[13px] rounded-md hover:bg-[var(--bg-hover)] text-left cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[var(--accent)]" />
                  <span>Open Gemini AI Studio</span>
                  <span className="ml-auto text-[11px] font-mono text-[var(--ink-secondary)]">⌘J</span>
                </button>
                <button
                  onClick={() => {
                    toggleTheme();
                    onClose();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 text-[13px] rounded-md hover:bg-[var(--bg-hover)] text-left cursor-pointer"
                >
                  {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                  <span>Toggle {theme === "light" ? "Dark" : "Light"} Mode</span>
                </button>
                <button
                  onClick={() => {
                    lockVault();
                    onClose();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 text-[13px] rounded-md hover:bg-[var(--bg-hover)] text-left cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>Lock Vault Now</span>
                  <span className="ml-auto text-[11px] font-mono text-[var(--ink-secondary)]">⌘L</span>
                </button>
              </div>

              {results.matchedNotes.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[11px] font-mono uppercase tracking-wider text-[var(--ink-secondary)]">
                    Notes
                  </div>
                  {results.matchedNotes.map((note) => (
                    <button
                      key={note.id}
                      onClick={() => go(`/notes?id=${note.id}`)}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 text-[13px] rounded-md hover:bg-[var(--bg-hover)] text-left cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-[var(--ink-secondary)] shrink-0" />
                      <span className="truncate flex-1">{note.title || "Untitled Note"}</span>
                      {note.tags.slice(0, 2).map((t) => (
                        <span key={t} className="text-[11px] font-mono text-[var(--ink-secondary)]">
                          #{t}
                        </span>
                      ))}
                    </button>
                  ))}
                </div>
              )}

              {results.matchedSubjects.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[11px] font-mono uppercase tracking-wider text-[var(--ink-secondary)]">
                    Subjects
                  </div>
                  {results.matchedSubjects.map((sub) => (
                    <button
                      key={sub.id}
                      onClick={() => go(`/notes?subject=${sub.id}`)}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 text-[13px] rounded-md hover:bg-[var(--bg-hover)] text-left cursor-pointer"
                    >
                      <Hash className="w-4 h-4 shrink-0" style={{ color: sub.color }} />
                      <span>{sub.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
