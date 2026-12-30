import { NextResponse } from "next/server";
import { getDb, checkRateLimit, recordAuditLog } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { createSession } from "@/lib/auth";
import { verifyCsrfRequest } from "@/lib/csrf";
import { getClientIp, verifyTurnstileToken } from "@/lib/turnstile";
import { registerSchema } from "@/lib/validation";
import { encryptSensitive, hashPassword, sanitizePlainText } from "@/lib/security";

export async function POST(req: Request) {
  ensureSeeded();
  if (!(await verifyCsrfRequest(req))) {
    return NextResponse.json(
      { error: "Jeton de sécurité CSRF invalide. Rechargez la page." },
      { status: 403 }
    );
  }
  const ip = getClientIp(req);
  const limit = checkRateLimit(`reg:${ip}`, 8, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez plus tard." },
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

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Vérifiez les champs (mot de passe min. 8 caractères avec majuscule, minuscule et chiffre).",
      },
      { status: 400 }
    );
  }

  const db = getDb();
  const email = parsed.data.email.toLowerCase();
  const exists = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (exists) {
    return NextResponse.json(
      { error: "Un compte existe déjà avec cet email." },
      { status: 409 }
    );
  }

  const info = db
    .prepare(
      `INSERT INTO users (full_name, email, phone, password_hash, role, city, address, is_wholesaler)
       VALUES (?, ?, ?, ?, 'CLIENT', ?, ?, ?)`
    )
    .run(
      sanitizePlainText(parsed.data.fullName, 100),
      email,
      encryptSensitive(sanitizePlainText(parsed.data.phone, 30)),
      hashPassword(parsed.data.password),
      sanitizePlainText(parsed.data.city, 80),
      encryptSensitive(sanitizePlainText(parsed.data.address, 240)),
      parsed.data.isWholesaler ? 1 : 0
    );

  const userId = Number(info.lastInsertRowid);
  await createSession(userId, ip);
  recordAuditLog({
    actorId: userId,
    action: "USER_REGISTER",
    targetType: "USER",
    targetId: userId,
    ipHint: ip,
  });

  return NextResponse.json({ ok: true });
}
