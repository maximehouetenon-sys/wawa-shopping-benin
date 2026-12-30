import { NextResponse } from "next/server";
import { getDb, recordAuditLog } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { requireAdmin } from "@/lib/auth";
import { verifyCsrfRequest } from "@/lib/csrf";
import { categorySchema } from "@/lib/validation";
import { sanitizePlainText, slugify } from "@/lib/security";

export async function POST(req: Request) {
  ensureSeeded();
  if (!(await verifyCsrfRequest(req))) {
    return NextResponse.json({ error: "CSRF invalide" }, { status: 403 });
  }
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Catégorie invalide." }, { status: 400 });
  }

  const d = parsed.data;
  const slug = `${slugify(d.name)}-${Date.now().toString(36).slice(-3)}`;
  const info = getDb()
    .prepare(
      "INSERT INTO categories (name, slug, description, image_url, sort_order) VALUES (?, ?, ?, ?, ?)"
    )
    .run(
      sanitizePlainText(d.name, 80),
      slug,
      sanitizePlainText(d.description, 300),
      d.imageUrl || "/images/cat-menage.jpg",
      d.sortOrder
    );

  recordAuditLog({
    actorId: admin.id,
    action: "CATEGORY_CREATED",
    targetType: "CATEGORY",
    targetId: Number(info.lastInsertRowid),
  });
  return NextResponse.json({ id: Number(info.lastInsertRowid) });
}
