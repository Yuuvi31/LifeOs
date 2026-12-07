"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { User, onAuthStateChanged, signInWithEmailAndPassword, signOut as fbSignOut } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import {
  deriveVaultKey,
  encryptPayload,
  decryptPayload,
  generateSalt,
  VAULT_VERIFIER_TEXT,
} from "@/lib/crypto";

const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes

interface AuthContextValue {
  user: User | null;
  vaultKey: CryptoKey | null;
  loading: boolean;
  isLocked: boolean;
  theme: "light" | "dark";
  toggleTheme: () => void;
  loginWithVault: (username: string, password: string, passphrase: string) => Promise<void>;
  unlockVault: (passphrase: string) => Promise<void>;
  lockVault: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [vaultKey, setVaultKey] = useState<CryptoKey | null>(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const saved = (localStorage.getItem("lifeos-theme") as "light" | "dark" | null) || "dark";
    setTheme(saved);
    document.documentElement.classList.toggle("light", saved === "light");
    document.documentElement.classList.toggle("dark", saved === "dark");
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      localStorage.setItem("lifeos-theme", next);
      document.documentElement.classList.toggle("light", next === "light");
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      if (!fbUser) {
        setVaultKey(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const lockVault = useCallback(() => {
    setVaultKey(null);
  }, []);

  // 15-minute inactivity auto-lock + Cmd+L shortcut
  useEffect(() => {
    if (!user || !vaultKey) return;

    const resetTimer = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setVaultKey(null);
      }, INACTIVITY_TIMEOUT_MS);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "l") {
        e.preventDefault();
        setVaultKey(null);
      }
      resetTimer();
    };

    const events = ["mousedown", "mousemove", "keydown", "scroll", "touchstart"];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    window.addEventListener("keydown", handleKeyDown);
    resetTimer();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [user, vaultKey]);

  const verifyOrInitVault = async (uid: string, passphrase: string): Promise<CryptoKey> => {
    const vaultRef = doc(db, "users", uid, "meta", "vault");
    const snap = await getDoc(vaultRef);

    if (!snap.exists()) {
      const salt = generateSalt();
      const key = await deriveVaultKey(passphrase, salt);
      const { ct, iv } = await encryptPayload(VAULT_VERIFIER_TEXT, key);
      await setDoc(vaultRef, { salt, verifierCt: ct, verifierIv: iv });
      return key;
    }

    const { salt, verifierCt, verifierIv } = snap.data() as {
      salt: string;
      verifierCt: string;
      verifierIv: string;
    };
    const key = await deriveVaultKey(passphrase, salt);
    try {
      const decrypted = await decryptPayload({ ct: verifierCt, iv: verifierIv }, key);
      if (decrypted !== VAULT_VERIFIER_TEXT) {
        throw new Error("Invalid Vault Passphrase");
      }
      return key;
    } catch {
      throw new Error("Invalid Vault Passphrase");
    }
  };

  const loginWithVault = async (username: string, password: string, passphrase: string) => {
    const email = `${username.toLowerCase().trim()}@lifeos.local`;
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const key = await verifyOrInitVault(cred.user.uid, passphrase);
    setVaultKey(key);
  };

  const unlockVault = async (passphrase: string) => {
    if (!user) throw new Error("Not authenticated");
    const key = await verifyOrInitVault(user.uid, passphrase);
    setVaultKey(key);
  };

  const logout = async () => {
    setVaultKey(null);
    await fbSignOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        vaultKey,
        loading,
        isLocked: Boolean(user && !vaultKey),
        theme,
        toggleTheme,
        loginWithVault,
        unlockVault,
        lockVault,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
