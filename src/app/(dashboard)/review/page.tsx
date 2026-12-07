"use client";

import React, { useMemo, useState, useEffect, useCallback } from "react";
import { RotateCw, CheckCircle2 } from "lucide-react";
import { useVaultData } from "@/context/VaultDataContext";
import type { Flashcard } from "@/lib/types";

function sm2(card: Flashcard, quality: 1 | 2 | 3 | 4): Flashcard {
  // Map 1(Again)->1, 2(Hard)->3, 3(Good)->4, 4(Easy)->5
  const q = quality === 1 ? 1 : quality === 2 ? 3 : quality === 3 ? 4 : 5;
  let { easeFactor, intervalDays, repetitions } = card;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 6;
    else intervalDays = Math.round(intervalDays * easeFactor);
    repetitions += 1;
  }

  easeFactor = Math.max(1.3, easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  const next = new Date();
  next.setDate(next.getDate() + intervalDays);

  return {
    ...card,
    easeFactor,
    intervalDays,
    repetitions,
    nextReviewDate: next.toISOString().slice(0, 10),
  };
}

export default function ReviewPage() {
  const { notes, flashcards, saveFlashcard, recordActivity } = useVaultData();
  const [flipped, setFlipped] = useState(false);
  const today = new Date().toISOString().slice(0, 10);

  const dueCards = useMemo(() => {
    const fcMap = new Map(flashcards.map((c) => [c.id, c]));
    const extracted: Flashcard[] = [];

    for (const n of notes) {
      const plain = n.content.replace(/<[^>]+>/g, "\n");
      const lines = plain.split("\n");
      lines.forEach((line, idx) => {
        if (!line.includes("::")) return;
        const [q, ...rest] = line.split("::");
        const question = q.trim();
        const answer = rest.join("::").trim();
        if (!question || !answer) return;
        const id = `fc-${n.id}-${idx}`;
        const existing = fcMap.get(id);
        extracted.push(
          existing || {
            id,
            noteId: n.id,
            noteTitle: n.title || "Untitled",
            question,
            answer,
            easeFactor: 2.5,
            intervalDays: 0,
            repetitions: 0,
            nextReviewDate: today,
          }
        );
      });
    }

    return extracted.filter((c) => c.nextReviewDate <= today);
  }, [notes, flashcards, today]);

  const current = dueCards[0] || null;

  const rate = useCallback(
    (q: 1 | 2 | 3 | 4) => {
      if (!current) return;
      saveFlashcard(sm2(current, q));
      recordActivity("focus");
      setFlipped(false);
    },
    [current, saveFlashcard, recordActivity]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (flipped && ["1", "2", "3", "4"].includes(e.key)) {
        rate(Number(e.key) as 1 | 2 | 3 | 4);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipped, rate]);

  return (
    <div className="max-w-2xl mx-auto p-6 md:p-10 min-h-[calc(100vh-3rem)] flex flex-col justify-center">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Spaced Repetition</h1>
          <p className="text-[12px] font-mono text-[var(--ink-secondary)]">{dueCards.length} cards due today</p>
        </div>
        <span className="text-[11px] font-mono text-[var(--ink-secondary)]">Space to flip · 1–4 to rate</span>
      </div>

      {!current ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-12 text-center space-y-3">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
          <p className="text-[15px] font-medium">All caught up for today</p>
          <p className="text-[13px] text-[var(--ink-secondary)]">
            Add <code className="font-mono">Question :: Answer</code> lines in any note to create cards.
          </p>
        </div>
      ) : (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-8 space-y-6">
          <div className="text-[11px] font-mono text-[var(--ink-secondary)]">From: {current.noteTitle}</div>
          <div className="text-[18px] font-medium leading-relaxed min-h-[80px]">{current.question}</div>

          {flipped ? (
            <div className="pt-4 border-t border-[var(--border-hairline)] space-y-6">
              <div className="text-[15px] text-[var(--ink-primary)] leading-relaxed">{current.answer}</div>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { q: 1 as const, label: "1 · Again", sub: "1d" },
                  { q: 2 as const, label: "2 · Hard", sub: "3d" },
                  { q: 3 as const, label: "3 · Good", sub: `${Math.max(1, current.intervalDays || 1)}d` },
                  { q: 4 as const, label: "4 · Easy", sub: `${Math.max(4, current.intervalDays * 2)}d` },
                ].map((btn) => (
                  <button
                    key={btn.q}
                    onClick={() => rate(btn.q)}
                    className="py-2 px-3 border border-[var(--border-hairline)] rounded-md hover:bg-[var(--bg-hover)] text-center cursor-pointer"
                  >
                    <div className="text-[12px] font-medium">{btn.label}</div>
                    <div className="text-[10px] font-mono text-[var(--ink-secondary)]">{btn.sub}</div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <button
              onClick={() => setFlipped(true)}
              className="w-full h-10 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-[13px] font-medium rounded-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" /> Show Answer (Space)
            </button>
          )}
        </div>
      )}
    </div>
  );
}
