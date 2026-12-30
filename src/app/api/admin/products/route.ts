import { NextResponse } from "next/server";
import { getDb, recordAuditLog } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { requireAdmin } from "@/lib/auth";
import { verifyCsrfRequest } from "@/lib/csrf";
import { productSchema } from "@/lib/validation";
import { sanitizePlainText, slugify } from "@/lib/security";

export async function POST(req: Request) {
  ensureSeeded();
  if (!(await verifyCsrfRequest(req))) {
    return NextResponse.json({ error: "CSRF invalide" }, { status: 403 });
  }
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Données produit invalides." }, { status: 400 });
  }

  const d = parsed.data;
  const slug = `${slugify(d.name)}-${Date.now().toString(36)}`;
  const info = getDb()
    .prepare(
      `INSERT INTO products (category_id, name, slug, description, price_retail, price_wholesale, min_wholesale_qty, stock, image_url, badge, is_active, is_featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      d.categoryId,
      sanitizePlainText(d.name, 140),
      slug,
      sanitizePlainText(d.description, 1000),
      d.priceRetail,
      d.priceWholesale,
      d.minWholesaleQty,
      d.stock,
      d.imageUrl || "/images/cat-menage.jpg",
      sanitizePlainText(d.badge, 40),
      d.isActive ? 1 : 0,
      d.isFeatured ? 1 : 0
    );

  recordAuditLog({
    actorId: admin.id,
    action: "PRODUCT_CREATED",
    targetType: "PRODUCT",
    targetId: Number(info.lastInsertRowid),
  });

  return NextResponse.json({ id: Number(info.lastInsertRowid) });
}
