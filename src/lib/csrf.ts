import crypto from "node:crypto";
import { cookies } from "next/headers";
import { generateToken } from "./security";

export const CSRF_COOKIE = "wawa_csrf";

function timingSafeStrEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export async function getOrCreateCsrfToken(): Promise<string> {
  const store = await cookies();
  const existing = store.get(CSRF_COOKIE)?.value;
  if (existing && /^[a-f0-9]{48,64}$/.test(existing)) {
    return existing;
  }
  const token = generateToken(24);
  store.set(CSRF_COOKIE, token, {
    httpOnly: false,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 24 * 60 * 60,
  });
  return token;
}

export async function verifyCsrfRequest(req: Request): Promise<boolean> {
  const host = req.headers.get("host");
  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");

  if (origin) {
    try {
      if (!host || new URL(origin).host !== host) return false;
    } catch {
      return false;
    }
  } else if (referer) {
    try {
      if (!host || new URL(referer).host !== host) return false;
    } catch {
      return false;
    }
  } else {
    return false;
  }

  const headerToken = req.headers.get("x-csrf-token") || "";
  const store = await cookies();
  const cookieToken = store.get(CSRF_COOKIE)?.value || "";
  if (!headerToken || !cookieToken) return false;
  return timingSafeStrEqual(headerToken, cookieToken);
}
