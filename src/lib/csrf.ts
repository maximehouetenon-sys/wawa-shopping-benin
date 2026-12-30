import { cookies } from "next/headers";
import { generateToken } from "./security";

export const CSRF_COOKIE = "wawa_csrf";

export async function getOrCreateCsrfToken(): Promise<string> {
  const store = await cookies();
  const existing = store.get(CSRF_COOKIE)?.value;
  if (existing && /^[a-f0-9]{32,64}$/.test(existing)) {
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
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) return false;
    } catch {
      return false;
    }
  }

  const headerToken = req.headers.get("x-csrf-token") || "";
  const store = await cookies();
  const cookieToken = store.get(CSRF_COOKIE)?.value || "";
  if (!headerToken || !cookieToken) return false;
  return headerToken === cookieToken;
}
