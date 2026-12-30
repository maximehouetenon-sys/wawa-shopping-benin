import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded, getStoreSettings } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  ensureSeeded();
  const db = getDb();

  const categories = db
    .prepare(
      `SELECT c.id, c.name, c.slug, c.description, c.image_url as imageUrl, c.sort_order as sortOrder,
              COUNT(CASE WHEN p.is_active = 1 THEN 1 END) as productCount
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.id ASC`
    )
    .all();

  const products = db
    .prepare(
      `SELECT p.id, p.category_id as categoryId, c.name as categoryName, c.slug as categorySlug,
              p.name, p.slug, p.description, p.price_retail as priceRetail,
              p.price_wholesale as priceWholesale, p.min_wholesale_qty as minWholesaleQty,
              p.stock, p.image_url as imageUrl, p.badge,
              p.is_active as isActive, p.is_featured as isFeatured
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.is_active = 1
       ORDER BY p.is_featured DESC, p.id DESC`
    )
    .all();

  return NextResponse.json({
    settings: getStoreSettings(),
    categories,
    products,
  });
}
