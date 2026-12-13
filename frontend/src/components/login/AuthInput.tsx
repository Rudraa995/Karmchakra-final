"use client";

import { motion } from "motion/react";
import type { ChangeEvent, ReactNode } from "react";

export default function AuthInput({
  id,
  label,
  type = "text",
  value,
  onChange,
  error,
  autoComplete,
  icon,
  rightSlot,
  placeholder,
}: {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  autoComplete?: string;
  icon?: ReactNode;
  rightSlot?: ReactNode;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <div
        className={`relative flex h-16 items-center rounded-2xl border bg-brown-black px-4 transition-[border-color,box-shadow] duration-200 ${
          error
            ? "border-red-500/70 shadow-[0_0_0_3px_rgba(239,68,68,0.15)]"
            : "border-gold-border focus-within:border-gold focus-within:shadow-[0_0_0_3px_rgba(217,162,27,0.25)]"
        }`}
      >
        {icon && (
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-beige transition-colors">
            {icon}
          </span>
        )}
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          placeholder={placeholder ?? label}
          className={`h-full w-full bg-transparent text-cream outline-none placeholder:text-muted-beige/60 ${
            icon ? "pl-14" : "pl-4"
          } ${rightSlot ? "pr-12" : "pr-0"}`}
        />
        {rightSlot && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2">{rightSlot}</span>
        )}
      </div>
      <div className="min-h-[16px]">
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-1.5 text-xs text-red-400"
          >
            {error}
          </motion.p>
        )}
      </div>
    </div>
  );
}