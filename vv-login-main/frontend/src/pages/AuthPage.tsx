import { useMemo, useRef, useState } from "react";
import type { CSSProperties, FormEvent, ReactNode } from "react";
import type { ApiResponse, LoginBody, SignupBody } from "../api";
import { readApiResponse } from "../api";
import { PasswordToggle, ThemeToggle, Toast, useToast } from "../components";

type AuthMode = "login" | "signup";

const departmentOptions = [
  ["CSE", "Computer Science (CSE)"],
  ["ECE", "Electronics (ECE)"],
  ["EEE", "Electrical (EEE)"],
  ["IT", "Information Technology"],
  ["Mechanical", "Mechanical"],
  ["Civil", "Civil"],
] as const;

function getPasswordStrength(password: string): number {
  const checks = [
    password.length >= 8,
    /[a-z]/i.test(password),
    /\d/.test(password),
    /[^a-z0-9]/i.test(password),
  ];
  return password ? checks.filter(Boolean).length : 0;
}

function getStrengthText(password: string, strength: number): string {
  if (!password) return "Use 8+ characters with letters, numbers, and symbols for a stronger password.";
  if (strength <= 1) return "Weak password. Add length, numbers, or symbols.";
  if (strength < 4) return "Getting stronger. Add another type of character.";
  return "Strong password.";
}

export function AuthPage(): ReactNode {
  const [mode, setMode] = useState<AuthMode>("login");
  const [loading, setLoading] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [customDepartment, setCustomDepartment] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);
  const { toast, showToast, clearToast } = useToast();
  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const selectMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    clearToast();
  };

  const submitLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    const data: LoginBody = { email: loginEmail.trim(), password: loginPassword };
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result: ApiResponse = await readApiResponse(response);
      if (!response.ok || !result.user) {
        showToast(result.message || "Unable to sign in.", "error");
        return;
      }
      showToast(result.message, "success");
      window.setTimeout(() => window.location.assign("dashboard.html"), 400);
    } catch {
      showToast("Cannot reach the server. Check your connection and try again.", "error");
    } finally {
      setLoading(false);
    }
  };

  const submitSignup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const confirmInput = confirmPasswordRef.current;
    if (password !== confirmPassword) {
      confirmInput?.setCustomValidity("Passwords do not match.");
      confirmInput?.reportValidity();
      return;
    }
    confirmInput?.setCustomValidity("");
    setLoading(true);

    const data: SignupBody = {
      name: name.trim(),
      email: email.trim(),
      dept: department === "__custom__" ? customDepartment.trim() : department,
      password,
    };

    try {
      const response = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result: ApiResponse = await readApiResponse(response);
      showToast(result.message || "Unable to create your account.", response.ok ? "success" : "error");
      if (!response.ok) return;

      setName("");
      setEmail("");
      setDepartment("");
      setCustomDepartment("");
      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setShowConfirmPassword(false);
      window.setTimeout(() => {
        setMode("login");
        showToast("Account created. Please sign in.", "success");
      }, 1200);
    } catch {
      showToast("Cannot reach the server. Check your connection and try again.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-shell" aria-label="VV Login account access">
      <aside className="auth-aside" aria-label="VV Login introduction">
        <a className="brand-lockup aside-brand" href="index.html">
          <span className="brand-mark" aria-hidden="true">
            VV
          </span>
          <span>VV Login</span>
        </a>
        <div className="aside-copy">
          <p className="eyebrow">YOUR ACCOUNT, IN ONE PLACE</p>
          <h2>Welcome to a simpler way to manage your profile.</h2>
          <p>Sign in securely to access your account and keep your details up to date.</p>
        </div>
        <div className="aside-note">
          <span className="status-dot" aria-hidden="true" />
          <span>Private access to your account</span>
        </div>
        <div className="aside-decoration" aria-hidden="true" />
      </aside>

      <section className="auth-panel" aria-labelledby="authTitle">
        <div className="auth-topline">
          <a className="brand-lockup mobile-brand" href="index.html">
            <span className="brand-mark" aria-hidden="true">
              VV
            </span>
            <span>VV Login</span>
          </a>
          <ThemeToggle />
        </div>

        <div className="page-heading">
          <p className="eyebrow">ACCOUNT ACCESS</p>
          <h1 id="authTitle">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
          <p id="authSubtitle" className="muted">
            {mode === "login"
              ? "Sign in to continue to your account."
              : "Enter your details to get started."}
          </p>
        </div>

        <div className="tabs" role="tablist" aria-label="Account access">
          <button
            id="loginTab"
            className={`tab${mode === "login" ? " active" : ""}`}
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            aria-controls="loginForm"
            onClick={() => selectMode("login")}
          >
            Sign in
          </button>
          <button
            id="signupTab"
            className={`tab${mode === "signup" ? " active" : ""}`}
            type="button"
            role="tab"
            aria-selected={mode === "signup"}
            aria-controls="signupForm"
            onClick={() => selectMode("signup")}
          >
            Create account
          </button>
        </div>

        <form
          id="loginForm"
          className={mode === "login" ? "" : "hidden"}
          method="post"
          role="tabpanel"
          aria-labelledby="loginTab"
          aria-busy={loading}
          onSubmit={submitLogin}
        >
          <label htmlFor="loginEmail">Email address</label>
          <input
            type="email"
            id="loginEmail"
            placeholder="name@example.com"
            autoComplete="email"
            required
            value={loginEmail}
            onChange={(event) => setLoginEmail(event.currentTarget.value)}
          />

          <label htmlFor="loginPassword">Password</label>
          <div className="password-input-wrap">
            <input
              type={showLoginPassword ? "text" : "password"}
              id="loginPassword"
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              value={loginPassword}
              onChange={(event) => setLoginPassword(event.currentTarget.value)}
            />
            <PasswordToggle
              id="loginPassword"
              label="password"
              visible={showLoginPassword}
              onClick={() => setShowLoginPassword((visible) => !visible)}
            />
          </div>

          <button type="submit" className="btn" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <form
          id="signupForm"
          className={mode === "signup" ? "" : "hidden"}
          method="post"
          role="tabpanel"
          aria-labelledby="signupTab"
          aria-busy={loading}
          onSubmit={submitSignup}
        >
          <label htmlFor="signupName">Full name</label>
          <input
            type="text"
            id="signupName"
            placeholder="Your name"
            autoComplete="name"
            required
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
          />

          <label htmlFor="signupEmail">Email address</label>
          <input
            type="email"
            id="signupEmail"
            placeholder="name@example.com"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.currentTarget.value)}
          />

          <label htmlFor="signupDept">Department</label>
          <select
            id="signupDept"
            required
            value={department}
            onChange={(event) => {
              setDepartment(event.currentTarget.value);
              if (event.currentTarget.value !== "__custom__") setCustomDepartment("");
            }}
          >
            <option value="" disabled>
              Select your department
            </option>
            {departmentOptions.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
            <option value="__custom__">Other / custom</option>
          </select>
          {department === "__custom__" && (
            <input
              id="signupDeptOther"
              className="custom-department"
              type="text"
              placeholder="Enter your department"
              aria-label="Custom department"
              required
              value={customDepartment}
              onChange={(event) => setCustomDepartment(event.currentTarget.value)}
            />
          )}

          <label htmlFor="signupPassword">Password</label>
          <div className="password-input-wrap">
            <input
              type={showPassword ? "text" : "password"}
              id="signupPassword"
              placeholder="At least 6 characters"
              minLength={6}
              autoComplete="new-password"
              required
              value={password}
              onChange={(event) => {
                setPassword(event.currentTarget.value);
                confirmPasswordRef.current?.setCustomValidity("");
              }}
            />
            <PasswordToggle
              id="signupPassword"
              label="password"
              visible={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}
            />
          </div>
          <div
            className="password-meter"
            data-strength={strength}
            role="progressbar"
            aria-label="Password strength"
            aria-valuemin={0}
            aria-valuemax={4}
            aria-valuenow={strength}
            aria-valuetext={
              !password ? "No password entered" : strength <= 1 ? "Weak" : strength < 4 ? "Getting stronger" : "Strong"
            }
            style={{ "--strength": `${strength * 25}%` } as CSSProperties}
          >
            <div className="password-meter-track">
              <span />
            </div>
            <p className="password-hint">{getStrengthText(password, strength)}</p>
          </div>

          <label htmlFor="signupPasswordConfirm">Confirm password</label>
          <div className="password-input-wrap">
            <input
              ref={confirmPasswordRef}
              type={showConfirmPassword ? "text" : "password"}
              id="signupPasswordConfirm"
              placeholder="Enter your password again"
              minLength={6}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.currentTarget.value);
                event.currentTarget.setCustomValidity("");
              }}
            />
            <PasswordToggle
              id="signupPasswordConfirm"
              label="confirmation password"
              visible={showConfirmPassword}
              onClick={() => setShowConfirmPassword((visible) => !visible)}
            />
          </div>

          <button type="submit" className="btn" disabled={loading}>
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <Toast toast={toast} />
        <p className="auth-footnote">
          Your account details are protected and never displayed publicly.
        </p>
      </section>
    </main>
  );
}
