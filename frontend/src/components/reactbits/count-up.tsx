"use client";

import { useEffect, useRef } from "react";
import { animate, useInView } from "motion/react";

type CountUpProps = {
  to: number;
  from?: number;
  duration?: number;
  delay?: number;
  className?: string;
  separator?: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  startWhen?: boolean;
};

export default function CountUp({
  to,
  from = 0,
  duration = 2,
  delay = 0,
  className = "",
  separator = ",",
  prefix = "",
  suffix = "",
  decimals = 0,
  startWhen = true,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px" });

  const format = (value: number) => {
    const body = new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping: Boolean(separator),
    }).format(value);
    return `${prefix}${body}${suffix}`;
  };

  useEffect(() => {
    if (!ref.current || !startWhen || !inView) return;
    const node = ref.current;
    node.textContent = format(from);

    const controls = animate(from, to, {
      duration,
      delay,
      ease: [0.33, 1, 0.68, 1],
      onUpdate: (latest) => {
        node.textContent = format(latest);
      },
    });

    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, from, duration, delay, inView, startWhen, prefix, suffix, decimals, separator]);

  return (
    <span ref={ref} className={className}>
      {format(from)}
    </span>
  );
}
