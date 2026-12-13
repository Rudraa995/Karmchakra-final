export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

export type SavedUser = {
  id?: number;
  full_name?: string;
  name?: string;
  username?: string;
  email?: string;
  phone?: string;
  bio?: string;
  [key: string]: unknown;
};

/* --------------------------------------------------------------------------
   Session storage keys. Keeping the original "token"/"user" keys means
   existing saved sessions keep working; the kc:* keys add expiry tracking,
   remember-me state and cross-tab sync on top of them.
   -------------------------------------------------------------------------- */
const TOKEN_KEY = "token";
const USER_KEY = "user";
const REMEMBER_KEY = "kc:remember";
const EXPIRES_KEY = "kc:expires-at";
const LOGOUT_REASON_KEY = "kc:logout-reason";
const BROADCAST_KEY = "kc:session-broadcast";
const CHANNEL_NAME = "karmchakra-session";

export const SESSION_CHANGED_EVENT = "karmchakra:session-changed";
export const SESSION_EXPIRED_EVENT = "karmchakra:session-unauthorized";

export type SessionChangeAction = "login" | "logout" | "updated";
export type SessionChangeDetail = {
  action: SessionChangeAction;
  reason?: "expired" | "logged-out" | "unauthorized" | "external";
};

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export function extractErrorMessage(data: unknown, fallback: string): string {
  if (!data) return fallback;

  const payload = data as { detail?: unknown; message?: unknown };
  const detail = payload.detail ?? payload.message;

  if (Array.isArray(detail)) {
    return (
      detail
        .map((item) => {
          const field = (item as { loc?: string[] })?.loc?.join(" → ");
          return field ? `${field}: ${(item as { msg?: string }).msg}` : (item as { msg?: string }).msg;
        })
        .filter(Boolean)
        .join("\n") || fallback
    );
  }

  if (typeof detail === "string") return detail;
  return fallback;
}

/* --------------------------------------------------------------------------
   JWT expiry (client-side convenience only — the server stays authoritative
   and still verifies every token it receives).
   -------------------------------------------------------------------------- */
function decodeJwtExpiryMs(token: string): number | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded)) as { exp?: unknown };
    if (typeof payload.exp !== "number" && typeof payload.exp !== "string") return null;
    const expSeconds = Number(payload.exp);
    return Number.isFinite(expSeconds) ? expSeconds * 1000 : null;
  } catch {
    return null;
  }
}

function readRawToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

function activeStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
}

function broadcastSession(detail: SessionChangeDetail): void {
  try {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.postMessage(detail);
    channel.close();
  } catch {
    // BroadcastChannel unsupported — the localStorage fallback below covers it.
  }

  try {
    localStorage.setItem(
      BROADCAST_KEY,
      JSON.stringify({ ...detail, at: Date.now() }),
    );
  } catch {
    // Storage unavailable (private mode etc.) — same-tab event still fired.
  }
}

function emitSessionChange(detail: SessionChangeDetail, broadcast = true): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SESSION_CHANGED_EVENT, { detail }));
  }
  if (broadcast) broadcastSession(detail);
}

export function clearSession(
  options: { broadcast?: boolean; reason?: SessionChangeDetail["reason"] } = {},
): void {
  if (typeof window === "undefined") return;
  [TOKEN_KEY, USER_KEY, REMEMBER_KEY, EXPIRES_KEY].forEach((key) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
  // Remembered (this tab only) so follow-up redirects can keep showing the
  // right "session expired" / "logged out" message on the login page.
  try {
    if (options.reason === "expired" || options.reason === "logged-out") {
      sessionStorage.setItem(LOGOUT_REASON_KEY, options.reason);
    }
  } catch {
    // Ignore unavailable storage.
  }
  emitSessionChange(
    { action: "logout", reason: options.reason },
    options.broadcast ?? true,
  );
  invalidateApiCache();
}

export function getLogoutReason(): "expired" | "logged-out" | null {
  if (typeof window === "undefined") return null;
  try {
    const value = sessionStorage.getItem(LOGOUT_REASON_KEY);
    return value === "expired" || value === "logged-out" ? value : null;
  } catch {
    return null;
  }
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;

  const token = readRawToken();
  if (!token) return null;

  // An expired token is no session at all: purge it (and sync other tabs)
  // instead of letting every page bounce through the dashboard first.
  const expiresAt = getSessionExpiresAt(token);
  // 5-minute grace window so minor clock skew between client and server
  // never makes a freshly issued 1-hour token look "expired immediately".
  if (expiresAt !== null && expiresAt <= Date.now() - 5 * 60 * 1000) {
    clearSession({ reason: "expired" });
    return null;
  }

  return token;
}

export function hasValidSession(): boolean {
  return getToken() !== null;
}

export function getSessionExpiresAt(token: string | null = readRawToken()): number | null {
  if (!token) return null;

  const decoded = decodeJwtExpiryMs(token);
  if (decoded !== null) return decoded;

  const storage = activeStorage();
  const stored = storage?.getItem(EXPIRES_KEY);
  const parsed = stored ? Number(stored) : NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

export function isRememberedSession(): boolean {
  if (typeof window === "undefined") return false;
  const storage = activeStorage();
  return storage?.getItem(REMEMBER_KEY) === "1";
}

export function getSavedUser(): SavedUser {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem("user") || sessionStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
}

export function saveSession(token: string, user: SavedUser, remember: boolean): void {
  if (typeof window === "undefined") return;
  const storage = remember ? localStorage : sessionStorage;
  const otherStorage = remember ? sessionStorage : localStorage;

  [TOKEN_KEY, USER_KEY, REMEMBER_KEY, EXPIRES_KEY].forEach((key) => {
    otherStorage.removeItem(key);
  });

  storage.setItem(TOKEN_KEY, token);
  storage.setItem(USER_KEY, JSON.stringify(user));
  storage.setItem(REMEMBER_KEY, remember ? "1" : "0");
  const expiresAt = decodeJwtExpiryMs(token);
  if (expiresAt !== null) storage.setItem(EXPIRES_KEY, String(expiresAt));

  try {
    sessionStorage.removeItem(LOGOUT_REASON_KEY);
  } catch {
    // Ignore unavailable storage.
  }
  emitSessionChange({ action: "login" });
  invalidateApiCache();
}

export function updateSavedUser(user: SavedUser): void {
  if (typeof window === "undefined") return;
  const storage = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
  storage.setItem(USER_KEY, JSON.stringify(user));
  emitSessionChange({ action: "updated" }, false);
}

/** Subscribe to same-tab, cross-tab (BroadcastChannel) and storage events. */
export function subscribeSessionChanges(
  handler: (detail: SessionChangeDetail) => void,
): () => void {
  if (typeof window === "undefined") return () => undefined;

  const onCustom = (event: Event) => {
    handler((event as CustomEvent<SessionChangeDetail>).detail ?? { action: "updated" });
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === BROADCAST_KEY && event.newValue) {
      try {
        const detail = JSON.parse(event.newValue) as SessionChangeDetail;
        if (detail?.action) handler(detail);
      } catch {
        // Ignore malformed broadcasts.
      }
    } else if (event.key === TOKEN_KEY && !event.newValue) {
      // Prefer the reason from the broadcaster's logout message when present.
      let reason: SessionChangeDetail["reason"] = "external";
      try {
        const last = JSON.parse(
          localStorage.getItem(BROADCAST_KEY) || "{}",
        ) as SessionChangeDetail;
        if (last?.action === "logout" && last.reason) reason = last.reason;
      } catch {
        // Keep the generic external reason.
      }
      handler({ action: "logout", reason });
    }
  };

  let channel: BroadcastChannel | null = null;
  try {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<SessionChangeDetail>) => {
      if (event.data?.action) handler(event.data);
    };
  } catch {
    channel = null;
  }

  window.addEventListener(SESSION_CHANGED_EVENT, onCustom);
  window.addEventListener("storage", onStorage);

  return () => {
    window.removeEventListener(SESSION_CHANGED_EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
    channel?.close();
  };
}

/* --------------------------------------------------------------------------
   Protected routes + safe post-login return path
   -------------------------------------------------------------------------- */
const ACTIVITY_ROUTE = /^\/karmas\/[^/]+\/log\/?$/;

export function isProtectedPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return (
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname === "/seva" ||
    ACTIVITY_ROUTE.test(pathname)
  );
}

function sanitizeNextPath(value: string | null | undefined): string | null {
  if (!value) return null;
  const decoded = (() => {
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  })();
  if (!decoded.startsWith("/") || decoded.startsWith("//")) return null;
  const pathOnly = decoded.split(/[?#]/)[0];
  if (pathOnly === "/login" || pathOnly === "/signup") return null;
  return decoded;
}

export function buildLoginUrl(
  currentPath?: string | null,
  reason?: "expired" | "logged-out" | "unauthorized",
): string {
  const params = new URLSearchParams();
  const next = sanitizeNextPath(currentPath);
  if (next && isProtectedPath(next)) params.set("next", next);
  if (reason === "expired" || reason === "unauthorized") params.set("reason", "expired");
  else if (reason === "logged-out") params.set("reason", "logged-out");
  const query = params.toString();
  return query ? `/login?${query}` : "/login";
}

/** Where to send the user right after login/signup: ?next= or /dashboard. */
export function resolvePostAuthPath(): string {
  if (typeof window === "undefined") return "/dashboard";
  const next = sanitizeNextPath(new URLSearchParams(window.location.search).get("next"));
  return next ?? "/dashboard";
}

/* --------------------------------------------------------------------------
   API requests with typed errors and central 401 handling
   -------------------------------------------------------------------------- */
function handleUnauthorized(): void {
  // Clear + broadcast first so every tab/menu updates, then let the global
  // SessionManager perform the redirect to /login for protected pages.
  clearSession({ reason: "expired" });
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
  }
}

function withAuthHeader(options: RequestInit): RequestInit {
  const token = getToken();
  if (!token) return options;

  const headers = options.headers;
  if (!headers) {
    return { ...options, headers: { Authorization: `Bearer ${token}` } };
  }
  if (headers instanceof Headers) {
    if (!headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);
    return options;
  }
  if (Array.isArray(headers)) {
    if (!headers.some(([name]) => name.toLowerCase() === "authorization")) {
      return { ...options, headers: [...headers, ["Authorization", `Bearer ${token}`]] };
    }
    return options;
  }
  const record = headers as Record<string, string>;
  if (!Object.keys(record).some((name) => name.toLowerCase() === "authorization")) {
    return { ...options, headers: { ...record, Authorization: `Bearer ${token}` } };
  }
  return options;
}

export async function apiRequest<T = unknown>(
  url: string,
  options: RequestInit = {},
  timeoutMs = 60000,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const method = (options.method || "GET").toUpperCase();

  try {
    const response = await fetch(url, {
      ...withAuthHeader(options),
      signal: controller.signal,
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const message = extractErrorMessage(data, `Request failed: ${response.status}`);
      // A 401 from an authenticated endpoint means the saved session is dead.
      // Login/register 401s are ordinary credential errors — never redirect.
      const isAuthAttempt =
        url.includes("/api/auth/login") || url.includes("/api/auth/register");
      if (response.status === 401 && !isAuthAttempt) {
        handleUnauthorized();
      }
      throw new ApiError(message, response.status, data);
    }

    // A successful mutation can change totals/profile — drop cached reads.
    if (method !== "GET") invalidateApiCache();

    return data as T;
  } catch (error) {
    if ((error as Error).name === "AbortError") {
      throw new Error("The server took too long to respond. Please try again.");
    }
    if (error instanceof TypeError) {
      throw new Error("Cannot connect to the backend. Check that FastAPI is running.");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/* --------------------------------------------------------------------------
   Short-lived GET cache with in-flight de-duplication.

   Pages routinely ask for the same thing (/auth/me, /dashboard/summary,
   /dashboard/score) from several components at once, and the backend is a
   remote database where every round-trip costs hundreds of milliseconds.
   Concurrent identical calls share ONE request; completed results are
   reused for a few seconds. Any successful mutation (and any session
   change) invalidates everything, so the UI never shows stale totals
   after submitting karma.
   -------------------------------------------------------------------------- */
type GetCacheEntry = {
  at: number;
  done: boolean;
  data?: unknown;
  promise: Promise<unknown>;
};

const getCache = new Map<string, GetCacheEntry>();

export function invalidateApiCache(): void {
  getCache.clear();
}

function authKeyFor(options: RequestInit): string {
  const headers = options.headers;
  if (headers && !(headers instanceof Headers) && !Array.isArray(headers)) {
    const record = headers as Record<string, string>;
    const key = Object.keys(record).find((name) => name.toLowerCase() === "authorization");
    if (key) return record[key];
  }
  return getToken() ?? "";
}

export function cachedApiRequest<T = unknown>(
  url: string,
  options: RequestInit = {},
  ttlMs = 30_000,
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  if (method !== "GET") return apiRequest<T>(url, options);

  const key = `${url}|${authKeyFor(options)}`;
  const now = Date.now();
  const hit = getCache.get(key);
  if (hit && now - hit.at < ttlMs) {
    return hit.done ? Promise.resolve(hit.data as T) : (hit.promise as Promise<T>);
  }

  const entry: GetCacheEntry = { at: now, done: false, promise: Promise.resolve(undefined) };
  entry.promise = apiRequest<unknown>(url, options)
    .then((data) => {
      entry.data = data;
      entry.done = true;
      entry.at = Date.now();
      return data;
    })
    .catch((error) => {
      if (getCache.get(key) === entry) getCache.delete(key);
      throw error;
    });
  getCache.set(key, entry);
  return entry.promise as Promise<T>;
}

export function mediaUrl(path?: string | null): string {
  if (!path) return "";
  let value = String(path).replace(/\\/g, "/");
  if (value.startsWith("app/uploads/")) value = value.replace("app/uploads/", "/uploads/");
  if (/^https?:\/\//i.test(value)) return value;
  return `${API_BASE_URL}${value.startsWith("/") ? "" : "/"}${value}`;
}
