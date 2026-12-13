"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import {
  DashboardUserContext,
  type DashboardUser,
} from "./DashboardUserContext";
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

type SessionState = "loading" | "ready" | "error";

type MeResponse = {
  id?: number;
  full_name?: string;
  username?: string;
  email?: string;
};

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<SessionState>("loading");
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const load = useCallback(async () => {
    setState("loading");
    setError("");

    const token = getToken();
    if (!token) {
      router.replace(buildLoginUrl(window.location.pathname, getLogoutReason() ?? undefined));
      return;
    }

    try {
      const me = await cachedApiRequest<MeResponse>(`${API_BASE_URL}/api/auth/me`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      setUser({
        id: me.id,
        name: me.full_name || me.username || "Karma Yogi",
        email: me.email || "",
        username: me.username,
      });
      setState("ready");
    } catch (sessionError) {
      const message = (sessionError as Error).message || "Could not load your session.";

      if (sessionError instanceof ApiError && sessionError.status === 401) {
        // apiRequest already cleared the dead session; just leave cleanly.
        router.replace(buildLoginUrl(window.location.pathname, "expired"));
        return;
      }

      setError(message);
      setState("error");
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  if (state !== "ready" || !user) {
    return (
      <div className="dash-loading-shell">
        <div className="dash-loading-card">
          {state === "error" ? (
            <>
              <div className="dash-empty-icon" style={{ margin: "0 auto 12px" }}>
                <TriangleAlert size={20} />
              </div>
              <h2
                style={{
                  margin: "0 0 6px",
                  fontFamily: '"Open Sans", serif',
                  fontSize: 24,
                  color: "var(--cream)",
                }}
              >
                Could not open your dashboard
              </h2>
              <p style={{ margin: "0 0 16px", fontSize: 12.5, color: "var(--dash-muted)" }}>
                {error}
              </p>
              <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
                <button type="button" className="dash-btn dash-btn--primary" onClick={() => void load()}>
                  Try again
                </button>
                <button
                  type="button"
                  className="dash-btn dash-btn--ghost"
                  onClick={() => {
                    clearSession({ reason: "logged-out" });
                    router.replace("/login?reason=logged-out");
                  }}
                >
                  Log in again
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="dash-spinner" aria-hidden="true" />
              <p style={{ margin: 0, fontSize: 12.5, letterSpacing: 0.4 }}>
                Opening your karma dashboard...
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <DashboardUserContext.Provider value={{ user, setUser }}>
      <a className="kc-skip-link" href="#main-content">
        Skip to content
      </a>
      <div className="dash-shell">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div
          className={`dash-mobile-overlay${sidebarOpen ? " show" : ""}`}
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
        <div className="dash-main">
          <Topbar onMenu={() => setSidebarOpen((value) => !value)} />
          <main id="main-content" className="dash-content">{children}</main>
        </div>
      </div>
    </DashboardUserContext.Provider>
  );
}
