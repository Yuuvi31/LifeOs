"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Link2, FileUp, Sparkles } from "lucide-react";
import { GoogleGenAI } from "@google/genai";
import { useVaultData } from "@/context/VaultDataContext";

interface QuickIngestModalProps {
  open: boolean;
  onClose: () => void;
}

interface ClippedResult {
  title: string;
  suggestedSubject: string;
  summaryBullets: string[];
  keyConcepts: string[];
  flashcards: string[];
  suggestedWikilinks: string[];
}

export function QuickIngestModal({ open, onClose }: QuickIngestModalProps) {
  const { subjects, saveNote, recordActivity } = useVaultData();
  const [url, setUrl] = useState("");
  const [rawText, setRawText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ClippedResult | null>(null);
  const [error, setError] = useState("");

  const extractPdf = async (file: File) => {
    setError("");
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
    const buf = await file.arrayBuffer();
    const doc = await pdfjs.getDocument({ data: buf }).promise;
    let text = "";
    for (let i = 1; i <= Math.min(doc.numPages, 15); i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map((it) => ("str" in it ? it.str : "")).join(" ") + "\n";
    }
    setRawText(text.slice(0, 15000));
  };

  const processClip = async () => {
    setError("");
    setLoading(true);
    try {
      let textToAnalyze = rawText;
      if (url.trim() && !textToAnalyze) {
        const res = await fetch("/api/clipper", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: url.trim() }),
        });
        const data = await res.json();
        if (data.error) throw new Error(data.error);
        textToAnalyze = data.text;
      }
      if (!textToAnalyze.trim()) throw new Error("Provide a URL or drop a PDF first.");

      const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
      if (!apiKey) throw new Error("Missing NEXT_PUBLIC_GEMINI_API_KEY");

      const ai = new GoogleGenAI({ apiKey });
      const subNames = subjects.map((s) => s.name).join(", ");
      const prompt = `Extract structured study notes from the following text. Match it to one of these existing subjects if relevant: [${subNames}]. Return ONLY valid JSON with keys: title (string), suggestedSubject (string), summaryBullets (string[]), keyConcepts (string[]), flashcards (string[] formatted as "Question :: Answer"), suggestedWikilinks (string[]).\n\nTEXT:\n${textToAnalyze}`;

      const resp = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: prompt,
        config: { responseMimeType: "application/json" },
      });

      const parsed = JSON.parse(resp.text || "{}") as ClippedResult;
      setResult(parsed);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to clip content");
    } finally {
      setLoading(false);
    }
  };

  const saveClippedNote = async () => {
    if (!result) return;
    const matchedSub = subjects.find(
      (s) => s.name.toLowerCase() === result.suggestedSubject?.toLowerCase()
    );
    const html = [
      `<h2>Summary</h2><ul>${(result.summaryBullets || []).map((b) => `<li>${b}</li>`).join("")}</ul>`,
      `<h2>Key Concepts</h2><ul>${(result.keyConcepts || []).map((c) => `<li>${c}</li>`).join("")}</ul>`,
      `<h2>Flashcards</h2>${(result.flashcards || []).map((f) => `<p>${f}</p>`).join("")}`,
      result.suggestedWikilinks?.length
        ? `<p>Related: ${result.suggestedWikilinks.map((w) => `[[${w}]]`).join(" ")}</p>`
        : "",
    ].join("");

    await saveNote({
      id: `note-${Date.now()}`,
      title: result.title || "Clipped Note",
      content: html,
      subjectIds: matchedSub ? [matchedSub.id] : [],
      tags: ["clipped"],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    recordActivity("note");
    setResult(null);
    setUrl("");
    setRawText("");
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--accent)]" />
                <h2 className="text-[15px] font-semibold">Quick Ingest Clipper</h2>
              </div>
              <button onClick={onClose} className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {!result ? (
              <>
                <div className="flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-[var(--ink-secondary)] shrink-0" />
                  <input
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="Paste article or YouTube URL..."
                    className="flex-1 h-9 px-3 text-[13px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-md"
                  />
                </div>

                <label className="flex flex-col items-center justify-center gap-1.5 p-5 border border-dashed border-[var(--border-hairline)] rounded-md cursor-pointer hover:border-[var(--accent)]">
                  <FileUp className="w-5 h-5 text-[var(--ink-secondary)]" />
                  <span className="text-[12px] text-[var(--ink-secondary)]">
                    {rawText ? "PDF text extracted! Ready to analyze." : "Or click to upload a PDF"}
                  </span>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => e.target.files?.[0] && extractPdf(e.target.files[0])}
                    className="hidden"
                  />
                </label>

                {error && <p className="text-[12px] text-red-400">{error}</p>}

                <button
                  onClick={processClip}
                  disabled={loading}
                  className="w-full h-9 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-[13px] font-medium rounded-md cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Extracting & Structuring..." : "Extract with Gemini"}
                </button>
              </>
            ) : (
              <div className="space-y-3">
                <div className="text-[14px] font-semibold">{result.title}</div>
                <div className="text-[11px] font-mono text-[var(--accent)]">
                  Subject: {result.suggestedSubject || "General"} · {result.flashcards?.length || 0} flashcards
                </div>
                <ul className="list-disc pl-4 text-[12px] text-[var(--ink-secondary)] space-y-1 max-h-40 overflow-y-auto">
                  {result.summaryBullets?.map((b, i) => <li key={i}>{b}</li>)}
                </ul>
                <button
                  onClick={saveClippedNote}
                  className="w-full h-9 bg-[var(--accent)] text-white text-[13px] font-medium rounded-md cursor-pointer"
                >
                  Save Encrypted Note
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
