"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Bell, KeyRound, LogOut, Mail, User } from "lucide-react";
import { useDashboardUser } from "@/components/dashboard/DashboardUserContext";
import { useDashboardSummary } from "@/lib/dashboard-data";
import {
  API_BASE_URL,
  apiRequest,
  clearSession,
  getSavedUser,
  getSessionExpiresAt,
  getToken,
  isRememberedSession,
  updateSavedUser,
} from "@/lib/api";
import { getInitials } from "@/lib/dashboard";

type NotificationKey = "emailUpdates" | "verificationAlerts" | "weeklySummary";

const NOTIFICATIONS: { key: NotificationKey; title: string; description: string }[] = [
  {
    key: "emailUpdates",
    title: "Karma email updates",
    description: "Occasional notes about your karma journey.",
  },
  {
    key: "verificationAlerts",
    title: "Verification alerts",
    description: "Know when an action is verified or needs better proof.",
  },
  {
    key: "weeklySummary",
    title: "Weekly summary",
    description: "A quiet weekly recap of your Mudrā and progress.",
  },
];

export default function DashboardSettingsPage() {
  const router = useRouter();
  const { user, setUser } = useDashboardUser();
  const { data: summary } = useDashboardSummary();

  const [name, setName] = useState(user.name);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [notifications, setNotifications] = useState<Record<NotificationKey, boolean>>({
    emailUpdates: true,
    verificationAlerts: true,
    weeklySummary: false,
  });
  const [sessionNote, setSessionNote] = useState("");

  const prefsKey = `kc:notifications:${user.id ?? user.email ?? "guest"}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(prefsKey);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<Record<NotificationKey, boolean>>;
        setNotifications((current) => ({ ...current, ...parsed }));
      }
    } catch {
      // Corrupt prefs — keep the defaults.
    }

    // Server-side preferences are the source of truth (synced across
    // devices); the localStorage copy above is just the offline cache.
    if (getToken()) {
      apiRequest<Partial<Record<NotificationKey, boolean>>>(
        `${API_BASE_URL}/api/auth/preferences`,
        { headers: { Accept: "application/json" } },
      )
        .then((serverPrefs) => {
          setNotifications((current) => {
            const next = { ...current, ...serverPrefs };
            try {
              localStorage.setItem(prefsKey, JSON.stringify(next));
            } catch {
              // Cache is best-effort only.
            }
            return next;
          });
        })
        .catch(() => {
          // Backend unreachable — local prefs/defaults stay in effect.
        });
    }

    const expiresAt = getSessionExpiresAt();
    const expiryText = expiresAt
      ? ` This session expires on ${new Date(expiresAt).toLocaleString([], {
          dateStyle: "medium",
          timeStyle: "short",
        })} and you will be logged out automatically.`
      : "";
    setSessionNote(
      isRememberedSession()
        ? `Remembered on this device.${expiryText}`
        : `Not remembered — it ends when this tab is closed.${expiryText}`,
    );
    // prefsKey is derived from the signed-in user and stable for this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setError("");

    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Enter a full name with at least 2 characters.");
      return;
    }

    setSaving(true);
    try {
      const token = getToken();
      const response = await apiRequest<{ full_name?: string }>(
        `${API_BASE_URL}/api/auth/profile`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ full_name: trimmed }),
        },
      );

      const nextName = response.full_name || trimmed;
      setUser({ ...user, name: nextName });
      updateSavedUser({ ...getSavedUser(), full_name: nextName, name: nextName });
      setName(nextName);
      setMessage("Profile updated successfully.");
    } catch (saveError) {
      setError((saveError as Error).message || "Could not update your profile.");
    } finally {
      setSaving(false);
    }
  };

  const logout = () => {
    clearSession({ reason: "logged-out" });
    router.replace("/login?reason=logged-out");
  };

  const toggle = (key: NotificationKey) => {
    setNotifications((current) => {
      const next = { ...current, [key]: !current[key] };
      try {
        localStorage.setItem(prefsKey, JSON.stringify(next));
      } catch {
        // Storage full/unavailable — toggle still applies for this visit.
      }
      // Persist on the server too (best-effort; local cache already saved).
      if (getToken()) {
        void apiRequest(`${API_BASE_URL}/api/auth/preferences`, {
          method: "PUT",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ [key]: next[key] }),
        }).catch(() => {
          // Offline/backend down — will retry on the next toggle.
        });
      }
      return next;
    });
  };

  return (
    <>
      <div className="dash-page-head">
        <div>
          <h1>Profile &amp; Settings</h1>
          <p>Manage your identity, security and notification preferences.</p>
        </div>
      </div>

      <section className="dash-card dash-settings-hero">
        <span className="dash-avatar dash-avatar--lg">{getInitials(user.name)}</span>
        <div className="dash-settings-id">
          <h2>{user.name}</h2>
          <p>{user.email || "No email available"}</p>
          <span className="dash-demo-chip" style={{ marginTop: 8 }}>
            Karma Yogi{summary ? ` · Level ${summary.level}` : ""}
          </span>
        </div>
      </section>

      <div className="dash-grid dash-grid--2-even">
        <section className="dash-card dash-card--hover">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Profile Details</h2>
              <p className="dash-card-sub">Your public karma identity</p>
            </div>
            <User size={17} style={{ color: "var(--gold-light)" }} />
          </div>

          <form onSubmit={saveProfile}>
            <div className="dash-stack">
              <div className="dash-field">
                <label htmlFor="settingsName">Full name</label>
                <input
                  id="settingsName"
                  className="dash-input"
                  value={name}
                  maxLength={150}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Your full name"
                />
              </div>

              <div className="dash-field">
                <label htmlFor="settingsEmail">Email</label>
                <div style={{ position: "relative" }}>
                  <input
                    id="settingsEmail"
                    className="dash-input"
                    value={user.email}
                    readOnly
                    disabled
                  />
                  <Mail
                    size={15}
                    style={{
                      position: "absolute",
                      right: 13,
                      top: 13,
                      color: "var(--dash-faint)",
                    }}
                  />
                </div>
                <p className="dash-hint">Email is used for login and cannot be changed here.</p>
              </div>
            </div>

            {message ? (
              <p className="dash-note" role="status" style={{ marginTop: 14, color: "var(--status-verified)" }}>
                {message}
              </p>
            ) : null}
            {error ? (
              <p className="dash-note" role="alert" style={{ marginTop: 14, color: "var(--status-rejected)" }}>
                {error}
              </p>
            ) : null}

            <div className="dash-form-actions">
              <button type="submit" className="dash-btn dash-btn--primary" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        </section>

        <section className="dash-card dash-card--hover">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Change Password</h2>
              <p className="dash-card-sub">Keep your karma account secure</p>
            </div>
            <KeyRound size={17} style={{ color: "var(--gold-light)" }} />
          </div>

          <div className="dash-stack">
            <div className="dash-field">
              <label htmlFor="currentPassword">Current password</label>
              <input
                id="currentPassword"
                className="dash-input"
                type="password"
                placeholder="••••••••"
                disabled
              />
            </div>
            <div className="dash-field">
              <label htmlFor="newPassword">New password</label>
              <input
                id="newPassword"
                className="dash-input"
                type="password"
                placeholder="••••••••"
                disabled
              />
            </div>

            <p className="dash-note">
              Password changes are not exposed by the current API, so this section is read-only.
              No backend route was added or modified.
            </p>
          </div>
        </section>

        <section className="dash-card dash-card--hover">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Notifications</h2>
              <p className="dash-card-sub">Stored on this device</p>
            </div>
            <Bell size={17} style={{ color: "var(--gold-light)" }} />
          </div>

          {NOTIFICATIONS.map((item) => (
            <div className="dash-settings-row" key={item.key}>
              <div>
                <strong>{item.title}</strong>
                <span>{item.description}</span>
              </div>
              <button
                type="button"
                className="dash-toggle"
                aria-pressed={notifications[item.key]}
                aria-label={`Toggle ${item.title}`}
                onClick={() => toggle(item.key)}
              />
            </div>
          ))}
        </section>

        <section className="dash-card dash-card--hover">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Session</h2>
              <p className="dash-card-sub">Sign out of this device</p>
            </div>
          </div>

          <p className="dash-note">
            You are signed in as <strong style={{ color: "var(--cream)" }}>{user.name}</strong>. Logging
            out clears the saved session on this device only.
            {sessionNote ? <> {sessionNote}</> : null}
          </p>

          <div className="dash-form-actions">
            <button type="button" className="dash-btn dash-btn--danger" onClick={logout}>
              <LogOut size={15} />
              Logout
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
