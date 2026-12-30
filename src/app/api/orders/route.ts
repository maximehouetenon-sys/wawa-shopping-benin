import { NextResponse } from "next/server";
import { getDb, checkRateLimit, recordAuditLog } from "@/lib/db";
import { ensureSeeded, getStoreSettings } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";
import { verifyCsrfRequest } from "@/lib/csrf";
import { getClientIp } from "@/lib/turnstile";
import { orderCreateSchema } from "@/lib/validation";
import { encryptSensitive, sanitizePlainText } from "@/lib/security";
import type { OrderItemDTO } from "@/lib/format";

export async function POST(req: Request) {
  ensureSeeded();
  if (!(await verifyCsrfRequest(req))) {
    return NextResponse.json(
      { error: "Jeton de sécurité CSRF invalide. Rechargez la page." },
      { status: 403 }
    );
  }
  const ip = getClientIp(req);
  const limit = checkRateLimit(`order:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Trop de requêtes. Réessayez dans un instant." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = orderCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Veuillez vérifier les informations de votre commande." },
      { status: 400 }
    );
  }

  const db = getDb();
  const settings = getStoreSettings();
  const session = await getSessionUser();
  const data = parsed.data;

  const builtItems: OrderItemDTO[] = [];
  let subtotal = 0;
  let hasWholesaleLine = false;

  const getProd = db.prepare(
    "SELECT id, name, price_retail, price_wholesale, min_wholesale_qty, stock, is_active FROM products WHERE id = ?"
  );

  for (const item of data.items) {
    const prod = getProd.get(item.productId) as
      | {
          id: number;
          name: string;
          price_retail: number;
          price_wholesale: number;
          min_wholesale_qty: number;
          stock: number;
          is_active: number;
        }
      | undefined;

    if (!prod || !prod.is_active) {
      return NextResponse.json(
        { error: "Un article sélectionné n'est plus disponible." },
        { status: 400 }
      );
    }
    if (item.qty > prod.stock) {
      return NextResponse.json(
        { error: `Stock insuffisant pour ${prod.name} (reste ${prod.stock}).` },
        { status: 400 }
      );
    }

    const isWholesale = item.qty >= prod.min_wholesale_qty;
    if (isWholesale) hasWholesaleLine = true;
    const unitPrice = isWholesale ? prod.price_wholesale : prod.price_retail;
    const lineTotal = unitPrice * item.qty;
    subtotal += lineTotal;

    builtItems.push({
      productId: prod.id,
      name: prod.name,
      qty: item.qty,
      unitPrice,
      lineTotal,
      tier: isWholesale ? "GROS" : "DETAIL",
    });
  }

  let deliveryFee = 0;
  if (data.deliveryMode === "LIVRAISON") {
    if (subtotal >= settings.freeDeliveryThreshold && settings.freeDeliveryThreshold > 0) {
      deliveryFee = 0;
    } else {
      const cityLower = data.city.toLowerCase();
      if (cityLower.includes("cotonou")) deliveryFee = settings.cotonouDeliveryFee;
      else if (cityLower.includes("calavi")) deliveryFee = settings.calaviDeliveryFee;
      else deliveryFee = settings.otherCitiesDeliveryFee;
    }
  }

  const total = subtotal + deliveryFee;
  const orderNumber = `WAWA-${Date.now().toString(36).toUpperCase()}-${Math.floor(
    100 + Math.random() * 900
  )}`;

  db.prepare(
    `INSERT INTO orders (
      order_number, user_id, customer_name, customer_phone, customer_email,
      city, address, delivery_mode, pricing_tier, items_json,
      subtotal, delivery_fee, total, payment_method, payment_status, order_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SEBPAY', 'EN_ATTENTE', 'NOUVELLE')`
  ).run(
    orderNumber,
    session?.id ?? null,
    sanitizePlainText(data.customerName, 120),
    encryptSensitive(sanitizePlainText(data.customerPhone, 30)),
    encryptSensitive(sanitizePlainText(data.customerEmail, 150)),
    sanitizePlainText(data.city, 80),
    encryptSensitive(sanitizePlainText(data.address, 260)),
    data.deliveryMode,
    hasWholesaleLine ? "GROS" : "DETAIL",
    JSON.stringify(builtItems),
    subtotal,
    deliveryFee,
    total
  );

  recordAuditLog({
    actorId: session?.id ?? null,
    action: "ORDER_CREATED",
    targetType: "ORDER",
    targetId: orderNumber,
    details: { total, deliveryMode: data.deliveryMode },
    ipHint: ip,
  });

  return NextResponse.json({
    orderNumber,
    subtotal,
    deliveryFee,
    total,
    items: builtItems,
  });
}
