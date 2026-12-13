"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Mail, Lock, User, ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
const LoginBackground = dynamic(() => import("./LoginBackground"), { ssr: false });
import AuthCard from "./AuthCard";
import AuthToggle from "./AuthToggle";
import AuthInput from "./AuthInput";
import PasswordStrength from "./PasswordStrength";
import {
  API_BASE_URL,
  apiRequest,
  getLogoutReason,
  getToken,
  resolvePostAuthPath,
  saveSession,
  type SavedUser,
} from "@/lib/api";

type Mode = "login" | "signup";
type Errors = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_RE = /^[A-Za-z][A-Za-z .'-]{1,49}$/;
const PHONE_RE = /^[6-9]\d{9}$/;

const PASSWORD_CHECKS = [
  { key: "len", label: "At least 8 characters", test: (value: string) => value.length >= 8 },
  { key: "upper", label: "One uppercase letter", test: (value: string) => /[A-Z]/.test(value) },
  { key: "lower", label: "One lowercase letter", test: (value: string) => /[a-z]/.test(value) },
  { key: "num", label: "One number", test: (value: string) => /\d/.test(value) },
  { key: "sym", label: "One special character (!@#$%)", test: (value: string) => /[^A-Za-z0-9]/.test(value) },
];

const STRENGTH = [
  ["Password strength", "0%", "transparent"],
  ["Very weak", "20%", "#ff5a4d"],
  ["Weak", "40%", "#ff9f1c"],
  ["Fair", "60%", "#f5c84b"],
  ["Good", "80%", "#9ad46b"],
  ["Strong", "100%", "#6fcf8f"],
] as const;

export default function AuthForm({ initialMode = "login" }: { initialMode?: Mode }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [errors, setErrors] = useState<Errors>({});
  const [alert, setAlert] = useState<{ message: string; type: "err" | "ok" } | null>(null);
  const [loading, setLoading] = useState(false);
  const [visible, setVisible] = useState<Record<string, boolean>>({});

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [remember, setRemember] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [terms, setTerms] = useState(false);

  const score = useMemo(() => PASSWORD_CHECKS.filter((check) => check.test(password)).length, [password]);
  const [strengthLabel, strengthWidth, strengthColor] = password ? STRENGTH[score] : STRENGTH[0];

  const isValidPassword = score === PASSWORD_CHECKS.length;

  useEffect(() => {
    if (getToken()) {
      router.replace(resolvePostAuthPath());
      return;
    }
    const reason =
      new URLSearchParams(window.location.search).get("reason") ?? getLogoutReason();
    if (reason === "expired") {
      setAlert({ message: "Your session has expired. Please log in again.", type: "err" });
    } else if (reason === "logged-out") {
      setAlert({ message: "You have been logged out successfully.", type: "ok" });
    }
  }, [router]);

  const setError = (field: string, message: string) => {
    setErrors((current) => ({ ...current, [field]: message }));
    return !message;
  };

  const focusFirstError = () => {
    let attempts = 0;
    const tryFocus = () => {
      const target = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(
        ".field.invalid input, .field.invalid textarea",
      );
      if (target) {
        target.focus();
        return;
      }
      if (attempts++ < 10) requestAnimationFrame(tryFocus);
    };
    requestAnimationFrame(tryFocus);
  };

  const validateLogin = () => {
    const emailOk = setError(
      "loginEmail",
      !loginEmail.trim()
        ? "Enter your email address"
        : !EMAIL_RE.test(loginEmail.trim())
          ? "Enter a valid email address"
          : "",
    );
    const passwordOk = setError(
      "loginPassword",
      loginPassword ? "" : "Enter your password",
    );
    return emailOk && passwordOk;
  };

  const validateSignup = () => {
    const nameOk = setError(
      "name",
      !name.trim()
        ? "Enter your full name"
        : !NAME_RE.test(name.trim())
          ? "Use 2–50 valid characters for your name"
          : "",
    );
    const emailOk = setError(
      "email",
      !email.trim()
        ? "Enter your email address"
        : !EMAIL_RE.test(email.trim())
          ? "Enter a valid email address"
          : "",
    );
    const passwordOk = setError(
      "password",
      !password
        ? "Create a password"
        : !isValidPassword
          ? "Your password must meet all the rules below"
          : "",
    );
    const confirmOk = setError(
      "confirm",
      !confirm ? "Re-enter your password" : confirm !== password ? "Passwords do not match" : "",
    );
    const termsOk = setError("terms", terms ? "" : "Accept the terms to continue");

    return nameOk && emailOk && passwordOk && confirmOk && termsOk;
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setErrors({});
    setAlert(null);
  };

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateLogin()) {
      focusFirstError();
      return;
    }

    setLoading(true);
    setAlert(null);

    try {
      const data = await apiRequest<{
        access_token?: string;
        token?: string;
        user?: SavedUser;
        profile?: SavedUser;
      }>(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });

      const token = data.access_token || data.token;
      if (!token) {
        setAlert({ message: "The server response did not contain an access token.", type: "err" });
        return;
      }

      const user = data.user || data.profile || {};
      saveSession(
        token,
        {
          ...user,
          name: user.full_name || user.name || loginEmail.trim(),
          email: user.email || loginEmail.trim(),
        },
        remember,
      );

      router.replace(resolvePostAuthPath());
    } catch (error) {
      setAlert({
        message:
          (error as Error).message === "Invalid email or password"
            ? "Incorrect email or password."
            : (error as Error).message || "Unable to login. Please try again.",
        type: "err",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateSignup()) {
      focusFirstError();
      return;
    }

    setLoading(true);
    setAlert(null);

    try {
      const signupEmail = email.trim();

      await apiRequest(`${API_BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          full_name: name.trim(),
          email: signupEmail,
          phone: phone.trim(),
          password,
        }),
      });

      // Do NOT auto-login. Navigate to the login form with the same email
      // pre-filled so the user authenticates explicitly (Better Auth flow).
      setLoginEmail(signupEmail);
      setName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setConfirm("");
      setTerms(false);
      setErrors({});
      setMode("login");
      setAlert({ message: "Account created successfully. Please log in with your credentials.", type: "ok" });
    } catch (error) {
      setAlert({
        message: (error as Error).message || "Unable to create your account. Please try again.",
        type: "err",
      });
    } finally {
      setLoading(false);
    }
  };

  const updatePhone = (event: ChangeEvent<HTMLInputElement>) => {
    setPhone(event.target.value.replace(/\D/g, "").slice(0, 10));
    setErrors((current) => ({ ...current, phone: "" }));
  };

  const eyeBtn = (field: "loginPassword" | "signupPassword" | "confirm") => (
    <button
      type="button"
      onClick={() => setVisible((v) => ({ ...v, [field]: !v[field] }))}
      className="text-muted-beige transition hover:text-gold"
      aria-label="Toggle password visibility"
    >
      {visible[field] ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
    </button>
  );

  return (
    <div className="relative min-h-screen overflow-hidden bg-brown-black font-sans">
      <LoginBackground />

      <main className="relative z-10 flex min-h-screen items-center justify-center px-4 py-12">
        <AuthCard
          mode={mode}
          loading={loading}
          onSubmit={() => {}}
          submitLabel=""
          footerText={mode === "login" ? "New to KarmChakra?" : "Already have an account?"}
          footerLinkText={mode === "login" ? "Create an account" : "Login"}
          onFooterClick={() => switchMode(mode === "login" ? "signup" : "login")}
        >
          <AuthToggle mode={mode} onChange={switchMode} />

          <AnimatePresence>
            {alert && (
              <motion.div
                key={alert.message}
                initial={{ opacity: 0, y: -12, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, y: -12, height: 0 }}
                className={`mb-4 overflow-hidden rounded-xl border px-4 py-3 text-sm ${
                  alert.type === "ok"
                    ? "border-gold/40 bg-gold/10 text-gold"
                    : "border-red-500/40 bg-red-500/10 text-red-300"
                }`}
              >
                {alert.message}
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, x: mode === "login" ? -20 : 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: mode === "login" ? 20 : -20 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              {mode === "login" ? (
                <form onSubmit={handleLogin} noValidate className="space-y-4">
                  <AuthInput
                    id="loginEmail"
                    label="Email"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => {
                      setLoginEmail(e.target.value);
                      setErrors((c) => ({ ...c, loginEmail: "" }));
                    }}
                    error={errors.loginEmail}
                    autoComplete="email"
                    icon={<Mail size={18} />}
                  />
                  <AuthInput
                    id="loginPassword"
                    label="Password"
                    type={visible.loginPassword ? "text" : "password"}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    error={errors.loginPassword}
                    autoComplete="current-password"
                    icon={<Lock size={18} />}
                    rightSlot={eyeBtn("loginPassword")}
                  />


                  <SubmitButton loading={loading} label="Login" icon={<ArrowRight size={18} />} />
                </form>
              ) : (
                <form onSubmit={handleSignup} noValidate className="space-y-4">
                  <AuthInput
                    id="name"
                    label="Full name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setErrors((c) => ({ ...c, name: "" }));
                    }}
                    error={errors.name}
                    autoComplete="name"
                    icon={<User size={18} />}
                  />
                  <AuthInput
                    id="signupEmail"
                    label="Email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setErrors((c) => ({ ...c, email: "" }));
                    }}
                    error={errors.email}
                    autoComplete="email"
                    icon={<Mail size={18} />}
                  />
                  <AuthInput
                    id="signupPassword"
                    label="Password"
                    type={visible.signupPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={errors.password}
                    autoComplete="new-password"
                    icon={<Lock size={18} />}
                    rightSlot={eyeBtn("signupPassword")}
                  />
                  <div className="min-h-[60px]">
                    {password && <PasswordStrength password={password} />}
                  </div>
                  <AuthInput
                    id="confirm"
                    label="Confirm password"
                    type={visible.confirm ? "text" : "password"}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    error={errors.confirm}
                    autoComplete="new-password"
                    icon={<Lock size={18} />}
                    rightSlot={eyeBtn("confirm")}
                  />
                  <div className="flex items-start gap-2 text-sm">
                    <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-gold/40 bg-brown-black">
                      <input
                        type="checkbox"
                        checked={terms}
                        onChange={(e) => setTerms(e.target.checked)}
                        className="peer absolute inset-0 opacity-0"
                      />
                      <motion.span
                        animate={{ scale: terms ? 1 : 0, opacity: terms ? 1 : 0 }}
                        className="h-3 w-3 rounded-sm bg-gradient-to-r from-gold to-gold-light"
                      />
                    </span>
                    <span className="text-muted-beige">I agree to the Terms and Privacy Policy</span>
                  </div>
                  {errors.terms && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xs text-red-400"
                    >
                      {errors.terms}
                    </motion.p>
                  )}

                  <SubmitButton loading={loading} label="Create account" icon={<ArrowRight size={18} />} />
                </form>
              )}
            </motion.div>
          </AnimatePresence>
        </AuthCard>
      </main>
    </div>
  );
}

function SubmitButton({
  loading,
  label,
  icon,
}: {
  loading: boolean;
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <motion.button
      type="submit"
      disabled={loading}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      className="group relative mt-2 flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-gold to-gold-light py-3.5 text-sm font-bold text-brown-black shadow-md shadow-gold/25 transition disabled:cursor-not-allowed disabled:opacity-60"
    >
      <span className="relative z-10 flex items-center justify-center gap-2">
        {loading && (
          <motion.span
            className="h-4 w-4 rounded-full border-2 border-brown-black/30 border-t-brown-black"
            animate={{ rotate: 360 }}
            transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
          />
        )}
        {loading ? "Please wait…" : label}
        {!loading && icon}
      </span>
      <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 transition-all duration-700 group-hover:translate-x-full group-hover:opacity-100" />
    </motion.button>
  );
}
