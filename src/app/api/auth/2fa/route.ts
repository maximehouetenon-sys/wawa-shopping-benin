import { NextResponse } from "next/server";
import { getDb, recordAuditLog } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { verifyCsrfRequest } from "@/lib/csrf";
import {
  decryptSensitive,
  encryptSensitive,
  verifyPassword,
} from "@/lib/security";
import {
  buildOtpAuthUri,
  generateTotpSecret,
  verifyTotp,
} from "@/lib/totp";

export async function POST(req: Request) {
  if (!(await verifyCsrfRequest(req))) {
    return NextResponse.json({ error: "CSRF invalide." }, { status: 403 });
  }
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    action?: "setup" | "enable" | "disable";
    code?: string;
    password?: string;
  };
  const db = getDb();

  if (body.action === "setup") {
    const secret = generateTotpSecret();
    db.prepare("UPDATE users SET totp_secret = ? WHERE id = ?").run(
      encryptSensitive(secret),
      user.id
    );
    return NextResponse.json({
      secret,
      otpauthUri: buildOtpAuthUri(user.email, secret),
    });
  }

  if (body.action === "enable") {
    const row = db
      .prepare("SELECT totp_secret FROM users WHERE id = ?")
      .get(user.id) as { totp_secret: string } | undefined;
    const secret = decryptSensitive(row?.totp_secret || "");
    if (!secret || !verifyTotp(secret, String(body.code || ""))) {
      return NextResponse.json(
        { error: "Code à 6 chiffres invalide." },
        { status: 400 }
      );
    }
    db.prepare("UPDATE users SET totp_enabled = 1 WHERE id = ?").run(user.id);
    recordAuditLog({
      actorId: user.id,
      action: "2FA_ENABLED",
      targetType: "USER",
      targetId: user.id,
    });
    return NextResponse.json({ ok: true, totpEnabled: true });
  }

  if (body.action === "disable") {
    const row = db
      .prepare("SELECT password_hash FROM users WHERE id = ?")
      .get(user.id) as { password_hash: string } | undefined;
    if (!row || !verifyPassword(String(body.password || ""), row.password_hash)) {
      return NextResponse.json(
        { error: "Mot de passe incorrect." },
        { status: 401 }
      );
    }
    db.prepare(
      "UPDATE users SET totp_enabled = 0, totp_secret = '' WHERE id = ?"
    ).run(user.id);
    recordAuditLog({
      actorId: user.id,
      action: "2FA_DISABLED",
      targetType: "USER",
      targetId: user.id,
    });
    return NextResponse.json({ ok: true, totpEnabled: false });
  }

  return NextResponse.json({ error: "Action invalide." }, { status: 400 });
}
