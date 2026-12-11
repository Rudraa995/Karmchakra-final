"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type GradientTextProps = {
  children: ReactNode;
  className?: string;
  colors?: string[];
  animationSpeed?: number;
  direction?: "horizontal" | "vertical" | "diagonal";
  showBorder?: boolean;
  style?: CSSProperties;
};

const ANGLES = { horizontal: 90, vertical: 180, diagonal: 135 };

export default function GradientText({
  children,
  className = "",
  colors = ["#ffc300", "#ffc300", "#ffc300"],
  animationSpeed = 8,
  direction = "horizontal",
  showBorder = false,
  style,
}: GradientTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const key = colors.join(",");
  const angle = ANGLES[direction] ?? 90;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const palette = key.split(",");
    const loop = [...palette, palette[0]];
    const period = 100 * 3;
    let raf = 0;
    const start = performance.now();

    const paint = (now: number) => {
      const cycle = (now - start) / 1000 / Math.max(0.2, animationSpeed);
      const offset = (cycle % 1) * period;
      const stops = loop
        .map((color, i) => `${color} ${((i / (loop.length - 1)) * period - offset).toFixed(2)}%`)
        .join(", ");
      el.style.setProperty("--gt-gradient", `repeating-linear-gradient(${angle}deg, ${stops})`);
      raf = requestAnimationFrame(paint);
    };

    raf = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(raf);
  }, [angle, animationSpeed, key]);

  const initial = `linear-gradient(${angle}deg, ${[...colors, colors[0]].join(", ")})`;

  return (
    <span
      ref={ref}
      className={`gradient-text${showBorder ? " gradient-text--border" : ""}${className ? ` ${className}` : ""}`}
      style={{ "--gt-gradient": initial, "--gt-border": "1.5px", ...style } as CSSProperties}
    >
      <span className="gradient-text__inner">
        <span className="gradient-text__content">{children}</span>
      </span>
    </span>
  );
}
