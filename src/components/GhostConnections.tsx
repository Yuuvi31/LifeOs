"use client";

import React, { useMemo } from "react";
import { Sparkles, Link2 } from "lucide-react";
import type { Note } from "@/lib/types";

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .replace(/<[^>]+>/g, " ")
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 3)
  );
}

export function GhostConnections({
  activeNote,
  allNotes,
  onLinkNote,
}: {
  activeNote: Note;
  allNotes: Note[];
  onLinkNote: (title: string) => void;
}) {
  const suggestions = useMemo(() => {
    const activeTokens = tokenize(`${activeNote.title} ${activeNote.content}`);
    if (activeTokens.size === 0) return [];

    return allNotes
      .filter((n) => n.id !== activeNote.id && !activeNote.content.includes(`[[${n.title}]]`))
      .map((n) => {
        const tokens = tokenize(`${n.title} ${n.content}`);
        let overlap = 0;
        for (const t of activeTokens) {
          if (tokens.has(t)) overlap++;
        }
        return { note: n, score: overlap };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }, [activeNote, allNotes]);

  if (suggestions.length === 0) return null;

  return (
    <div className="pt-4 mt-6 border-t border-[var(--border-hairline)] space-y-2">
      <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[var(--ink-secondary)]">
        <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
        Ghost Connections
      </div>
      <div className="flex flex-wrap gap-2">
        {suggestions.map(({ note, score }) => (
          <button
            key={note.id}
            onClick={() => onLinkNote(note.title || "Untitled")}
            className="px-2.5 py-1 text-[12px] border border-[var(--border-hairline)] rounded hover:border-[var(--accent)] flex items-center gap-1.5 cursor-pointer"
          >
            <Link2 className="w-3 h-3 text-[var(--accent)]" />
            <span>+ Link [[{note.title || "Untitled"}]]</span>
            <span className="text-[10px] font-mono text-[var(--ink-secondary)]">({score})</span>
          </button>
        ))}
      </div>
    </div>
  );
}
