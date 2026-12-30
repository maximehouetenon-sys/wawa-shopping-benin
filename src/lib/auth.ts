import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";
import { decryptSensitive, generateToken } from "./security";

export const SESSION_COOKIE = "wawa_session";

const SESSION_SIGNING_SECRET =
  process.env.APP_SECRET?.trim() ||
  "wawa-shopping-benin-dev-secret-key-2026-x9k2m8";

function signSessionId(id: string): string {
  const sig = crypto
    .createHmac("sha256", SESSION_SIGNING_SECRET)
    .update(id)
    .digest("hex");
  return `${id}.${sig}`;
}

function verifySignedSessionCookie(raw: string): string | null {
  const parts = raw.split(".");
  if (parts.length !== 2) return null;
  const [id, sig] = parts;
  if (!/^[a-f0-9]{64}$/.test(id) || !/^[a-f0-9]{64}$/.test(sig)) {
    return null;
  }
  const expected = crypto
    .createHmac("sha256", SESSION_SIGNING_SECRET)
    .update(id)
    .digest("hex");
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  return id;
}

export interface SessionUser {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  role: "CLIENT" | "ADMIN";
  city: string;
  address: string;
  isWholesaler: boolean;
  totpEnabled: boolean;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const rawToken = store.get(SESSION_COOKIE)?.value;
  if (!rawToken) return null;

  const token = verifySignedSessionCookie(rawToken);
  if (!token) return null;

  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.city, u.address,
              u.is_wholesaler, u.totp_enabled, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = ?`
    )
    .get(token) as
    | {
        id: number;
        full_name: string;
        email: string;
        phone: string;
        role: "CLIENT" | "ADMIN";
        city: string;
        address: string;
        is_wholesaler: number;
        totp_enabled: number;
        expires_at: string;
      }
    | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare("DELETE FROM sessions WHERE id = ?").run(token);
    return null;
  }

  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: decryptSensitive(row.phone),
    role: row.role,
    city: row.city,
    address: decryptSensitive(row.address),
    isWholesaler: Boolean(row.is_wholesaler),
    totpEnabled: Boolean(row.totp_enabled),
  };
}

export async function requireAdmin(): Promise<SessionUser | null> {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") return null;
  return user;
}

export async function createSession(
  userId: number,
  ipHint = "",
  role: "CLIENT" | "ADMIN" = "CLIENT"
): Promise<void> {
  const db = getDb();
  const id = generateToken(32);
  const ttlMs =
    role === "ADMIN" ? 12 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + ttlMs).toISOString();

  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(
    new Date().toISOString()
  );
  if (role === "ADMIN") {
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
  }

  db.prepare(
    "INSERT INTO sessions (id, user_id, expires_at, ip_hint) VALUES (?, ?, ?, ?)"
  ).run(id, userId, expiresAt, ipHint);

  const store = await cookies();
  store.set(SESSION_COOKIE, signSessionId(id), {
    httpOnly: true,
    sameSite: role === "ADMIN" ? "strict" : "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(ttlMs / 1000),
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const rawToken = store.get(SESSION_COOKIE)?.value;
  if (rawToken) {
    const id = verifySignedSessionCookie(rawToken);
    if (id) {
      getDb().prepare("DELETE FROM sessions WHERE id = ?").run(id);
    }
  }
  store.delete(SESSION_COOKIE);
}
