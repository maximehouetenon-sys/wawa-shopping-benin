import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(150),
  phone: z.string().trim().min(8).max(30),
  password: z
    .string()
    .min(8, "Minimum 8 caractères")
    .max(128)
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/,
      "Le mot de passe doit contenir une majuscule, une minuscule et un chiffre"
    ),
  city: z.string().trim().min(2).max(80).default("Cotonou"),
  address: z.string().trim().max(240).default(""),
  isWholesaler: z.boolean().default(false),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export const productSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(140),
  description: z.string().trim().max(1000).default(""),
  priceRetail: z.coerce.number().int().positive().max(100_000_000),
  priceWholesale: z.coerce.number().int().positive().max(100_000_000),
  minWholesaleQty: z.coerce.number().int().min(1).max(500).default(6),
  stock: z.coerce.number().int().min(0).max(100_000).default(25),
  imageUrl: z.string().trim().max(500).default(""),
  badge: z.string().trim().max(40).default(""),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).default(""),
  imageUrl: z.string().trim().max(500).default(""),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const orderCreateSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerPhone: z.string().trim().min(8).max(30),
  customerEmail: z.string().trim().email().or(z.literal("")).default(""),
  city: z.string().trim().min(2).max(80).default("Cotonou"),
  address: z.string().trim().max(260).default(""),
  deliveryMode: z.enum(["LIVRAISON", "RETRAIT_TOKPA", "RETRAIT_CALAVI"]),
  items: z
    .array(
      z.object({
        productId: z.coerce.number().int().positive(),
        qty: z.coerce.number().int().min(1).max(1000),
      })
    )
    .min(1)
    .max(50),
});

export const sebpayInitiateSchema = z.object({
  orderNumber: z.string().trim().min(4).max(60),
  phone: z.string().trim().min(8).max(25),
  operator: z.enum(["mtn-bj", "moov-bj", "celtiis-bj", "coris-bj"]),
  otpCode: z.string().trim().max(12).optional(),
});

export const storeSettingsSchema = z.object({
  storeName: z.string().trim().min(2).max(80),
  slogan: z.string().trim().max(300),
  phone: z.string().trim().min(8).max(30),
  tokpaAddress: z.string().trim().max(260),
  calaviAddress: z.string().trim().max(260),
  hoursNote: z.string().trim().max(160),
  announcementText: z.string().trim().max(260),
  storeLogo: z.string().trim().max(500).optional(),
  cotonouDeliveryFee: z.coerce.number().int().min(0).max(100_000),
  calaviDeliveryFee: z.coerce.number().int().min(0).max(100_000),
  otherCitiesDeliveryFee: z.coerce.number().int().min(0).max(100_000),
  freeDeliveryThreshold: z.coerce.number().int().min(0).max(10_000_000),
});
