"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Lock, KeyRound, ShieldCheck, ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const { user, vaultKey, isLocked, loginWithVault, unlockVault, logout } = useAuth();
  const router = useRouter();

  const [username, setUsername] = useState("Yuvraj");
  const [password, setPassword] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user && vaultKey) {
      router.replace("/");
    }
  }, [user, vaultKey, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (isLocked) {
        await unlockVault(passphrase);
      } else {
        await loginWithVault(username, password, passphrase);
      }
      router.replace("/");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Authentication failed";
      setError(msg.includes("auth/") ? "Invalid username or password" : msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] px-4">
      <div className="w-full max-w-[380px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-7">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-8 h-8 rounded-md border border-[var(--border-hairline)] flex items-center justify-center bg-[var(--bg-canvas)]">
            {isLocked ? <Lock className="w-4 h-4 text-[var(--accent)]" /> : <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />}
          </div>
          <div>
            <h1 className="text-[15px] font-semibold tracking-tight text-[var(--ink-primary)]">
              {isLocked ? "Vault Locked" : "LifeOS Vault"}
            </h1>
            <p className="text-[12px] text-[var(--ink-secondary)]">
              {isLocked ? "Enter your passphrase to decrypt memory" : "Zero-knowledge personal workspace"}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLocked && (
            <>
              <div>
                <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Yuvraj"
                  required
                  className="w-full h-9 px-3 text-[14px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-md text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full h-9 px-3 text-[14px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-md text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            </>
          )}

          <div>
            <label className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5">
              <KeyRound className="w-3.5 h-3.5" />
              Vault Encryption Passphrase
            </label>
            <input
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="AES-256-GCM key derivation"
              required
              autoFocus={isLocked}
              className="w-full h-9 px-3 text-[14px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-md text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          {error && (
            <div className="text-[12px] text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-md px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-9 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-[13px] font-medium rounded-md flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "Deriving Key..." : isLocked ? "Unlock Vault" : "Enter Workspace"}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        {isLocked && (
          <button
            type="button"
            onClick={logout}
            className="mt-4 w-full text-center text-[12px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
          >
            Sign out completely
          </button>
        )}
      </div>
    </div>
  );
}
