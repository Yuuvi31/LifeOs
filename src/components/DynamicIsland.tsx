"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, RotateCcw, Plus, Link2, Sparkles, Lock } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useVaultData } from "@/context/VaultDataContext";

interface DynamicIslandProps {
  onOpenAi: () => void;
  onOpenIngest: () => void;
}

const TOTAL_SECS = 25 * 60;

export function DynamicIsland({ onOpenAi, onOpenIngest }: DynamicIslandProps) {
  const { lockVault } = useAuth();
  const { syncState, recordActivity } = useVaultData();
  const router = useRouter();

  const [expanded, setExpanded] = useState(false);
  const [running, setRunning] = useState(false);
  const [secsLeft, setSecsLeft] = useState(TOTAL_SECS);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          recordActivity("focus");
          return TOTAL_SECS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, recordActivity]);

  const mins = String(Math.floor(secsLeft / 60)).padStart(2, "0");
  const secs = String(secsLeft % 60).padStart(2, "0");
  const progress = 1 - secsLeft / TOTAL_SECS;
  const dashOffset = 100 - progress * 100;

  return (
    <div className="no-print fixed top-3 left-1/2 -translate-x-1/2 z-50">
      <motion.div
        layout
        transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.8 }}
        onClick={() => !expanded && setExpanded(true)}
        onMouseLeave={() => expanded && setExpanded(false)}
        className={`ios-glass text-[#FAFAFA] shadow-2xl overflow-hidden cursor-pointer ${
          expanded ? "rounded-[26px] w-[360px] p-4" : "rounded-full px-4 h-9 flex items-center gap-3"
        }`}
      >
        {!expanded ? (
          <div className="flex items-center gap-3 text-[12px] font-medium whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-[#30D158] shadow-[0_0_8px_#30D158]" />
            <span className="text-[#FAFAFA]/90">Vault Unlocked</span>
            <span className="text-white/20">·</span>
            <span className={`font-mono tabular-nums ${running ? "text-[#0A84FF]" : "text-[#8E8E93]"}`}>
              {mins}:{secs}
            </span>
            {syncState === "Encrypting" && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF9F0A] animate-pulse" />
            )}
          </div>
        ) : (
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-3.5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <svg className="w-8 h-8 -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="2.5" />
                    <circle
                      cx="18"
                      cy="18"
                      r="15.9"
                      fill="none"
                      stroke="#0A84FF"
                      strokeWidth="2.5"
                      strokeDasharray="100"
                      strokeDashoffset={dashOffset}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div>
                    <div className="text-[18px] font-semibold font-mono tabular-nums leading-none">
                      {mins}:{secs}
                    </div>
                    <div className="text-[10px] text-[#8E8E93] mt-0.5">
                      AES-256 {syncState}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <motion.button
                    whileTap={{ scale: 0.92 }}
                    onClick={() => setRunning((v) => !v)}
                    className="w-8 h-8 rounded-full bg-[#0A84FF] text-white flex items-center justify-center cursor-pointer"
                  >
                    {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.92 }}
                    onClick={() => {
                      setRunning(false);
                      setSecsLeft(TOTAL_SECS);
                    }}
                    className="w-8 h-8 rounded-full bg-[#2C2C2E] text-[#FAFAFA] flex items-center justify-center cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </motion.button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-white/[0.08]">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setExpanded(false);
                    router.push("/notes?new=1");
                  }}
                  className="p-2 rounded-[14px] bg-[#2C2C2E]/80 hover:bg-[#2C2C2E] flex flex-col items-center gap-1 text-[10px] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#0A84FF]" />
                  <span>Note</span>
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setExpanded(false);
                    onOpenIngest();
                  }}
                  className="p-2 rounded-[14px] bg-[#2C2C2E]/80 hover:bg-[#2C2C2E] flex flex-col items-center gap-1 text-[10px] cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5 text-[#30D158]" />
                  <span>Clip</span>
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setExpanded(false);
                    onOpenAi();
                  }}
                  className="p-2 rounded-[14px] bg-[#2C2C2E]/80 hover:bg-[#2C2C2E] flex flex-col items-center gap-1 text-[10px] cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#BF5AF2]" />
                  <span>Gemini</span>
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setExpanded(false);
                    lockVault();
                  }}
                  className="p-2 rounded-[14px] bg-[#2C2C2E]/80 hover:bg-[#2C2C2E] flex flex-col items-center gap-1 text-[10px] cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-[#FF453A]" />
                  <span>Lock</span>
                </motion.button>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </motion.div>
    </div>
  );
}
