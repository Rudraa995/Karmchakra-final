"use client";

import { useRef, type CSSProperties, type ElementType, type MouseEvent, type ReactNode } from "react";

type SpotlightCardProps = {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
  spotlightSize?: number;
  style?: CSSProperties;
  href?: string;
  [key: string]: unknown;
};

export default function SpotlightCard({
  as: Component = "div",
  children,
  className = "",
  spotlightColor = "rgba(255, 178, 54, 0.22)",
  spotlightSize = 320,
  style,
  ...rest
}: SpotlightCardProps) {
  const ref = useRef<HTMLElement>(null);

  const handleMove = (event: MouseEvent<HTMLElement>) => {
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    node.style.setProperty("--spotlight-x", `${event.clientX - rect.left}px`);
    node.style.setProperty("--spotlight-y", `${event.clientY - rect.top}px`);
  };

  return (
    <Component
      ref={ref}
      onMouseMove={handleMove}
      className={`spotlight-card${className ? ` ${className}` : ""}`}
      style={
        {
          "--spotlight-color": spotlightColor,
          "--spotlight-size": `${spotlightSize}px`,
          ...style,
        } as CSSProperties
      }
      {...rest}
    >
      <span className="spotlight-card__light" aria-hidden="true" />
      {children}
    </Component>
  );
}
