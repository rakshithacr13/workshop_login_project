import type { ApiResponse, DeleteAccountBody, PublicUser } from "../shared/types";
import { initialsForName, initializeMobileNavigation, initializeThemeToggle, showToast } from "./ui";

initializeThemeToggle();
initializeMobileNavigation();

function getElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Element #${id} not found in dashboard.html`);
  return element as T;
}

function setAvatar(element: HTMLElement, name: string): void {
  element.textContent = initialsForName(name) || "U";
  element.setAttribute("aria-label", `${name} profile`);
}

const dashboardPageContent = getElement<HTMLElement>("dashboardPageContent");
const dashboardLoading = getElement<HTMLElement>("dashboardLoading");
const dashboardLoadError = getElement<HTMLElement>("dashboardLoadError");
const dashboardErrorMessage = getElement<HTMLElement>("dashboardErrorMessage");
const retryDashboardBtn = getElement<HTMLButtonElement>("retryDashboardBtn");
const dashboardSections = [
  getElement<HTMLElement>("welcomeRow"),
  getElement<HTMLElement>("dashboardGrid"),
  getElement<HTMLElement>("dangerZone"),
];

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

async function initializeDashboard(): Promise<void> {
  dashboardLoading.hidden = false;
  dashboardLoadError.hidden = true;
  dashboardSections.forEach((section) => (section.hidden = true));
  dashboardPageContent.setAttribute("aria-busy", "true");

  const dashboardMessage = getElement<HTMLParagraphElement>("dashboardMessage");
  let user: PublicUser;
  try {
    user = await loadCurrentUser();
  } catch (error) {
    dashboardLoading.hidden = true;
    dashboardPageContent.setAttribute("aria-busy", "false");
    if (error instanceof Error && error.message === "No active session.") return;
    dashboardErrorMessage.textContent =
      error instanceof Error ? error.message : "We couldn’t load your account details. Please try again.";
    dashboardLoadError.hidden = false;
    return;
  }

  dashboardLoading.hidden = true;
  dashboardPageContent.setAttribute("aria-busy", "false");
  dashboardSections.forEach((section) => (section.hidden = false));

  getElement<HTMLElement>("userName").textContent = user.name;
  getElement<HTMLElement>("profileName").textContent = user.name;
  getElement<HTMLElement>("profileEmail").textContent = user.email;
  getElement<HTMLElement>("detailName").textContent = user.name;
  getElement<HTMLElement>("detailEmail").textContent = user.email;
  getElement<HTMLElement>("detailDept").textContent = user.dept || "Not set";
  getElement<HTMLElement>("userDept").textContent = user.dept || "Department not set";
  getElement<HTMLElement>("sidebarUserName").textContent = user.name;
  setAvatar(getElement<HTMLElement>("userAvatar"), user.name);
  setAvatar(getElement<HTMLElement>("largeAvatar"), user.name);
  setAvatar(getElement<HTMLElement>("sidebarAvatar"), user.name);

  const accountMenuButton = getElement<HTMLButtonElement>("accountMenuButton");
  const accountMenu = getElement<HTMLElement>("accountMenu");
  const closeAccountMenu = () => {
    accountMenu.hidden = true;
    accountMenuButton.setAttribute("aria-expanded", "false");
  };
  accountMenuButton.addEventListener("click", () => {
    accountMenu.hidden = !accountMenu.hidden;
    accountMenuButton.setAttribute("aria-expanded", String(!accountMenu.hidden));
  });
  document.addEventListener("click", (event: MouseEvent) => {
    if (
      event.target instanceof Node &&
      !accountMenu.contains(event.target) &&
      !accountMenuButton.contains(event.target)
    ) {
      closeAccountMenu();
    }
  });
  document.addEventListener("keydown", (event: KeyboardEvent) => {
    if (event.key === "Escape" && !accountMenu.hidden) {
      closeAccountMenu();
      accountMenuButton.focus();
    }
  });

  const logoutButtons = [
    getElement<HTMLButtonElement>("logoutBtn"),
    getElement<HTMLButtonElement>("sidebarLogoutBtn"),
    getElement<HTMLButtonElement>("quickLogoutBtn"),
  ];
  logoutButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
      try {
        const response = await fetch("/api/logout", { method: "POST" });
        const result = (await response.json()) as ApiResponse;
        if (!response.ok) throw new Error(result.message);
        window.location.replace("index.html");
      } catch {
        showToast(dashboardMessage, "Could not log out. Please try again.", "error");
        button.disabled = false;
        button.removeAttribute("aria-busy");
      }
    });
  });

  const deleteAccountBtn = getElement<HTMLButtonElement>("deleteAccountBtn");
  const deleteModal = getElement<HTMLElement>("deleteModal");
  const deleteAccountForm = getElement<HTMLFormElement>("deleteAccountForm");
  const deletePassword = getElement<HTMLInputElement>("deletePassword");
  const deletePasswordToggle = getElement<HTMLButtonElement>("deletePasswordToggle");
  const cancelButtons = [
    getElement<HTMLButtonElement>("cancelDeleteBtn"),
    getElement<HTMLButtonElement>("cancelDeleteIcon"),
  ];
  const confirmDeleteBtn = getElement<HTMLButtonElement>("confirmDeleteBtn");

  const closeDeleteModal = () => {
    deleteModal.hidden = true;
    deleteAccountForm.reset();
    deletePassword.type = "password";
    deletePasswordToggle.textContent = "Show";
    deletePasswordToggle.setAttribute("aria-label", "Show password");
    deletePasswordToggle.setAttribute("aria-pressed", "false");
    deleteAccountBtn.focus();
  };

  deleteAccountBtn.addEventListener("click", () => {
    deleteModal.hidden = false;
    deletePassword.focus();
  });
  cancelButtons.forEach((button) => button.addEventListener("click", closeDeleteModal));
  deleteModal.addEventListener("click", (event) => {
    if (event.target === deleteModal) closeDeleteModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !deleteModal.hidden) closeDeleteModal();
  });
  deletePasswordToggle.addEventListener("click", () => {
    const showPassword = deletePassword.type === "password";
    deletePassword.type = showPassword ? "text" : "password";
    deletePasswordToggle.textContent = showPassword ? "Hide" : "Show";
    deletePasswordToggle.setAttribute("aria-label", `${showPassword ? "Hide" : "Show"} password`);
    deletePasswordToggle.setAttribute("aria-pressed", String(showPassword));
    deletePassword.focus();
  });

  deleteAccountForm.addEventListener("submit", async (event: SubmitEvent) => {
    event.preventDefault();
    confirmDeleteBtn.disabled = true;
    confirmDeleteBtn.textContent = "Deleting...";
    const body: DeleteAccountBody = { email: user.email, password: deletePassword.value };
    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = (await response.json()) as ApiResponse;
      if (!response.ok) {
        closeDeleteModal();
        showToast(dashboardMessage, result.message, "error");
        return;
      }
      closeDeleteModal();
      showToast(dashboardMessage, result.message, "success");
      window.setTimeout(() => window.location.replace("index.html"), 1000);
    } catch {
      showToast(dashboardMessage, "Could not reach the server. Please try again.", "error");
    } finally {
      confirmDeleteBtn.disabled = false;
      confirmDeleteBtn.textContent = "Delete account";
    }
  });
}

retryDashboardBtn.addEventListener("click", () => void initializeDashboard());
void initializeDashboard();
