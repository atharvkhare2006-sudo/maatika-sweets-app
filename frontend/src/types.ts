export type Role = 'CUSTOMER' | 'ADMIN';
export type ProductCategory = 'SWEETS' | 'SNACKS' | 'GIFT_BOXES';
export type DeliveryMode = 'LOCAL_FRESH' | 'COURIER_READY';
export type OrderType = 'RETAIL' | 'BULK_OFFICE';
export type PaymentMethod = 'UPI_QR' | 'COD';
export type PaymentStatus = 'PENDING_UPI' | 'PAID_VERIFIED' | 'COD_PENDING';
export type OrderStatus =
  | 'PLACED'
  | 'PREPARING'
  | 'PACKED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface User {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  role: Role;
  defaultAddress: string;
  completedOrderCount: number;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  category: ProductCategory;
  festivalTag: string;
  description: string;
  weightLabel: string;
  price: number;
  deliveryMode: DeliveryMode;
  prepTimeLabel: string;
  batchCode: string;
  fssaiBadge: string;
  imageUrl: string;
  popular: boolean;
  available: boolean;
  stockPacks: number;
}

export interface Offer {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  badgeText: string;
  discountPercent: number;
  minOrderAmount: number;
  offerType: 'THIRD_ORDER_LOYALTY' | 'PROMO_CODE' | 'BULK_OFFICE';
  active: boolean;
}

export interface CartItem {
  id: number;
  product: Product;
  quantity: number;
  lineTotal: number;
}

export interface CartSummary {
  items: CartItem[];
  subtotal: number;
  totalUnits: number;
}

export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  weightLabel: string;
  batchCode: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: number;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  orderType: OrderType;
  subtotal: number;
  discountAmount: number;
  discountLabel: string | null;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  upiUri: string;
  upiReference: string | null;
  orderStatus: OrderStatus;
  notes: string | null;
  createdAt: string;
  items: OrderItem[];
}
