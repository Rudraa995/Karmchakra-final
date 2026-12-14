"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getToken, subscribeSessionChanges } from "@/lib/api";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/#karmas", label: "Karmas" },
  { href: "/karmguru", label: "KarmGuru" },
  { href: "/profile", label: "Profile" },
];

const ACTIVITY_ROUTE = /^\/karmas\/[^/]+\/log\/?$/;

export default function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    setSignedIn(Boolean(getToken()));
  }, [pathname]);

  // Keep the Login/Dashboard button in sync with logins, logouts and
  // expiries from any tab — not just after navigating.
  useEffect(() => {
    return subscribeSessionChanges(() => {
      setSignedIn(Boolean(getToken()));
    });
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  if (
    ACTIVITY_ROUTE.test(pathname) ||
    pathname === "/seva" ||
    pathname === "/login" ||
    pathname === "/signup"
  ) {
    return null;
  }

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href.startsWith("/#")) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav
      className={`navbar navbar-expand-lg navbar-dark fixed-top kc-navbar${
        scrolled || pathname !== "/" ? " kc-navbar--scrolled" : ""
      }`}
    >
      <div className="container kc-container">
        <Link className="navbar-brand kc-brand" href="/">
          <span className="brand-mark">
            <svg
              className="brand-symbol"
              viewBox="0 0 40 40"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <circle cx="20" cy="20" r="18.5" stroke="currentColor" strokeWidth="1" />
              <circle cx="20" cy="20" r="12.5" stroke="currentColor" strokeWidth="1" />
              <path
                d="M20 4v6M20 30v6M4 20h6M30 20h6M8.5 8.5l4.2 4.2M27.3 27.3l4.2 4.2M31.5 8.5l-4.2 4.2M12.7 27.3l-4.2 4.2"
                stroke="currentColor"
                strokeWidth="1"
              />
              <circle cx="20" cy="20" r="4" fill="currentColor" />
            </svg>
          </span>
          <span>KarmChakra</span>
        </Link>

        <div className="d-flex align-items-center ms-auto gap-2">
          <Link className="btn kc-join-btn" href={signedIn ? "/dashboard" : "/login"} style={{ position: "fixed", top: 18, right: 18, zIndex: 9999 }}>
            {signedIn ? "Dashboard" : "Login"}
          </Link>
          <button
            className="navbar-toggler border-0 shadow-none d-lg-none"
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-controls="mainNav"
            aria-expanded={open}
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon" />
          </button>
        </div>

        <div className={`collapse navbar-collapse${open ? " show" : ""}`} id="mainNav">
          <ul className="navbar-nav ms-auto align-items-lg-center kc-nav-links">
            {LINKS.map((link) => (
              <li className="nav-item" key={link.href}>
                <Link className={`nav-link${isActive(link.href) ? " active" : ""}`} href={link.href}>
                  {link.label}
                </Link>
              </li>
            ))}
            {/* Login button is rendered as a fixed element above for guaranteed visibility */}
          </ul>
        </div>
      </div>
    </nav>
  );
}
