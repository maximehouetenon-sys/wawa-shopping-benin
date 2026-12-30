import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null, orders: [] });
  }

  const orders = getDb()
    .prepare(
      `SELECT order_number as orderNumber, delivery_mode as deliveryMode, pricing_tier as pricingTier,
              items_json as itemsJson, total, payment_status as paymentStatus,
              sebpay_operator as sebpayOperator, order_status as orderStatus, created_at as createdAt
       FROM orders
       WHERE user_id = ?
       ORDER BY id DESC
       LIMIT 30`
    )
    .all(user.id)
    .map((r: Record<string, unknown>) => ({
      ...r,
      items: JSON.parse(String(r.itemsJson || "[]")),
    }));

  return NextResponse.json({ user, orders });
}
