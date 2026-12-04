import type { ApiResponse, LoginBody, SignupBody } from "../shared/types";
import { initializeThemeToggle, showToast } from "./ui";

function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Element #${id} not found in the HTML`);
  return el as T;
}

const loginTab = getEl<HTMLButtonElement>("loginTab");
const signupTab = getEl<HTMLButtonElement>("signupTab");
const loginForm = getEl<HTMLFormElement>("loginForm");
const signupForm = getEl<HTMLFormElement>("signupForm");
const message = getEl<HTMLParagraphElement>("message");
const authTitle = getEl<HTMLHeadingElement>("authTitle");
const authSubtitle = getEl<HTMLParagraphElement>("authSubtitle");
const loginPassword = getEl<HTMLInputElement>("loginPassword");
const signupPassword = getEl<HTMLInputElement>("signupPassword");
const signupPasswordConfirm = getEl<HTMLInputElement>("signupPasswordConfirm");
const signupDept = getEl<HTMLSelectElement>("signupDept");
const signupDeptOther = getEl<HTMLInputElement>("signupDeptOther");
const signupPasswordMeter = getEl<HTMLDivElement>("signupPasswordMeter");
const signupPasswordHint = getEl<HTMLParagraphElement>("signupPasswordHint");

initializeThemeToggle();

function setupPasswordToggle(
  input: HTMLInputElement,
  button: HTMLButtonElement,
  passwordName: string
): () => void {
  const reset = () => {
    input.type = "password";
    button.textContent = "Show";
    button.setAttribute("aria-label", `Show ${passwordName}`);
    button.setAttribute("aria-pressed", "false");
  };

  button.addEventListener("click", () => {
    const showPassword = input.type === "password";
    input.type = showPassword ? "text" : "password";
    button.textContent = showPassword ? "Hide" : "Show";
    button.setAttribute("aria-label", `${showPassword ? "Hide" : "Show"} ${passwordName}`);
    button.setAttribute("aria-pressed", String(showPassword));
    input.focus();
  });
  return reset;
}

setupPasswordToggle(loginPassword, getEl<HTMLButtonElement>("loginPasswordToggle"), "password");
const resetSignupPasswordToggle = setupPasswordToggle(
  signupPassword,
  getEl<HTMLButtonElement>("signupPasswordToggle"),
  "password"
);
const resetSignupConfirmToggle = setupPasswordToggle(
  signupPasswordConfirm,
  getEl<HTMLButtonElement>("signupConfirmToggle"),
  "confirmation password"
);

function updateCustomDepartment(): void {
  const isCustom = signupDept.value === "__custom__";
  signupDeptOther.classList.toggle("hidden", !isCustom);
  signupDeptOther.required = isCustom;
  if (!isCustom) signupDeptOther.value = "";
}

signupDept.addEventListener("change", updateCustomDepartment);
updateCustomDepartment();

function updateSignupPasswordStrength(): void {
  const password = signupPassword.value;
  const checks = [
    password.length >= 8,
    /[a-z]/i.test(password),
    /\d/.test(password),
    /[^a-z0-9]/i.test(password),
  ];
  const strength = password ? checks.filter(Boolean).length : 0;
  signupPasswordMeter.dataset.strength = String(strength);
  signupPasswordMeter.style.setProperty("--strength", `${strength * 25}%`);
  signupPasswordMeter.setAttribute("aria-valuenow", String(strength));

  if (!password) {
    signupPasswordMeter.setAttribute("aria-valuetext", "No password entered");
    signupPasswordHint.textContent = "Use 8+ characters with letters, numbers, and symbols for a stronger password.";
  } else if (strength <= 1) {
    signupPasswordMeter.setAttribute("aria-valuetext", "Weak");
    signupPasswordHint.textContent = "Weak password. Add length, numbers, or symbols.";
  } else if (strength < 4) {
    signupPasswordMeter.setAttribute("aria-valuetext", "Getting stronger");
    signupPasswordHint.textContent = "Getting stronger. Add another type of character.";
  } else {
    signupPasswordMeter.setAttribute("aria-valuetext", "Strong");
    signupPasswordHint.textContent = "Strong password.";
  }
}

signupPassword.addEventListener("input", updateSignupPasswordStrength);
signupPassword.addEventListener("input", () => signupPasswordConfirm.setCustomValidity(""));
signupPasswordConfirm.addEventListener("input", () => signupPasswordConfirm.setCustomValidity(""));
updateSignupPasswordStrength();

function showLogin(): void {
  loginForm.classList.remove("hidden");
  signupForm.classList.add("hidden");
  loginTab.classList.add("active");
  signupTab.classList.remove("active");
  loginTab.setAttribute("aria-selected", "true");
  signupTab.setAttribute("aria-selected", "false");
  authTitle.textContent = "Welcome back";
  authSubtitle.textContent = "Sign in to continue to your account.";
  message.textContent = "";
  message.className = "toast";
}

function showSignup(): void {
  signupForm.classList.remove("hidden");
  loginForm.classList.add("hidden");
  signupTab.classList.add("active");
  loginTab.classList.remove("active");
  signupTab.setAttribute("aria-selected", "true");
  loginTab.setAttribute("aria-selected", "false");
  authTitle.textContent = "Create your account";
  authSubtitle.textContent = "Enter your details to get started.";
  message.textContent = "";
  message.className = "toast";
}

loginTab.addEventListener("click", showLogin);
signupTab.addEventListener("click", showSignup);

async function postData(
  url: string,
  data: SignupBody | LoginBody
): Promise<{ ok: boolean; result: ApiResponse }> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = (await response.json()) as ApiResponse;
  return { ok: response.ok, result };
}

signupForm.addEventListener("submit", async (event: SubmitEvent) => {
  event.preventDefault();
  if (signupPassword.value !== signupPasswordConfirm.value) {
    signupPasswordConfirm.setCustomValidity("Passwords do not match.");
    signupPasswordConfirm.reportValidity();
    return;
  }
  signupPasswordConfirm.setCustomValidity("");

  const submitButton = signupForm.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "Creating account...";
  }
  const data: SignupBody = {
    name: getEl<HTMLInputElement>("signupName").value.trim(),
    email: getEl<HTMLInputElement>("signupEmail").value.trim(),
    dept: signupDept.value === "__custom__" ? signupDeptOther.value.trim() : signupDept.value,
    password: signupPassword.value,
  };

  try {
    const { ok, result } = await postData("/api/signup", data);
    showToast(message, result.message, ok ? "success" : "error");
    if (ok) {
      signupForm.reset();
      resetSignupPasswordToggle();
      resetSignupConfirmToggle();
      updateCustomDepartment();
      updateSignupPasswordStrength();
      window.setTimeout(() => {
        showLogin();
        showToast(message, "Account created. Please sign in.", "success");
      }, 1200);
    }
  } catch {
    showToast(message, "Cannot reach the server. Check your connection and try again.", "error");
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "Create account";
    }
  }
});

loginForm.addEventListener("submit", async (event: SubmitEvent) => {
  event.preventDefault();
  const submitButton = loginForm.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "Signing in...";
  }

  const data: LoginBody = {
    email: getEl<HTMLInputElement>("loginEmail").value.trim(),
    password: loginPassword.value,
  };

  try {
    const { ok, result } = await postData("/api/login", data);
    if (!ok || !result.user) {
      showToast(message, result.message, "error");
      return;
    }
    showToast(message, result.message, "success");
    window.setTimeout(() => (window.location.href = "dashboard.html"), 400);
  } catch {
    showToast(message, "Cannot reach the server. Check your connection and try again.", "error");
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "Sign in";
    }
  }
});
