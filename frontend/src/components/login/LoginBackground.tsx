"use client";

import { motion } from "motion/react";

const PARTICLES = Array.from({ length: 10 }, (_, i) => ({
  id: i,
  left: `${(i * 37 + 11) % 100}%`,
  top: `${(i * 53 + 7) % 100}%`,
  size: 1 + (i % 3),
  delay: (i * 0.35) % 5,
  duration: 7 + (i % 6),
}));

export default function LoginBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-[#0d0704]">
      {/* base gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#1a0e06] via-[#0d0704] to-[#050201]" />

      {/* radial glows */}
      <div className="absolute left-1/4 top-1/3 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/20 blur-[140px]" />
      <div className="absolute right-1/4 bottom-1/4 h-[420px] w-[420px] rounded-full bg-gold-light/10 blur-[120px]" />
      <div className="absolute left-1/2 top-1/2 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-500/10 blur-[100px]" />

      {/* top-center faint mandala arc */}
      <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 opacity-[0.12]">
        <svg width="720" height="360" viewBox="0 0 720 360">
          <circle cx="360" cy="360" r="340" fill="none" stroke="#d9a21b" strokeWidth="1" />
          <circle cx="360" cy="360" r="300" fill="none" stroke="#d9a21b" strokeWidth="1" strokeDasharray="4 8" />
          <circle cx="360" cy="360" r="260" fill="none" stroke="#d9a21b" strokeWidth="1" />
          <circle cx="360" cy="360" r="220" fill="none" stroke="#d9a21b" strokeWidth="1" strokeDasharray="2 6" />
        </svg>
      </div>

      {/* left side: om + mandala + yogi silhouette */}
      <div className="pointer-events-none absolute left-[6%] top-1/2 -translate-y-1/2 hidden md:block">
        <div className="relative">
          <svg width="220" height="220" viewBox="0 0 220 220" className="opacity-30">
            <circle cx="110" cy="110" r="100" fill="none" stroke="#d9a21b" strokeWidth="1" />
            <circle cx="110" cy="110" r="80" fill="none" stroke="#d9a21b" strokeWidth="1" strokeDasharray="3 6" />
            <circle cx="110" cy="110" r="60" fill="none" stroke="#d9a21b" strokeWidth="1" />
            <circle cx="110" cy="110" r="40" fill="none" stroke="#d9a21b" strokeWidth="1" strokeDasharray="2 4" />
          </svg>
          <div
            className="absolute inset-0 flex items-center justify-center text-[96px] font-serif text-gold/40"
            style={{ filter: "drop-shadow(0 0 18px rgba(217,162,27,0.6))" }}
          >
            ॐ
          </div>
        </div>
        {/* yogi silhouette */}
        <svg
          width="120"
          height="160"
          viewBox="0 0 120 160"
          className="mt-4 opacity-40"
          style={{ filter: "drop-shadow(0 0 12px rgba(217,162,27,0.5))" }}
        >
          <ellipse cx="60" cy="30" rx="14" ry="16" fill="#d9a21b" />
          <path
            d="M60 46 C 40 50, 20 70, 24 100 C 28 130, 40 150, 60 150 C 80 150, 92 130, 96 100 C 100 70, 80 50, 60 46 Z"
            fill="#d9a21b"
            opacity="0.7"
          />
          <path d="M20 150 Q 60 135 100 150" fill="none" stroke="#d9a21b" strokeWidth="2" />
        </svg>
      </div>

      {/* right side: banyan tree + temple */}
      <div className="pointer-events-none absolute right-[4%] top-1/3 hidden md:block opacity-40">
        <svg width="260" height="320" viewBox="0 0 260 320" style={{ filter: "drop-shadow(0 0 14px rgba(217,162,27,0.4))" }}>
          {/* tree canopy */}
          <circle cx="130" cy="110" r="90" fill="#d9a21b" opacity="0.15" />
          <circle cx="90" cy="130" r="60" fill="#d9a21b" opacity="0.12" />
          <circle cx="170" cy="130" r="60" fill="#d9a21b" opacity="0.12" />
          {/* trunk */}
          <rect x="120" y="160" width="20" height="120" fill="#d9a21b" opacity="0.3" />
          {/* roots */}
          <path d="M130 280 Q 110 290 90 310" fill="none" stroke="#d9a21b" strokeWidth="2" opacity="0.3" />
          <path d="M130 280 Q 150 290 170 310" fill="none" stroke="#d9a21b" strokeWidth="2" opacity="0.3" />
          {/* golden leaves */}
          {Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2;
            const r = 80 + (i % 3) * 8;
            const x = 130 + Math.cos(a) * r;
            const y = 110 + Math.sin(a) * r * 0.7;
            return <circle key={i} cx={x} cy={y} r="3" fill="#f2c744" opacity="0.7" />;
          })}
        </svg>
        {/* temple silhouette */}
        <svg
          width="120"
          height="100"
          viewBox="0 0 120 100"
          className="absolute -bottom-4 right-2 opacity-30"
          style={{ filter: "drop-shadow(0 0 8px rgba(217,162,27,0.4))" }}
        >
          <polygon points="60,10 10,50 110,50" fill="#d9a21b" />
          <rect x="20" y="50" width="80" height="40" fill="#d9a21b" />
          <rect x="50" y="60" width="20" height="30" fill="#0d0704" />
          <circle cx="60" cy="25" r="6" fill="#f2c744" />
        </svg>
      </div>

      {/* bottom hills + river */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 opacity-40">
        <svg width="100%" height="180" viewBox="0 0 1440 180" preserveAspectRatio="none">
          <path d="M0,120 Q 360,80 720,120 T 1440,120 L 1440,180 L 0,180 Z" fill="#0a0503" />
          <path d="M0,150 Q 360,130 720,150 T 1440,150 L 1440,180 L 0,180 Z" fill="#050201" />
          {/* river reflection */}
          <path d="M200,155 Q 720,145 1240,155" fill="none" stroke="#d9a21b" strokeWidth="1" opacity="0.5" />
          <path d="M300,165 Q 720,158 1140,165" fill="none" stroke="#f2c744" strokeWidth="0.8" opacity="0.4" />
        </svg>
      </div>

      {/* flowing light waves */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-30" viewBox="0 0 1440 900" preserveAspectRatio="none">
        <motion.path
          d="M0,400 Q 360,320 720,400 T 1440,400"
          fill="none"
          stroke="#d9a21b"
          strokeWidth="1.5"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.6 }}
          transition={{ duration: 3, ease: "easeInOut" }}
        />
        <motion.path
          d="M0,700 Q 360,620 720,700 T 1440,700"
          fill="none"
          stroke="#f2c744"
          strokeWidth="1"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.5 }}
          transition={{ duration: 4, delay: 0.5, ease: "easeInOut" }}
        />
      </svg>

      {/* floating particles */}
      <div className="pointer-events-none absolute inset-0">
        {PARTICLES.map((p) => (
          <motion.span
            key={p.id}
            className="absolute rounded-full bg-gold"
            style={{ left: p.left, top: p.top, width: p.size, height: p.size }}
            animate={{
              y: [0, -24, 0],
              x: [0, 6, 0],
              opacity: [0.15, 0.85, 0.15],
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>

      {/* dark overlay for readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/40" />
    </div>
  );
}