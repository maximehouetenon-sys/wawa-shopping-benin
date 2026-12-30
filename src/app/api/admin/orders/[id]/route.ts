import { NextResponse } from "next/server";
import { getDb, recordAuditLog } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { requireAdmin } from "@/lib/auth";
import { verifyCsrfRequest } from "@/lib/csrf";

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
  const body = (await req.json().catch(() => ({}))) as {
    orderStatus?: string;
    paymentStatus?: string;
  };

  const allowedOrder = ["NOUVELLE", "CONFIRMEE", "EN_LIVRAISON", "LIVREE", "ANNULEE"];
  const allowedPay = ["EN_ATTENTE", "PAYE", "ECHOUE"];

  if (body.orderStatus && allowedOrder.includes(body.orderStatus)) {
    getDb()
      .prepare("UPDATE orders SET order_status = ? WHERE id = ?")
      .run(body.orderStatus, Number(id));
  }
  if (body.paymentStatus && allowedPay.includes(body.paymentStatus)) {
    getDb()
      .prepare("UPDATE orders SET payment_status = ? WHERE id = ?")
      .run(body.paymentStatus, Number(id));
  }

  recordAuditLog({
    actorId: admin.id,
    action: "ORDER_STATUS_UPDATED",
    targetType: "ORDER",
    targetId: id,
    details: body,
  });

  return NextResponse.json({ ok: true });
}
