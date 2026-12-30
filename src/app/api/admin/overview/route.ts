import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded, getStoreSettings } from "@/lib/seed";
import { requireAdmin } from "@/lib/auth";
import { decryptSensitive } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  ensureSeeded();
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const db = getDb();
  const categories = db
    .prepare(
      `SELECT id, name, slug, description, image_url as imageUrl, sort_order as sortOrder
       FROM categories ORDER BY sort_order ASC, id ASC`
    )
    .all();

  const products = db
    .prepare(
      `SELECT p.id, p.category_id as categoryId, c.name as categoryName, p.name, p.slug,
              p.description, p.price_retail as priceRetail, p.price_wholesale as priceWholesale,
              p.min_wholesale_qty as minWholesaleQty, p.stock, p.image_url as imageUrl,
              p.badge, p.is_active as isActive, p.is_featured as isFeatured
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ORDER BY p.id DESC`
    )
    .all();

  const orders = db
    .prepare(
      `SELECT id, order_number as orderNumber, customer_name as customerName,
              customer_phone as customerPhone, city, address, delivery_mode as deliveryMode,
              pricing_tier as pricingTier, items_json as itemsJson, subtotal, delivery_fee as deliveryFee,
              total, payment_status as paymentStatus, sebpay_ref as sebpayRef,
              sebpay_operator as sebpayOperator, order_status as orderStatus, created_at as createdAt
       FROM orders ORDER BY id DESC LIMIT 100`
    )
    .all()
    .map((o: Record<string, unknown>) => ({
      ...o,
      customerPhone: decryptSensitive(String(o.customerPhone || "")),
      address: decryptSensitive(String(o.address || "")),
      items: JSON.parse(String(o.itemsJson || "[]")),
    }));

  const auditLogs = db
    .prepare(
      `SELECT id, action, target_type as targetType, target_id as targetId,
              details_json as detailsJson, created_at as createdAt
       FROM audit_logs ORDER BY id DESC LIMIT 40`
    )
    .all();

  const paidRevenue = (
    db
      .prepare("SELECT COALESCE(SUM(total), 0) as sum FROM orders WHERE payment_status = 'PAYE'")
      .get() as { sum: number }
  ).sum;

  return NextResponse.json({
    admin,
    settings: getStoreSettings(),
    categories,
    products,
    orders,
    auditLogs,
    stats: {
      totalProducts: products.length,
      totalOrders: orders.length,
      paidRevenue,
      sebpayConfigured: Boolean(
        process.env.SEBPAY_PUBLIC_KEY && process.env.SEBPAY_SECRET_KEY
      ),
      sebpayEnv: process.env.SEBPAY_ENV === "live" ? "live" : "sandbox",
    },
  });
}
