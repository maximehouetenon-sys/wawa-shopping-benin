import { getDb } from "@/lib/db";
import { ensureSeeded, getStoreSettings } from "@/lib/seed";
import type { CategoryDTO, ProductDTO } from "@/lib/format";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default function HomePage() {
  ensureSeeded();
  const db = getDb();
  const settings = getStoreSettings();

  const categories = (
    db
      .prepare(
        `SELECT c.id, c.name, c.slug, c.description, c.image_url as imageUrl, c.sort_order as sortOrder,
                COUNT(CASE WHEN p.is_active = 1 THEN 1 END) as productCount
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id
         GROUP BY c.id
         ORDER BY c.sort_order ASC, c.id ASC`
      )
      .all() as Array<Record<string, unknown>>
  ).map((r) => ({ ...r })) as unknown as CategoryDTO[];

  const products = (
    db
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
      .all() as Array<Record<string, unknown>>
  ).map((r) => ({
    ...r,
    isActive: Boolean(r.isActive),
    isFeatured: Boolean(r.isFeatured),
  })) as unknown as ProductDTO[];

  return (
    <StorefrontClient
      settings={settings}
      categories={categories}
      products={products}
    />
  );
}
