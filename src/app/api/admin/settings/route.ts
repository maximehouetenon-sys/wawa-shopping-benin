import { NextResponse } from "next/server";
import { getDb, recordAuditLog } from "@/lib/db";
import { ensureSeeded, getStoreSettings } from "@/lib/seed";
import { requireAdmin } from "@/lib/auth";
import { verifyCsrfRequest } from "@/lib/csrf";
import { storeSettingsSchema } from "@/lib/validation";

export async function PUT(req: Request) {
  ensureSeeded();
  if (!(await verifyCsrfRequest(req))) {
    return NextResponse.json({ error: "CSRF invalide" }, { status: 403 });
  }
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = storeSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Paramètres invalides." }, { status: 400 });
  }

  const upsert = getDb().prepare(
    "INSERT OR REPLACE INTO store_settings (key, value) VALUES (?, ?)"
  );
  for (const [k, v] of Object.entries(parsed.data)) {
    if (v !== undefined) {
      upsert.run(k, String(v));
    }
  }

  recordAuditLog({
    actorId: admin.id,
    action: "SETTINGS_UPDATED",
    targetType: "SETTINGS",
  });

  return NextResponse.json({ settings: getStoreSettings() });
}
