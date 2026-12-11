"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import SpotlightCard from "@/components/reactbits/spotlight-card";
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
  ["Fair", "60%", "#ffd60a"],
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

  // Already signed in (with a still-valid token)? Skip the auth screen.
  // Otherwise explain why the user landed here (expired / logged out).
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

  // Move keyboard focus to the first invalid field after a failed submit.
  // Validation state lands asynchronously, so retry for a few frames until
  // the invalid class is actually in the DOM.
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

  // NOTE: no onBlur validation on purpose. Validating on blur fires a state
  // update between mousedown and mouseup on the submit button, which can
  // swallow the click entirely (first click does nothing). Validate on
  // submit instead and clear each field's error as the user types.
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
    const phoneOk = setError(
      "phone",
      !phone.trim()
        ? "Enter your mobile number"
        : !PHONE_RE.test(phone.trim())
          ? "Enter a valid 10-digit mobile number"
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

    return nameOk && emailOk && phoneOk && passwordOk && confirmOk && termsOk;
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

      // Sign-up succeeded: create the session right away and enter the dashboard.
      try {
        const loginData = await apiRequest<{
          access_token?: string;
          token?: string;
          user?: SavedUser;
        }>(`${API_BASE_URL}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ email: signupEmail, password }),
        });

        const token = loginData.access_token || loginData.token;
        if (token) {
          const account = loginData.user || {};
          saveSession(
            token,
            {
              ...account,
              name: account.full_name || account.name || name.trim(),
              email: account.email || signupEmail,
            },
            false,
          );
          router.replace(resolvePostAuthPath());
          return;
        }
      } catch (autoLoginError) {
        console.error("Automatic login after signup failed:", autoLoginError);
      }

      setName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setConfirm("");
      setTerms(false);
      setErrors({});
      setMode("login");
      setAlert({ message: "Account created successfully. Please log in.", type: "ok" });
    } catch (error) {
      setAlert({
        message: (error as Error).message || "Unable to create your account. Please try again.",
        type: "err",
      });
    } finally {
      setLoading(false);
    }
  };

  const inputState = (field: string, value: string) => {
    if (errors[field]) return "field invalid";
    if (value) return "field valid";
    return "field";
  };

  const updatePhone = (event: ChangeEvent<HTMLInputElement>) => {
    setPhone(event.target.value.replace(/\D/g, "").slice(0, 10));
    setErrors((current) => ({ ...current, phone: "" }));
  };

  return (
    <div className="login-page">
      <main className="auth" id="main-content">
        <section className="brand">
          <Link href="/" className="logo">
            KarmaChakra
          </Link>
          <Image src="/assets/login_karm.webp" className="mandala" alt="KarmaChakra mandala" width={420} height={420} priority />
          <div className="brand-text">
            <h1>Every good action creates positive change.</h1>
            <p>Log in to keep building your Karma Mudrā. Every verified deed adds to it.</p>
          </div>
        </section>

        <section className="panel">
          <SpotlightCard className="card" spotlightColor="rgba(255, 195, 0, 0.16)" spotlightSize={360}>
            <div className="tabs" role="tablist">
              <button
                type="button"
                className={`tab${mode === "login" ? " active" : ""}`}
                role="tab"
                aria-selected={mode === "login"}
                onClick={() => switchMode("login")}
              >
                Login
              </button>
              <button
                type="button"
                className={`tab${mode === "signup" ? " active" : ""}`}
                role="tab"
                aria-selected={mode === "signup"}
                onClick={() => switchMode("signup")}
              >
                Sign up
              </button>
            </div>

            <p className={`alert ${alert?.type ?? "err"}`} role="alert" hidden={!alert}>
              {alert?.message}
            </p>

            {mode === "login" ? (
              <form onSubmit={handleLogin} noValidate>
                <h2>Welcome back</h2>
                <p className="sub">Enter your details to continue.</p>

                <div className={inputState("loginEmail", loginEmail)}>
                  <label htmlFor="loginEmail">Email</label>
                  <input
                    type="email"
                    id="loginEmail"
                    name="email"
                    spellCheck={false}
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={loginEmail}
                    onChange={(event) => {
                      setLoginEmail(event.target.value);
                      setErrors((current) => ({ ...current, loginEmail: "" }));
                    }}
                  />
                  <small className="error">{errors.loginEmail}</small>
                </div>

                <div className={inputState("loginPassword", loginPassword)}>
                  <label htmlFor="loginPassword">Password</label>
                  <div className="pass">
                    <input
                      type={visible.loginPassword ? "text" : "password"}
                      id="loginPassword"
                      name="password"
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={loginPassword}
                      onChange={(event) => setLoginPassword(event.target.value)}
                    />
                    <button
                      type="button"
                      className="eye"
                      aria-label="Show password"
                      onClick={() => setVisible((value) => ({ ...value, loginPassword: !value.loginPassword }))}
                    >
                      {visible.loginPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  <small className="error">{errors.loginPassword}</small>
                </div>

                <div className="row">
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(event) => setRemember(event.target.checked)}
                    />{" "}
                    Remember me
                  </label>
                  <a
                    href="#"
                    onClick={(event) => {
                      event.preventDefault();
                      setAlert({ message: "Password reset is coming soon.", type: "ok" });
                    }}
                  >
                    Forgot password?
                  </a>
                </div>

                <button type="submit" className="btn" disabled={loading}>
                  {loading ? "Please wait…" : "Login"}
                </button>
                <p className="switch">
                  New to KarmaChakra?{" "}
                  <a
                    href="#"
                    onClick={(event) => {
                      event.preventDefault();
                      switchMode("signup");
                    }}
                  >
                    Create an account
                  </a>
                </p>
              </form>
            ) : (
              <form onSubmit={handleSignup} noValidate>
                <h2>Create your account</h2>
                <p className="sub">Start recording the good you do.</p>

                <div className={inputState("name", name)}>
                  <label htmlFor="name">Full name</label>
                  <input
                    type="text"
                    id="name"
                    name="full_name"
                    autoComplete="name"
                    placeholder="Your full name"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      setErrors((current) => ({ ...current, name: "" }));
                    }}
                  />
                  <small className="error">{errors.name}</small>
                </div>

                <div className={inputState("email", email)}>
                  <label htmlFor="signupEmail">Email</label>
                  <input
                    type="email"
                    id="signupEmail"
                    name="email"
                    spellCheck={false}
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setErrors((current) => ({ ...current, email: "" }));
                    }}
                  />
                  <small className="error">{errors.email}</small>
                </div>

                <div className={inputState("phone", phone)}>
                  <label htmlFor="phone">Mobile number</label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    autoComplete="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10-digit mobile number"
                    value={phone}
                    onChange={updatePhone}
                  />
                  <small className="error">{errors.phone}</small>
                </div>

                <div className={inputState("password", password)}>
                  <label htmlFor="signupPassword">Password</label>
                  <div className="pass">
                    <input
                      type={visible.signupPassword ? "text" : "password"}
                      id="signupPassword"
                      name="password"
                      autoComplete="new-password"
                      placeholder="Create a strong password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                    <button
                      type="button"
                      className="eye"
                      aria-label="Show password"
                      onClick={() => setVisible((value) => ({ ...value, signupPassword: !value.signupPassword }))}
                    >
                      {visible.signupPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  <div className="meter">
                    <i style={{ width: strengthWidth, background: strengthColor }} />
                  </div>
                  <p className="strength">{strengthLabel}</p>
                  <ul className="rules">
                    {PASSWORD_CHECKS.map((check) => (
                      <li key={check.key} className={check.test(password) ? "met" : ""}>
                        {check.label}
                      </li>
                    ))}
                  </ul>
                  <small className="error">{errors.password}</small>
                </div>

                <div className={inputState("confirm", confirm)}>
                  <label htmlFor="confirm">Confirm password</label>
                  <div className="pass">
                    <input
                      type={visible.confirm ? "text" : "password"}
                      id="confirm"
                      name="confirm_password"
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={confirm}
                      onChange={(event) => setConfirm(event.target.value)}
                    />
                    <button
                      type="button"
                      className="eye"
                      aria-label="Show password"
                      onClick={() => setVisible((value) => ({ ...value, confirm: !value.confirm }))}
                    >
                      {visible.confirm ? "Hide" : "Show"}
                    </button>
                  </div>
                  <small className="error">{errors.confirm}</small>
                </div>

                <div className={errors.terms ? "field invalid" : "field"}>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={terms}
                      onChange={(event) => setTerms(event.target.checked)}
                    />{" "}
                    I agree to the Terms and Privacy Policy
                  </label>
                  <small className="error">{errors.terms}</small>
                </div>

                <button type="submit" className="btn" disabled={loading}>
                  {loading ? "Please wait…" : "Create account"}
                </button>
                <p className="switch">
                  Already have an account?{" "}
                  <a
                    href="#"
                    onClick={(event) => {
                      event.preventDefault();
                      switchMode("login");
                    }}
                  >
                    Login
                  </a>
                </p>
              </form>
            )}
          </SpotlightCard>
        </section>
      </main>
    </div>
  );
}
