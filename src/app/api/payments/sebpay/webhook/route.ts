import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb, recordAuditLog } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import type { OrderItemDTO } from "@/lib/format";

export async function POST(req: Request) {
  ensureSeeded();
  const raw = await req.text();
  const secret = process.env.SEBPAY_WEBHOOK_SECRET?.trim() || "";

  if (!secret && process.env.SEBPAY_ENV === "live") {
    return NextResponse.json(
      { error: "SEBPAY_WEBHOOK_SECRET manquant en production" },
      { status: 503 }
    );
  }

  if (secret) {
    const sig = (req.headers.get("x-sebpay-signature") || "").trim();
    const expected = crypto
      .createHmac("sha256", secret)
      .update(raw)
      .digest("hex");
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (
      !sig ||
      sigBuf.length !== expBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expBuf)
    ) {
      recordAuditLog({
        action: "SEBPAY_WEBHOOK_INVALID_SIG",
        targetType: "PAYMENT",
      });
      return NextResponse.json({ error: "Signature invalide" }, { status: 401 });
    }
  }

  const payload = JSON.parse(raw || "{}") as Record<string, unknown>;
  const externalRef = String(payload.external_reference || "");
  const status = String(payload.status || "").toUpperCase();
  const paidAmount = Number(payload.amount ?? 0);

  if (!externalRef) {
    return NextResponse.json({ ok: true });
  }

  const db = getDb();
  const order = db
    .prepare("SELECT id, total, payment_status, items_json FROM orders WHERE order_number = ?")
    .get(externalRef) as
    | { id: number; total: number; payment_status: string; items_json: string }
    | undefined;

  if (!order) {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }

  if (status === "SUCCESS" || status === "PAID" || status === "COMPLETED") {
    if (paidAmount > 0 && paidAmount < order.total) {
      recordAuditLog({
        action: "SEBPAY_AMOUNT_MISMATCH",
        targetType: "ORDER",
        targetId: externalRef,
        details: { expected: order.total, received: paidAmount },
      });
      return NextResponse.json({ error: "Montant insuffisant" }, { status: 400 });
    }

    if (order.payment_status !== "PAYE") {
      db.prepare(
        "UPDATE orders SET payment_status = 'PAYE', order_status = 'CONFIRMEE' WHERE id = ?"
      ).run(order.id);
      const items = JSON.parse(order.items_json || "[]") as OrderItemDTO[];
      const decStock = db.prepare(
        "UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?"
      );
      for (const it of items) {
        decStock.run(it.qty, it.productId);
      }
    }
  } else if (status === "FAILED" || status === "CANCELLED") {
    db.prepare(
      "UPDATE orders SET payment_status = 'ECHOUE' WHERE id = ? AND payment_status != 'PAYE'"
    ).run(order.id);
  }

  recordAuditLog({
    action: "SEBPAY_WEBHOOK",
    targetType: "ORDER",
    targetId: externalRef,
    details: { status },
  });

  return NextResponse.json({ ok: true });
}
