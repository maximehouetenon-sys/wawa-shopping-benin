import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { decryptSensitive } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ orderNumber: string }> }
) {
  ensureSeeded();
  const { orderNumber } = await context.params;
  const row = getDb()
    .prepare(
      `SELECT order_number, customer_name, customer_phone, city, address,
              delivery_mode, pricing_tier, items_json, subtotal, delivery_fee, total,
              payment_method, payment_status, sebpay_ref, sebpay_operator, order_status, created_at
       FROM orders WHERE order_number = ?`
    )
    .get(orderNumber) as Record<string, unknown> | undefined;

  if (!row) {
    return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
  }

  return NextResponse.json({
    order: {
      orderNumber: row.order_number,
      customerName: row.customer_name,
      customerPhone: decryptSensitive(String(row.customer_phone || "")),
      city: row.city,
      address: decryptSensitive(String(row.address || "")),
      deliveryMode: row.delivery_mode,
      pricingTier: row.pricing_tier,
      items: JSON.parse(String(row.items_json || "[]")),
      subtotal: row.subtotal,
      deliveryFee: row.delivery_fee,
      total: row.total,
      paymentMethod: row.payment_method,
      paymentStatus: row.payment_status,
      sebpayRef: row.sebpay_ref,
      sebpayOperator: row.sebpay_operator,
      orderStatus: row.order_status,
      createdAt: row.created_at,
    },
  });
}
