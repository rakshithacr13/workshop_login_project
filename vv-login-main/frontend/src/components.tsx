import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { PublicUser } from "./api";

export interface ToastMessage {
  text: string;
  type: "success" | "error";
}

export function useToast(): {
  toast: ToastMessage | null;
  showToast: (text: string, type: ToastMessage["type"]) => void;
  clearToast: () => void;
} {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      if (timer.current !== undefined) window.clearTimeout(timer.current);
    },
    []
  );

  const showToast = (text: string, type: ToastMessage["type"]) => {
    if (!text) return;
    if (timer.current !== undefined) window.clearTimeout(timer.current);
    setToast({ text, type });
    timer.current = window.setTimeout(() => setToast(null), 5000);
  };

  const clearToast = () => {
    if (timer.current !== undefined) window.clearTimeout(timer.current);
    setToast(null);
  };

  return { toast, showToast, clearToast };
}

export function Toast({ toast }: { toast: ToastMessage | null }): ReactNode {
  if (!toast) return null;
  return (
    <p
      className={`toast toast-${toast.type} is-visible`}
      role={toast.type === "error" ? "alert" : "status"}
      aria-live={toast.type === "error" ? "assertive" : "polite"}
    >
      {toast.text}
    </p>
  );
}

export function initialsForName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function Avatar({
  name,
  large = false,
}: {
  name: string;
  large?: boolean;
}): ReactNode {
  return (
    <span
      className={`avatar ${large ? "avatar-large" : "avatar-small"}`}
      aria-label={name ? `${name} profile` : "Profile avatar"}
      aria-hidden={!name}
    >
      {initialsForName(name) || "U"}
    </span>
  );
}

export function ThemeToggle(): ReactNode {
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    localStorage.getItem("vvTheme") === "dark" ? "dark" : "light"
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("vvTheme", theme);
  }, [theme]);

  const nextTheme = theme === "dark" ? "light" : "dark";
  return (
    <button
      className="icon-button theme-toggle"
      type="button"
      aria-label={`Switch to ${nextTheme} mode`}
      title="Switch theme"
      onClick={() => setTheme(nextTheme)}
    >
      <svg className="icon-sun" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
      </svg>
      <svg className="icon-moon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20.3 15.4A8.5 8.5 0 0 1 8.6 3.7 8.5 8.5 0 1 0 20.3 15.4Z" />
      </svg>
    </button>
  );
}

export function PasswordToggle({
  id,
  label,
  visible,
  onClick,
}: {
  id: string;
  label: string;
  visible: boolean;
  onClick: () => void;
}): ReactNode {
  return (
    <button
      className="password-toggle"
      type="button"
      aria-controls={id}
      aria-label={`${visible ? "Hide" : "Show"} ${label}`}
      aria-pressed={visible}
      onClick={onClick}
    >
      {visible ? "Hide" : "Show"}
    </button>
  );
}

export function LoadingState({ label }: { label: string }): ReactNode {
  return (
    <div className="loading-state" role="status">
      <span className="loading-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function LoadError({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry: () => void;
}): ReactNode {
  return (
    <section className="empty-state" aria-labelledby="loadErrorTitle">
      <span className="empty-state-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M12 8v4m0 4h.01" />
          <circle cx="12" cy="12" r="9" />
        </svg>
      </span>
      <h1 id="loadErrorTitle">{title}</h1>
      <p>{message}</p>
      <button className="btn btn-secondary" type="button" onClick={onRetry}>
        Try again
      </button>
    </section>
  );
}

function Icon({ name }: { name: string }): ReactNode {
  switch (name) {
    case "overview":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    case "profile":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
        </svg>
      );
    case "security":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="10" width="16" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" />
        </svg>
      );
    case "logout":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10 17l5-5-5-5m5 5H3" />
          <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
        </svg>
      );
    case "edit":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
        </svg>
      );
    case "delete":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 6h18m-2 0-1 14H6L5 6m4 0V4h6v2m-5 4v6m4-6v6" />
        </svg>
      );
    case "close":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      );
    case "back":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m15 18-6-6 6-6M9 12h12" />
        </svg>
      );
    default:
      return null;
  }
}

export function AppShell({
  pageTitle,
  activePage,
  user,
  onLogout,
  logoutBusy = false,
  children,
}: {
  pageTitle: string;
  activePage: "dashboard" | "profile";
  user: PublicUser | null;
  onLogout?: () => void;
  logoutBusy?: boolean;
  children: ReactNode;
}): ReactNode {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target) &&
        !menuButtonRef.current?.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("click", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("click", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  useEffect(() => {
    const closeSidebarOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", closeSidebarOnEscape);
    return () => document.removeEventListener("keydown", closeSidebarOnEscape);
  }, []);

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-shell">
      <div
        className="sidebar-backdrop"
        hidden={!sidebarOpen}
        onClick={closeSidebar}
        aria-hidden="true"
      />
      <aside
        id="appSidebar"
        ref={sidebarRef}
        className={`app-sidebar${sidebarOpen ? " is-open" : ""}`}
      >
        <a className="brand-lockup sidebar-brand" href="dashboard.html">
          <span className="brand-mark" aria-hidden="true">
            VV
          </span>
          <span>VV Login</span>
        </a>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <a
            className={`nav-link${activePage === "dashboard" ? " active" : ""}`}
            href="dashboard.html"
            aria-current={activePage === "dashboard" ? "page" : undefined}
            onClick={closeSidebar}
          >
            <Icon name="overview" />
            <span>Overview</span>
          </a>
          <a
            className={`nav-link${activePage === "profile" ? " active" : ""}`}
            href="edit-account.html"
            aria-current={activePage === "profile" ? "page" : undefined}
            onClick={closeSidebar}
          >
            <Icon name="profile" />
            <span>Edit profile</span>
          </a>
          <a
            className="nav-link"
            href={activePage === "profile" ? "#security" : "edit-account.html#security"}
            onClick={closeSidebar}
          >
            <Icon name="security" />
            <span>Account security</span>
          </a>
        </nav>
        <div className="sidebar-bottom">
          {activePage === "dashboard" ? (
            <>
              <div className="sidebar-user">
                <Avatar name={user?.name ?? ""} />
                <span className="sidebar-user-copy">
                  <strong>{user?.name ?? ""}</strong>
                  <small>Personal account</small>
                </span>
              </div>
              <button
                className="nav-link nav-button"
                type="button"
                onClick={onLogout}
                disabled={logoutBusy}
                aria-busy={logoutBusy}
              >
                <Icon name="logout" />
                <span>{logoutBusy ? "Logging out..." : "Log out"}</span>
              </button>
            </>
          ) : (
            <a className="nav-link nav-button" href="dashboard.html" onClick={closeSidebar}>
              <Icon name="back" />
              <span>Back to overview</span>
            </a>
          )}
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-start">
            <button
              className="icon-button mobile-menu-button"
              type="button"
              aria-label={sidebarOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={sidebarOpen}
              aria-controls="appSidebar"
              onClick={() => setSidebarOpen((open) => !open)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div>
              <p className="topbar-kicker">ACCOUNT WORKSPACE</p>
              <span className="topbar-title">{pageTitle}</span>
            </div>
          </div>
          <div className="topbar-actions">
            <ThemeToggle />
            {activePage === "dashboard" && (
              <div className="profile-menu-wrap" ref={menuRef}>
                <button
                  ref={menuButtonRef}
                  className="profile-trigger"
                  type="button"
                  aria-label="Account options"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-controls="accountMenu"
                  onClick={() => setMenuOpen((open) => !open)}
                >
                  <Avatar name={user?.name ?? ""} />
                  <svg className="chevron-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m7 10 5 5 5-5" />
                  </svg>
                </button>
                <nav
                  id="accountMenu"
                  className="account-menu"
                  role="menu"
                  hidden={!menuOpen}
                >
                  <a
                    href="edit-account.html"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                  >
                    Edit profile
                  </a>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout?.();
                    }}
                    disabled={logoutBusy}
                  >
                    Log out
                  </button>
                </nav>
              </div>
            )}
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}

export function AppIcon({ name }: { name: string }): ReactNode {
  return <Icon name={name} />;
}
