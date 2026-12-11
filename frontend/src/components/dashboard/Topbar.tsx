"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, LogOut, Menu, Settings } from "lucide-react";
import { useDashboardUser } from "./DashboardUserContext";
import { clearSession } from "@/lib/api";
import { getInitials } from "@/lib/dashboard";

type TopbarProps = {
  onMenu: () => void;
};

export default function Topbar({ onMenu }: TopbarProps) {
  const { user } = useDashboardUser();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!userRef.current) return;
      if (!userRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const logout = () => {
    clearSession({ reason: "logged-out" });
    router.replace("/login?reason=logged-out");
  };

  return (
    <header className="dash-topbar">
      <div className="dash-topbar-left">
        <button
          type="button"
          className="dash-menu-btn"
          onClick={onMenu}
          aria-label="Open dashboard menu"
        >
          <Menu size={19} />
        </button>

        <div className="dash-welcome">
          <h1>Welcome back, {user.name}!</h1>
          <p>Your Karma Journey is making a difference...</p>
        </div>
      </div>

      <div className="dash-topbar-right">
        <button type="button" className="dash-icon-btn" aria-label="Notifications" title="Notifications">
          <Bell size={17} />
          <span className="dash-bell-dot" />
        </button>

        <div className="dash-user" ref={userRef}>
          <button
            type="button"
            className="dash-user-btn"
            onClick={() => setMenuOpen((value) => !value)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <span className="dash-avatar">{getInitials(user.name)}</span>
            <span className="dash-user-name">{user.name}</span>
            <ChevronDown size={14} style={{ opacity: 0.6 }} />
          </button>

          {menuOpen ? (
            <div className="dash-user-menu" role="menu">
              <Link href="/dashboard/settings" role="menuitem" onClick={() => setMenuOpen(false)}>
                <Settings size={15} />
                Profile
              </Link>
              <hr />
              <button type="button" role="menuitem" onClick={logout}>
                <LogOut size={15} />
                Logout
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
