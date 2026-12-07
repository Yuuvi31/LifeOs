"use client";

import React, { useState } from "react";
import JSZip from "jszip";
import { Shield, FileArchive, LogOut } from "lucide-react";
import { useVaultData } from "@/context/VaultDataContext";
import { useAuth } from "@/context/AuthContext";
import { generateSalt, deriveVaultKey, encryptJson } from "@/lib/crypto";

export default function SettingsPage() {
  const { notes, subjects, resume } = useVaultData();
  const { logout } = useAuth();
  const [backupPassword, setBackupPassword] = useState("");
  const [exporting, setExporting] = useState(false);

  const exportEncryptedArchive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!backupPassword.trim()) return;
    setExporting(true);
    try {
      const salt = generateSalt();
      const key = await deriveVaultKey(backupPassword, salt);
      const payload = await encryptJson({ notes, subjects, resume, exportedAt: Date.now() }, key);
      const archive = { version: 1, salt, ...payload };
      const blob = new Blob([JSON.stringify(archive, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `lifeos-backup-${new Date().toISOString().slice(0, 10)}.lifeos.json`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupPassword("");
    } finally {
      setExporting(false);
    }
  };

  const exportMarkdownZip = async () => {
    const zip = new JSZip();
    for (const n of notes) {
      const safeName = (n.title || n.id).replace(/[^a-z0-9-_ ]/gi, "_");
      const plain = n.content.replace(/<[^>]+>/g, "\n").trim();
      zip.file(`${safeName}.md`, `# ${n.title}\n\n${plain}`);
    }
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lifeos-notes-${new Date().toISOString().slice(0, 10)}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-3xl mx-auto p-6 md:p-8 space-y-6">
      <h1 className="text-[22px] font-semibold tracking-tight">Vault Settings & Backup</h1>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-[var(--accent)]" />
          <h2 className="text-[14px] font-semibold">Encrypted Vault Archive (.lifeos.json)</h2>
        </div>
        <p className="text-[13px] text-[var(--ink-secondary)]">
          Export all {notes.length} notes, {subjects.length} subjects, and resume profiles into a password-encrypted archive.
        </p>
        <form onSubmit={exportEncryptedArchive} className="flex gap-2">
          <input
            type="password"
            value={backupPassword}
            onChange={(e) => setBackupPassword(e.target.value)}
            placeholder="Backup encryption password"
            required
            className="flex-1 h-9 px-3 text-[13px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-md focus:outline-none"
          />
          <button
            type="submit"
            disabled={exporting}
            className="h-9 px-4 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-[13px] font-medium rounded-md cursor-pointer"
          >
            {exporting ? "Encrypting..." : "Export .lifeos.json"}
          </button>
        </form>
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-6 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <FileArchive className="w-4 h-4" />
            <h2 className="text-[14px] font-semibold">Plain Markdown Export (.zip)</h2>
          </div>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            Download all decrypted notes as portable Markdown files.
          </p>
        </div>
        <button
          onClick={exportMarkdownZip}
          className="h-9 px-4 border border-[var(--border-hairline)] rounded-md text-[13px] hover:bg-[var(--bg-hover)] cursor-pointer"
        >
          Download .zip
        </button>
      </div>

      <div className="pt-4">
        <button
          onClick={logout}
          className="h-9 px-4 border border-red-500/30 text-red-600 dark:text-red-400 rounded-md text-[13px] flex items-center gap-2 hover:bg-red-500/10 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
