"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Bell,
  Camera,
  Check,
  Info,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Shield,
  User,
  X,
} from "lucide-react";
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

type TabKey = "profile" | "security" | "notifications" | "session";
type NotificationKey = "emailUpdates" | "verificationAlerts" | "weeklySummary";

const TABS: { key: TabKey; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { key: "profile", label: "Profile Details", icon: User },
  { key: "security", label: "Security", icon: KeyRound },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "session", label: "Session", icon: Shield },
];

const NOTIFICATIONS: { key: NotificationKey; title: string; description: string }[] = [
  { key: "emailUpdates", title: "Karma email updates", description: "Occasional notes about your karma journey." },
  { key: "verificationAlerts", title: "Verification alerts", description: "Know when an action is verified or needs better proof." },
  { key: "weeklySummary", title: "Weekly summary", description: "A quiet weekly recap of your Mudrā and progress." },
];

export default function DashboardSettingsPage() {
  const router = useRouter();
  const { user, setUser } = useDashboardUser();
  const { data: summary } = useDashboardSummary();

  const [tab, setTab] = useState<TabKey>("profile");
  const [name, setName] = useState(user.name);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "ok" | "err" } | null>(null);
  const [notifications, setNotifications] = useState<Record<NotificationKey, boolean>>({
    emailUpdates: true,
    verificationAlerts: true,
    weeklySummary: false,
  });
  const [sessionNote, setSessionNote] = useState("");
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [avatarHover, setAvatarHover] = useState(false);

  const prefsKey = `kc:notifications:${user.id ?? user.email ?? "guest"}`;
  const dirty = name.trim() !== (user.name || "").trim() && name.trim().length >= 2;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(prefsKey);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<Record<NotificationKey, boolean>>;
        setNotifications((current) => ({ ...current, ...parsed }));
      }
    } catch {
      // Corrupt prefs — keep defaults.
    }
    if (getToken()) {
      apiRequest<Partial<Record<NotificationKey, boolean>>>(`${API_BASE_URL}/api/auth/preferences`, {
        headers: { Accept: "application/json" },
      })
        .then((serverPrefs) => {
          setNotifications((current) => {
            const next = { ...current, ...serverPrefs };
            try {
              localStorage.setItem(prefsKey, JSON.stringify(next));
            } catch {
              // best-effort cache
            }
            return next;
          });
        })
        .catch(() => {
          // backend unreachable — local prefs stay
        });
    }

    const expiresAt = getSessionExpiresAt();
    const expiryText = expiresAt
      ? ` This session expires on ${new Date(expiresAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}.`
      : "";
    setSessionNote(
      isRememberedSession()
        ? `Remembered on this device.${expiryText}`
        : `Not remembered — ends when this tab closes.${expiryText}`,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setToast({ message: "Enter a full name with at least 2 characters.", type: "err" });
      return;
    }
    setSaving(true);
    try {
      const token = getToken();
      const response = await apiRequest<{ full_name?: string }>(`${API_BASE_URL}/api/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ full_name: trimmed }),
      });
      const nextName = response.full_name || trimmed;
      setUser({ ...user, name: nextName });
      updateSavedUser({ ...getSavedUser(), full_name: nextName, name: nextName });
      setName(nextName);
      setToast({ message: "Profile updated", type: "ok" });
    } catch (saveError) {
      setToast({ message: (saveError as Error).message || "Could not update your profile.", type: "err" });
    } finally {
      setSaving(false);
    }
  };

  const logout = () => {
    setConfirmLogout(false);
    clearSession({ reason: "logged-out" });
    router.replace("/login?reason=logged-out");
  };

  const toggle = (key: NotificationKey) => {
    setNotifications((current) => {
      const next = { ...current, [key]: !current[key] };
      try {
        localStorage.setItem(prefsKey, JSON.stringify(next));
      } catch {
        // best-effort
      }
      if (getToken()) {
        void apiRequest(`${API_BASE_URL}/api/auth/preferences`, {
          method: "PUT",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ [key]: next[key] }),
        }).catch(() => {
          // retry later
        });
      }
      return next;
    });
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, x: 20 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, y: -20, x: 20 }}
            className={`fixed right-4 top-4 z-50 rounded-xl border px-4 py-3 text-sm shadow-lg backdrop-blur-sm ${
              toast.type === "ok"
                ? "border-gold/40 bg-[#1c0f08]/95 text-gold"
                : "border-red-500/40 bg-red-500/10 text-red-300"
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.type === "ok" ? <Check size={16} /> : <X size={16} />}
              {toast.message}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirm logout modal */}
      <AnimatePresence>
        {confirmLogout && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
            onClick={() => setConfirmLogout(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-gold/25 bg-[#1c0f08] p-6 shadow-[0_0_40px_rgba(217,162,27,0.2)]"
            >
              <h3 className="font-serif text-xl text-cream">Are you sure?</h3>
              <p className="mt-2 text-sm text-muted-beige">You will be logged out of this device.</p>
              <div className="mt-5 flex gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmLogout(false)}
                  className="flex-1 rounded-xl border border-gold/30 py-2.5 text-sm font-medium text-muted-beige transition hover:border-gold hover:text-gold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="flex-1 rounded-xl bg-gradient-to-r from-red-500/80 to-red-600/80 py-2.5 text-sm font-bold text-white transition hover:from-red-500 hover:to-red-600"
                >
                  Logout
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Page title */}
      <div className="dash-page-head">
        <div>
          <h1>Profile &amp; Settings</h1>
          <p>Manage your identity, security and notification preferences.</p>
        </div>
      </div>

      {/* Confirm logout modal */}
      <AnimatePresence>
        {confirmLogout && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
            onClick={() => setConfirmLogout(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-gold/25 bg-[#1c0f08] p-6 shadow-[0_0_40px_rgba(217,162,27,0.2)]"
            >
              <h3 className="dash-card-title">Are you sure?</h3>
              <p className="dash-note" style={{ marginTop: 8 }}>You will be logged out of this device.</p>
              <div className="dash-form-actions" style={{ marginTop: 16 }}>
                <button type="button" className="dash-btn dash-btn--ghost" onClick={() => setConfirmLogout(false)}>
                  Cancel
                </button>
                <button type="button" className="dash-btn dash-btn--danger" onClick={logout}>
                  <LogOut size={15} />
                  Logout
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Profile hero */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.05 }}
        className="dash-card"
      >
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <div
              className="group relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gold to-gold-light text-lg font-bold text-[#0d0704] shadow-[0_0_24px_rgba(217,162,27,0.4)]"
              onMouseEnter={() => setAvatarHover(true)}
              onMouseLeave={() => setAvatarHover(false)}
            >
              {getInitials(user.name)}
              <motion.div
                animate={{ opacity: avatarHover ? 1 : 0 }}
                className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50"
              >
                <Camera size={18} className="text-cream" />
              </motion.div>
            </div>
            <div>
              <h2 className="dash-card-title">{user.name}</h2>
              <p className="dash-card-sub">{user.email || "No email available"}</p>
              <span className="dash-demo-chip" style={{ marginTop: 8 }}>
                Karma Yogi{summary ? ` · Level ${summary.level}` : ""}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4 md:w-72">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-muted-beige">
                <span>Level progress</span>
                <span>{summary?.progress ?? 0}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0d0704]">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-gold to-gold-light"
                  initial={{ width: 0 }}
                  animate={{ width: `${summary?.progress ?? 0}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Karma", value: summary?.total_mudra ?? 0 },
                { label: "Streak", value: "—" },
                { label: "Mudras", value: summary?.total_actions ?? 0 },
              ].map((s) => (
                <div key={s.label} className="dash-card" style={{ padding: 8, textAlign: "center" }}>
                  <div className="text-sm font-semibold text-cream">{s.value}</div>
                  <div className="dash-card-sub" style={{ fontSize: 10, textTransform: "uppercase" }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.section>

      {/* 2-column: tabs + content */}
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Left tab menu */}
        <motion.aside
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="lg:sticky lg:top-6 lg:w-56 lg:shrink-0"
        >
          <div className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`relative flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                    active ? "text-[#0d0704]" : "text-muted-beige hover:text-cream"
                  }`}
                >
                  {active && (
                    <motion.div
                      layoutId="settings-pill"
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-gold to-gold-light"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    />
                  )}
                  <Icon size={18} className="relative z-10" />
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </div>
        </motion.aside>

        {/* Right content */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
          className="flex-1"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="dash-card"
            >
              {tab === "profile" && (
                <form onSubmit={saveProfile} className="dash-stack">
                  <div className="dash-card-head">
                    <div>
                      <h2 className="dash-card-title">Profile Details</h2>
                      <p className="dash-card-sub">Your public karma identity</p>
                    </div>
                    <User size={17} style={{ color: "var(--gold-light)" }} />
                  </div>
                  <div className="dash-form-grid">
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
                      <p className="dash-hint">Email is used for login and cannot be changed.</p>
                    </div>
                  </div>

                  {toast ? (
                    <p className="dash-note" role="status" style={{ marginTop: 14, color: "var(--status-verified)" }}>
                      {toast.message}
                    </p>
                  ) : null}

                  <div className="dash-form-actions">
                    <button type="submit" className="dash-btn dash-btn--primary" disabled={saving || !dirty}>
                      {saving ? "Saving…" : "Save changes"}
                    </button>
                  </div>
                </form>
              )}

              {tab === "security" && (
                <div className="dash-stack">
                  <div className="dash-card-head">
                    <div>
                      <h2 className="dash-card-title">Change Password</h2>
                      <p className="dash-card-sub">Keep your karma account secure</p>
                    </div>
                    <KeyRound size={17} style={{ color: "var(--gold-light)" }} />
                  </div>
                  <div className="dash-note" style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                    <Info size={15} style={{ color: "var(--gold-light)", marginTop: 2 }} />
                    <span>Password changes are not exposed by the current API, so this section is read-only. No backend route was added or modified.</span>
                  </div>
                  <div className="dash-form-grid">
                    <div className="dash-field">
                      <label htmlFor="currentPassword">Current password</label>
                      <input id="currentPassword" className="dash-input" type="password" placeholder="••••••••" disabled />
                    </div>
                    <div className="dash-field">
                      <label htmlFor="newPassword">New password</label>
                      <input id="newPassword" className="dash-input" type="password" placeholder="••••••••" disabled />
                    </div>
                  </div>
                </div>
              )}

              {tab === "notifications" && (
                <div className="dash-stack">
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
                </div>
              )}

              {tab === "session" && (
                <div className="dash-stack">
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
                    <button type="button" className="dash-btn dash-btn--danger" onClick={() => setConfirmLogout(true)}>
                      <LogOut size={15} />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}