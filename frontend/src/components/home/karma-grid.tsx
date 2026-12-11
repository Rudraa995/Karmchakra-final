"use client";

import Link from "next/link";
import SpotlightCard from "@/components/reactbits/spotlight-card";
import KarmaIcon from "@/components/karma-icon";
import { useKarmaDomains } from "@/lib/catalog-data";

export default function KarmaGrid() {
  const domains = useKarmaDomains();
  return (
    <div className="karma-grid">
      {domains.map((domain) => (
        <SpotlightCard
          key={domain.id}
          as={Link}
          href={`/dashboard/karma/${domain.id}`}
          className="karma-card"
          spotlightColor="rgba(255, 195, 0, 0.2)"
        >
          <span className={`karma-card-icon tone-${domain.tone}`}>
            <KarmaIcon icon={domain.icon} size={22} />
          </span>
          <h3 className="karma-card-title">{domain.name}</h3>
          <p className="karma-card-subtitle">{domain.subtitle}</p>
          <p className="karma-card-action">
            {domain.action} · +{domain.points} Mudrā
          </p>
        </SpotlightCard>
      ))}
    </div>
  );
}
