import { NextResponse } from "next/server";
import { getDb, recordAuditLog } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { requireAdmin } from "@/lib/auth";
import { verifyCsrfRequest } from "@/lib/csrf";
import { productSchema } from "@/lib/validation";
import { sanitizePlainText } from "@/lib/security";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  ensureSeeded();
  if (!(await verifyCsrfRequest(req))) {
    return NextResponse.json({ error: "CSRF invalide" }, { status: 403 });
  }
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides." }, { status: 400 });
  }

  const d = parsed.data;
  getDb()
    .prepare(
      `UPDATE products
       SET category_id = ?, name = ?, description = ?, price_retail = ?, price_wholesale = ?,
           min_wholesale_qty = ?, stock = ?, image_url = ?, badge = ?, is_active = ?, is_featured = ?
       WHERE id = ?`
    )
    .run(
      d.categoryId,
      sanitizePlainText(d.name, 140),
      sanitizePlainText(d.description, 1000),
      d.priceRetail,
      d.priceWholesale,
      d.minWholesaleQty,
      d.stock,
      d.imageUrl || "/images/cat-menage.jpg",
      sanitizePlainText(d.badge, 40),
      d.isActive ? 1 : 0,
      d.isFeatured ? 1 : 0,
      Number(id)
    );

  recordAuditLog({
    actorId: admin.id,
    action: "PRODUCT_UPDATED",
    targetType: "PRODUCT",
    targetId: id,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  ensureSeeded();
  if (!(await verifyCsrfRequest(req))) {
    return NextResponse.json({ error: "CSRF invalide" }, { status: 403 });
  }
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { id } = await context.params;
  getDb().prepare("DELETE FROM products WHERE id = ?").run(Number(id));
  recordAuditLog({
    actorId: admin.id,
    action: "PRODUCT_DELETED",
    targetType: "PRODUCT",
    targetId: id,
  });
  return NextResponse.json({ ok: true });
}
