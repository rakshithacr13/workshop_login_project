import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import type { ApiResponse, DeleteAccountBody, PublicUser } from "../api";
import { loadSessionUser, readApiResponse, SessionExpiredError } from "../api";
import {
  AppIcon,
  AppShell,
  Avatar,
  LoadError,
  LoadingState,
  PasswordToggle,
  Toast,
  useToast,
} from "../components";

type LoadState = "loading" | "ready" | "error";

export function DashboardPage(): ReactNode {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState("Unable to load your account details. Please try again.");
  const [retry, setRetry] = useState(0);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const { toast, showToast } = useToast();

  useEffect(() => {
    let active = true;
    setLoadState("loading");
    loadSessionUser()
      .then((loadedUser) => {
        if (!active) return;
        setUser(loadedUser);
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        if (!active || error instanceof SessionExpiredError) return;
        setLoadError(
          error instanceof Error ? error.message : "Unable to load your account details. Please try again."
        );
        setLoadState("error");
      });
    return () => {
      active = false;
    };
  }, [retry]);

  useEffect(() => {
    if (!deleteOpen) return;
    document.getElementById("deletePassword")?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDeleteModal();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [deleteOpen]);

  const closeDeleteModal = () => {
    setDeleteOpen(false);
    setDeletePassword("");
    setShowDeletePassword(false);
    deleteButtonRef.current?.focus();
  };

  const logout = async () => {
    setLogoutBusy(true);
    try {
      const response = await fetch("/api/logout", { method: "POST" });
      const result: ApiResponse = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || "Could not log out.");
      window.location.replace("index.html");
    } catch {
      showToast("Could not log out. Please try again.", "error");
      setLogoutBusy(false);
    }
  };

  const deleteAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;
    setDeleteBusy(true);
    const body: DeleteAccountBody = { email: user.email, password: deletePassword };
    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result: ApiResponse = await readApiResponse(response);
      if (!response.ok) {
        closeDeleteModal();
        showToast(result.message || "Unable to delete your account.", "error");
        return;
      }
      closeDeleteModal();
      showToast(result.message || "Account deleted.", "success");
      window.setTimeout(() => window.location.replace("index.html"), 1000);
    } catch {
      showToast("Could not reach the server. Please try again.", "error");
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <AppShell
      pageTitle="Overview"
      activePage="dashboard"
      user={user}
      onLogout={logout}
      logoutBusy={logoutBusy}
    >
      <main className="content-area" aria-busy={loadState === "loading"}>
        {loadState === "loading" && <LoadingState label="Loading your account" />}
        {loadState === "error" && (
          <LoadError
            title="Your account is unavailable"
            message={loadError}
            onRetry={() => setRetry((value) => value + 1)}
          />
        )}
        {loadState === "ready" && user && (
          <>
            <section className="welcome-row">
              <div>
                <p className="eyebrow">YOUR ACCOUNT</p>
                <h1>
                  Welcome back, <span>{user.name}</span>
                </h1>
                <p className="muted">Here’s your profile overview and account settings.</p>
              </div>
            </section>

            <section className="dashboard-grid" aria-label="Account overview">
              <article className="panel profile-overview">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">PROFILE OVERVIEW</p>
                    <h2>Your profile</h2>
                  </div>
                  <a className="text-link" href="edit-account.html">
                    Edit profile <span aria-hidden="true">→</span>
                  </a>
                </div>
                <div className="profile-summary">
                  <Avatar name={user.name} large />
                  <div className="profile-summary-copy">
                    <h3>{user.name}</h3>
                    <p>{user.email}</p>
                    <span className="department-badge">{user.dept || "Department not set"}</span>
                  </div>
                </div>
                <div className="detail-list">
                  <div className="detail-row">
                    <span className="detail-label">Full name</span>
                    <strong>{user.name}</strong>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Email address</span>
                    <strong>{user.email}</strong>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Department</span>
                    <strong>{user.dept || "Not set"}</strong>
                  </div>
                </div>
              </article>

              <article className="panel actions-panel">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">QUICK ACTIONS</p>
                    <h2>Manage your account</h2>
                  </div>
                </div>
                <a className="action-card" href="edit-account.html">
                  <span className="action-icon" aria-hidden="true">
                    <AppIcon name="edit" />
                  </span>
                  <span>
                    <strong>Edit profile</strong>
                    <small>Update your personal information</small>
                  </span>
                  <span className="action-arrow" aria-hidden="true">
                    →
                  </span>
                </a>
                <a className="action-card" href="edit-account.html#security">
                  <span className="action-icon" aria-hidden="true">
                    <AppIcon name="security" />
                  </span>
                  <span>
                    <strong>Account settings</strong>
                    <small>Manage your password and security</small>
                  </span>
                  <span className="action-arrow" aria-hidden="true">
                    →
                  </span>
                </a>
                <button className="action-card" type="button" onClick={logout} disabled={logoutBusy}>
                  <span className="action-icon" aria-hidden="true">
                    <AppIcon name="logout" />
                  </span>
                  <span>
                    <strong>{logoutBusy ? "Logging out..." : "Log out"}</strong>
                    <small>Securely end this session</small>
                  </span>
                  <span className="action-arrow" aria-hidden="true">
                    →
                  </span>
                </button>
              </article>
            </section>

            <section className="panel danger-zone">
              <div className="danger-zone-copy">
                <p className="eyebrow">ACCOUNT CONTROL</p>
                <h2>Delete account</h2>
                <p>This permanently removes your account and cannot be undone.</p>
              </div>
              <button
                ref={deleteButtonRef}
                className="btn btn-danger"
                type="button"
                onClick={() => setDeleteOpen(true)}
              >
                <span className="action-icon" aria-hidden="true">
                  <AppIcon name="delete" />
                </span>
                Delete account
              </button>
            </section>
          </>
        )}
        <Toast toast={toast} />
      </main>

      <div
        className="modal-backdrop"
        role="presentation"
        hidden={!deleteOpen}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeDeleteModal();
        }}
      >
        <section
          className="modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="deleteModalTitle"
          aria-busy={deleteBusy}
        >
          <button
            className="modal-close icon-button"
            type="button"
            aria-label="Close dialog"
            onClick={closeDeleteModal}
          >
            <AppIcon name="close" />
          </button>
          <span className="modal-warning-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M12 9v4m0 4h.01" />
              <path d="M10.3 3.9 2.7 17a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3l-7.6-13.1a2 2 0 0 0-3.4 0Z" />
            </svg>
          </span>
          <h2 id="deleteModalTitle">Delete your account?</h2>
          <p>This action cannot be undone. Enter your password to confirm account deletion.</p>
          <form method="post" onSubmit={deleteAccount}>
            <label htmlFor="deletePassword">Current password</label>
            <div className="password-input-wrap">
              <input
                id="deletePassword"
                type={showDeletePassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={deletePassword}
                onChange={(event) => setDeletePassword(event.currentTarget.value)}
              />
              <PasswordToggle
                id="deletePassword"
                label="password"
                visible={showDeletePassword}
                onClick={() => setShowDeletePassword((visible) => !visible)}
              />
            </div>
            <div className="modal-actions">
              <button
                className="btn btn-secondary"
                type="button"
                onClick={closeDeleteModal}
                disabled={deleteBusy}
              >
                Keep account
              </button>
              <button className="btn btn-danger" type="submit" disabled={deleteBusy}>
                {deleteBusy ? "Deleting..." : "Delete account"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </AppShell>
  );
}
