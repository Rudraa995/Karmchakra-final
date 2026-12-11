"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  buildLoginUrl,
  clearSession,
  getSessionExpiresAt,
  getToken,
  isProtectedPath,
  resolvePostAuthPath,
  SESSION_EXPIRED_EVENT,
  subscribeSessionChanges,
  type SessionChangeDetail,
} from "@/lib/api";

/**
 * Global session guard mounted once in the root layout.
 *
 * Responsibilities:
 * - expire the session client-side the moment the JWT exp passes
 *   (and shortly after the tab regains focus / becomes visible again),
 * - react to 401s reported by apiRequest,
 * - keep every open tab in sync: logout or login in one tab applies here too,
 * - send guests away from protected pages with a safe ?next= return path.
 */
export default function SessionManager() {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const redirectingRef = useRef(false);
  const handlingChangeRef = useRef(false);
  const expiryTimerRef = useRef<number | null>(null);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const goToLogin = useCallback(
    (reason?: "expired" | "logged-out" | "unauthorized") => {
      const current = pathnameRef.current;
      if (!isProtectedPath(current) || redirectingRef.current) return;
      redirectingRef.current = true;
      router.replace(buildLoginUrl(current, reason));
      window.setTimeout(() => {
        redirectingRef.current = false;
      }, 800);
    },
    [router],
  );

  const scheduleExpiry = useCallback(() => {
    if (expiryTimerRef.current) {
      window.clearTimeout(expiryTimerRef.current);
      expiryTimerRef.current = null;
    }

    const expiresAt = getSessionExpiresAt();
    if (expiresAt === null) return;

    const delay = expiresAt - Date.now();
    if (delay <= 0) {
      clearSession({ reason: "expired" });
      goToLogin("expired");
      return;
    }

    expiryTimerRef.current = window.setTimeout(() => {
      clearSession({ reason: "expired" });
      goToLogin("expired");
    }, delay);
  }, [goToLogin]);

  const checkSession = useCallback(() => {
    const token = getToken(); // purges + broadcasts if the JWT has expired
    if (!token) {
      goToLogin();
      return;
    }
    scheduleExpiry();
  }, [goToLogin, scheduleExpiry]);

  useEffect(() => {
    checkSession();
  }, [checkSession, pathname]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") checkSession();
    };
    const onFocus = () => checkSession();
    const onPageShow = () => checkSession();
    const interval = window.setInterval(checkSession, 30000);

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pageshow", onPageShow);
      window.clearInterval(interval);
    };
  }, [checkSession]);

  useEffect(() => {
    const onUnauthorized = () => goToLogin("expired");
    window.addEventListener(SESSION_EXPIRED_EVENT, onUnauthorized);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onUnauthorized);
  }, [goToLogin]);

  useEffect(() => {
    return subscribeSessionChanges((detail: SessionChangeDetail) => {
      // clearSession() below re-emits a same-tab event synchronously; the
      // guard keeps that nested notification from recursing forever.
      if (handlingChangeRef.current) return;
      handlingChangeRef.current = true;
      try {
        if (detail.action === "logout") {
          // Another tab (or our own expiry purge) ended the session.
          clearSession({ broadcast: false, reason: detail.reason });
          goToLogin(
            detail.reason === "logged-out" ||
              detail.reason === "expired" ||
              detail.reason === "unauthorized"
              ? detail.reason
              : undefined,
          );
        } else if (detail.action === "login") {
          scheduleExpiry();
          const current = pathnameRef.current;
          if (current === "/login" || current === "/signup") {
            router.replace(resolvePostAuthPath());
          }
        } else {
          scheduleExpiry();
        }
      } finally {
        handlingChangeRef.current = false;
      }
    });
  }, [goToLogin, router, scheduleExpiry]);

  useEffect(() => {
    return () => {
      if (expiryTimerRef.current) window.clearTimeout(expiryTimerRef.current);
    };
  }, []);

  return null;
}
