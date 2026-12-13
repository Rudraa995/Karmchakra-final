"use client";

import { motion } from "motion/react";

export default function AuthToggle({
  mode,
  onChange,
}: {
  mode: "login" | "signup";
  onChange: (m: "login" | "signup") => void;
}) {
  return (
    <div className="relative mb-6 flex w-full rounded-full border border-gold/25 bg-brown-black/80 p-1">
      <motion.div
        layoutId="auth-pill"
        className="absolute inset-y-1 rounded-full bg-gradient-to-r from-gold to-gold-light"
        style={{
          left: mode === "login" ? "4px" : "50%",
          width: "calc(50% - 4px)",
        }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
      />
      <button
        type="button"
        onClick={() => onChange("login")}
        className={`relative z-10 flex-1 rounded-full py-2 text-sm font-medium transition-colors ${
          mode === "login" ? "text-brown-black" : "text-muted-beige"
        }`}
      >
        Login
      </button>
      <button
        type="button"
        onClick={() => onChange("signup")}
        className={`relative z-10 flex-1 rounded-full py-2 text-sm font-medium transition-colors ${
          mode === "signup" ? "text-brown-black" : "text-muted-beige"
        }`}
      >
        Sign up
      </button>
    </div>
  );
}