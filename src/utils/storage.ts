import { SAMPLE_PRODUCTS } from '../data/catalog';
import { CartItem, DemoOrder, Product } from '../types';

export const STORAGE_KEYS = {
  CART: 'sunduz_pk_cart_v2',
  ORDERS: 'sunduz_pk_orders_v2',
  PRODUCTS: 'sunduz_pk_products_v3',
} as const;

function safeParseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function loadProducts(): Product[] {
  const raw = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
  if (raw === null) {
    return SAMPLE_PRODUCTS.map((item) => ({ ...item }));
  }
  const parsed = safeParseJson<unknown>(raw);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (entry): entry is Product =>
      Boolean(entry) &&
      typeof entry === 'object' &&
      typeof (entry as Product).id === 'string' &&
      typeof (entry as Product).name === 'string' &&
      typeof (entry as Product).pricePkr === 'number' &&
      Number.isFinite((entry as Product).pricePkr),
  );
}

export function saveProducts(products: Product[]): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'Browser storage limit reached. Try uploading a smaller product image or removing unused products.',
    };
  }
}

export function loadCart(): CartItem[] {
  const parsed = safeParseJson<unknown>(localStorage.getItem(STORAGE_KEYS.CART));
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (item): item is CartItem =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as CartItem).productId === 'string' &&
      typeof (item as CartItem).quantity === 'number' &&
      (item as CartItem).quantity > 0,
  );
}

export function saveCart(cart: CartItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
  } catch {
    // Ignore quota errors on cart state
  }
}

export function loadOrders(): DemoOrder[] {
  const parsed = safeParseJson<unknown>(localStorage.getItem(STORAGE_KEYS.ORDERS));
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (entry): entry is DemoOrder =>
      Boolean(entry) &&
      typeof entry === 'object' &&
      typeof (entry as DemoOrder).id === 'string' &&
      Array.isArray((entry as DemoOrder).items) &&
      typeof (entry as DemoOrder).totalPkr === 'number',
  );
}

export function saveOrders(orders: DemoOrder[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  } catch {
    // Ignore quota errors on orders state
  }
}

export function clearStoreData(): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify([]));
    localStorage.removeItem(STORAGE_KEYS.ORDERS);
    localStorage.removeItem(STORAGE_KEYS.CART);
  } catch {
    // Ignore storage removal errors
  }
}

export function resetToSampleProducts(): Product[] {
  const cloned = SAMPLE_PRODUCTS.map((item) => ({ ...item }));
  saveProducts(cloned);
  return cloned;
}

export function formatPkr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Rs. ${safe.toLocaleString('en-US')}`;
}

export function generateOrderId(existingIds: string[] = []): string {
  const taken = new Set(existingIds);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let candidate = '';
  do {
    const seq = 1001 + existingIds.length + Math.floor(Math.random() * 890);
    const code =
      chars[Math.floor(Math.random() * chars.length)] +
      chars[Math.floor(Math.random() * chars.length)];
    candidate = `SC-PK-${seq}-${code}`;
  } while (taken.has(candidate));
  return candidate;
}

export function generateSku(category: string, existingCount: number): string {
  const prefix = category.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'PRD';
  return `SC-${prefix}-${String(101 + existingCount).padStart(3, '0')}`;
}
