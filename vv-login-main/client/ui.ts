const toastTimers = new WeakMap<HTMLElement, number>();

export function initializeThemeToggle(): void {
  const savedTheme = localStorage.getItem("vvTheme");
  const theme = savedTheme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = theme;

  document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]").forEach((button) => {
    const updateLabel = () => {
      button.setAttribute(
        "aria-label",
        `Switch to ${document.documentElement.dataset.theme === "dark" ? "light" : "dark"} mode`
      );
    };
    updateLabel();
    button.addEventListener("click", () => {
      const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = nextTheme;
      localStorage.setItem("vvTheme", nextTheme);
      updateLabel();
    });
  });
}

export function initializeMobileNavigation(): void {
  const sidebar = document.getElementById("appSidebar");
  const toggle = document.getElementById("sidebarToggle");
  const backdrop = document.getElementById("sidebarBackdrop");
  if (!(sidebar instanceof HTMLElement) || !(toggle instanceof HTMLButtonElement) || !(backdrop instanceof HTMLElement)) {
    return;
  }

  const close = () => {
    sidebar.classList.remove("is-open");
    backdrop.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open navigation");
  };
  toggle.addEventListener("click", () => {
    const isOpen = sidebar.classList.toggle("is-open");
    backdrop.hidden = !isOpen;
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
  });
  backdrop.addEventListener("click", close);
  sidebar.querySelectorAll("a").forEach((link) => link.addEventListener("click", close));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && sidebar.classList.contains("is-open")) close();
  });
}

export function showToast(element: HTMLElement, message: string, type: "success" | "error"): void {
  const timer = toastTimers.get(element);
  if (timer !== undefined) window.clearTimeout(timer);
  element.textContent = message;
  element.className = `toast toast-${type} is-visible`;
  element.setAttribute("role", type === "error" ? "alert" : "status");
  element.setAttribute("aria-live", type === "error" ? "assertive" : "polite");
  toastTimers.set(
    element,
    window.setTimeout(() => {
      element.classList.remove("is-visible");
    }, 5000)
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
