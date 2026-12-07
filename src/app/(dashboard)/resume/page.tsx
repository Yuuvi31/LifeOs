"use client";

import React, { useRef, useState, useEffect } from "react";
import { Printer, Plus, Download, Upload, AlertTriangle } from "lucide-react";
import { useVaultData } from "@/context/VaultDataContext";
import type { ResumeData, ResumeEntry } from "@/lib/types";

export default function ResumePage() {
  const { resume, saveResume } = useVaultData();
  const sheetRef = useRef<HTMLDivElement>(null);
  const [tighten, setTighten] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    if (!sheetRef.current) return;
    const check = () => {
      if (sheetRef.current) {
        // 297mm at 96dpi ~ 1122px
        setOverflows(sheetRef.current.scrollHeight > 1122);
      }
    };
    check();
    const obs = new ResizeObserver(check);
    obs.observe(sheetRef.current);
    return () => obs.disconnect();
  }, [resume, tighten]);

  const activeId = resume.activeProfileId;

  const updateHeader = (field: keyof ResumeData["header"], val: string) => {
    saveResume({ ...resume, header: { ...resume.header, [field]: val } });
  };

  const addProfile = () => {
    const name = prompt("New Resume Profile Name (e.g., ML Engineer):");
    if (!name?.trim()) return;
    const id = `prof-${Date.now()}`;
    saveResume({
      ...resume,
      profiles: [...resume.profiles, { id, name: name.trim() }],
      activeProfileId: id,
    });
  };

  const addEntry = (section: "education" | "experience" | "projects") => {
    const entry: ResumeEntry = {
      id: `ent-${Date.now()}`,
      title: section === "education" ? "University Name" : "Role / Project Title",
      subtitle: section === "education" ? "B.Tech in Computer Science" : "Organization / Tech Stack",
      date: "2024 – Present",
      bullets: [{ id: `b-${Date.now()}`, text: "Built high-impact feature...", enabledIn: [activeId] }],
      enabledIn: [activeId],
    };
    saveResume({ ...resume, [section]: [...resume[section], entry] });
  };

  const toggleEntry = (section: "education" | "experience" | "projects", entryId: string) => {
    saveResume({
      ...resume,
      [section]: resume[section].map((e) => {
        if (e.id !== entryId) return e;
        const on = e.enabledIn.includes(activeId);
        return { ...e, enabledIn: on ? e.enabledIn.filter((p) => p !== activeId) : [...e.enabledIn, activeId] };
      }),
    });
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(resume, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `resume-${activeId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ResumeData;
        saveResume(parsed);
      } catch {
        alert("Invalid JSON file");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="h-[calc(100vh-3rem)] flex flex-col lg:flex-row">
      {/* Left: 45% Structured Editor */}
      <div className="no-print w-full lg:w-[45%] border-r border-[var(--border-hairline)] overflow-y-auto p-6 space-y-6 bg-[var(--bg-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <select
              value={activeId}
              onChange={(e) => saveResume({ ...resume, activeProfileId: e.target.value })}
              className="h-8 px-2.5 text-[13px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-md"
            >
              {resume.profiles.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <button onClick={addProfile} className="h-8 px-2.5 border border-[var(--border-hairline)] rounded-md text-[12px] hover:bg-[var(--bg-hover)] cursor-pointer">
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button onClick={exportJson} className="h-8 px-2.5 border border-[var(--border-hairline)] rounded-md text-[12px] flex items-center gap-1 hover:bg-[var(--bg-hover)] cursor-pointer">
              <Download className="w-3.5 h-3.5" /> JSON
            </button>
            <label className="h-8 px-2.5 border border-[var(--border-hairline)] rounded-md text-[12px] flex items-center gap-1 hover:bg-[var(--bg-hover)] cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Import
              <input type="file" accept=".json" onChange={importJson} className="hidden" />
            </label>
            <button
              onClick={() => window.print()}
              className="h-8 px-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] rounded-md text-[12px] font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Export PDF
            </button>
          </div>
        </div>

        {overflows && (
          <div className="flex items-center justify-between px-3 py-2 rounded-md border border-amber-500/30 bg-amber-500/10 text-[12px] text-amber-600 dark:text-amber-400">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" /> Exceeds 1 A4 page (297mm)
            </span>
            <button onClick={() => setTighten((v) => !v)} className="underline font-medium cursor-pointer">
              {tighten ? "Normal Spacing" : "Tighten Spacing"}
            </button>
          </div>
        )}

        {/* Header Fields */}
        <div className="space-y-2">
          <h2 className="text-[12px] font-mono uppercase tracking-wider text-[var(--ink-secondary)]">Header</h2>
          <div className="grid grid-cols-2 gap-2">
            {(["name", "email", "phone", "location", "github", "linkedin"] as const).map((f) => (
              <input
                key={f}
                value={resume.header[f]}
                onChange={(e) => updateHeader(f, e.target.value)}
                placeholder={f}
                className="h-8 px-2.5 text-[12px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded"
              />
            ))}
          </div>
        </div>

        {/* Sections */}
        {(["education", "experience", "projects"] as const).map((sec) => (
          <div key={sec} className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-[12px] font-mono uppercase tracking-wider text-[var(--ink-secondary)]">{sec}</h2>
              <button onClick={() => addEntry(sec)} className="text-[12px] text-[var(--accent)] flex items-center gap-1 cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            {resume[sec].map((entry) => {
              const enabled = entry.enabledIn.includes(activeId);
              return (
                <div key={entry.id} className="p-3 border border-[var(--border-hairline)] rounded-md space-y-2 bg-[var(--bg-canvas)]">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      value={entry.title}
                      onChange={(e) =>
                        saveResume({
                          ...resume,
                          [sec]: resume[sec].map((x) => (x.id === entry.id ? { ...x, title: e.target.value } : x)),
                        })
                      }
                      className="font-medium text-[13px] bg-transparent focus:outline-none flex-1"
                    />
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={() => toggleEntry(sec, entry.id)}
                      title="Include in active profile"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={entry.subtitle}
                      onChange={(e) =>
                        saveResume({
                          ...resume,
                          [sec]: resume[sec].map((x) => (x.id === entry.id ? { ...x, subtitle: e.target.value } : x)),
                        })
                      }
                      className="text-[12px] text-[var(--ink-secondary)] bg-transparent focus:outline-none"
                    />
                    <input
                      value={entry.date}
                      onChange={(e) =>
                        saveResume({
                          ...resume,
                          [sec]: resume[sec].map((x) => (x.id === entry.id ? { ...x, date: e.target.value } : x)),
                        })
                      }
                      className="text-[12px] text-right font-mono text-[var(--ink-secondary)] bg-transparent focus:outline-none"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Right: 55% Live A4 Sheet Preview */}
      <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-[var(--bg-canvas)] flex justify-center">
        <div
          ref={sheetRef}
          className={`print-only-sheet w-[210mm] min-h-[297mm] bg-white text-[#111111] border border-[#E5E5E5] ${
            tighten ? "p-[10mm] text-[10.5px] leading-[1.35]" : "p-[14mm] text-[11.5px] leading-[1.45]"
          }`}
        >
          <div className="border-b border-[#111111] pb-2 mb-3">
            <h1 className="text-[20px] font-bold tracking-tight">{resume.header.name}</h1>
            <div className="text-[10.5px] text-[#444444] flex flex-wrap gap-x-3 mt-0.5">
              {resume.header.email && <span>{resume.header.email}</span>}
              {resume.header.phone && <span>{resume.header.phone}</span>}
              {resume.header.location && <span>{resume.header.location}</span>}
              {resume.header.github && <span>{resume.header.github}</span>}
              {resume.header.linkedin && <span>{resume.header.linkedin}</span>}
            </div>
          </div>

          {(["education", "experience", "projects"] as const).map((sec) => {
            const items = resume[sec].filter((e) => e.enabledIn.includes(activeId));
            if (items.length === 0) return null;
            return (
              <div key={sec} className="mb-3">
                <h2 className="text-[11px] font-bold uppercase tracking-wider border-b border-[#D4D4D4] pb-0.5 mb-1.5">
                  {sec}
                </h2>
                <div className="space-y-2">
                  {items.map((item) => (
                    <div key={item.id}>
                      <div className="flex justify-between font-semibold">
                        <span>{item.title}</span>
                        <span className="font-mono text-[10px] font-normal">{item.date}</span>
                      </div>
                      <div className="text-[#444444] italic text-[10.5px]">{item.subtitle}</div>
                      <ul className="list-disc pl-4 mt-0.5 space-y-0.5">
                        {item.bullets
                          .filter((b) => b.enabledIn.includes(activeId))
                          .map((b) => (
                            <li key={b.id}>{b.text}</li>
                          ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
