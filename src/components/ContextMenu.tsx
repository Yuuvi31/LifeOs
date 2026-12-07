"use client";

import React, { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

export interface ContextMenuItem {
  label: string;
  icon?: React.ReactNode;
  danger?: boolean;
  onClick: () => void;
}

interface ContextMenuProps {
  open: boolean;
  x: number;
  y: number;
  items: ContextMenuItem[];
  onClose: () => void;
}

export function ContextMenu({ open, x, y, items, onClose }: ContextMenuProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % items.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + items.length) % items.length);
      } else if (e.key === "Enter" && items[activeIndex]) {
        e.preventDefault();
        items[activeIndex].onClick();
        onClose();
      }
    };

    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onClickOutside);
    };
  }, [open, items, activeIndex, onClose]);

  const safeX = typeof window !== "undefined" ? Math.min(x, window.innerWidth - 210) : x;
  const safeY = typeof window !== "undefined" ? Math.min(y, window.innerHeight - items.length * 36 - 16) : y;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={menuRef}
          initial={{ opacity: 0, scale: 0.92, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: -4 }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
          style={{ left: safeX, top: safeY }}
          className="fixed z-50 w-52 ios-glass rounded-[18px] p-1.5 shadow-2xl"
        >
          {items.map((item, idx) => (
            <motion.button
              key={item.label}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                item.onClick();
                onClose();
              }}
              onMouseEnter={() => setActiveIndex(idx)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-[13px] rounded-[12px] text-left cursor-pointer transition-colors ${
                idx === activeIndex ? "bg-white/[0.1]" : ""
              } ${item.danger ? "text-[#FF453A]" : "text-[#FAFAFA]"}`}
            >
              {item.icon && <span className="shrink-0 opacity-85">{item.icon}</span>}
              <span className="truncate">{item.label}</span>
            </motion.button>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
