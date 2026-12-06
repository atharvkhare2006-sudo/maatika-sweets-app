import { Capacitor } from '@capacitor/core';
import { buildDynamicUpiUri } from './upi';
import type {
  CartSummary,
  Offer,
  Order,
  OrderStatus,
  OrderType,
  PaymentMethod,
  PaymentStatus,
  Product,
  User,
} from '../types';

const TOKEN_KEY = 'maatika_token';
const USER_KEY = 'maatika_user';
const API_URL_KEY = 'maatika_api_override';
const DEMO_PRODUCTS_KEY = 'maatika_demo_products_v1';
const DEMO_OFFERS_KEY = 'maatika_demo_offers_v1';
const DEMO_CART_KEY = 'maatika_demo_cart_v1';
const DEMO_SAVED_KEY = 'maatika_demo_saved_v1';
const DEMO_ORDERS_KEY = 'maatika_demo_orders_v1';

const INITIAL_PRODUCTS: Product[] = [
  {
    id: 1,
    slug: 'puran-poli',
    name: 'Puran Poli',
    category: 'SWEETS',
    festivalTag: 'Gudi Padwa & Holi',
    description:
      'Soft whole-wheat flatbread stuffed with sweet chana dal, jaggery, cardamom, and pure ghee.',
    weightLabel: '4 pcs (320g)',
    price: 250,
    deliveryMode: 'LOCAL_FRESH',
    prepTimeLabel: 'Same-day Indore',
    batchCode: 'MK-PP-106',
    fssaiBadge: 'FSSAI Batch-Dated',
    imageUrl: '/images/puran-poli.jpg',
    popular: true,
    available: true,
    stockPacks: 35,
  },
  {
    id: 2,
    slug: 'modak',
    name: 'Ukadiche Modak',
    category: 'SWEETS',
    festivalTag: 'Ganesh Chaturthi',
    description:
      'Steamed rice-flour dumplings filled with fresh grated coconut, jaggery, and nutmeg.',
    weightLabel: '6 pcs (300g)',
    price: 260,
    deliveryMode: 'LOCAL_FRESH',
    prepTimeLabel: 'Fresh Morning Batch',
    batchCode: 'MK-MD-104',
    fssaiBadge: 'FSSAI Batch-Dated',
    imageUrl: '/images/modak.jpg',
    popular: true,
    available: true,
    stockPacks: 40,
  },
  {
    id: 3,
    slug: 'anarse',
    name: 'Sesame Anarse',
    category: 'SWEETS',
    festivalTag: 'Diwali Faral',
    description:
      'Traditional fermented rice-jaggery discs coated in toasted white sesame and poppy seeds.',
    weightLabel: '250g Sealed',
    price: 250,
    deliveryMode: 'COURIER_READY',
    prepTimeLabel: '14-day Shelf Life',
    batchCode: 'MK-AN-208',
    fssaiBadge: 'FSSAI Sealed Pack',
    imageUrl: '/images/anarse.svg',
    popular: false,
    available: true,
    stockPacks: 45,
  },
  {
    id: 4,
    slug: 'chakli',
    name: 'Bhajani Chakli',
    category: 'SNACKS',
    festivalTag: 'Diwali Faral',
    description:
      'Crisp roasted multi-grain bhajani spirals spiced with cumin, ajwain, and sesame.',
    weightLabel: '250g Sealed',
    price: 240,
    deliveryMode: 'COURIER_READY',
    prepTimeLabel: '21-day Shelf Life',
    batchCode: 'MK-CK-211',
    fssaiBadge: 'FSSAI Sealed Pack',
    imageUrl: '/images/chakli.jpg',
    popular: true,
    available: true,
    stockPacks: 60,
  },
  {
    id: 5,
    slug: 'shankarpali',
    name: 'Crispy Shankarpali',
    category: 'SNACKS',
    festivalTag: 'Diwali Faral',
    description:
      'Flaky golden diamond bites cooked in pure ghee with subtle cardamom sweetness.',
    weightLabel: '250g Sealed',
    price: 220,
    deliveryMode: 'COURIER_READY',
    prepTimeLabel: '21-day Shelf Life',
    batchCode: 'MK-SK-215',
    fssaiBadge: 'FSSAI Sealed Pack',
    imageUrl: '/images/shankarpali.jpg',
    popular: true,
    available: true,
    stockPacks: 55,
  },
  {
    id: 6,
    slug: 'bhakarwadi',
    name: 'Pune Bhakarwadi',
    category: 'SNACKS',
    festivalTag: 'Tea-Time Classic',
    description:
      'Crunchy spiced pinwheels filled with coconut, tamarind-jaggery masala, and fennel.',
    weightLabel: '250g Sealed',
    price: 250,
    deliveryMode: 'COURIER_READY',
    prepTimeLabel: '25-day Shelf Life',
    batchCode: 'MK-BK-219',
    fssaiBadge: 'FSSAI Sealed Pack',
    imageUrl: '/images/bhakarwadi.jpg',
    popular: false,
    available: true,
    stockPacks: 50,
  },
  {
    id: 7,
    slug: 'diwali-faral-box',
    name: 'Diwali Faral Box',
    category: 'GIFT_BOXES',
    festivalTag: 'Festive Gift Box',
    description:
      'Signature sealed gift box pairing Chakli, Shankarpali, and Anarse for family gifting.',
    weightLabel: '750g Combo',
    price: 690,
    deliveryMode: 'COURIER_READY',
    prepTimeLabel: 'Gift-Ready Seal',
    batchCode: 'MK-DF-301',
    fssaiBadge: 'FSSAI Gift Certified',
    imageUrl: '/images/faral-box.jpg',
    popular: true,
    available: true,
    stockPacks: 30,
  },
  {
    id: 8,
    slug: 'maharashtra-gift-box',
    name: 'Maharashtra Gift Box',
    category: 'GIFT_BOXES',
    festivalTag: 'Office & Family Box',
    description:
      'Curated assortment of authentic Maharashtrian sweets and faral for offices and festivals.',
    weightLabel: '1 kg Premium',
    price: 890,
    deliveryMode: 'LOCAL_FRESH',
    prepTimeLabel: 'Bulk & Local Ready',
    batchCode: 'MK-MG-304',
    fssaiBadge: 'FSSAI Gift Certified',
    imageUrl: '/images/gift-box.jpg',
    popular: true,
    available: true,
    stockPacks: 25,
  },
];

const INITIAL_OFFERS: Offer[] = [
  {
    id: 1,
    code: 'THIRD10',
    title: '10% OFF on 3rd Order',
    subtitle: 'Automatic loyalty reward applied when you place your 3rd Maati Ka order.',
    badgeText: 'LOYALTY 10%',
    discountPercent: 10,
    minOrderAmount: 0,
    offerType: 'THIRD_ORDER_LOYALTY',
    active: true,
  },
  {
    id: 2,
    code: 'FARAL15',
    title: 'Festive Gift Box Saving',
    subtitle: 'Save 15% on curated Diwali Faral & Maharashtra Gift Boxes above Rs. 650.',
    badgeText: 'FESTIVE 15%',
    discountPercent: 15,
    minOrderAmount: 650,
    offerType: 'PROMO_CODE',
    active: true,
  },
  {
    id: 3,
    code: 'OFFICE12',
    title: 'Bulk Office Festival Orders',
    subtitle: 'Special 12% corporate & society festive pricing on orders of Rs. 1500+.',
    badgeText: 'BULK 12%',
    discountPercent: 12,
    minOrderAmount: 1500,
    offerType: 'BULK_OFFICE',
    active: true,
  },
];

export function getApiBaseUrl(): string {
  const override = localStorage.getItem(API_URL_KEY);
  if (override) {
    const clean = override.trim().replace(/\/$/, '');
    return /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
  }
  const envUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (envUrl) {
    const clean = envUrl.trim().replace(/\/$/, '');
    return /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
  }
  if (Capacitor.isNativePlatform()) {
    return 'http://10.0.2.2:8080';
  }
  return '';
}

export function setApiBaseUrlOverride(url: string): void {
  if (!url.trim()) {
    localStorage.removeItem(API_URL_KEY);
  } else {
    localStorage.setItem(API_URL_KEY, url.trim());
  }
}

export { buildDynamicUpiUri };

function normalizeDemoOrders(orders: Order[]): Order[] {
  return orders.map((o) =>
    o.upiUri && (o.upiUri.includes('maatika.indore') || !o.upiUri.includes('9238393961%40fam'))
      ? { ...o, upiUri: buildDynamicUpiUri(o.totalAmount, o.orderNumber) }
      : o
  );
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, val: T): void {
  localStorage.setItem(key, JSON.stringify(val));
}

function getDemoProducts(): Product[] {
  const saved = readJson<Product[] | null>(DEMO_PRODUCTS_KEY, null);
  if (!saved) {
    writeJson(DEMO_PRODUCTS_KEY, INITIAL_PRODUCTS);
    return INITIAL_PRODUCTS;
  }
  return saved;
}

function getDemoOffers(): Offer[] {
  const saved = readJson<Offer[] | null>(DEMO_OFFERS_KEY, null);
  if (!saved) {
    writeJson(DEMO_OFFERS_KEY, INITIAL_OFFERS);
    return INITIAL_OFFERS;
  }
  return saved;
}

function getDemoCartMap(): Record<number, number> {
  return readJson<Record<number, number>>(DEMO_CART_KEY, {});
}

function toDemoCartSummary(): CartSummary {
  const products = getDemoProducts();
  const map = getDemoCartMap();
  const items = Object.entries(map)
    .map(([pid, qty]) => {
      const product = products.find((p) => p.id === Number(pid));
      if (!product || qty <= 0) return null;
      return {
        id: product.id,
        product,
        quantity: qty,
        lineTotal: Number((product.price * qty).toFixed(2)),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = Number(items.reduce((s, i) => s + i.lineTotal, 0).toFixed(2));
  const totalUnits = items.reduce((s, i) => s + i.quantity, 0);
  return { items, subtotal, totalUnits };
}

export interface ApiModeResult<T> {
  data: T;
  liveBackend: boolean;
}

class BackendUnavailableError extends Error {
  constructor() {
    super('Backend service unreachable');
  }
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const base = getApiBaseUrl();
  const res = await fetch(`${base}${path}`, { ...init, headers });
  if (!res.ok) {
    let message = '';
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      try {
        const errBody = (await res.json()) as { error?: string; message?: string };
        message = errBody.error || errBody.message || '';
      } catch {
        // ignore invalid json
      }
    }
    if (res.status >= 500 && !message) {
      throw new BackendUnavailableError();
    }
    throw new Error(message || `Request failed (${res.status})`);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

function isNetworkFailure(err: unknown): boolean {
  return err instanceof TypeError || err instanceof BackendUnavailableError;
}

export const authStorage = {
  getUser(): User | null {
    return readJson<User | null>(USER_KEY, null);
  },
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },
  saveSession(token: string, user: User): void {
    localStorage.setItem(TOKEN_KEY, token);
    writeJson(USER_KEY, user);
  },
  clear(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

export const api = {
  async checkHealth(): Promise<boolean> {
    try {
      await requestJson('/api/health');
      return true;
    } catch {
      return false;
    }
  },

  async login(email: string, password: string): Promise<ApiModeResult<{ token: string; user: User }>> {
    try {
      const res = await requestJson<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      authStorage.saveSession(res.token, res.user);
      return { data: res, liveBackend: true };
    } catch (err) {
      if (!isNetworkFailure(err)) throw err;
      const lower = email.trim().toLowerCase();
      const orders = readJson<Order[]>(DEMO_ORDERS_KEY, []);
      const isAdmin = lower === 'admin@maatika.in';
      if (isAdmin && password !== 'MaatiAdmin@2026') {
        throw new Error('Invalid email or password');
      }
      if (!isAdmin && lower === 'guest@maatika.in' && password !== 'MaatiUser@2026') {
        throw new Error('Invalid email or password');
      }
      const user: User = isAdmin
        ? {
            id: 1,
            fullName: 'Atharv Khare (Founder)',
            email: 'admin@maatika.in',
            phone: '9238393961',
            role: 'ADMIN',
            defaultAddress: 'Maati Ka Kitchen, Vijay Nagar, Indore',
            completedOrderCount: orders.length,
          }
        : {
            id: 2,
            fullName: lower === 'guest@maatika.in' ? 'Aarav Joshi' : email.split('@')[0] || 'Guest Buyer',
            email: lower,
            phone: '9826012345',
            role: 'CUSTOMER',
            defaultAddress: '12 Vijay Nagar, Scheme 54, Indore',
            completedOrderCount: orders.filter((o) => o.orderStatus !== 'CANCELLED').length,
          };
      const token = 'offline-preview-token';
      authStorage.saveSession(token, user);
      return { data: { token, user }, liveBackend: false };
    }
  },

  async register(payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    defaultAddress: string;
  }): Promise<ApiModeResult<{ token: string; user: User }>> {
    try {
      const res = await requestJson<{ token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      authStorage.saveSession(res.token, res.user);
      return { data: res, liveBackend: true };
    } catch (err) {
      if (!isNetworkFailure(err)) throw err;
      const user: User = {
        id: Date.now(),
        fullName: payload.fullName.trim(),
        email: payload.email.trim().toLowerCase(),
        phone: payload.phone.trim(),
        role: 'CUSTOMER',
        defaultAddress: payload.defaultAddress.trim() || 'Vijay Nagar, Indore',
        completedOrderCount: 0,
      };
      const token = 'offline-preview-token';
      authStorage.saveSession(token, user);
      return { data: { token, user }, liveBackend: false };
    }
  },

  async getCatalog(): Promise<ApiModeResult<{ products: Product[]; offers: Offer[] }>> {
    try {
      const [products, offers] = await Promise.all([
        requestJson<Product[]>('/api/products'),
        requestJson<Offer[]>('/api/offers'),
      ]);
      writeJson(DEMO_PRODUCTS_KEY, products);
      writeJson(DEMO_OFFERS_KEY, offers);
      return { data: { products, offers }, liveBackend: true };
    } catch (err) {
      if (!isNetworkFailure(err)) throw err;
      return {
        data: {
          products: getDemoProducts().filter((p) => p.available),
          offers: getDemoOffers().filter((o) => o.active),
        },
        liveBackend: false,
      };
    }
  },

  async getCart(hasToken: boolean): Promise<ApiModeResult<CartSummary>> {
    if (!hasToken || authStorage.getToken() === 'offline-preview-token') {
      return { data: toDemoCartSummary(), liveBackend: false };
    }
    try {
      const cart = await requestJson<CartSummary>('/api/cart');
      return { data: cart, liveBackend: true };
    } catch (err) {
      if (!isNetworkFailure(err)) throw err;
      return { data: toDemoCartSummary(), liveBackend: false };
    }
  },

  async updateCart(productId: number, deltaOrExact: { mode: 'add' | 'set'; qty: number }): Promise<CartSummary> {
    const token = authStorage.getToken();
    if (token && token !== 'offline-preview-token') {
      try {
        if (deltaOrExact.mode === 'add') {
          return await requestJson<CartSummary>('/api/cart', {
            method: 'POST',
            body: JSON.stringify({ productId, quantity: deltaOrExact.qty }),
          });
        }
        return await requestJson<CartSummary>(`/api/cart/${productId}`, {
          method: 'PUT',
          body: JSON.stringify({ quantity: deltaOrExact.qty }),
        });
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }

    const map = getDemoCartMap();
    const nextQty =
      deltaOrExact.mode === 'add' ? (map[productId] || 0) + deltaOrExact.qty : deltaOrExact.qty;
    if (nextQty <= 0) {
      delete map[productId];
    } else {
      map[productId] = nextQty;
    }
    writeJson(DEMO_CART_KEY, map);
    return toDemoCartSummary();
  },

  async getSavedIds(): Promise<number[]> {
    const token = authStorage.getToken();
    if (token && token !== 'offline-preview-token') {
      try {
        const products = await requestJson<Product[]>('/api/saved');
        return products.map((p) => p.id);
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }
    return readJson<number[]>(DEMO_SAVED_KEY, []);
  },

  async toggleSaved(productId: number): Promise<number[]> {
    const token = authStorage.getToken();
    if (token && token !== 'offline-preview-token') {
      try {
        await requestJson(`/api/saved/${productId}`, { method: 'POST' });
        return await api.getSavedIds();
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }
    const existing = readJson<number[]>(DEMO_SAVED_KEY, []);
    const next = existing.includes(productId)
      ? existing.filter((id) => id !== productId)
      : [productId, ...existing];
    writeJson(DEMO_SAVED_KEY, next);
    return next;
  },

  async getOrders(): Promise<Order[]> {
    const token = authStorage.getToken();
    if (token && token !== 'offline-preview-token') {
      try {
        return await requestJson<Order[]>('/api/orders');
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }
    return normalizeDemoOrders(readJson<Order[]>(DEMO_ORDERS_KEY, []));
  },

  async placeOrder(payload: {
    customerName: string;
    customerPhone: string;
    deliveryAddress: string;
    orderType: OrderType;
    paymentMethod: PaymentMethod;
    promoCode?: string;
    notes?: string;
    cartItems: { productId: number; quantity: number }[];
  }): Promise<ApiModeResult<Order>> {
    const token = authStorage.getToken();
    if (token && token !== 'offline-preview-token') {
      try {
        const order = await requestJson<Order>('/api/orders', {
          method: 'POST',
          body: JSON.stringify({
            customerName: payload.customerName,
            customerPhone: payload.customerPhone,
            deliveryAddress: payload.deliveryAddress,
            orderType: payload.orderType,
            paymentMethod: payload.paymentMethod,
            promoCode: payload.promoCode || null,
            notes: payload.notes || null,
            items: payload.cartItems,
          }),
        });
        return { data: order, liveBackend: true };
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }

    // Offline preview parity with OrderService.java rules
    const products = getDemoProducts();
    const offers = getDemoOffers();
    const existingOrders = readJson<Order[]>(DEMO_ORDERS_KEY, []);
    const priorActive = existingOrders.filter((o) => o.orderStatus !== 'CANCELLED').length;

    const orderItems = payload.cartItems.map((ci, idx) => {
      const product = products.find((p) => p.id === ci.productId);
      if (!product) throw new Error('Product not found');
      const lineTotal = Number((product.price * ci.quantity).toFixed(2));
      return {
        id: idx + 1,
        productId: product.id,
        productName: product.name,
        weightLabel: product.weightLabel,
        batchCode: product.batchCode,
        unitPrice: product.price,
        quantity: ci.quantity,
        lineTotal,
      };
    });

    const subtotal = Number(orderItems.reduce((s, i) => s + i.lineTotal, 0).toFixed(2));
    let discountAmount = 0;
    let discountLabel: string | null = null;

    if ((priorActive + 1) % 3 === 0) {
      discountAmount = Number((subtotal * 0.1).toFixed(2));
      discountLabel = '3rd Order Loyalty (10% OFF)';
    }

    if (payload.promoCode?.trim()) {
      const code = payload.promoCode.trim().toUpperCase();
      const offer = offers.find((o) => o.code.toUpperCase() === code && o.active);
      if (!offer) throw new Error('Promo code invalid or inactive');
      if (subtotal < offer.minOrderAmount) {
        throw new Error(`Minimum order Rs. ${offer.minOrderAmount} required for ${offer.code}`);
      }
      if (offer.offerType === 'THIRD_ORDER_LOYALTY' && (priorActive + 1) % 3 !== 0) {
        throw new Error('THIRD10 applies automatically on every 3rd order');
      }
      const promoDisc = Number(((subtotal * offer.discountPercent) / 100).toFixed(2));
      if (promoDisc > discountAmount) {
        discountAmount = promoDisc;
        discountLabel = `${offer.code} (${offer.discountPercent}% OFF)`;
      }
    } else if (payload.orderType === 'BULK_OFFICE' && subtotal >= 1500) {
      const bulkDisc = Number((subtotal * 0.12).toFixed(2));
      if (bulkDisc > discountAmount) {
        discountAmount = bulkDisc;
        discountLabel = 'Bulk Office Order (12% OFF)';
      }
    }

    const discounted = Math.max(0, subtotal - discountAmount);
    const deliveryFee = discounted >= 499 ? 0 : 30;
    const totalAmount = Number((discounted + deliveryFee).toFixed(2));
    const now = new Date();
    const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}`;
    const orderNumber = `MK-${ymd}-${Math.floor(1000 + Math.random() * 9000)}`;

    const order: Order = {
      id: Date.now(),
      orderNumber,
      userId: authStorage.getUser()?.id || 2,
      customerName: payload.customerName.trim(),
      customerPhone: payload.customerPhone.trim(),
      deliveryAddress: payload.deliveryAddress.trim(),
      orderType: payload.orderType,
      subtotal,
      discountAmount,
      discountLabel,
      deliveryFee,
      totalAmount,
      paymentMethod: payload.paymentMethod,
      paymentStatus: payload.paymentMethod === 'COD' ? 'COD_PENDING' : 'PENDING_UPI',
      upiUri: buildDynamicUpiUri(totalAmount, orderNumber),
      upiReference: null,
      orderStatus: 'PLACED',
      notes: payload.notes || null,
      createdAt: now.toISOString(),
      items: orderItems,
    };

    writeJson(DEMO_ORDERS_KEY, [order, ...existingOrders]);
    writeJson(DEMO_CART_KEY, {});
    return { data: order, liveBackend: false };
  },

  async confirmUpi(orderId: number, upiReference: string): Promise<Order> {
    const token = authStorage.getToken();
    if (token && token !== 'offline-preview-token') {
      try {
        return await requestJson<Order>(`/api/orders/${orderId}/upi-confirm`, {
          method: 'POST',
          body: JSON.stringify({ upiReference }),
        });
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }
    const existing = readJson<Order[]>(DEMO_ORDERS_KEY, []);
    const updated = existing.map((o) =>
      o.id === orderId
        ? { ...o, upiReference: upiReference.trim(), paymentStatus: 'PAID_VERIFIED' as const }
        : o
    );
    writeJson(DEMO_ORDERS_KEY, updated);
    const match = updated.find((o) => o.id === orderId);
    if (!match) throw new Error('Order not found');
    return match;
  },

  // Admin Operations
  async adminGetProducts(): Promise<Product[]> {
    const token = authStorage.getToken();
    if (token && token !== 'offline-preview-token') {
      try {
        return await requestJson<Product[]>('/api/admin/products');
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }
    return getDemoProducts();
  },

  async adminSaveProduct(product: Omit<Product, 'id'>, existingId?: number): Promise<Product> {
    const token = authStorage.getToken();
    if (token && token !== 'offline-preview-token') {
      try {
        if (existingId) {
          return await requestJson<Product>(`/api/admin/products/${existingId}`, {
            method: 'PUT',
            body: JSON.stringify(product),
          });
        }
        return await requestJson<Product>('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(product),
        });
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }
    const list = getDemoProducts();
    if (existingId) {
      const updated = list.map((p) => (p.id === existingId ? { ...product, id: existingId } : p));
      writeJson(DEMO_PRODUCTS_KEY, updated);
      return { ...product, id: existingId };
    }
    const created: Product = { ...product, id: Date.now() };
    writeJson(DEMO_PRODUCTS_KEY, [created, ...list]);
    return created;
  },

  async adminDeleteProduct(id: number): Promise<void> {
    const token = authStorage.getToken();
    if (token && token !== 'offline-preview-token') {
      try {
        await requestJson<void>(`/api/admin/products/${id}`, { method: 'DELETE' });
        return;
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }
    const list = getDemoProducts().filter((p) => p.id !== id);
    writeJson(DEMO_PRODUCTS_KEY, list);
  },

  async adminGetOffers(): Promise<Offer[]> {
    const token = authStorage.getToken();
    if (token && token !== 'offline-preview-token') {
      try {
        return await requestJson<Offer[]>('/api/admin/offers');
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }
    return getDemoOffers();
  },

  async adminToggleOffer(offer: Offer): Promise<Offer> {
    const payload = { ...offer, active: !offer.active };
    const token = authStorage.getToken();
    if (token && token !== 'offline-preview-token') {
      try {
        return await requestJson<Offer>(`/api/admin/offers/${offer.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }
    const list = getDemoOffers().map((o) => (o.id === offer.id ? payload : o));
    writeJson(DEMO_OFFERS_KEY, list);
    return payload;
  },

  async adminGetOrders(): Promise<Order[]> {
    const token = authStorage.getToken();
    if (token && token !== 'offline-preview-token') {
      try {
        return await requestJson<Order[]>('/api/admin/orders');
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }
    return normalizeDemoOrders(readJson<Order[]>(DEMO_ORDERS_KEY, []));
  },

  async adminUpdateOrderStatus(
    orderId: number,
    orderStatus: OrderStatus,
    paymentStatus?: PaymentStatus
  ): Promise<Order> {
    const token = authStorage.getToken();
    if (token && token !== 'offline-preview-token') {
      try {
        return await requestJson<Order>(`/api/admin/orders/${orderId}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ orderStatus, paymentStatus }),
        });
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }
    const orders = readJson<Order[]>(DEMO_ORDERS_KEY, []);
    const updated = orders.map((o) =>
      o.id === orderId
        ? { ...o, orderStatus, paymentStatus: paymentStatus ?? o.paymentStatus }
        : o
    );
    writeJson(DEMO_ORDERS_KEY, updated);
    const match = updated.find((o) => o.id === orderId);
    if (!match) throw new Error('Order not found');
    return match;
  },
};
