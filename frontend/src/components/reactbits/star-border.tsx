"use client";

import type { CSSProperties, ElementType, ReactNode } from "react";

type StarBorderProps = {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  color?: string;
  speed?: string;
  style?: CSSProperties;
  href?: string;
  [key: string]: unknown;
};

export default function StarBorder({
  as: Component = "button",
  children,
  className = "",
  color = "white",
  speed = "6s",
  style,
  ...rest
}: StarBorderProps) {
  return (
    <Component
      className={`star-border-container${className ? ` ${className}` : ""}`}
      style={{ "--star-speed": speed, "--star-color": color, ...style } as CSSProperties}
      {...rest}
    >
      <div className="border-gradient-bottom" aria-hidden="true" />
      <div className="border-gradient-top" aria-hidden="true" />
      <div className="inner-content">{children}</div>
    </Component>
  );
}
