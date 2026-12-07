"use client";

import React, { useEffect, useState } from "react";
import { GitBranch, Trophy, RefreshCw, Lock, ExternalLink } from "lucide-react";
import { useVaultData } from "@/context/VaultDataContext";

interface GhData {
  profile: {
    login: string;
    name: string;
    public_repos: number;
    total_private_repos: number;
    followers: number;
  };
  repos: {
    id: number;
    name: string;
    html_url: string;
    private: boolean;
    language: string | null;
    stargazers_count: number;
    pushed_at: string;
  }[];
  languages: [string, number][];
}

interface CfData {
  rating: number;
  maxRating: number;
  rank: string;
  solvedCount: number;
  buckets: { label: string; count: number }[];
}

function getCfColor(rank: string): string {
  const r = rank.toLowerCase();
  if (r.includes("grandmaster")) return "#EF4444";
  if (r.includes("master")) return "#F59E0B";
  if (r.includes("candidate")) return "#A855F7";
  if (r.includes("expert")) return "#3B82F6";
  if (r.includes("specialist")) return "#06B6D4";
  if (r.includes("pupil")) return "#22C55E";
  return "#888888";
}

export default function TrackerPage() {
  const { settings, saveSettings } = useVaultData();
  const [gh, setGh] = useState<GhData | null>(null);
  const [ghErr, setGhErr] = useState("");
  const [cfHandle, setCfHandle] = useState(settings.codeforcesHandle || "");
  const [cf, setCf] = useState<CfData | null>(null);
  const [cfErr, setCfErr] = useState("");
  const [loadingCf, setLoadingCf] = useState(false);

  useEffect(() => {
    fetch("/api/github")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setGhErr(d.error);
        else setGh(d);
      })
      .catch(() => setGhErr("Failed to load GitHub"));
  }, []);

  const fetchCf = async (handle: string) => {
    if (!handle.trim()) return;
    setLoadingCf(true);
    setCfErr("");
    try {
      const [infoRes, statusRes] = await Promise.all([
        fetch(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`),
        fetch(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}`),
      ]);
      const infoJson = await infoRes.json();
      const statusJson = await statusRes.json();
      if (infoJson.status !== "OK") throw new Error(infoJson.comment || "CF user not found");

      const u = infoJson.result[0];
      const solved = new Map<string, number>();
      if (statusJson.status === "OK") {
        for (const sub of statusJson.result) {
          if (sub.verdict === "OK" && sub.problem) {
            const key = `${sub.problem.contestId}-${sub.problem.index}`;
            if (!solved.has(key)) solved.set(key, sub.problem.rating || 0);
          }
        }
      }

      const b = [0, 0, 0, 0];
      for (const rat of solved.values()) {
        if (rat >= 2000) b[3]++;
        else if (rat >= 1600) b[2]++;
        else if (rat >= 1200) b[1]++;
        else if (rat >= 800) b[0]++;
      }

      setCf({
        rating: u.rating || 0,
        maxRating: u.maxRating || 0,
        rank: u.rank || "unrated",
        solvedCount: solved.size,
        buckets: [
          { label: "800–1100", count: b[0] },
          { label: "1200–1500", count: b[1] },
          { label: "1600–1900", count: b[2] },
          { label: "2000+", count: b[3] },
        ],
      });
    } catch (err: unknown) {
      setCfErr(err instanceof Error ? err.message : "Failed to fetch Codeforces");
    } finally {
      setLoadingCf(false);
    }
  };

  useEffect(() => {
    if (settings.codeforcesHandle) {
      setCfHandle(settings.codeforcesHandle);
      fetchCf(settings.codeforcesHandle);
    }
  }, [settings.codeforcesHandle]);

  const handleSaveCf = (e: React.FormEvent) => {
    e.preventDefault();
    saveSettings({ ...settings, codeforcesHandle: cfHandle.trim() });
    fetchCf(cfHandle.trim());
  };

  return (
    <div className="max-w-5xl mx-auto p-6 md:p-8 space-y-8">
      <h1 className="text-[22px] font-semibold tracking-tight">GitHub & Codeforces Tracker</h1>

      {/* GitHub Section */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4" />
            <h2 className="text-[14px] font-semibold">GitHub (Authenticated)</h2>
          </div>
          {gh && (
            <div className="text-[12px] font-mono text-[var(--ink-secondary)]">
              @{gh.profile.login} · {gh.profile.public_repos} public · {gh.profile.total_private_repos} private
            </div>
          )}
        </div>

        {ghErr && <p className="text-[13px] text-red-500">{ghErr}</p>}

        {gh && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {gh.repos.map((r) => (
              <a
                key={r.id}
                href={r.html_url}
                target="_blank"
                rel="noreferrer"
                className="p-3 border border-[var(--border-hairline)] rounded-md hover:bg-[var(--bg-hover)] flex items-center justify-between"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[13px] font-medium truncate">
                    {r.private && <Lock className="w-3 h-3 text-[var(--ink-secondary)]" />}
                    <span className="truncate">{r.name}</span>
                  </div>
                  <div className="text-[11px] font-mono text-[var(--ink-secondary)] mt-0.5">
                    {r.language || "Plain"} · ★ {r.stargazers_count}
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-[var(--ink-secondary)] shrink-0" />
              </a>
            ))}
          </div>
        )}
      </section>

      {/* Codeforces Section */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[var(--accent)]" />
            <h2 className="text-[14px] font-semibold">Codeforces Live</h2>
          </div>

          <form onSubmit={handleSaveCf} className="flex items-center gap-2">
            <input
              value={cfHandle}
              onChange={(e) => setCfHandle(e.target.value)}
              placeholder="CF Handle (e.g. tourist)"
              className="h-8 px-2.5 text-[12px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-md focus:outline-none"
            />
            <button
              type="submit"
              disabled={loadingCf}
              className="h-8 px-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-[12px] rounded-md flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingCf ? "animate-spin" : ""}`} />
              Sync
            </button>
          </form>
        </div>

        {cfErr && <p className="text-[13px] text-red-500">{cfErr}</p>}

        {cf && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 border border-[var(--border-hairline)] rounded-md">
                <div className="text-[11px] font-mono text-[var(--ink-secondary)]">CURRENT RATING</div>
                <div className="text-[20px] font-semibold font-mono mt-1">{cf.rating}</div>
              </div>
              <div className="p-3 border border-[var(--border-hairline)] rounded-md">
                <div className="text-[11px] font-mono text-[var(--ink-secondary)]">MAX RATING</div>
                <div className="text-[20px] font-semibold font-mono mt-1">{cf.maxRating}</div>
              </div>
              <div className="p-3 border border-[var(--border-hairline)] rounded-md">
                <div className="text-[11px] font-mono text-[var(--ink-secondary)]">RANK</div>
                <div className="text-[15px] font-semibold capitalize mt-1.5" style={{ color: getCfColor(cf.rank) }}>
                  {cf.rank}
                </div>
              </div>
              <div className="p-3 border border-[var(--border-hairline)] rounded-md">
                <div className="text-[11px] font-mono text-[var(--ink-secondary)]">UNIQUE SOLVED</div>
                <div className="text-[20px] font-semibold font-mono mt-1">{cf.solvedCount}</div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase text-[var(--ink-secondary)]">
                Solved by Rating Bucket
              </div>
              <div className="grid grid-cols-4 gap-2">
                {cf.buckets.map((b) => (
                  <div key={b.label} className="p-2.5 border border-[var(--border-hairline)] rounded text-center">
                    <div className="text-[11px] font-mono text-[var(--ink-secondary)]">{b.label}</div>
                    <div className="text-[15px] font-semibold font-mono mt-0.5">{b.count}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
