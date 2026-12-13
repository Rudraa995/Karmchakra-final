"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";

export default function AuthCard({
  mode,
  children,
  loading,
  onSubmit,
  submitLabel,
  footerText,
  footerLinkText,
  onFooterClick,
}: {
  mode: "login" | "signup";
  children: ReactNode;
  loading: boolean;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  submitLabel: string;
  footerText: string;
  footerLinkText: string;
  onFooterClick: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 32, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.55, ease: "easeOut" }}
      className="relative w-full max-w-[480px] px-4"
    >

      <div className="rounded-[28px] border-[1.5px] border-transparent bg-gradient-to-br from-brown-card/90 to-brown-card-2/90 p-[1.5px] shadow-[0_0_60px_rgba(217,162,27,0.25)] backdrop-blur-xl">
        <div
          className="rounded-[26px] bg-gradient-to-br from-brown-card/95 to-brown-card-2/95 px-8 py-10 sm:px-10"
          style={{ background: "linear-gradient(160deg, rgba(28,15,8,0.92), rgba(15,8,5,0.92))" }}
        >
          {/* header */}
          <div className="mb-2 text-center">
            <h1 className="font-display text-[44px] leading-tight tracking-tight">
              <span className="text-cream">Karm</span>
              <span className="text-gold">Chakra</span>
            </h1>
          </div>
          <div className="mb-7 text-center">
            <p className="text-sm text-muted-beige">
              {mode === "login" ? "Enter your details to continue." : "Start recording the good you do."}
            </p>
          </div>

          {children}

          <p className="mt-4 text-center text-sm text-muted-beige">
            {footerText}{" "}
            <button
              type="button"
              onClick={onFooterClick}
              className="font-medium text-gold underline-offset-4 hover:underline"
            >
              {footerLinkText}
            </button>
          </p>
        </div>
      </div>
    </motion.div>
  );
}
