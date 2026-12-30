import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb, recordAuditLog } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req: Request) {
  ensureSeeded();
  const raw = await req.text();
  const secret = process.env.SEBPAY_WEBHOOK_SECRET?.trim() || "";

  if (secret) {
    const sig = req.headers.get("x-sebpay-signature") || "";
    const expected = crypto
      .createHmac("sha256", secret)
      .update(raw)
      .digest("hex");
    if (!sig || sig !== expected) {
      return NextResponse.json({ error: "Signature invalide" }, { status: 401 });
    }
  }

  const payload = JSON.parse(raw || "{}") as Record<string, unknown>;
  const externalRef = String(payload.external_reference || "");
  const status = String(payload.status || "").toUpperCase();

  if (!externalRef) {
    return NextResponse.json({ ok: true });
  }

  const db = getDb();
  if (status === "SUCCESS" || status === "PAID" || status === "COMPLETED") {
    db.prepare(
      "UPDATE orders SET payment_status = 'PAYE', order_status = 'CONFIRMEE' WHERE order_number = ?"
    ).run(externalRef);
  } else if (status === "FAILED" || status === "CANCELLED") {
    db.prepare(
      "UPDATE orders SET payment_status = 'ECHOUE' WHERE order_number = ?"
    ).run(externalRef);
  }

  recordAuditLog({
    action: "SEBPAY_WEBHOOK",
    targetType: "ORDER",
    targetId: externalRef,
    details: { status },
  });

  return NextResponse.json({ ok: true });
}
