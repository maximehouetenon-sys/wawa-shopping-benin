import { NextResponse } from "next/server";
import { getDb, checkRateLimit, recordAuditLog } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { createSession } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import { verifyPassword } from "@/lib/security";

export async function POST(req: Request) {
  ensureSeeded();
  const ip = req.headers.get("x-forwarded-for") || "local";
  const limit = checkRateLimit(`login:${ip}`, 12, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Trop de tentatives. Patientez une minute." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Email ou mot de passe invalide." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const user = getDb()
    .prepare(
      "SELECT id, full_name, email, password_hash, role FROM users WHERE email = ?"
    )
    .get(email) as
    | {
        id: number;
        full_name: string;
        email: string;
        password_hash: string;
        role: "CLIENT" | "ADMIN";
      }
    | undefined;

  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    return NextResponse.json(
      { error: "Identifiants incorrects." },
      { status: 401 }
    );
  }

  if (body?.adminOnly && user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Accès réservé à l'administration WAWA SHOPPING." },
      { status: 403 }
    );
  }

  await createSession(user.id, ip);
  recordAuditLog({
    actorId: user.id,
    action: "USER_LOGIN",
    targetType: "USER",
    targetId: user.id,
    ipHint: ip,
  });

  return NextResponse.json({
    user: { id: user.id, fullName: user.full_name, email: user.email, role: user.role },
  });
}
