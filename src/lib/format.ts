export interface CategoryDTO {
  id: number;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  productCount?: number;
}

export interface ProductDTO {
  id: number;
  categoryId: number;
  categoryName?: string;
  categorySlug?: string;
  name: string;
  slug: string;
  description: string;
  priceRetail: number;
  priceWholesale: number;
  minWholesaleQty: number;
  stock: number;
  imageUrl: string;
  badge: string;
  isActive: boolean;
  isFeatured: boolean;
}

export interface OrderItemDTO {
  productId: number;
  name: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  tier: "DETAIL" | "GROS";
}

export interface OrderDTO {
  id: number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  city: string;
  address: string;
  deliveryMode: string;
  pricingTier: string;
  items: OrderItemDTO[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  sebpayRef: string;
  sebpayOperator: string;
  orderStatus: string;
  createdAt: string;
}

export interface StoreSettingsDTO {
  storeName: string;
  slogan: string;
  phone: string;
  tokpaAddress: string;
  calaviAddress: string;
  hoursNote: string;
  announcementText: string;
  storeLogo: string;
  cotonouDeliveryFee: number;
  calaviDeliveryFee: number;
  otherCitiesDeliveryFee: number;
  freeDeliveryThreshold: number;
}

export function formatFCFA(amount: number): string {
  return `${Math.round(amount).toLocaleString("fr-FR")} FCFA`;
}
