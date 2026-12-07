"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  addEdge,
  useNodesState,
  useEdgesState,
  type Connection,
  type Node,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Plus, StickyNote, X } from "lucide-react";
import { useVaultData } from "@/context/VaultDataContext";
import { TiptapEditor } from "@/components/TiptapEditor";

export default function CanvasPage() {
  const { canvases, notes, subjects, saveCanvas, saveNote } = useVaultData();
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [drawerNoteId, setDrawerNoteId] = useState<string | null>(null);

  const activeCanvas = canvases[0] || { id: "main-canvas", name: "Main Whiteboard", nodes: [], edges: [], updatedAt: Date.now() };

  useEffect(() => {
    if (canvases[0]) {
      setNodes((canvases[0].nodes as Node[]) || []);
      setEdges((canvases[0].edges as Edge[]) || []);
    }
  }, [canvases[0]?.id]);

  const persist = useCallback(
    (nextNodes: Node[], nextEdges: Edge[]) => {
      saveCanvas({ ...activeCanvas, nodes: nextNodes, edges: nextEdges, updatedAt: Date.now() });
    },
    [activeCanvas, saveCanvas]
  );

  const onConnect = useCallback(
    (params: Connection) => {
      setEdges((eds) => {
        const next = addEdge({ ...params, animated: true, style: { stroke: "#3B82F6" } }, eds);
        persist(nodes, next);
        return next;
      });
    },
    [nodes, persist, setEdges]
  );

  const addSticky = () => {
    const text = prompt("Sticky note text:");
    if (!text?.trim()) return;
    const node: Node = {
      id: `sticky-${Date.now()}`,
      position: { x: 150 + Math.random() * 200, y: 150 + Math.random() * 200 },
      data: { label: text.trim() },
      style: { background: "#111113", color: "#FAFAFA", border: "1px solid #27272A", borderRadius: 6, padding: 10 },
    };
    const next = [...nodes, node];
    setNodes(next);
    persist(next, edges);
  };

  const addNoteNode = (noteId: string) => {
    const n = notes.find((x) => x.id === noteId);
    if (!n) return;
    const node: Node = {
      id: `note-${n.id}-${Date.now()}`,
      position: { x: 200 + Math.random() * 200, y: 120 + Math.random() * 200 },
      data: { label: `📄 ${n.title || "Untitled"}`, noteId: n.id },
      style: { background: "#111113", color: "#FAFAFA", border: "1px solid #3B82F6", borderRadius: 6, padding: 10 },
    };
    const next = [...nodes, node];
    setNodes(next);
    persist(next, edges);
  };

  const drawerNote = notes.find((n) => n.id === drawerNoteId) || null;

  return (
    <div className="relative h-[calc(100vh-3rem)] w-full bg-[#09090B]">
      <div className="absolute top-4 left-4 z-10 flex flex-wrap items-center gap-2 bg-[#111113] border border-[#27272A] rounded-md p-2">
        <button onClick={addSticky} className="h-7 px-2.5 text-[12px] border border-[#27272A] rounded hover:bg-[#18181B] flex items-center gap-1 cursor-pointer">
          <StickyNote className="w-3.5 h-3.5 text-[#3B82F6]" /> Sticky
        </button>
        <select
          onChange={(e) => {
            if (e.target.value) addNoteNode(e.target.value);
            e.target.value = "";
          }}
          className="h-7 px-2 text-[12px] bg-[#09090B] border border-[#27272A] rounded"
        >
          <option value="">+ Drop Note...</option>
          {notes.slice(0, 15).map((n) => (
            <option key={n.id} value={n.id}>{n.title || "Untitled"}</option>
          ))}
        </select>
        <span className="text-[11px] font-mono text-[#A1A1AA] px-1">
          {subjects.length} subjects · Double-click note to edit
        </span>
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeDragStop={() => persist(nodes, edges)}
        onNodeDoubleClick={(_e, node) => {
          if (node.data?.noteId) setDrawerNoteId(String(node.data.noteId));
        }}
        fitView
      >
        <Background color="#27272A" gap={20} />
        <Controls />
      </ReactFlow>

      {drawerNote && (
        <div className="fixed top-12 right-0 bottom-0 z-30 w-full max-w-[440px] bg-[#111113] border-l border-[#27272A] p-6 overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[11px] font-mono text-[#A1A1AA]">CANVAS NOTE</span>
            <button onClick={() => setDrawerNoteId(null)} className="p-1 hover:bg-[#18181B] rounded cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <input
            value={drawerNote.title}
            onChange={(e) => saveNote({ ...drawerNote, title: e.target.value, updatedAt: Date.now() })}
            className="text-[20px] font-semibold bg-transparent focus:outline-none mb-4 w-full"
          />
          <TiptapEditor
            content={drawerNote.content}
            onChange={(html) => saveNote({ ...drawerNote, content: html, updatedAt: Date.now() })}
            allNotes={notes}
          />
        </div>
      )}
    </div>
  );
}
