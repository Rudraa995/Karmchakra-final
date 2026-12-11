"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import AnimatedContent from "@/components/reactbits/animated-content";
import ShinyText from "@/components/reactbits/shiny-text";
import StarBorder from "@/components/reactbits/star-border";
import { KARMA_DOMAINS } from "@/lib/karma";

export default function Hero() {
  return (
    <main id="main-content" className="hero-section">
      <div className="hero-glow" />

      <div className="container kc-container hero-content">
        <div className="row align-items-center g-0">
          <AnimatedContent className="col-lg-5 hero-copy" distance={40} duration={0.9}>
            <div className="eyebrow">
              <span>ॐ</span>
              <ShinyText text="ANCIENT WISDOM × MODERN AI" speed={6} />
            </div>

            <h1>
              Karm<span>Chakra</span>
            </h1>

            <h2>
              Every Good Action Creates <span>Positive Change</span>
            </h2>

            <p className="hero-description">
              An AI-powered platform that recognizes, verifies and rewards real-world good karma. Perform
              seva in the physical world, prove it with a photo, and let the Karma AI convert your impact
              into Karma Mudrā — a living record of the good you create.
            </p>

            <div className="hero-actions">
              <StarBorder as={Link} href="/#karmas" className="star-border-hero" color="#ffc300" speed="5s">
                Explore Karma
                <span className="btn-arrow">→</span>
              </StarBorder>
            </div>

            <div className="hero-stats">
              <div className="stat">
                <span className="stat-icon" aria-hidden="true">
                  ✤
                </span>
                <div>
                  <div className="stat-number">1.2 L+</div>
                  <div className="stat-label">KARMAS VERIFIED</div>
                </div>
              </div>

              <div className="stat">
                <span className="stat-icon" aria-hidden="true">
                  ✧
                </span>
                <div>
                  <div className="stat-number">6</div>
                  <div className="stat-label">KARMA DOMAINS</div>
                </div>
              </div>

              <div className="stat">
                <span className="stat-icon" aria-hidden="true">
                  ◈
                </span>
                <div>
                  <div className="stat-number">AI</div>
                  <div className="stat-label">PROOF VERIFICATION</div>
                </div>
              </div>
            </div>
          </AnimatedContent>

          <AnimatedContent className="col-lg-7 hero-art-wrap" distance={60} delay={0.15} duration={1}>
            <div className="hero-art">
              <div className="art-ring ring-one" />
              <div className="art-ring ring-two" />

              <div className="chakra-core-clip">
                <img src="/assets/chakra-core.png" alt="KarmChakra" className="chakra-core-img" width={800} height={800} fetchPriority="high" />
              </div>

              <div className="chakra-center">
                <span className="chakra-center-symbol">✺</span>
                <span className="chakra-center-number">4,820</span>
                <span className="chakra-center-label">KARMA MUDRĀ</span>
                <span className="chakra-center-level">Karma Yogi · Level 7</span>
              </div>

              <div className="orbit-track">
                {KARMA_DOMAINS.map((domain, index) => (
                  <Link
                    key={domain.id}
                    href={`/dashboard/karma/${domain.id}`}
                    className={`orbit-badge tone-${domain.tone}`}
                    style={{ "--i": index } as CSSProperties}
                    aria-label={`${domain.name} — open karma details`}
                  >
                    <span className="orbit-badge-circle">{domain.icon}</span>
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
