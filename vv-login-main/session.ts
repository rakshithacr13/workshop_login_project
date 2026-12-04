import { randomBytes } from "node:crypto";
import type { Response } from "express";

const SESSION_COOKIE = "vvSession";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const sessions = new Map<string, { userId: string; expiresAt: number }>();
const secureCookies = Boolean(process.env.TLS_CERT_PATH && process.env.TLS_KEY_PATH);

export interface AuthSession {
  token: string;
  userId: string;
}

export function createSession(userId: string): string {
  const now = Date.now();
  for (const [token, session] of sessions) {
    if (session.expiresAt <= now) sessions.delete(token);
  }

  const token = randomBytes(32).toString("base64url");
  sessions.set(token, { userId, expiresAt: now + SESSION_TTL_MS });
  return token;
}

export function getSession(cookieHeader: string | undefined): AuthSession | null {
  const cookie = cookieHeader
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  const token = cookie?.slice(SESSION_COOKIE.length + 1);
  if (!token) return null;

  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }

  return { token, userId: session.userId };
}

export function revokeSession(token: string): void {
  sessions.delete(token);
}

export function revokeOtherSessions(userId: string, exceptToken: string): void {
  for (const [token, session] of sessions) {
    if (session.userId === userId && token !== exceptToken) sessions.delete(token);
  }
}

export function setSessionCookie(response: Response, token: string): void {
  const secure = secureCookies ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_MS / 1000}${secure}`
  );
}

export function clearSessionCookie(response: Response): void {
  const secure = secureCookies ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`
  );
}
