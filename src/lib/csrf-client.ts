"use client";

let cachedToken: string | null = null;

function readCookie(name: string): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : "";
}

export async function getCsrfToken(): Promise<string> {
  const fromCookie = readCookie("wawa_csrf");
  if (fromCookie) {
    cachedToken = fromCookie;
    return fromCookie;
  }
  if (cachedToken) return cachedToken;
  const res = await fetch("/api/auth/csrf", { cache: "no-store" });
  const data = await res.json();
  cachedToken = data.token || "";
  return cachedToken || "";
}

export async function secureFetch(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  const method = (init.method || "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const token = await getCsrfToken();
    if (token) headers.set("x-csrf-token", token);
  }
  return fetch(input, { ...init, headers });
}
