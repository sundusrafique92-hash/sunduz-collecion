import { SAMPLE_PRODUCTS } from '../data/catalog';
import { CartItem, ContactMessage, DemoOrder, Product } from '../types';

export const STORAGE_KEYS = {
  CART: 'sunduz_pk_cart_v2',
  ORDERS: 'sunduz_pk_orders_v2',
  PRODUCTS: 'sunduz_pk_products_v3',
  MESSAGES: 'sunduz_pk_messages_v1',
  WISHLIST: 'sunduz_pk_wishlist_v1',
  NEWSLETTER: 'sunduz_pk_newsletter_v1',
  RINGS_SEEDED: 'sunduz_pk_rings_seeded_v1',
  LOCKETS_SEEDED: 'sunduz_pk_lockets_seeded_v1',
  BANGLES_SEEDED: 'sunduz_pk_bangles_seeded_v1',
  BRACELETS_SEEDED: 'sunduz_pk_bracelets_seeded_v1',
  SETS_SEEDED: 'sunduz_pk_sets_seeded_v1',
  RINGS_PRICE_500: 'sunduz_pk_rings_price_500_v1',
  BRACELET_LOCKET_PRICES: 'sunduz_pk_bracelet_locket_prices_v1',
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
    try {
      localStorage.setItem(STORAGE_KEYS.RINGS_SEEDED, '1');
      localStorage.setItem(STORAGE_KEYS.LOCKETS_SEEDED, '1');
      localStorage.setItem(STORAGE_KEYS.BANGLES_SEEDED, '1');
      localStorage.setItem(STORAGE_KEYS.BRACELETS_SEEDED, '1');
      localStorage.setItem(STORAGE_KEYS.SETS_SEEDED, '1');
      localStorage.setItem(STORAGE_KEYS.RINGS_PRICE_500, '1');
      localStorage.setItem(STORAGE_KEYS.BRACELET_LOCKET_PRICES, '1');
    } catch {
      // Ignore storage flag errors
    }
    return SAMPLE_PRODUCTS.map((item) => ({ ...item }));
  }
  const parsed = safeParseJson<unknown>(raw);
  if (!Array.isArray(parsed)) return [];
  let valid = parsed.filter(
    (entry): entry is Product =>
      Boolean(entry) &&
      typeof entry === 'object' &&
      typeof (entry as Product).id === 'string' &&
      typeof (entry as Product).name === 'string' &&
      typeof (entry as Product).pricePkr === 'number' &&
      Number.isFinite((entry as Product).pricePkr),
  );

  let changed = false;

  // Preserve every user-edited or custom product; only append newly introduced
  // sample Watches when an existing catalog already holds sample items and no Watches.
  if (
    valid.length > 0 &&
    valid.some((p) => p.isSample) &&
    !valid.some((p) => p.category === 'Watches')
  ) {
    const newSampleWatches = SAMPLE_PRODUCTS.filter((p) => p.category === 'Watches').map((p) => ({
      ...p,
    }));
    valid = [...valid, ...newSampleWatches];
    changed = true;
  }

  // One-time merge of the curated Rings gallery (sc-ring-*) into existing catalogs
  // so every user immediately sees the newly uploaded rings without losing prior edits.
  if (localStorage.getItem(STORAGE_KEYS.RINGS_SEEDED) !== '1') {
    const existingIds = new Set(valid.map((p) => p.id));
    const missingRings = SAMPLE_PRODUCTS.filter(
      (p) => p.id.startsWith('sc-ring-') && !existingIds.has(p.id),
    ).map((p) => ({ ...p }));
    if (missingRings.length > 0) {
      valid = [...valid, ...missingRings];
      changed = true;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.RINGS_SEEDED, '1');
    } catch {
      // Ignore storage flag errors
    }
  }

  // One-time merge of the curated Halo Locket Sets (sc-locket-*) into existing catalogs.
  if (localStorage.getItem(STORAGE_KEYS.LOCKETS_SEEDED) !== '1') {
    const existingIds = new Set(valid.map((p) => p.id));
    const missingLockets = SAMPLE_PRODUCTS.filter(
      (p) => p.id.startsWith('sc-locket-') && !existingIds.has(p.id),
    ).map((p) => ({ ...p }));
    if (missingLockets.length > 0) {
      valid = [...valid, ...missingLockets];
      changed = true;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.LOCKETS_SEEDED, '1');
    } catch {
      // Ignore storage flag errors
    }
  }

  // One-time merge of the curated Crystal Bangle Sets (sc-bangle-*) into existing catalogs.
  if (localStorage.getItem(STORAGE_KEYS.BANGLES_SEEDED) !== '1') {
    const existingIds = new Set(valid.map((p) => p.id));
    const missingBangles = SAMPLE_PRODUCTS.filter(
      (p) => p.id.startsWith('sc-bangle-') && !existingIds.has(p.id),
    ).map((p) => ({ ...p }));
    if (missingBangles.length > 0) {
      valid = [...valid, ...missingBangles];
      changed = true;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.BANGLES_SEEDED, '1');
    } catch {
      // Ignore storage flag errors
    }
  }

  // One-time merge of the curated Bracelets (sc-bracelet-*) into existing catalogs.
  if (localStorage.getItem(STORAGE_KEYS.BRACELETS_SEEDED) !== '1') {
    const existingIds = new Set(valid.map((p) => p.id));
    const missingBracelets = SAMPLE_PRODUCTS.filter(
      (p) => p.id.startsWith('sc-bracelet-') && !existingIds.has(p.id),
    ).map((p) => ({ ...p }));
    if (missingBracelets.length > 0) {
      valid = [...valid, ...missingBracelets];
      changed = true;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.BRACELETS_SEEDED, '1');
    } catch {
      // Ignore storage flag errors
    }
  }

  // One-time merge of the curated Floral Pendant Sets (sc-set-*) into existing catalogs.
  if (localStorage.getItem(STORAGE_KEYS.SETS_SEEDED) !== '1') {
    const existingIds = new Set(valid.map((p) => p.id));
    const missingSets = SAMPLE_PRODUCTS.filter(
      (p) => p.id.startsWith('sc-set-') && !existingIds.has(p.id),
    ).map((p) => ({ ...p }));
    if (missingSets.length > 0) {
      valid = [...valid, ...missingSets];
      changed = true;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.SETS_SEEDED, '1');
    } catch {
      // Ignore storage flag errors
    }
  }

  // One-time price update: set newly added rings (sc-ring-*) from 0 to Rs. 500.
  if (localStorage.getItem(STORAGE_KEYS.RINGS_PRICE_500) !== '1') {
    valid = valid.map((p) => {
      if (p.id.startsWith('sc-ring-') && p.pricePkr === 0) {
        changed = true;
        return { ...p, pricePkr: 500 };
      }
      return p;
    });
    try {
      localStorage.setItem(STORAGE_KEYS.RINGS_PRICE_500, '1');
    } catch {
      // Ignore storage flag errors
    }
  }

  // One-time price update: set newly added bracelets (sc-bracelet-*) to Rs. 800
  // and newly added locket / pendant sets (sc-locket-*, sc-set-*) to Rs. 1,200.
  if (localStorage.getItem(STORAGE_KEYS.BRACELET_LOCKET_PRICES) !== '1') {
    valid = valid.map((p) => {
      if (p.id.startsWith('sc-bracelet-') && p.pricePkr === 0) {
        changed = true;
        return { ...p, pricePkr: 800 };
      }
      if ((p.id.startsWith('sc-locket-') || p.id.startsWith('sc-set-')) && p.pricePkr === 0) {
        changed = true;
        return { ...p, pricePkr: 1200 };
      }
      return p;
    });
    try {
      localStorage.setItem(STORAGE_KEYS.BRACELET_LOCKET_PRICES, '1');
    } catch {
      // Ignore storage flag errors
    }
  }

  if (changed) {
    saveProducts(valid);
  }

  // Enrich legacy sample records with rating/best-seller/subCategory metadata when absent
  const sampleById = new Map(SAMPLE_PRODUCTS.map((s) => [s.id, s]));
  return valid.map((item) => {
    const ref = sampleById.get(item.id);
    if (!ref) return item;
    return {
      ...item,
      rating: item.rating ?? ref.rating,
      reviewCount: item.reviewCount ?? ref.reviewCount,
      isBestSeller: item.isBestSeller ?? ref.isBestSeller,
      subCategory: item.subCategory ?? ref.subCategory,
    };
  });
}

export function loadWishlist(): string[] {
  const parsed = safeParseJson<unknown>(localStorage.getItem(STORAGE_KEYS.WISHLIST));
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((id): id is string => typeof id === 'string');
}

export function saveWishlist(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors on wishlist preference
  }
}

export function loadNewsletterEmails(): string[] {
  const parsed = safeParseJson<unknown>(localStorage.getItem(STORAGE_KEYS.NEWSLETTER));
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((email): email is string => typeof email === 'string');
}

export function saveNewsletterEmail(email: string): { duplicate: boolean } {
  const normalized = email.trim().toLowerCase();
  const existing = loadNewsletterEmails();
  if (existing.includes(normalized)) {
    return { duplicate: true };
  }
  try {
    localStorage.setItem(STORAGE_KEYS.NEWSLETTER, JSON.stringify([...existing, normalized]));
  } catch {
    // Ignore storage quota errors on newsletter preference
  }
  return { duplicate: false };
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

export function loadMessages(): ContactMessage[] {
  const parsed = safeParseJson<unknown>(localStorage.getItem(STORAGE_KEYS.MESSAGES));
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (entry): entry is ContactMessage =>
      Boolean(entry) &&
      typeof entry === 'object' &&
      typeof (entry as ContactMessage).id === 'string' &&
      typeof (entry as ContactMessage).fullName === 'string' &&
      typeof (entry as ContactMessage).message === 'string',
  );
}

export function saveMessages(messages: ContactMessage[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(messages));
  } catch {
    // Ignore quota errors on messages state
  }
}

export function clearStoreData(): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify([]));
    localStorage.removeItem(STORAGE_KEYS.ORDERS);
    localStorage.removeItem(STORAGE_KEYS.CART);
    localStorage.removeItem(STORAGE_KEYS.MESSAGES);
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

export function generateMessageId(existingIds: string[] = []): string {
  const taken = new Set(existingIds);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let candidate = '';
  do {
    const seq = 2001 + existingIds.length + Math.floor(Math.random() * 790);
    const code = chars[Math.floor(Math.random() * chars.length)];
    candidate = `SC-MSG-${seq}${code}`;
  } while (taken.has(candidate));
  return candidate;
}

export function generateSku(category: string, existingCount: number): string {
  const prefix = category.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'PRD';
  return `SC-${prefix}-${String(101 + existingCount).padStart(3, '0')}`;
}
