"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import CountUp from "@/components/reactbits/count-up";
import KarmaIcon from "@/components/karma-icon";
import { ApiError, API_BASE_URL, apiRequest, cachedApiRequest, clearSession, getSavedUser, getToken, mediaUrl, updateSavedUser, type SavedUser } from "@/lib/api";
import { KARMA_DOMAINS } from "@/lib/karma";

type DomainProgress = { name: string; icon: string; pts: number; goal: number };
type ActivityItem = { icon: string; title: string; when: string; pts: number };
type BadgeItem = { icon: string; name: string; note: string; earned: boolean };

type ProfileState = {
  name: string;
  email: string;
  phone: string;
  bio: string;
  level: number;
  levelTitle: string;
  mudra: number;
  verified: number;
  streak: number;
  rank: number;
  domains: DomainProgress[];
  activity: ActivityItem[];
  badges: BadgeItem[];
};

const DEFAULT_DOMAINS: DomainProgress[] = KARMA_DOMAINS.map((domain) => ({
  name: domain.name,
  icon: domain.icon,
  pts: 0,
  goal: 1000,
}));

const INITIAL: ProfileState = {
  name: "KarmaChakra Member",
  email: "",
  phone: "",
  bio: "Doing one good deed at a time.",
  level: 1,
  levelTitle: "Karma Yogi",
  mudra: 0,
  verified: 0,
  streak: 0,
  rank: 0,
  domains: DEFAULT_DOMAINS,
  activity: [],
  badges: [],
};

const NAME_RE = /^[A-Za-z][A-Za-z .'-]{1,49}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[6-9]\d{9}$/;

export default function ProfileView() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileState>(INITIAL);
  const [toast, setToast] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const [avatarPhoto, setAvatarPhoto] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [editValues, setEditValues] = useState({ name: "", email: "", phone: "", bio: "" });
  const [saving, setSaving] = useState(false);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    setToastVisible(true);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastVisible(false), 3500);
  };

  useEffect(() => {
    const saved = getSavedUser();
    setLoggedIn(Boolean(getToken()));
    setProfile((current) => applyUser(current, saved));
    const photo = loadPhoto(saved);
    if (photo) setAvatarPhoto(photo);
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Photos are scoped per account so one user's picture never shows up
  // for a different user on the same browser.
  const photoKeyFor = (user: SavedUser) => {
    const id = user.id ?? user.email;
    return id ? `profilePhoto:${id}` : "profilePhoto:guest";
  };

  const loadPhoto = (user: SavedUser): string => {
    try {
      const scoped = localStorage.getItem(photoKeyFor(user));
      if (scoped) return scoped;
      const legacy = localStorage.getItem("profilePhoto");
      if (legacy && user.id) {
        localStorage.setItem(photoKeyFor(user), legacy);
        localStorage.removeItem("profilePhoto");
        return legacy;
      }
    } catch {
      // Storage unavailable — fall through to the initials avatar.
    }
    return "";
  };

  const applyUser = (current: ProfileState, user: SavedUser): ProfileState => {
    if (!user || typeof user !== "object") return current;

    return {
      ...current,
      name: String(user.full_name || user.name || current.name),
      email: String(user.email || current.email),
      phone: String(user.phone || current.phone),
      bio: String(user.bio || current.bio),
      level: Number(user.level || current.level),
      levelTitle: String(user.level_title || user.levelTitle || current.levelTitle),
      mudra: Number((user.mudra as number) ?? (user.total_karma_points as number) ?? current.mudra),
      verified: Number((user.verified as number) ?? (user.verified_count as number) ?? current.verified),
      streak: Number((user.streak as number) ?? current.streak),
      rank: Number((user.rank as number) ?? current.rank),
    };
  };

  const init = async () => {
    const token = getToken();
    if (!token) {
      setLoggedIn(false);
      showToast("You are not logged in. Please log in to view your profile.");
      return;
    }

    try {
      const result = await cachedApiRequest<SavedUser>(`${API_BASE_URL}/api/auth/me`, {
        method: "GET",
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      });
      setLoggedIn(true);
      setProfile((current) => applyUser(current, result));
      // Server-stored photo wins over the browser-local copy.
      const serverAvatar = String(result.avatar_path || "");
      if (serverAvatar) setAvatarPhoto(mediaUrl(serverAvatar));
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        // Session is dead (apiRequest already cleared it) — show guest UI.
        setLoggedIn(false);
        return;
      }
      console.error("Could not load profile from API:", error);
      showToast(`Profile loaded from saved details. API: ${(error as Error).message}`);
    }
  };

  const progress = Math.max(0, Math.min(100, ((profile.mudra % 1000) / 1000) * 100));
  const circumference = 339.3;

  const openEdit = () => {
    if (!loggedIn) {
      router.push("/login");
      return;
    }
    setEditValues({
      name: profile.name === "KarmaChakra Member" ? "" : profile.name,
      email: profile.email,
      phone: profile.phone,
      bio: profile.bio === "Doing one good deed at a time." ? "" : profile.bio,
    });
    setFormErrors({});
    dialogRef.current?.showModal();
  };

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nameOk = !NAME_RE.test(editValues.name.trim())
      ? (setFormErrors((current) => ({ ...current, name: "Enter a valid full name." })), false)
      : (setFormErrors((current) => ({ ...current, name: "" })), true);
    const emailOk = !EMAIL_RE.test(editValues.email.trim())
      ? (setFormErrors((current) => ({ ...current, email: "Enter a valid email address." })), false)
      : (setFormErrors((current) => ({ ...current, email: "" })), true);
    const phoneOk =
      editValues.phone && !PHONE_RE.test(editValues.phone)
        ? (setFormErrors((current) => ({ ...current, phone: "Enter a valid 10-digit mobile number." })), false)
        : (setFormErrors((current) => ({ ...current, phone: "" })), true);

    if (!nameOk || !emailOk || !phoneOk) return;

    setSaving(true);
    try {
      const updated = {
        full_name: editValues.name.trim(),
        email: editValues.email.trim(),
        phone: editValues.phone.trim(),
        bio: editValues.bio.trim(),
      };

      const token = getToken();
      await apiRequest(`${API_BASE_URL}/api/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(updated),
      });

      setProfile((current) => ({
        ...current,
        name: updated.full_name,
        email: updated.email,
        phone: updated.phone,
        bio: updated.bio || "Doing one good deed at a time.",
      }));

      updateSavedUser({
        ...getSavedUser(),
        ...updated,
        name: updated.full_name,
      });

      dialogRef.current?.close();
      showToast("Profile updated successfully.");
    } catch (error) {
      showToast(`Could not save profile: ${(error as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  const handlePhoto = async (file?: File) => {
    if (!file || !loggedIn) return;
    if (!file.type.startsWith("image/")) {
      showToast("Please select a valid image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast("Please select an image smaller than 2 MB.");
      return;
    }

    // Save to the server first so the photo survives re-login / devices.
    try {
      const formData = new FormData();
      formData.append("avatar", file, file.name);
      const result = await apiRequest<SavedUser>(
        `${API_BASE_URL}/api/auth/avatar`,
        { method: "POST", body: formData },
      );
      const serverAvatar = String(result.avatar_path || "");
      if (serverAvatar) {
        setAvatarPhoto(mediaUrl(serverAvatar));
        showToast("Profile photo updated.");
        return;
      }
      throw new Error("Server did not return the saved photo path.");
    } catch (error) {
      // Fall back to a browser-local preview for this session only.
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result);
        setAvatarPhoto(result);
        try {
          localStorage.setItem(photoKeyFor(getSavedUser()), result);
        } catch {
          // Storage unavailable — preview still shows for this visit.
        }
        showToast(
          `Photo shown on this device only — server save failed: ${(error as Error).message}`,
        );
      };
      reader.readAsDataURL(file);
    }
  };

  const logout = () => {
    clearSession({ reason: "logged-out" });
    router.replace("/login?reason=logged-out");
  };

  return (
    <div className="profile-page">
      <main className="pf" id="main-content">
        <section className="pf-hero">
          <div className="pf-avatar-wrap">
            <svg className="pf-ring" viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r="54" className="ring-bg" />
              <circle
                cx="60"
                cy="60"
                r="54"
                className="ring-fill"
                style={{
                  strokeDasharray: circumference,
                  strokeDashoffset: circumference * (1 - progress / 100),
                }}
              />
            </svg>
            <div
              className={`pf-avatar${avatarPhoto ? " has-photo" : ""}`}
              style={avatarPhoto ? { backgroundImage: `url("${avatarPhoto}")` } : undefined}
            >
              <span>{(profile.name.trim()[0] || "K").toUpperCase()}</span>
            </div>
            {loggedIn ? (
              <label className="pf-cam" title="Change photo">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(event) => handlePhoto(event.target.files?.[0])}
                />
                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
              </label>
            ) : null}
          </div>

          <div className="pf-id">
            <h1>{profile.name}</h1>
            <p className="pf-level">
              {profile.levelTitle}, Level {profile.level}
            </p>
            <p className="pf-bio">{profile.bio}</p>
            <div className="pf-actions">
              {loggedIn ? (
                <>
                  <button type="button" className="pf-btn" onClick={openEdit}>
                    Edit profile
                  </button>
                  <button type="button" className="pf-btn ghost" onClick={logout}>
                    Logout
                  </button>
                </>
              ) : (
                <Link href="/login" className="pf-btn">
                  Log in to view your profile
                </Link>
              )}
            </div>
          </div>

          <div className="pf-mudra">
            <span className="label">Karma Mudrā</span>
            <strong>
              <CountUp to={profile.mudra} duration={1.2} />
            </strong>
            <div className="bar">
              <i style={{ width: `${progress}%` }} />
            </div>
            <small>{1000 - (profile.mudra % 1000)} Mudrā to the next level</small>
          </div>
        </section>

        <section className="pf-stats">
          <div>
            <strong>
              <CountUp to={profile.verified} duration={1} />
            </strong>
            <span>Karmas verified</span>
          </div>
          <div>
            <strong>
              <CountUp to={profile.streak} duration={1} />
            </strong>
            <span>Day streak</span>
          </div>
          <div>
            <strong>
              <CountUp to={profile.badges.filter((badge) => badge.earned).length} duration={1} />
            </strong>
            <span>Badges earned</span>
          </div>
          <div>
            <strong>
              #<CountUp to={profile.rank} duration={1} />
            </strong>
            <span>Leaderboard rank</span>
          </div>
        </section>

        <section className="pf-grid">
          <div className="pf-card">
            <h2>Your six karmas</h2>
            <div>
              {profile.domains.map((domain) => (
                <div className="dom" key={domain.name}>
                  <div className="dom-top">
                    <span className="dom-name">
                      <KarmaIcon icon={domain.icon} size={15} /> {domain.name}
                    </span>
                    <span>{Number(domain.pts || 0).toLocaleString("en-IN")} Mudrā</span>
                  </div>
                  <div className="dom-bar">
                    <i
                      style={{
                        width: `${Math.min(100, (Number(domain.pts || 0) / Math.max(1, domain.goal)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pf-card">
            <h2>Recent activity</h2>
            <ul className="pf-activity">
              {profile.activity.length ? (
                profile.activity.map((activity, index) => (
                  <li key={index}>
                    <div className="act-ico">
                      <KarmaIcon icon={activity.icon} size={16} />
                    </div>
                    <div className="act-info">
                      <span>{activity.title}</span>
                      <small>{activity.when}</small>
                    </div>
                    <div className="act-pts">+{activity.pts} Mudrā</div>
                  </li>
                ))
              ) : (
                <li>No recent activity yet. Complete a karma to start your journey!</li>
              )}
            </ul>
          </div>
        </section>

        <section className="pf-card">
          <h2>Badges</h2>
          <div className="pf-badges">
            {profile.badges.length ? (
              profile.badges.map((badge, index) => (
                <div className={`badge-item${badge.earned ? "" : " locked"}`} key={index}>
                  <span className="ico">
                    <KarmaIcon icon={badge.icon} size={18} />
                  </span>
                  <b>{badge.name}</b>
                  <small>{badge.note}</small>
                </div>
              ))
            ) : (
              <p>Your earned badges will appear here.</p>
            )}
          </div>
        </section>

        <p className="pf-note" role="status" hidden={!toastVisible}>
          {toast}
        </p>
      </main>

      <dialog ref={dialogRef} className="pf-dialog">
        <form onSubmit={saveProfile} noValidate>
          <h2>Edit profile</h2>

          <div className={`field${formErrors.name ? " invalid" : ""}`}>
            <label htmlFor="fName">Full name</label>
            <input
              id="fName"
              autoComplete="name"
              value={editValues.name}
              onChange={(event) => setEditValues((values) => ({ ...values, name: event.target.value }))}
            />
            <small className="error">{formErrors.name}</small>
          </div>

          <div className={`field${formErrors.email ? " invalid" : ""}`}>
            <label htmlFor="fEmail">Email</label>
            <input
              type="email"
              id="fEmail"
              name="email"
              spellCheck={false}
              autoComplete="email"
              value={editValues.email}
              onChange={(event) => setEditValues((values) => ({ ...values, email: event.target.value }))}
            />
            <small className="error">{formErrors.email}</small>
          </div>

          <div className={`field${formErrors.phone ? " invalid" : ""}`}>
            <label htmlFor="fPhone">Mobile number</label>
            <input
              type="tel"
              id="fPhone"
              inputMode="numeric"
              maxLength={10}
              autoComplete="tel"
              value={editValues.phone}
              onChange={(event) =>
                setEditValues((values) => ({
                  ...values,
                  phone: event.target.value.replace(/\D/g, "").slice(0, 10),
                }))
              }
            />
            <small className="error">{formErrors.phone}</small>
          </div>

          <div className="field">
            <label htmlFor="fBio">
              About you <span>{editValues.bio.length}/120</span>
            </label>
            <textarea
              id="fBio"
              rows={3}
              maxLength={120}
              value={editValues.bio}
              onChange={(event) => setEditValues((values) => ({ ...values, bio: event.target.value }))}
            />
          </div>

          <div className="dialog-actions">
            <button type="button" className="pf-btn ghost" onClick={() => dialogRef.current?.close()}>
              Cancel
            </button>
            <button type="submit" className="pf-btn" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
