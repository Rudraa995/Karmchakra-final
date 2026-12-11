"use client";

import CountUp from "@/components/reactbits/count-up";
import GradientText from "@/components/reactbits/gradient-text";
import KarmaIcon from "@/components/karma-icon";
import { usePublicStats } from "@/lib/catalog-data";
import { COLLECTIVE_IMPACT } from "@/lib/karma";

export default function ImpactGrid() {
  const stats = usePublicStats();

  const items = stats
    ? [
        { icon: "tree-pine", value: stats.trees_planted, suffix: "", label: "Trees Planted" },
        { icon: "utensils", value: stats.meals_served, suffix: "", label: "Meals Served" },
        { icon: "dog", value: stats.animals_helped, suffix: "", label: "Animals Helped" },
        { icon: "graduation-cap", value: stats.hours_taught, suffix: "", label: "Hours Taught" },
        { icon: "globe", value: stats.co2_offset_t, suffix: " t", label: "CO₂ Offset" },
        { icon: "heart-handshake", value: stats.total_actions, suffix: "", label: "Lives Touched" },
      ]
    : COLLECTIVE_IMPACT;

  return (
    <>
      <h2>
        <GradientText colors={["#ffc300", "#ffc300", "#ffc300"]} animationSpeed={7}>
          Collective Impact
        </GradientText>
      </h2>

      <div className="impact-stats">
        {items.map((stat) => (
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
