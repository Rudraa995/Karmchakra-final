"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import AnimatedContent from "@/components/reactbits/animated-content";
import KarmaIcon from "@/components/karma-icon";
import { Flower2 } from "lucide-react";
import { formatCompactCount, useKarmaDomains, usePublicStats } from "@/lib/catalog-data";

export default function Hero() {
  const stats = usePublicStats();
  const domains = useKarmaDomains();
  return (
    <main id="main-content" className="hero-section">
      <div className="hero-glow" />

      <div className="container kc-container hero-content">
        <div className="row align-items-center g-0">
          <AnimatedContent className="col-lg-5 hero-copy" distance={40} duration={0.9}>
            <h1>KarmChakra</h1>

            <h2>Every good action creates positive change</h2>

            <p className="hero-description">
              An AI-powered platform that recognizes, verifies and rewards real-world good karma. Perform
              seva in the physical world, prove it with a photo, and let the Karma AI convert your impact
              into Karma Mudrā — a living record of the good you create.
            </p>

            <div className="hero-actions">
              <Link href="/#karmas" className="hero-cta">
                Explore Karma
              </Link>
            </div>

            <div className="hero-stats">
              <div className="stat">
                <div>
                  <div className="stat-number">
                    {stats ? formatCompactCount(stats.karmas_verified) : "1.2 L+"}
                  </div>
                  <div className="stat-label">Karmas verified</div>
                </div>
              </div>

              <div className="stat">
                <div>
                  <div className="stat-number">{domains.length}</div>
                  <div className="stat-label">Karma domains</div>
                </div>
              </div>

              <div className="stat">
                <div>
                  <div className="stat-number">AI</div>
                  <div className="stat-label">Proof verification</div>
                </div>
              </div>
            </div>
          </AnimatedContent>

          <AnimatedContent className="col-lg-7 hero-art-wrap" distance={60} delay={0.15} duration={1}>
            <div className="hero-art">
              <div className="art-ring ring-one" />
              <div className="art-ring ring-two" />

              <div className="chakra-core-clip">
                <img src="/assets/chakra-core.webp" alt="KarmChakra" className="chakra-core-img" width={800} height={800} fetchPriority="high" />
              </div>

              <div className="chakra-center">
                <span className="chakra-center-symbol" aria-hidden="true">
                  <Flower2 size={20} />
                </span>
                <span className="chakra-center-number">
                  {stats ? stats.total_mudra.toLocaleString("en-IN") : "4,820"}
                </span>
                <span className="chakra-center-label">KARMA MUDRĀ</span>
                <span className="chakra-center-level">Karma Yogi · Level 7</span>
              </div>

              <div className="orbit-track">
                {domains.map((domain, index) => (
                  <Link
                    key={domain.id}
                    href={`/dashboard/karma/${domain.id}`}
                    className={`orbit-badge tone-${domain.tone}`}
                    style={{ "--i": index } as CSSProperties}
                    aria-label={`${domain.name} — open karma details`}
                  >
                    <span className="orbit-badge-circle">
                      <KarmaIcon icon={domain.icon} size={20} />
                    </span>
                    <span className="orbit-badge-label">{domain.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          </AnimatedContent>
        </div>
      </div>
    </main>
  );
}
