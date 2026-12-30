import { NextResponse } from "next/server";
import { getDb, recordAuditLog } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { verifyCsrfRequest } from "@/lib/csrf";
import { sebpayInitiateSchema } from "@/lib/validation";
import { initiateSebPayCollection } from "@/lib/sebpay";

export async function POST(req: Request) {
  ensureSeeded();
  if (!(await verifyCsrfRequest(req))) {
    return NextResponse.json(
      { error: "Jeton de sécurité CSRF invalide. Rechargez la page." },
      { status: 403 }
    );
  }
  const body = await req.json().catch(() => null);
  const parsed = sebpayInitiateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Numéro Mobile Money ou opérateur invalide." },
      { status: 400 }
    );
  }

  const { orderNumber, phone, operator, otpCode } = parsed.data;
  const db = getDb();
  const order = db
    .prepare(
      "SELECT id, total, payment_status FROM orders WHERE order_number = ?"
    )
    .get(orderNumber) as
    | { id: number; total: number; payment_status: string }
    | undefined;

  if (!order) {
    return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
  }
  if (order.payment_status === "PAYE") {
    return NextResponse.json({
      ok: true,
      status: "PAID",
      mode: "live",
      message: "Cette commande est déjà payée.",
    });
  }

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://wawa.shoppingbenin.com";
  const result = await initiateSebPayCollection({
    amount: order.total,
    phone,
    operator,
    externalReference: orderNumber,
    callbackUrl: `${siteUrl}/api/payments/sebpay/webhook`,
    otpCode,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.message }, { status: 400 });
  }

  const newPaymentStatus = result.status === "PAID" ? "PAYE" : "EN_ATTENTE";
  const newOrderStatus = result.status === "PAID" ? "CONFIRMEE" : "NOUVELLE";

  db.prepare(
    `UPDATE orders
     SET sebpay_ref = ?, sebpay_operator = ?, payment_status = ?, order_status = ?
     WHERE id = ?`
  ).run(result.reference, operator, newPaymentStatus, newOrderStatus, order.id);

  recordAuditLog({
    action: "SEBPAY_INITIATED",
    targetType: "ORDER",
    targetId: orderNumber,
    details: { operator, mode: result.mode, status: result.status },
  });

  return NextResponse.json({
    ok: true,
    mode: result.mode,
    reference: result.reference,
    status: result.status,
    message: result.message,
  });
}
