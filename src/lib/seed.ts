import { getDb } from "./db";
import { encryptSensitive, hashPassword } from "./security";
import type { StoreSettingsDTO } from "./format";

let seeded = false;

export function ensureSeeded(): void {
  if (seeded) return;
  const db = getDb();

  const defaults: Record<string, string> = {
    storeName: "WAWA SHOPPING BENIN",
    slogan:
      "Gros & Détail à Cotonou (Tokpa) et Abomey-Calavi — Ménage, Électroménager, Pagnes dès 500 FCFA, Sacs, Jouets & Déstockage.",
    phone: "+229 01 69 07 67 21",
    tokpaAddress:
      "Tokpa, Maison blanche des Chinois entre la station Lègba et la pharmacie 4Thérapie, carrefour Adjahagon face BOA — Cotonou",
    calaviAddress:
      "Abomey-Calavi, 100 m avant le carrefour du cimetière Somè",
    hoursNote: "Ouvert du lundi au samedi & TOUS LES DIMANCHES",
    announcementText:
      "WAWA SHOPPING BENIN • Gros & Détail • Ouvert tous les dimanches • Paiement 100% SebPay Africa",
    storeLogo: "/images/wawa-logo.svg",
    cotonouDeliveryFee: "1000",
    calaviDeliveryFee: "1500",
    otherCitiesDeliveryFee: "2500",
    freeDeliveryThreshold: "80000",
  };

  const insertSetting = db.prepare(
    "INSERT OR IGNORE INTO store_settings (key, value) VALUES (?, ?)"
  );
  for (const [k, v] of Object.entries(defaults)) {
    insertSetting.run(k, v);
  }

  const userCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM users").get() as { cnt: number }
  ).cnt;

  if (userCount === 0) {
    const adminEmail =
      process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase() ||
      "admin@wawa.shoppingbenin.com";
    const adminPass =
      process.env.INITIAL_ADMIN_PASSWORD?.trim() || "WawaAdmin2026!";

    const insertUser = db.prepare(
      `INSERT INTO users (full_name, email, phone, password_hash, role, city, address, is_wholesaler)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    insertUser.run(
      "Direction WAWA SHOPPING",
      adminEmail,
      encryptSensitive("+2290169076721"),
      hashPassword(adminPass),
      "ADMIN",
      "Cotonou",
      encryptSensitive("Tokpa, carrefour Adjahagon face BOA, Cotonou"),
      1
    );

    insertUser.run(
      "Aïcha Dossou",
      "client@wawa.shoppingbenin.com",
      encryptSensitive("+2290197001122"),
      hashPassword("WawaClient2026!"),
      "CLIENT",
      "Abomey-Calavi",
      encryptSensitive("Carrefour Somè, Abomey-Calavi"),
      0
    );
  }

  const catCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM categories").get() as { cnt: number }
  ).cnt;

  if (catCount === 0) {
    const insertCat = db.prepare(
      `INSERT INTO categories (name, slug, description, image_url, sort_order)
       VALUES (?, ?, ?, ?, ?)`
    );
    const categories = [
      [
        "Articles de Ménage",
        "articles-de-menage",
        "Boîtes de conservation, bassines, marmites inox, paniers et rangements.",
        "/images/cat-menage.jpg",
        1,
      ],
      [
        "Électroménager",
        "electromenager",
        "Air fryers, blenders pro, bouilloires, réchauds et ventilateurs.",
        "/images/cat-electro.jpg",
        2,
      ],
      [
        "Pagnes & Tissus",
        "pagnes-et-tissus",
        "Pagnes imprimés dès 500 FCFA, coupons et lots revendeurs.",
        "/images/cat-pagnes.svg",
        3,
      ],
      [
        "Sacs d'École",
        "sacs-decole",
        "Cartables renforcés, sacs à dos scolaires et trousses complètes.",
        "/images/cat-emballage.svg",
        4,
      ],
      [
        "Sacs d'Emballage",
        "sacs-demballage",
        "Sacs kraft, sachets boutique, cartons et fournitures d'expédition.",
        "/images/cat-sacs.jpg",
        5,
      ],
      [
        "Jouets & Cadeaux",
        "jouets-et-cadeaux",
        "Jeux éducatifs, voitures télécommandées et coffrets de fête.",
        "/images/cat-jouets.svg",
        6,
      ],
      [
        "Déstockage & Lots",
        "destockage-et-lots",
        "Arrivages directs en carton, offres flash et prix grossiste.",
        "/images/hero-showcase.jpg",
        7,
      ],
      [
        "Beauté & Accessoires",
        "beaute-et-accessoires",
        "Coffrets soins, parfums, montres et accessoires tendance.",
        "/images/cat-beaute.jpg",
        8,
      ],
    ] as const;

    for (const c of categories) {
      insertCat.run(c[0], c[1], c[2], c[3], c[4]);
    }
  }

  const prodCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM products").get() as { cnt: number }
  ).cnt;

  if (prodCount === 0) {
    const getCatId = (slug: string) =>
      (
        db.prepare("SELECT id FROM categories WHERE slug = ?").get(slug) as {
          id: number;
        }
      ).id;

    const insertProd = db.prepare(
      `INSERT INTO products (category_id, name, slug, description, price_retail, price_wholesale, min_wholesale_qty, stock, image_url, badge, is_active, is_featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
    );

    const products = [
      [
        getCatId("pagnes-et-tissus"),
        "Pagne Imprimé Promo Wawa (Unité / Lot)",
        "pagne-imprime-promo-wawa",
        "Pagnes colorés disponibles en boutique à Tokpa & Calavi. Idéal pour tenues quotidiennes, cérémonies et revente en gros.",
        500,
        425,
        12,
        240,
        "/images/cat-pagnes.svg",
        "Dès 500 F",
        1,
      ],
      [
        getCatId("articles-de-menage"),
        "Lot 6 Boîtes Hermétiques Cuisine Empilables",
        "lot-6-boites-hermetiques",
        "Boîtes alimentaires durables sans BPA avec couvercles étanches, parfaites pour riz, épices et réfrigérateur.",
        4500,
        3600,
        6,
        65,
        "/images/cat-menage.jpg",
        "Top Vente",
        1,
      ],
      [
        getCatId("articles-de-menage"),
        "Batterie 5 Marmites Inox Fond Épais",
        "batterie-5-marmites-inox",
        "Jeu complet de 5 casseroles et marmites inox avec couvercles en verre trempé pour gaz et foyer.",
        22500,
        18500,
        4,
        30,
        "/images/cat-menage.jpg",
        "Gros & Détail",
        1,
      ],
      [
        getCatId("electromenager"),
        "Air Fryer Digital 6L — Cuisson Sans Huile",
        "air-fryer-digital-6l",
        "Friteuse à air grande capacité 6L avec écran tactile, minuterie 60 min et panier antiadhésif lavable.",
        38000,
        32500,
        3,
        24,
        "/images/cat-electro.jpg",
        "Vedette",
        1,
      ],
      [
        getCatId("electromenager"),
        "Blender Pro Bol Verre 1.8L + Moulin",
        "blender-pro-bol-verre",
        "Moteur cuivre haute puissance pour jus, piments, épices et glaçons. Livré avec petit bol broyeur.",
        19500,
        16000,
        5,
        40,
        "/images/cat-electro.jpg",
        "Populaire",
        0,
      ],
      [
        getCatId("electromenager"),
        "Bouilloire Inox Rapide 2.0L",
        "bouilloire-inox-2l",
        "Arrêt automatique à ébullition, socle rotatif 360°, corps en acier inoxydable.",
        7500,
        6000,
        6,
        55,
        "/images/cat-electro.jpg",
        "Prix Choc",
        0,
      ],
      [
        getCatId("sacs-decole"),
        "Sac à Dos Scolaire Renforcé + Trousse",
        "sac-a-dos-scolaire-renforce",
        "Bretelles matelassées, tissu imperméable, 3 grands compartiments pour cahiers et ordinateur.",
        6500,
        5000,
        10,
        90,
        "/images/cat-emballage.svg",
        "Rentrée",
        1,
      ],
      [
        getCatId("sacs-demballage"),
        "Paquet 50 Sacs Kraft Poignées Boutique",
        "paquet-50-sacs-kraft",
        "Sacs d'emballage solides pour boutiques de vêtements, cosmétiques, pâtisseries et livraisons.",
        5500,
        4500,
        5,
        110,
        "/images/cat-emballage.svg",
        "Pro Boutique",
        0,
      ],
      [
        getCatId("sacs-demballage"),
        "Sac Cabas Similicuir + Pochette Assortie",
        "sac-cabas-similicuir",
        "Ensemble 2 pièces élégant avec bandoulière réglable et coutures renforcées.",
        11500,
        9200,
        6,
        35,
        "/images/cat-sacs.jpg",
        "Tendance",
        1,
      ],
      [
        getCatId("jouets-et-cadeaux"),
        "Voiture Télécommandée Tout-Terrain + Batterie",
        "voiture-telecommandee-4x4",
        "Cadeau idéal pour enfants : batterie rechargeable USB, pneus souples et télécommande longue portée.",
        9500,
        7500,
        6,
        48,
        "/images/cat-jouets.svg",
        "Cadeau Fête",
        1,
      ],
      [
        getCatId("jouets-et-cadeaux"),
        "Coffret Blocs Éducatifs 120 Pièces",
        "coffret-blocs-educatifs-120",
        "Jeu de construction coloré avec mallette de rangement pour développer la créativité dès 3 ans.",
        5500,
        4200,
        8,
        70,
        "/images/cat-jouets.svg",
        "Éducatif",
        0,
      ],
      [
        getCatId("destockage-et-lots"),
        "Carton Déstockage Mixte Maison (12 Articles)",
        "carton-destockage-maison-12",
        "Lot spécial revendeurs composé de 12 articles ménagers best-sellers prêts pour la revente en boutique.",
        24000,
        19500,
        2,
        18,
        "/images/hero-showcase.jpg",
        "Déstockage",
        1,
      ],
      [
        getCatId("beaute-et-accessoires"),
        "Coffret Soin Éclat & Hydratation 4 Pièces",
        "coffret-soin-eclat-4-pieces",
        "Routine complète visage & corps présentée en coffret prêt à offrir.",
        12000,
        9500,
        6,
        42,
        "/images/cat-beaute.jpg",
        "Coffret",
        0,
      ],
      [
        getCatId("beaute-et-accessoires"),
        "Pack Montre Connectée + Écouteurs Sans Fil",
        "pack-montre-ecouteurs",
        "Appels Bluetooth, suivi sportif et boîtier de charge rapide compatible Android & iPhone.",
        16500,
        13500,
        5,
        28,
        "/images/cat-hightech.jpg",
        "Nouveau",
        0,
      ],
    ] as const;

    for (const p of products) {
      insertProd.run(
        p[0],
        p[1],
        p[2],
        p[3],
        p[4],
        p[5],
        p[6],
        p[7],
        p[8],
        p[9],
        p[10]
      );
    }
  }

  seeded = true;
}

export function getStoreSettings(): StoreSettingsDTO {
  ensureSeeded();
  const rows = getDb()
    .prepare("SELECT key, value FROM store_settings")
    .all() as Array<{ key: string; value: string }>;
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    storeName: map.get("storeName") ?? "WAWA SHOPPING BENIN",
    slogan: map.get("slogan") ?? "",
    phone: map.get("phone") ?? "+229 01 69 07 67 21",
    tokpaAddress: map.get("tokpaAddress") ?? "",
    calaviAddress: map.get("calaviAddress") ?? "",
    hoursNote: map.get("hoursNote") ?? "Ouvert tous les dimanches",
    announcementText: map.get("announcementText") ?? "",
    storeLogo: map.get("storeLogo") ?? "/images/wawa-logo.svg",
    cotonouDeliveryFee: Number(map.get("cotonouDeliveryFee") ?? "1000"),
    calaviDeliveryFee: Number(map.get("calaviDeliveryFee") ?? "1500"),
    otherCitiesDeliveryFee: Number(map.get("otherCitiesDeliveryFee") ?? "2500"),
    freeDeliveryThreshold: Number(map.get("freeDeliveryThreshold") ?? "80000"),
  };
}
