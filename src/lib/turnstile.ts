import crypto from "node:crypto";
import { getDb } from "./db";

export function getClientIp(req: Request): string {
  return (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  );
}

export async function verifyTurnstileToken(
  token: string | undefined,
  remoteIp: string
): Promise<{ ok: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim() || "";
  if (!secret) {
    return { ok: true };
  }

  if (!token || !token.trim()) {
    return {
      ok: false,
      error: "Veuillez valider la vérification de sécurité Cloudflare.",
    };
  }

  const cleanToken = token.trim();
  const tokenHash = crypto
    .createHash("sha256")
    .update(cleanToken)
    .digest("hex");

  // Protection anti-rejeu : un jeton Turnstile ne peut être utilisé qu'une seule fois
  const db = getDb();
  const replayKey = `ts:${tokenHash}`;
  const seen = db
    .prepare("SELECT reset_at FROM rate_limits WHERE key = ?")
    .get(replayKey) as { reset_at: number } | undefined;
  if (seen && seen.reset_at > Date.now()) {
    return {
      ok: false,
      error: "Jeton Cloudflare déjà utilisé. Rechargez la vérification.",
    };
  }

  try {
    const form = new URLSearchParams();
    form.set("secret", secret);
    form.set("response", cleanToken);
    if (remoteIp && remoteIp !== "local") {
      form.set("remoteip", remoteIp);
    }

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      }
    );

    const data = (await res.json().catch(() => ({}))) as {
      success?: boolean;
    };
    if (!data.success) {
      return {
        ok: false,
        error: "Vérification Cloudflare expirée ou invalide. Réessayez.",
      };
    }

    db.prepare(
      "INSERT OR REPLACE INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)"
    ).run(replayKey, Date.now() + 5 * 60_000);

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Impossible de joindre Cloudflare Turnstile.",
    };
  }
}
