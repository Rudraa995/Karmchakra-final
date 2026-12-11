"use client";

import { motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";

type AnimatedContentProps = {
  children: ReactNode;
  className?: string;
  distance?: number;
  direction?: "vertical" | "horizontal";
  reverse?: boolean;
  duration?: number;
  delay?: number;
  threshold?: number;
  once?: boolean;
  scale?: number;
  blur?: number;
};

export default function AnimatedContent({
  children,
  className = "",
  distance = 60,
  direction = "vertical",
  reverse = false,
  duration = 0.8,
  delay = 0,
  threshold = 0.15,
  once = true,
  scale = 0.98,
  blur = 4,
}: AnimatedContentProps) {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Users who prefer reduced motion get the content immediately — never
  // start from opacity 0 for them (also guards content if JS animates late).
  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  const sign = reverse ? -1 : 1;
  const initial = {
    x: direction === "horizontal" ? distance * sign : 0,
    y: direction === "vertical" ? distance * sign : 0,
    opacity: 0,
    scale,
    filter: blur > 0 ? `blur(${blur}px)` : "blur(0px)",
  };

  return (
    <motion.div
      className={className}
      initial={initial}
      whileInView={{ x: 0, y: 0, opacity: 1, scale: 1, filter: "blur(0px)" }}
      viewport={{ once, amount: threshold }}
      transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
