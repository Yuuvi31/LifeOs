"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { useVaultData } from "@/context/VaultDataContext";
import { useAuth } from "@/context/AuthContext";
import { TiptapEditor } from "@/components/TiptapEditor";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), { ssr: false });

export default function GraphPage() {
  const { notes, subjects, saveNote } = useVaultData();
  const { theme } = useAuth();

  const [filterSubject, setFilterSubject] = useState<string>("all");
  const [showWikilinks, setShowWikilinks] = useState(true);
  const [showTopicEdges, setShowTopicEdges] = useState(true);
  const [hoverNodeId, setHoverNodeId] = useState<string | null>(null);
  const [drawerNoteId, setDrawerNoteId] = useState<string | null>(null);

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const graphData = useMemo(() => {
    const filtered =
      filterSubject === "all"
        ? notes
        : notes.filter((n) => n.subjectIds.includes(filterSubject));

    const links: { source: string; target: string; type: "wiki" | "topic" }[] = [];
    const degree = new Map<string, number>();

    for (let i = 0; i < filtered.length; i++) {
      for (let j = i + 1; j < filtered.length; j++) {
        const a = filtered[i];
        const b = filtered[j];
        const aLinksB = a.content.includes(`[[${b.title}]]`) || b.content.includes(`[[${a.title}]]`);
        if (showWikilinks && aLinksB) {
          links.push({ source: a.id, target: b.id, type: "wiki" });
          degree.set(a.id, (degree.get(a.id) || 0) + 1);
          degree.set(b.id, (degree.get(b.id) || 0) + 1);
        } else if (showTopicEdges) {
          const sharedSub = a.subjectIds.some((s) => b.subjectIds.includes(s));
          const sharedTag = a.tags.some((t) => b.tags.includes(t));
          if (sharedSub || sharedTag) {
            links.push({ source: a.id, target: b.id, type: "topic" });
            degree.set(a.id, (degree.get(a.id) || 0) + 1);
            degree.set(b.id, (degree.get(b.id) || 0) + 1);
          }
        }
      }
    }

    const nodes = filtered.map((n) => {
      const primarySub = n.subjectIds[0] ? subjectMap.get(n.subjectIds[0]) : undefined;
      return {
        id: n.id,
        name: n.title || "Untitled",
        color: primarySub?.color || "#2563EB",
        val: 3 + (degree.get(n.id) || 0) * 1.5,
      };
    });

    return { nodes, links };
  }, [notes, filterSubject, showWikilinks, showTopicEdges, subjectMap]);

  const drawerNote = useMemo(
    () => notes.find((n) => n.id === drawerNoteId) || null,
    [notes, drawerNoteId]
  );

  return (
    <div className="relative h-[calc(100vh-3rem)] w-full overflow-hidden bg-[var(--bg-canvas)]">
      {/* Controls */}
      <div className="absolute top-4 left-4 z-10 flex flex-wrap items-center gap-2 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-md p-2">
        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
          className="h-7 px-2 text-[12px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded focus:outline-none"
        >
          <option value="all">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <label className="flex items-center gap-1.5 text-[12px] px-2 cursor-pointer">
          <input
            type="checkbox"
            checked={showWikilinks}
            onChange={(e) => setShowWikilinks(e.target.checked)}
          />
          <span>Wikilinks</span>
        </label>

        <label className="flex items-center gap-1.5 text-[12px] px-2 cursor-pointer">
          <input
            type="checkbox"
            checked={showTopicEdges}
            onChange={(e) => setShowTopicEdges(e.target.checked)}
          />
          <span>Topic Edges</span>
        </label>
      </div>

      <ForceGraph2D
        graphData={graphData}
        backgroundColor={theme === "dark" ? "#0C0C0C" : "#FBFBFB"}
        nodeLabel="name"
        nodeColor={(node: { id?: string | number; color?: string }) => {
          if (!hoverNodeId || hoverNodeId === node.id) return node.color || "#2563EB";
          return theme === "dark" ? "#262626" : "#E5E5E5";
        }}
        linkLineDash={(link: Record<string, unknown>) => (link.type === "topic" ? [4, 4] : null)}
        linkColor={() => (theme === "dark" ? "#2E2E2E" : "#D4D4D4")}
        onNodeHover={(node: { id?: string | number } | null) =>
          setHoverNodeId(node?.id ? String(node.id) : null)
        }
        onNodeClick={(node: { id?: string | number }) => {
          if (node.id) setDrawerNoteId(String(node.id));
        }}
      />

      {/* Craft Slide-Over Drawer */}
      <AnimatePresence>
        {drawerNote && (
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
            className="fixed top-12 right-0 bottom-0 z-30 w-full max-w-[460px] bg-[var(--bg-surface)] border-l border-[var(--border-hairline)] flex flex-col p-6 overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-secondary)]">
                Live Graph Note
              </span>
              <button
                onClick={() => setDrawerNoteId(null)}
                className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              value={drawerNote.title}
              onChange={(e) =>
                saveNote({ ...drawerNote, title: e.target.value, updatedAt: Date.now() })
              }
              className="text-[22px] font-semibold bg-transparent focus:outline-none mb-4"
            />
            <TiptapEditor
              content={drawerNote.content}
              onChange={(html) =>
                saveNote({ ...drawerNote, content: html, updatedAt: Date.now() })
              }
              allNotes={notes}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
