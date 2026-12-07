"use client";

import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, Send, BookOpen, BrainCircuit, Network } from "lucide-react";
import { GoogleGenAI } from "@google/genai";
import { useVaultData } from "@/context/VaultDataContext";

interface AiStudioDrawerProps {
  open: boolean;
  onClose: () => void;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function AiStudioDrawer({ open, onClose }: AiStudioDrawerProps) {
  const { notes, subjects } = useVaultData();
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<{ role: "user" | "model"; text: string }[]>([]);
  const [streaming, setStreaming] = useState(false);

  const contextNotes = useMemo(() => {
    const bySubject = notes.filter((n) =>
      n.subjectIds.some((sid) => selectedSubjectIds.includes(sid))
    );
    const byId = notes.filter((n) => selectedNoteIds.includes(n.id));
    const map = new Map<string, typeof notes[0]>();
    [...bySubject, ...byId].forEach((n) => map.set(n.id, n));
    return Array.from(map.values());
  }, [notes, selectedSubjectIds, selectedNoteIds]);

  const wordCount = useMemo(() => {
    return contextNotes.reduce((acc, n) => acc + stripHtml(n.content).split(/\s+/).filter(Boolean).length, 0);
  }, [contextNotes]);

  const toggleSubject = (id: string) => {
    setSelectedSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleNote = (id: string) => {
    setSelectedNoteIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const runPrompt = async (userText: string) => {
    if (!userText.trim() || streaming) return;
    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
      setMessages((prev) => [...prev, { role: "model", text: "Missing NEXT_PUBLIC_GEMINI_API_KEY." }]);
      return;
    }

    setMessages((prev) => [...prev, { role: "user", text: userText }, { role: "model", text: "" }]);
    setPrompt("");
    setStreaming(true);

    try {
      const ai = new GoogleGenAI({ apiKey });
      const contextBlock = contextNotes
        .map((n) => `### Note: ${n.title || "Untitled"}\n${stripHtml(n.content)}`)
        .join("\n\n");

      const systemInstruction = `You are LifeOS AI Studio, a strict NotebookLM-style study assistant. Answer ONLY using the provided notes. Always cite the exact [[Note Title]] where information came from. If the notes do not contain the answer, say so clearly.\n\nSELECTED NOTES CONTEXT:\n${contextBlock || "(No notes selected)"}`;

      const response = await ai.models.generateContentStream({
        model: "gemini-3.5-flash-lite",
        contents: userText,
        config: { systemInstruction },
      });

      let fullText = "";
      for await (const chunk of response) {
        fullText += chunk.text || "";
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = { role: "model", text: fullText };
          return copy;
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gemini request failed";
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = { role: "model", text: `Error: ${msg}` };
        return copy;
      });
    } finally {
      setStreaming(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
          className="fixed top-0 right-0 bottom-0 z-40 w-full max-w-[440px] bg-[var(--bg-surface)] border-l border-[var(--border-hairline)] flex flex-col"
        >
          <div className="h-12 px-4 border-b border-[var(--border-hairline)] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--accent)]" />
              <span className="text-[14px] font-semibold">AI Studio</span>
              <span className="text-[11px] font-mono text-[var(--ink-secondary)]">
                {contextNotes.length} notes · ~{wordCount} words
              </span>
            </div>
            <button onClick={onClose} className="p-1.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 border-b border-[var(--border-hairline)] space-y-2 max-h-[180px] overflow-y-auto shrink-0">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-secondary)]">
              Context Picker
            </div>
            <div className="flex flex-wrap gap-1.5">
              {subjects.map((s) => {
                const active = selectedSubjectIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    onClick={() => toggleSubject(s.id)}
                    className={`px-2 py-0.5 text-[11px] rounded border cursor-pointer transition-colors ${
                      active
                        ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                        : "border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    {s.name}
                  </button>
                );
              })}
              {notes.slice(0, 8).map((n) => {
                const active = selectedNoteIds.includes(n.id);
                return (
                  <button
                    key={n.id}
                    onClick={() => toggleNote(n.id)}
                    className={`px-2 py-0.5 text-[11px] rounded border cursor-pointer truncate max-w-[140px] ${
                      active
                        ? "bg-[var(--ink-primary)] text-[var(--bg-canvas)] border-[var(--ink-primary)]"
                        : "border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    {n.title || "Untitled"}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="px-3 py-2 border-b border-[var(--border-hairline)] flex gap-1.5 overflow-x-auto shrink-0">
            <button
              onClick={() => runPrompt("Generate 5 conceptual active-recall quiz questions from the selected notes, plus include any Question :: Answer flashcards found.")}
              className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] border border-[var(--border-hairline)] rounded hover:bg-[var(--bg-hover)] whitespace-nowrap cursor-pointer"
            >
              <BrainCircuit className="w-3.5 h-3.5 text-[var(--accent)]" />
              Active Recall Quiz
            </button>
            <button
              onClick={() => runPrompt("Synthesize conceptual connections between the selected notes/subjects and suggest specific [[wikilinks]] I should add.")}
              className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] border border-[var(--border-hairline)] rounded hover:bg-[var(--bg-hover)] whitespace-nowrap cursor-pointer"
            >
              <Network className="w-3.5 h-3.5 text-[var(--accent)]" />
              Synthesize & Connect
            </button>
            <button
              onClick={() => runPrompt("Summarize the core takeaways from these notes with citations.")}
              className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] border border-[var(--border-hairline)] rounded hover:bg-[var(--bg-hover)] whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
              Summarize
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="text-[13px] text-[var(--ink-secondary)] text-center mt-12">
                Select subjects or notes above, then ask a question or run a study action.
              </div>
            )}
            {messages.map((m, i) => (
              <div
                key={i}
                className={`text-[13px] leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "bg-[var(--bg-hover)] border border-[var(--border-hairline)] rounded-md p-3 ml-6"
                    : "text-[var(--ink-primary)]"
                }`}
              >
                {m.text || (streaming && i === messages.length - 1 ? "Thinking..." : "")}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runPrompt(prompt);
            }}
            className="p-3 border-t border-[var(--border-hairline)] flex items-center gap-2 shrink-0"
          >
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask grounded questions about your notes..."
              className="flex-1 h-9 px-3 text-[13px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-md focus:outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              disabled={streaming || !prompt.trim()}
              className="h-9 px-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] rounded-md flex items-center justify-center disabled:opacity-40 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
