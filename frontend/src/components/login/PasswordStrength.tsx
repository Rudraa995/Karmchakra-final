"use client";

import { motion } from "motion/react";

const CHECKS = [
  { key: "len", label: "8+ chars", test: (v: string) => v.length >= 8 },
  { key: "upper", label: "Uppercase", test: (v: string) => /[A-Z]/.test(v) },
  { key: "lower", label: "Lowercase", test: (v: string) => /[a-z]/.test(v) },
  { key: "num", label: "Number", test: (v: string) => /\d/.test(v) },
  { key: "sym", label: "Symbol", test: (v: string) => /[^A-Za-z0-9]/.test(v) },
];

export default function PasswordStrength({ password }: { password: string }) {
  const score = CHECKS.filter((c) => c.test(password)).length;
  const bars = 4;
  const filled = Math.round((score / CHECKS.length) * bars);

  return (
    <div className="space-y-2">
      <div className="flex gap-1.5">
        {Array.from({ length: bars }).map((_, i) => (
          <motion.div
            key={i}
            className="h-1.5 flex-1 rounded-full bg-brown-black"
            initial={false}
            animate={{
              backgroundColor: i < filled ? "#d9a21b" : "#1c0f08",
            }}
            transition={{ duration: 0.25 }}
          />
        ))}
      </div>
      <ul className="grid grid-cols-3 gap-1 text-[11px]">
        {CHECKS.map((check) => (
          <li
            key={check.key}
            className={`flex items-center gap-1 ${
              check.test(password) ? "text-gold" : "text-muted-beige/60"
            }`}
          >
            <span>{check.test(password) ? "✓" : "•"}</span>
            {check.label}
          </li>
        ))}
      </ul>
    </div>
  );
}