"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import {
  ApiError,
  API_BASE_URL,
  apiRequest,
  buildLoginUrl,
  cachedApiRequest,
  clearSession,
  getLogoutReason,
  getToken,
} from "@/lib/api";
import { formatNumber } from "@/lib/dashboard";
import KarmaIcon from "@/components/karma-icon";
import "@/styles/karma-log.css";

export type KarmaLogSection = {
  id: string;
  label: string;
  icon?: string;
};

type KarmaLogLayoutProps = {
  domainTitle: string;
  kicker: string;
  title: string;
  description: string;
  backHref: string;
  backLabel: string;
  sections: KarmaLogSection[];
  activeSection: string;
  onSectionChange: (id: string) => void;
  scoreValue: number;
  scoreLevel?: string;
  children: ReactNode;
};

export default function KarmaLogLayout({
  domainTitle,
  kicker,
  title,
  description,
  backHref,
  backLabel,
  sections,
  activeSection,
  onSectionChange,
  scoreValue,
  scoreLevel = "Karma Yogi",
  children,
}: KarmaLogLayoutProps) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [liveScore, setLiveScore] = useState<number | null>(null);
  const [liveLevel, setLiveLevel] = useState<string | null>(null);
  const totalScore = liveScore ?? scoreValue;
  const progress = Math.min(100, Math.max(0, (totalScore % 1000) / 10));

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace(buildLoginUrl(window.location.pathname, getLogoutReason() ?? undefined));
      setAuthorized(false);
      return;
    }

    let active = true;
    cachedApiRequest(`${API_BASE_URL}/api/auth/me`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    })
      .then(() => {
        if (active) setAuthorized(true);
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          // apiRequest already cleared the dead session.
          router.replace(buildLoginUrl(window.location.pathname, "expired"));
        } else {
          clearSession();
          router.replace(buildLoginUrl(window.location.pathname));
        }
        setAuthorized(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (authorized !== true) return;

    const token = getToken();
    if (!token) return;

    let active = true;
    cachedApiRequest<{ total_mudra: number; level: number; level_title: string }>(
      `${API_BASE_URL}/api/dashboard/score`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    )
      .then((score) => {
        if (!active) return;
        setLiveScore(score.total_mudra);
        setLiveLevel(`${score.level_title} · Level ${score.level}`);
      })
      .catch(() => {
        // Keep the provided fallback when the score cannot be loaded.
      });

    return () => {
      active = false;
    };
  }, [authorized]);

  if (authorized !== true) {
    return (
      <div
        className="kl-page"
        style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}
      >
        <p style={{ color: "var(--muted)", fontSize: 13 }}>
          {authorized === false ? "Redirecting to login…" : "Checking your session…"}
        </p>
      </div>
    );
  }

  const select = (id: string) => {
    onSectionChange(id);
    setSidebarOpen(false);
  };

  return (
    <div className="kl-page">
      <button
        type="button"
        className="mobile-menu-button kl-menu-btn"
        onClick={() => setSidebarOpen((value) => !value)}
        aria-label={sidebarOpen ? "Close menu" : "Open menu"}
        aria-controls="karma-log-sidebar"
        aria-expanded={sidebarOpen}
      >
        {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      <aside
        className={`sidebar kl-sidebar${sidebarOpen ? " open" : ""}`}
        id="karma-log-sidebar"
        aria-label={`${domainTitle} karma sections`}
      >
        <div className="sidebar-header">
          <div className="sidebar-title">{domainTitle}</div>
          <div className="sidebar-subtitle">Karma Dashboard</div>
        </div>

        <nav className="sidebar-navigation">
          {sections.map((section) => (
            <button
              type="button"
              key={section.id}
              className={`sidebar-item${section.id === activeSection ? " active" : ""}`}
              onClick={() => select(section.id)}
            >
              {section.icon ? (
                <span className="sidebar-icon">
                  <KarmaIcon icon={section.icon} size={17} />
                </span>
              ) : null}
              {section.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="karma-score">
            <div className="karma-score-title">Karma Score</div>
            <div className="karma-score-number">
              {formatNumber(totalScore)} <span>pts</span>
            </div>
            <div className="karma-progress">
              <div className="karma-progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <div className="karma-level">{liveLevel ?? scoreLevel}</div>
          </div>
        </div>
      </aside>

      <div
        className={`sidebar-overlay${sidebarOpen ? " show" : ""}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <main id="main-content" className="main-content kl-main">
        <div className="page-heading">
          <Link href={backHref} className="back-link">
            ← {backLabel}
          </Link>

          <div className="heading-content">
            <span className="heading-kicker">{kicker}</span>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
        </div>

        <div className="kl-content">{children}</div>
      </main>
    </div>
  );
}
