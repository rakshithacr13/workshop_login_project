import type { ApiResponse, PublicUser, UpdateAccountBody } from "../shared/types";
import { initialsForName, initializeMobileNavigation, initializeThemeToggle, showToast } from "./ui";

initializeThemeToggle();
initializeMobileNavigation();

function getElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Element #${id} not found in edit-account.html`);
  return element as T;
}

const form = getElement<HTMLFormElement>("editAccountForm");
const saveButton = getElement<HTMLButtonElement>("saveAccountBtn");
const editLoading = getElement<HTMLElement>("editLoading");
const editLoadError = getElement<HTMLElement>("editLoadError");
const editLoadErrorMessage = getElement<HTMLElement>("editLoadErrorMessage");
const editProfileContent = getElement<HTMLElement>("editProfileContent");
const retryEditBtn = getElement<HTMLButtonElement>("retryEditBtn");
let sessionReady = false;
form.addEventListener("submit", (event) => {
  if (!sessionReady) event.preventDefault();
});

function setupPasswordToggle(input: HTMLInputElement, button: HTMLButtonElement, label: string): void {
  button.addEventListener("click", () => {
    const showPassword = input.type === "password";
    input.type = showPassword ? "text" : "password";
    button.textContent = showPassword ? "Hide" : "Show";
    button.setAttribute("aria-label", `${showPassword ? "Hide" : "Show"} ${label}`);
    button.setAttribute("aria-pressed", String(showPassword));
    input.focus();
  });
}

async function loadCurrentUser(): Promise<PublicUser> {
  const response = await fetch("/api/session");
  if (response.status === 401) {
    window.location.replace("index.html");
    throw new Error("No active session.");
  }
  const result = (await response.json()) as ApiResponse;
  if (!response.ok || !result.user) {
    throw new Error(result.message || "Unable to load your account.");
  }
  return result.user;
}

async function initializeEditAccount(): Promise<void> {
  editLoading.hidden = false;
  editLoadError.hidden = true;
  editProfileContent.hidden = true;
  sessionReady = false;
  saveButton.disabled = true;
  form.setAttribute("aria-busy", "true");

  const message = getElement<HTMLParagraphElement>("editMessage");
  let user: PublicUser;
  try {
    user = await loadCurrentUser();
  } catch (error) {
    editLoading.hidden = true;
    form.setAttribute("aria-busy", "false");
    if (error instanceof Error && error.message === "No active session.") return;
    editLoadErrorMessage.textContent =
      error instanceof Error ? error.message : "We couldn’t load your profile. Please try again.";
    editLoadError.hidden = false;
    return;
  }

  editLoading.hidden = true;
  editProfileContent.hidden = false;
  form.setAttribute("aria-busy", "false");

  const nameInput = getElement<HTMLInputElement>("editName");
  const emailInput = getElement<HTMLInputElement>("editEmail");
  const deptInput = getElement<HTMLSelectElement>("editDept");
  const deptOtherInput = getElement<HTMLInputElement>("editDeptOther");
  const newPasswordInput = getElement<HTMLInputElement>("newPassword");
  const confirmNewPasswordInput = getElement<HTMLInputElement>("confirmNewPassword");
  const currentPasswordInput = getElement<HTMLInputElement>("currentPassword");
  sessionReady = true;
  saveButton.disabled = false;

  getElement<HTMLElement>("editProfileName").textContent = user.name;
  getElement<HTMLElement>("editProfileEmail").textContent = user.email;
  const avatar = getElement<HTMLElement>("editAvatar");
  avatar.textContent = initialsForName(user.name) || "U";
  avatar.setAttribute("aria-label", `${user.name} profile`);

  nameInput.value = user.name;
  emailInput.value = user.email;
  const matchingOption = Array.from(deptInput.options).some((option) => option.value === user.dept);
  if (matchingOption) {
    deptInput.value = user.dept;
  } else {
    deptInput.value = "__custom__";
    deptOtherInput.value = user.dept;
  }

  const updateDepartmentField = () => {
    const isCustom = deptInput.value === "__custom__";
    deptOtherInput.classList.toggle("hidden", !isCustom);
    deptOtherInput.required = isCustom;
    if (!isCustom) deptOtherInput.value = "";
  };
  deptInput.addEventListener("change", updateDepartmentField);
  updateDepartmentField();

  setupPasswordToggle(newPasswordInput, getElement<HTMLButtonElement>("newPasswordToggle"), "new password");
  setupPasswordToggle(
    confirmNewPasswordInput,
    getElement<HTMLButtonElement>("confirmNewPasswordToggle"),
    "password confirmation"
  );
  setupPasswordToggle(
    currentPasswordInput,
    getElement<HTMLButtonElement>("currentPasswordToggle"),
    "current password"
  );

  const hasUnsavedChanges = () =>
    nameInput.value !== user.name ||
    emailInput.value !== user.email ||
    (deptInput.value === "__custom__" ? deptOtherInput.value : deptInput.value) !== user.dept ||
    newPasswordInput.value.length > 0 ||
    confirmNewPasswordInput.value.length > 0 ||
    currentPasswordInput.value.length > 0;
  let changesSaved = false;

  window.addEventListener("beforeunload", (event) => {
    if (changesSaved || !hasUnsavedChanges()) return;
    event.preventDefault();
    event.returnValue = "";
  });

  form.addEventListener("submit", async (event: SubmitEvent) => {
    event.preventDefault();
    const newPassword = newPasswordInput.value;
    if (newPassword !== confirmNewPasswordInput.value) {
      confirmNewPasswordInput.setCustomValidity("Passwords do not match.");
      confirmNewPasswordInput.reportValidity();
      return;
    }
    confirmNewPasswordInput.setCustomValidity("");

    saveButton.disabled = true;
    saveButton.textContent = "Saving changes...";

    const body: UpdateAccountBody = {
      currentEmail: user.email,
      currentPassword: currentPasswordInput.value,
      name: nameInput.value.trim(),
      email: emailInput.value.trim(),
      dept: (deptInput.value === "__custom__" ? deptOtherInput.value : deptInput.value).trim(),
    };
    if (newPassword) body.newPassword = newPassword;

    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = (await response.json()) as ApiResponse;
      if (!response.ok || !result.user) {
        showToast(message, result.message || "Unable to save changes.", "error");
        return;
      }

      changesSaved = true;
      showToast(message, result.message, "success");
      window.setTimeout(() => window.location.assign("dashboard.html"), 900);
    } catch {
      showToast(message, "Could not reach the server. Please try again.", "error");
    } finally {
      saveButton.disabled = false;
      saveButton.textContent = "Save changes";
    }
  });

  newPasswordInput.addEventListener("input", () => confirmNewPasswordInput.setCustomValidity(""));
  confirmNewPasswordInput.addEventListener("input", () => confirmNewPasswordInput.setCustomValidity(""));
}

retryEditBtn.addEventListener("click", () => void initializeEditAccount());
void initializeEditAccount();
