"use client";

import CountUp from "@/components/reactbits/count-up";
import GradientText from "@/components/reactbits/gradient-text";
import KarmaIcon from "@/components/karma-icon";
import { COLLECTIVE_IMPACT } from "@/lib/karma";

export default function ImpactGrid() {
  return (
    <>
      <h2>
        <GradientText colors={["#ffc300", "#ffc300", "#ffc300"]} animationSpeed={7}>
          Collective Impact
        </GradientText>
      </h2>

      <div className="impact-stats">
        {COLLECTIVE_IMPACT.map((stat) => (
          <div className="impact-stat" key={stat.label}>
            <span className="impact-stat-icon">
              <KarmaIcon icon={stat.icon} size={22} />
            </span>
            <div className="impact-stat-value">
              <CountUp
                to={stat.value}
                duration={1.8}
                decimals={stat.value % 1 !== 0 ? 1 : 0}
                suffix={stat.suffix}
              />
            </div>
            <div className="impact-stat-label">{stat.label}</div>
          </div>
        ))}
      </div>
    </>
  );
}
