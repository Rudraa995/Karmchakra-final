"use client";

import { motion } from "motion/react";

type BlurTextProps = {
  text: string;
  className?: string;
  delay?: number;
  animateBy?: "words" | "letters";
  direction?: "top" | "bottom";
  threshold?: number;
  stepDuration?: number;
};

export default function BlurText({
  text,
  className = "",
  delay = 90,
  animateBy = "words",
  direction = "top",
  threshold = 0.1,
  stepDuration = 0.35,
}: BlurTextProps) {
  const parts = animateBy === "words" ? text.split(" ") : text.split("");
  const offset = direction === "top" ? -40 : 40;

  return (
    <p className={className} style={{ display: "inline-block" }}>
      {parts.map((part, index) => (
        <motion.span
          key={`${part}-${index}`}
          style={{ display: "inline-block", willChange: "transform, filter, opacity" }}
          initial={{ opacity: 0, filter: "blur(10px)", y: offset }}
          whileInView={{ opacity: 1, filter: "blur(0px)", y: 0 }}
          viewport={{ once: true, amount: threshold }}
          transition={{
            duration: stepDuration,
            delay: (index * delay) / 1000,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {part}
          {animateBy === "words" ? "\u00A0" : ""}
        </motion.span>
      ))}
    </p>
  );
}
