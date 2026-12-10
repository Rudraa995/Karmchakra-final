"use client";

import Link from "next/link";
import SpotlightCard from "@/components/reactbits/spotlight-card";
import { KARMA_DOMAINS } from "@/lib/karma";

export default function KarmaGrid() {
  return (
    <div className="karma-grid">
      {KARMA_DOMAINS.map((domain) => (
        <SpotlightCard
          key={domain.id}
          as={Link}
          href={`/dashboard/karma/${domain.id}`}
          className="karma-card"
          spotlightColor="rgba(255, 178, 54, 0.2)"
        >
          <span className={`karma-card-icon tone-${domain.tone}`}>{domain.icon}</span>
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
