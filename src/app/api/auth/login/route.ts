import { NextResponse } from "next/server";
import { getDb, checkRateLimit, recordAuditLog } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { createSession } from "@/lib/auth";
import { verifyCsrfRequest } from "@/lib/csrf";
import { getClientIp, verifyTurnstileToken } from "@/lib/turnstile";
import { decryptSensitive, verifyPassword } from "@/lib/security";
import { verifyTotp } from "@/lib/totp";
import { loginSchema } from "@/lib/validation";

export async function POST(req: Request) {
  ensureSeeded();
  if (!(await verifyCsrfRequest(req))) {
    return NextResponse.json(
      { error: "Jeton de sécurité CSRF invalide. Rechargez la page." },
      { status: 403 }
    );
  }

  const ip = getClientIp(req);
  const ipLimit = checkRateLimit(`login-ip:${ip}`, 12, 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Trop de tentatives. Patientez une minute." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const turnstile = await verifyTurnstileToken(body?.turnstileToken, ip);
  if (!turnstile.ok) {
    return NextResponse.json(
      { error: turnstile.error || "Vérification Cloudflare requise." },
      { status: 403 }
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Email ou mot de passe invalide." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const db = getDb();

  const lockKey = `lock:${email}`;
  const existingLock = db
    .prepare("SELECT count, reset_at FROM rate_limits WHERE key = ?")
    .get(lockKey) as { count: number; reset_at: number } | undefined;
  if (
    existingLock &&
    existingLock.reset_at > Date.now() &&
    existingLock.count >= 5
  ) {
    const mins = Math.ceil((existingLock.reset_at - Date.now()) / 60_000);
    return NextResponse.json(
      { error: `Compte temporairement verrouillé. Réessayez dans ${mins} min.` },
      { status: 429 }
    );
  }

  const user = db
    .prepare(
      `SELECT id, full_name, email, password_hash, role, totp_secret, totp_enabled
       FROM users WHERE email = ?`
    )
    .get(email) as
    | {
        id: number;
        full_name: string;
        email: string;
        password_hash: string;
        role: "CLIENT" | "ADMIN";
        totp_secret: string;
        totp_enabled: number;
      }
    | undefined;

  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    checkRateLimit(lockKey, 5, 15 * 60_000);
    recordAuditLog({
      action: "LOGIN_FAILED",
      targetType: "USER",
      targetId: email,
      ipHint: ip,
    });
    return NextResponse.json(
      { error: "Identifiants incorrects." },
      { status: 401 }
    );
  }

  if (body?.adminOnly && user.role !== "ADMIN") {
    recordAuditLog({
      actorId: user.id,
      action: "ADMIN_ACCESS_DENIED",
      targetType: "USER",
      targetId: user.id,
      ipHint: ip,
    });
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  // Vérification 2FA TOTP si activée sur le compte
  if (user.totp_enabled && user.totp_secret) {
    const totpCode = String(body?.totpCode || "").trim();
    if (!totpCode) {
      return NextResponse.json({ requires2fa: true });
    }
    const secret = decryptSensitive(user.totp_secret);
    if (!verifyTotp(secret, totpCode)) {
      checkRateLimit(lockKey, 5, 15 * 60_000);
      recordAuditLog({
        actorId: user.id,
        action: "2FA_FAILED",
        targetType: "USER",
        targetId: user.id,
        ipHint: ip,
      });
      return NextResponse.json(
        { error: "Code 2FA invalide ou expiré.", requires2fa: true },
        { status: 401 }
      );
    }
  }

  db.prepare("DELETE FROM rate_limits WHERE key = ?").run(lockKey);
  await createSession(user.id, ip, user.role);
  recordAuditLog({
    actorId: user.id,
    action: "USER_LOGIN",
    targetType: "USER",
    targetId: user.id,
    ipHint: ip,
  });

  return NextResponse.json({
    user: {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      role: user.role,
    },
  });
}
