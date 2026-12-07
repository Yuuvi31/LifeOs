"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  LayoutGrid,
  FileText,
  CalendarDays,
  Target,
  Layers,
  Network,
  SquareStack,
  FileUser,
  Activity,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sparkles,
  Link2,
  Lock,
  Sun,
  Moon,
  Timer,
} from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useVaultData } from "@/context/VaultDataContext";
import { CommandPalette } from "@/components/CommandPalette";
import { AiStudioDrawer } from "@/components/AiStudioDrawer";
import { QuickIngestModal } from "@/components/QuickIngestModal";
import { DynamicIsland } from "@/components/DynamicIsland";

const NAV_GROUPS = [
  {
    label: "Core",
    items: [
      { href: "/", label: "Command Home", icon: Home },
      { href: "/calendar", label: "Calendar", icon: CalendarDays },
      { href: "/goals", label: "Goals & Quests", icon: Target },
    ],
  },
  {
    label: "Knowledge",
    items: [
      { href: "/subjects", label: "Subjects", icon: LayoutGrid },
      { href: "/notes", label: "All Notes", icon: FileText },
      { href: "/review", label: "Review Deck", icon: Layers },
    ],
  },
  {
    label: "Spatial & Tools",
    items: [
      { href: "/graph", label: "Brain Tree", icon: Network },
      { href: "/canvas", label: "Infinite Canvas", icon: SquareStack },
      { href: "/resume", label: "Resume", icon: FileUser },
      { href: "/tracker", label: "GH & CF Tracker", icon: Activity },
      { href: "/settings", label: "Vault Settings", icon: Settings },
    ],
  },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, vaultKey, loading, lockVault, theme, toggleTheme } = useAuth();
  const { syncState, recordActivity } = useVaultData();
  const router = useRouter();
  const pathname = usePathname();

  const [collapsed, setCollapsed] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [ingestOpen, setIngestOpen] = useState(false);

  // Built-in study timer in top bar
  const [timerRunning, setTimerRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);

  useEffect(() => {
    if (!loading && (!user || !vaultKey)) {
      router.replace("/login");
    }
  }, [loading, user, vaultKey, router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setAiOpen((v) => !v);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "i") {
        e.preventDefault();
        setIngestOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          recordActivity("focus");
          return 25 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, recordActivity]);

  if (loading || !user || !vaultKey) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[13px] font-mono text-[var(--ink-secondary)]">
        Decrypting vault...
      </div>
    );
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Collapsible Sidebar */}
      <aside
        className={`no-print shrink-0 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col transition-all duration-150 ${
          collapsed ? "w-[56px]" : "w-[240px]"
        }`}
      >
        <div className="h-12 px-3 border-b border-[var(--border-hairline)] flex items-center justify-between">
          {!collapsed && (
            <span className="text-[14px] font-semibold tracking-tight">LifeOS</span>
          )}
          <button
            onClick={() => setCollapsed((v) => !v)}
            className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-[var(--ink-secondary)] cursor-pointer"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 p-2 space-y-4 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-0.5">
              {!collapsed && (
                <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--ink-secondary)]">
                  {group.label}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] transition-colors ${
                      active
                        ? "text-[var(--ink-primary)] font-medium"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
                    }`}
                    title={collapsed ? item.label : undefined}
                  >
                    {active && (
                      <motion.div
                        layoutId="active-nav"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="absolute inset-0 bg-[var(--bg-hover)] rounded-md -z-0 border border-[var(--border-hairline)]"
                      />
                    )}
                    <Icon className={`relative z-10 w-4 h-4 shrink-0 ${active ? "text-[var(--accent)]" : ""}`} />
                    {!collapsed && <span className="relative z-10 truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-2 border-t border-[var(--border-hairline)]">
          <button
            onClick={lockVault}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)] cursor-pointer"
            title="Lock Vault (Cmd+L)"
          >
            <Lock className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Lock Vault</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Status Bar */}
        <header className="no-print h-12 px-4 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-4 shrink-0">
          <button
            onClick={() => setCmdOpen(true)}
            className="h-8 px-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex items-center gap-2 text-[12px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer w-64"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="flex-1 text-left">Search or jump...</span>
            <kbd className="font-mono text-[10px]">⌘K</kbd>
          </button>

          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--ink-secondary)]">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  syncState === "Synced" ? "bg-emerald-500" : "bg-amber-500 animate-pulse"
                }`}
              />
              {syncState}
            </span>

            <button
              onClick={() => setTimerRunning((v) => !v)}
              className={`h-7 px-2.5 rounded border border-[var(--border-hairline)] flex items-center gap-1.5 text-[12px] font-mono cursor-pointer ${
                timerRunning ? "text-[var(--accent)] border-[var(--accent)]" : "text-[var(--ink-secondary)]"
              }`}
              title="Toggle 25m Focus Timer"
            >
              <Timer className="w-3.5 h-3.5" />
              {mins}:{secs}
            </button>

            <button
              onClick={toggleTheme}
              className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-[var(--ink-secondary)] cursor-pointer"
              title="Toggle Theme"
            >
              {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setIngestOpen(true)}
              className="h-7 px-2.5 rounded border border-[var(--border-hairline)] hover:bg-[var(--bg-hover)] flex items-center gap-1.5 text-[12px] font-medium cursor-pointer"
              title="Quick Ingest Clipper (Cmd+I)"
            >
              <Link2 className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Clip</span>
              <kbd className="font-mono text-[10px] text-[var(--ink-secondary)]">⌘I</kbd>
            </button>

            <button
              onClick={() => setAiOpen(true)}
              className="h-7 px-2.5 rounded border border-[var(--border-hairline)] hover:bg-[var(--bg-hover)] flex items-center gap-1.5 text-[12px] font-medium cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>AI Studio</span>
              <kbd className="font-mono text-[10px] text-[var(--ink-secondary)]">⌘J</kbd>
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-auto">{children}</main>
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} onOpenAi={() => setAiOpen(true)} />
      <AiStudioDrawer open={aiOpen} onClose={() => setAiOpen(false)} />
      <QuickIngestModal open={ingestOpen} onClose={() => setIngestOpen(false)} />
      <DynamicIsland onOpenAi={() => setAiOpen(true)} onOpenIngest={() => setIngestOpen(true)} />
    </div>
  );
}
