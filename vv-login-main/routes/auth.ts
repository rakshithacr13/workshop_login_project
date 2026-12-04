// ------------------------------------------------------------
// routes/auth.ts
// Contains signup, login, session, logout, and account-management API routes.
// ------------------------------------------------------------

import { Router, type Request, type Response } from "express";
import User from "../models/User";
import {
  clearSessionCookie,
  createSession,
  getSession,
  revokeOtherSessions,
  revokeSession,
  setSessionCookie,
} from "../session";
import type {
  ApiResponse,
  DeleteAccountBody,
  LoginBody,
  SignupBody,
  UpdateAccountBody,
} from "../shared/types";

const router = Router();
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidEmail(value: string): boolean {
  return value.length <= 254 && EMAIL_PATTERN.test(value);
}

async function getAuthenticatedUser(req: Request, res: Response<ApiResponse>) {
  const session = getSession(req.headers.cookie);
  if (!session) {
    res.status(401).json({ message: "Please log in to continue." });
    return null;
  }

  const user = await User.findById(session.userId);
  if (!user) {
    revokeSession(session.token);
    clearSessionCookie(res);
    res.status(401).json({ message: "Your session has expired. Please log in again." });
    return null;
  }
  return user;
}

// Request<{}, ApiResponse, SignupBody> means:
//   {}          -> no URL params
//   ApiResponse -> the type of data we send back
//   SignupBody  -> the type of data in req.body
// Now TypeScript knows req.body.name exists, and checks what we send in res.json()

// ===================== SIGNUP =====================
router.post(
  "/signup",
  async (req: Request<{}, ApiResponse, Partial<SignupBody>>, res: Response<ApiResponse>) => {
    try {
      // Partial<> = fields might be missing, because the browser could send anything
      const { name, email, dept, password } = req.body ?? {};

      // 1. Check that all fields are filled
      if (
        !isNonEmptyString(name) ||
        !isNonEmptyString(email) ||
        !isNonEmptyString(dept) ||
        typeof password !== "string" ||
        password.length === 0
      ) {
        res.status(400).json({ message: "Please fill in all fields." });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ message: "Password must be at least 6 characters." });
        return;
      }
      const normalizedEmail = email.trim().toLowerCase();
      if (!isValidEmail(normalizedEmail)) {
        res.status(400).json({ message: "Please enter a valid email address." });
        return;
      }

      // 2. Check if the email is already registered
      const existingUser = await User.findOne({ email: normalizedEmail });
      if (existingUser) {
        res.status(400).json({ message: "This email is already registered. Please login." });
        return;
      }

      // 3. Hash (scramble) the password before saving it
      //    Bun.password is built into Bun - it uses the strong "argon2" algorithm
      const hashedPassword = await Bun.password.hash(password);

      // 4. Save the new user in MongoDB
      const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        dept: dept.trim(),
        password: hashedPassword,
      });

      // 5. Send a success reply (never send the password back!)
      res.status(201).json({
        message: "Signup successful! You can now login.",
        user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept },
      });
    } catch (err) {
      console.error("Signup error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

// ===================== LOGIN =====================
router.post(
  "/login",
  async (req: Request<{}, ApiResponse, Partial<LoginBody>>, res: Response<ApiResponse>) => {
    try {
      const { email, password } = req.body ?? {};

      // 1. Check that both fields are filled
      if (!isNonEmptyString(email) || typeof password !== "string" || password.length === 0) {
        res.status(400).json({ message: "Please enter email and password." });
        return;
      }
      const normalizedEmail = email.trim().toLowerCase();
      if (!isValidEmail(normalizedEmail)) {
        res.status(400).json({ message: "Please enter a valid email address." });
        return;
      }

      // 2. Find the user by email
      const user = await User.findOne({ email: normalizedEmail });
      if (!user) {
        res.status(401).json({ message: "Invalid email or password." });
        return;
      }

      // 3. Compare the typed password with the saved hash
      const isMatch = await Bun.password.verify(password, user.password);
      if (!isMatch) {
        res.status(401).json({ message: "Invalid email or password." });
        return;
      }

      // 4. Success!
      setSessionCookie(res, createSession(user._id.toString()));
      res.json({
        message: `Welcome back, ${user.name}!`,
        user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept },
      });
    } catch (err) {
      console.error("Login error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

// ===================== SESSION =====================
router.get("/session", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const user = await getAuthenticatedUser(req, res);
    if (!user) return;
    res.json({
      message: "Session active.",
      user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept },
    });
  } catch (err) {
    console.error("Session lookup error:", err);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

// ===================== LOGOUT =====================
router.post("/logout", (req: Request, res: Response<ApiResponse>) => {
  const session = getSession(req.headers.cookie);
  if (session) revokeSession(session.token);
  clearSessionCookie(res);
  res.json({ message: "You have been logged out." });
});

// ===================== DELETE ACCOUNT =====================
router.delete(
  "/account",
  async (req: Request<{}, ApiResponse, Partial<DeleteAccountBody>>, res: Response<ApiResponse>) => {
    try {
      const { email, password } = req.body ?? {};

      if (!isNonEmptyString(email) || typeof password !== "string" || password.length === 0) {
        res.status(400).json({ message: "Please enter your email and password to delete your account." });
        return;
      }

      const user = await getAuthenticatedUser(req, res);
      if (!user) return;
      if (
        email.trim().toLowerCase() !== user.email ||
        !(await Bun.password.verify(password, user.password))
      ) {
        res.status(401).json({ message: "Invalid email or password." });
        return;
      }

      await user.deleteOne();
      const session = getSession(req.headers.cookie);
      if (session) revokeSession(session.token);
      clearSessionCookie(res);
      res.json({ message: "Your account has been deleted." });
    } catch (err) {
      console.error("Account deletion error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

// ===================== UPDATE ACCOUNT =====================
router.patch(
  "/account",
  async (req: Request<{}, ApiResponse, Partial<UpdateAccountBody>>, res: Response<ApiResponse>) => {
    try {
      const { currentEmail, currentPassword, name, email, dept, newPassword } = req.body ?? {};

      if (!isNonEmptyString(currentEmail) || typeof currentPassword !== "string" || currentPassword.length === 0) {
        res.status(400).json({ message: "Enter your current email and password to save changes." });
        return;
      }

      const user = await getAuthenticatedUser(req, res);
      if (!user) return;
      if (
        currentEmail.trim().toLowerCase() !== user.email ||
        !(await Bun.password.verify(currentPassword, user.password))
      ) {
        res.status(401).json({ message: "Your current email or password is incorrect." });
        return;
      }

      if (name !== undefined) {
        if (!isNonEmptyString(name)) {
          res.status(400).json({ message: "Name cannot be empty." });
          return;
        }
        user.name = name.trim();
      }

      if (email !== undefined) {
        if (!isNonEmptyString(email)) {
          res.status(400).json({ message: "Email cannot be empty." });
          return;
        }
        const normalizedEmail = email.trim().toLowerCase();
        if (!isValidEmail(normalizedEmail)) {
          res.status(400).json({ message: "Please enter a valid email address." });
          return;
        }

        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser && existingUser._id.toString() !== user._id.toString()) {
          res.status(409).json({ message: "That email is already registered." });
          return;
        }
        user.email = normalizedEmail;
      }

      if (dept !== undefined) {
        if (!isNonEmptyString(dept)) {
          res.status(400).json({ message: "Department cannot be empty." });
          return;
        }
        user.dept = dept.trim();
      }

      if (newPassword) {
        if (typeof newPassword !== "string" || newPassword.length < 6) {
          res.status(400).json({ message: "New password must be at least 6 characters." });
          return;
        }
        user.password = await Bun.password.hash(newPassword);
      }

      await user.save();
      if (newPassword) {
        const session = getSession(req.headers.cookie);
        if (session) revokeOtherSessions(user._id.toString(), session.token);
      }
      res.json({
        message: "Account updated successfully.",
        user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept },
      });
    } catch (err) {
      console.error("Account update error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

export default router;
