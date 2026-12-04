import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import type { ApiResponse, PublicUser, UpdateAccountBody } from "../api";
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
const departments = ["CSE", "ECE", "EEE", "IT", "Mechanical", "Civil"] as const;

export function EditAccountPage(): ReactNode {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState("Unable to load your profile. Please try again.");
  const [retry, setRetry] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [customDepartment, setCustomDepartment] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);
  const changesSaved = useRef(false);
  const { toast, showToast } = useToast();

  useEffect(() => {
    let active = true;
    setLoadState("loading");
    loadSessionUser()
      .then((loadedUser) => {
        if (!active) return;
        setUser(loadedUser);
        setName(loadedUser.name);
        setEmail(loadedUser.email);
        if (departments.some((value) => value === loadedUser.dept)) {
          setDepartment(loadedUser.dept);
          setCustomDepartment("");
        } else {
          setDepartment("__custom__");
          setCustomDepartment(loadedUser.dept);
        }
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        if (!active || error instanceof SessionExpiredError) return;
        setLoadError(
          error instanceof Error ? error.message : "Unable to load your profile. Please try again."
        );
        setLoadState("error");
      });
    return () => {
      active = false;
    };
  }, [retry]);

  const hasChanges = useMemo(() => {
    if (!user) return false;
    const updatedDepartment = department === "__custom__" ? customDepartment : department;
    return (
      name !== user.name ||
      email !== user.email ||
      updatedDepartment !== user.dept ||
      currentPassword.length > 0 ||
      newPassword.length > 0 ||
      confirmPassword.length > 0
    );
  }, [user, name, email, department, customDepartment, currentPassword, newPassword, confirmPassword]);

  useEffect(() => {
    if (!hasChanges) return;
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      if (changesSaved.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [hasChanges]);

  useEffect(() => {
    if (loadState === "ready" && window.location.hash === "#security") {
      document.getElementById("security")?.scrollIntoView();
    }
  }, [loadState]);

  const saveChanges = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;
    if (newPassword !== confirmPassword) {
      confirmPasswordRef.current?.setCustomValidity("Passwords do not match.");
      confirmPasswordRef.current?.reportValidity();
      return;
    }
    confirmPasswordRef.current?.setCustomValidity("");
    setSaving(true);

    const body: UpdateAccountBody = {
      currentEmail: user.email,
      currentPassword,
      name: name.trim(),
      email: email.trim(),
      dept: (department === "__custom__" ? customDepartment : department).trim(),
    };
    if (newPassword) body.newPassword = newPassword;

    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result: ApiResponse = await readApiResponse(response);
      if (!response.ok || !result.user) {
        showToast(result.message || "Unable to save changes.", "error");
        return;
      }

      changesSaved.current = true;
      showToast(result.message || "Changes saved.", "success");
      window.setTimeout(() => window.location.assign("dashboard.html"), 900);
    } catch {
      showToast("Could not reach the server. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell pageTitle="Profile settings" activePage="profile" user={user}>
      <main className="content-area profile-settings" aria-busy={loadState === "loading"}>
        {loadState === "loading" && <LoadingState label="Loading your profile" />}
        {loadState === "error" && (
          <LoadError
            title="Your profile is unavailable"
            message={loadError}
            onRetry={() => setRetry((value) => value + 1)}
          />
        )}
        {loadState === "ready" && user && (
          <>
            <div className="settings-heading">
              <p className="eyebrow">PROFILE</p>
              <h1>Edit your account</h1>
              <p className="muted">Manage your personal information and keep your account secure.</p>
            </div>

            <section className="panel profile-banner" aria-label="Current profile">
              <Avatar name={user.name} large />
              <div>
                <p className="eyebrow">PERSONAL ACCOUNT</p>
                <h2>{user.name}</h2>
                <p className="muted">{user.email}</p>
              </div>
            </section>

            <form
              className="panel settings-form"
              method="post"
              aria-busy={saving}
              onSubmit={saveChanges}
            >
              <section className="settings-section" aria-labelledby="personalInfoTitle">
                <div className="section-title">
                  <div>
                    <h2 id="personalInfoTitle">Personal information</h2>
                    <p>Update the details associated with your account.</p>
                  </div>
                </div>
                <div className="form-grid">
                  <div className="field-group">
                    <label htmlFor="editName">Full name</label>
                    <input
                      id="editName"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      value={name}
                      onChange={(event) => setName(event.currentTarget.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor="editEmail">Email address</label>
                    <input
                      id="editEmail"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.currentTarget.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor="editDept">Department</label>
                    <select
                      id="editDept"
                      name="dept"
                      required
                      value={department}
                      onChange={(event) => {
                        setDepartment(event.currentTarget.value);
                        if (event.currentTarget.value !== "__custom__") setCustomDepartment("");
                      }}
                    >
                      <option value="CSE">Computer Science (CSE)</option>
                      <option value="ECE">Electronics (ECE)</option>
                      <option value="EEE">Electrical (EEE)</option>
                      <option value="IT">Information Technology</option>
                      <option value="Mechanical">Mechanical</option>
                      <option value="Civil">Civil</option>
                      <option value="__custom__">Other / custom</option>
                    </select>
                    {department === "__custom__" && (
                      <input
                        id="editDeptOther"
                        className="custom-department"
                        type="text"
                        placeholder="Enter your department"
                        aria-label="Custom department"
                        required
                        value={customDepartment}
                        onChange={(event) => setCustomDepartment(event.currentTarget.value)}
                      />
                    )}
                  </div>
                </div>
              </section>

              <section id="security" className="settings-section security-section" aria-labelledby="securityTitle">
                <div className="section-title">
                  <div>
                    <h2 id="securityTitle">Change password</h2>
                    <p>Leave the new password blank if you do not want to change it.</p>
                  </div>
                  <span className="section-icon" aria-hidden="true">
                    <AppIcon name="security" />
                  </span>
                </div>
                <div className="form-grid">
                  <div className="field-group">
                    <label htmlFor="newPassword">New password</label>
                    <div className="password-input-wrap">
                      <input
                        id="newPassword"
                        name="newPassword"
                        type={showNewPassword ? "text" : "password"}
                        autoComplete="new-password"
                        minLength={6}
                        value={newPassword}
                        onChange={(event) => {
                          setNewPassword(event.currentTarget.value);
                          confirmPasswordRef.current?.setCustomValidity("");
                        }}
                      />
                      <PasswordToggle
                        id="newPassword"
                        label="new password"
                        visible={showNewPassword}
                        onClick={() => setShowNewPassword((visible) => !visible)}
                      />
                    </div>
                  </div>
                  <div className="field-group">
                    <label htmlFor="confirmNewPassword">Confirm new password</label>
                    <div className="password-input-wrap">
                      <input
                        ref={confirmPasswordRef}
                        id="confirmNewPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        autoComplete="new-password"
                        minLength={6}
                        value={confirmPassword}
                        onChange={(event) => {
                          setConfirmPassword(event.currentTarget.value);
                          event.currentTarget.setCustomValidity("");
                        }}
                      />
                      <PasswordToggle
                        id="confirmNewPassword"
                        label="password confirmation"
                        visible={showConfirmPassword}
                        onClick={() => setShowConfirmPassword((visible) => !visible)}
                      />
                    </div>
                  </div>
                  <div className="field-group field-full">
                    <label htmlFor="currentPassword">
                      Current password <span className="required-note">Required to save changes</span>
                    </label>
                    <div className="password-input-wrap">
                      <input
                        id="currentPassword"
                        name="currentPassword"
                        type={showCurrentPassword ? "text" : "password"}
                        autoComplete="current-password"
                        required
                        value={currentPassword}
                        onChange={(event) => setCurrentPassword(event.currentTarget.value)}
                      />
                      <PasswordToggle
                        id="currentPassword"
                        label="current password"
                        visible={showCurrentPassword}
                        onClick={() => setShowCurrentPassword((visible) => !visible)}
                      />
                    </div>
                  </div>
                </div>
              </section>

              <Toast toast={toast} />
              <div className="form-actions">
                <a className="btn btn-secondary" href="dashboard.html">
                  Cancel
                </a>
                <button className="btn" type="submit" disabled={saving}>
                  {saving ? "Saving changes..." : "Save changes"}
                </button>
              </div>
            </form>
          </>
        )}
      </main>
    </AppShell>
  );
}
