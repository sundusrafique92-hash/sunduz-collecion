import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageCircle, Sparkles } from 'lucide-react';
import {
  FLAT_SHIPPING_RATE_PKR,
  FREE_SHIPPING_THRESHOLD_PKR,
  WHATSAPP_DISPLAY,
  buildWhatsAppUrl,
} from './data/catalog';
import {
  AdminAuthStatus,
  AdminUser,
  AppView,
  CartItem,
  ContactInquiryTopic,
  ContactMessage,
  ContactMessageStatus,
  CustomerDetails,
  DemoOrder,
  OrderItemSnapshot,
  OrderSource,
  OrderStatus,
  Product,
  ProductCategory,
} from './types';
import {
  clearStoreData,
  formatPkr,
  generateMessageId,
  generateOrderId,
  generateSku,
  loadCart,
  loadMessages,
  loadOrders,
  loadProducts,
  loadWishlist,
  resetToSampleProducts,
  saveCart,
  saveMessages,
  saveOrders,
  saveProducts,
  saveWishlist,
} from './utils/storage';
import { AdminDashboard, ProductFormPayload } from './components/AdminDashboard';
import { AdminLoginPage } from './components/AdminLoginPage';
import { AssistantDrawer } from './components/AssistantDrawer';
import { CartDrawer } from './components/CartDrawer';
import { CategoryPage } from './components/CategoryPage';
import { CheckoutModal } from './components/CheckoutModal';
import { ContactPage } from './components/ContactPage';
import { Header } from './components/Header';
import { ProductQuickView } from './components/ProductQuickView';
import { StorefrontFooter } from './components/StorefrontFooter';
import { StorefrontHome } from './components/StorefrontHome';

const CATEGORY_TO_SLUG: Record<ProductCategory, string> = {
  'Gift Boxes': 'gift-boxes',
  Jewelry: 'jewelry',
  Bags: 'bags',
  Watches: 'watches',
  'Fashion Accessories': 'accessories',
};

const SLUG_TO_CATEGORY: Record<string, ProductCategory> = {
  'gift-boxes': 'Gift Boxes',
  jewelry: 'Jewelry',
  bags: 'Bags',
  watches: 'Watches',
  accessories: 'Fashion Accessories',
};

function parseRouteFromPath(pathname: string): {
  view: AppView;
  category: ProductCategory | null;
} {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/admin/login') return { view: 'admin-login', category: null };
  if (clean === '/admin' || clean.startsWith('/admin/')) {
    return { view: 'admin', category: null };
  }
  if (clean === '/contact') return { view: 'contact', category: null };
  if (clean === '/shop') return { view: 'shop', category: null };
  if (clean === '/wishlist') return { view: 'wishlist', category: null };
  if (clean.startsWith('/collections/')) {
    const slug = clean.slice('/collections/'.length).toLowerCase();
    const matched = SLUG_TO_CATEGORY[slug];
    if (matched) return { view: 'category', category: matched };
  }
  return { view: 'storefront', category: null };
}

export default function App() {
  const initialRoute = useMemo(() => parseRouteFromPath(window.location.pathname), []);
  const [activeView, setActiveView] = useState<AppView>(initialRoute.view);
  const [activeCategory, setActiveCategory] = useState<ProductCategory | null>(
    initialRoute.category,
  );
  const [adminInitialTab] = useState<'products' | 'orders' | 'messages'>('products');
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [adminAuthStatus, setAdminAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [adminStatusLoading, setAdminStatusLoading] = useState(false);
  const [adminSessionNotice, setAdminSessionNotice] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');

  const [products, setProducts] = useState<Product[]>(() => loadProducts());
  const [cart, setCart] = useState<CartItem[]>(() => loadCart());
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => loadWishlist());
  const [orders, setOrders] = useState<DemoOrder[]>(() => loadOrders());
  const [messages, setMessages] = useState<ContactMessage[]>(() => loadMessages());

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutMode, setCheckoutMode] = useState<'cart' | 'direct'>('cart');
  const [bookingSource, setBookingSource] = useState<OrderSource>('Cart Checkout');
  const [bookingProduct, setBookingProduct] = useState<Product | null>(null);
  const [bookingQuantity, setBookingQuantity] = useState(1);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantPrompt, setAssistantPrompt] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  useEffect(() => {
    saveWishlist(wishlistIds);
  }, [wishlistIds]);

  useEffect(() => {
    saveOrders(orders);
  }, [orders]);

  useEffect(() => {
    saveMessages(messages);
  }, [messages]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (message: string) => setToast(message);

  const cartCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart],
  );

  const wishlistCount = useMemo(
    () => wishlistIds.filter((id) => products.some((p) => p.id === id)).length,
    [wishlistIds, products],
  );

  const navigateToPath = useCallback((path: string, replace = false) => {
    if (window.location.pathname !== path) {
      if (replace) {
        window.history.replaceState({}, '', path);
      } else {
        window.history.pushState({}, '', path);
      }
    }
    const parsed = parseRouteFromPath(path);
    setActiveView(parsed.view);
    setActiveCategory(parsed.category);
  }, []);

  // Sync view with browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseRouteFromPath(window.location.pathname);
      setActiveView(parsed.view);
      setActiveCategory(parsed.category);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Guard /admin routes: fetch server status, verify in-memory Bearer token,
  // and redirect unauthorized visitors immediately to /admin/login.
  const isAdminArea = activeView === 'admin' || activeView === 'admin-login';
  useEffect(() => {
    if (!isAdminArea) return;
    let cancelled = false;

    const verifyRoute = async () => {
      setAdminStatusLoading(true);
      try {
        const statusRes = await fetch('/api/admin/status', { cache: 'no-store' });
        const statusCt = statusRes.headers.get('content-type') || '';
        const statusData = statusCt.includes('application/json')
          ? ((await statusRes.json().catch(() => null)) as AdminAuthStatus | null)
          : null;
        if (!cancelled && statusData) {
          setAdminAuthStatus(statusData);
        }

        if (!adminToken) {
          if (!cancelled) {
            setAdminUser(null);
            if (window.location.pathname !== '/admin/login') {
              window.history.replaceState({}, '', '/admin/login');
            }
            setActiveView('admin-login');
          }
          return;
        }

        const meRes = await fetch('/api/admin/me', {
          headers: { Authorization: `Bearer ${adminToken}` },
          cache: 'no-store',
        });
        if (!meRes.ok) {
          if (!cancelled) {
            setAdminToken(null);
            setAdminUser(null);
            setAdminSessionNotice('Your session expired. Please sign in again.');
            window.history.replaceState({}, '', '/admin/login');
            setActiveView('admin-login');
          }
          return;
        }

        const meData = (await meRes.json().catch(() => ({}))) as { admin?: AdminUser };
        if (!cancelled && meData.admin) {
          setAdminUser(meData.admin);
          setAdminSessionNotice(null);
          if (window.location.pathname === '/admin/login' || window.location.pathname === '/admin') {
            window.history.replaceState({}, '', '/admin/dashboard');
          }
          setActiveView('admin');
        }
      } catch {
        if (!cancelled && !adminToken) {
          setAdminUser(null);
          if (window.location.pathname !== '/admin/login') {
            window.history.replaceState({}, '', '/admin/login');
          }
          setActiveView('admin-login');
        }
      } finally {
        if (!cancelled) setAdminStatusLoading(false);
      }
    };

    void verifyRoute();
    return () => {
      cancelled = true;
    };
  }, [isAdminArea, adminToken]);

  const verifyAdminAction = async (): Promise<boolean> => {
    if (!adminToken) {
      setAdminUser(null);
      setAdminSessionNotice('Please sign in to perform administrator actions.');
      navigateToPath('/admin/login', true);
      return false;
    }
    try {
      const res = await fetch('/api/admin/verify-action', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) {
        setAdminToken(null);
        setAdminUser(null);
        setAdminSessionNotice('Your session expired or was revoked. Please sign in again.');
        navigateToPath('/admin/login', true);
        return false;
      }
      return true;
    } catch {
      showToast('Unable to verify administrator session. Please retry.');
      return false;
    }
  };

  const handleAdminAuthenticated = (token: string, admin: AdminUser) => {
    setAdminToken(token);
    setAdminUser(admin);
    setAdminSessionNotice(null);
    navigateToPath('/admin/dashboard', true);
    showToast(`Signed in as ${admin.email}`);
  };

  const handleAdminLogout = async () => {
    const token = adminToken;
    setAdminToken(null);
    setAdminUser(null);
    setAdminSessionNotice('You have been securely signed out.');
    navigateToPath('/admin/login', true);
    if (token) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Token already cleared from React memory
      }
    }
  };

  const handleScrollToSection = useCallback((sectionId: string) => {
    window.setTimeout(() => {
      const el = document.getElementById(sectionId);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }, []);

  const handleNavigateStorefront = (sectionId?: string) => {
    navigateToPath('/');
    if (sectionId) {
      handleScrollToSection(sectionId);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenShop = () => {
    navigateToPath('/shop');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategoryPage = (category: ProductCategory) => {
    setSearchQuery('');
    navigateToPath(`/collections/${CATEGORY_TO_SLUG[category]}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenWishlist = () => {
    setSearchQuery('');
    navigateToPath('/wishlist');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openContact = () => {
    navigateToPath('/contact');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleWishlist = (product: Product) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(product.id);
      if (exists) {
        showToast(`Removed ${product.name} from wishlist`);
        return prev.filter((id) => id !== product.id);
      }
      showToast(`Saved ${product.name} to wishlist`);
      return [...prev, product.id];
    });
  };

  const handleAddToCart = (product: Product, quantity = 1) => {
    if (product.stockQuantity <= 0) {
      showToast(`${product.name} is currently out of stock`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        const nextQty = Math.min(product.stockQuantity, existing.quantity + quantity);
        return prev.map((item) =>
          item.productId === product.id ? { ...item, quantity: nextQty } : item,
        );
      }
      return [
        ...prev,
        { productId: product.id, quantity: Math.min(product.stockQuantity, quantity) },
      ];
    });
    showToast(`Added ${product.name} to cart`);
  };

  const handleUpdateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      handleRemoveCartItem(productId);
      return;
    }
    const prod = products.find((p) => p.id === productId);
    const maxAllowed = prod ? Math.max(1, prod.stockQuantity) : 20;
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, quantity: Math.min(maxAllowed, quantity) } : item,
      ),
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const openDirectBooking = (
    product: Product | undefined,
    quantity = 1,
    source: OrderSource = 'Direct Buy Now',
  ) => {
    setAssistantOpen(false);
    setCartOpen(false);
    setSelectedProduct(null);
    setBookingProduct(product ?? products.find((p) => p.stockQuantity > 0) ?? products[0] ?? null);
    setBookingQuantity(Math.max(1, quantity));
    setBookingSource(source);
    setCheckoutMode('direct');
    setCheckoutOpen(true);
  };

  const handleConfirmOrder = ({
    customer,
    items,
    source,
    clearCart,
  }: {
    customer: CustomerDetails;
    items: OrderItemSnapshot[];
    source: OrderSource;
    clearCart: boolean;
  }): DemoOrder => {
    const subtotalPkr = items.reduce((sum, item) => sum + item.pricePkr * item.quantity, 0);
    const shippingPkr =
      subtotalPkr >= FREE_SHIPPING_THRESHOLD_PKR ? 0 : FLAT_SHIPPING_RATE_PKR;

    const newOrder: DemoOrder = {
      id: generateOrderId(orders.map((o) => o.id)),
      createdAt: new Date().toISOString(),
      status: 'Pending',
      source,
      customer,
      items,
      subtotalPkr,
      shippingPkr,
      totalPkr: subtotalPkr + shippingPkr,
      paymentMethod: 'Demo Cash on Delivery Request',
    };

    const qtyById = new Map(items.map((item) => [item.productId, item.quantity]));
    const updatedProducts = products.map((product) => {
      const ordered = qtyById.get(product.id);
      if (!ordered) return product;
      return {
        ...product,
        stockQuantity: Math.max(0, product.stockQuantity - ordered),
        updatedAt: new Date().toISOString(),
      };
    });
    setProducts(updatedProducts);
    saveProducts(updatedProducts);

    setOrders((prev) => [newOrder, ...prev]);
    if (clearCart) {
      setCart([]);
    }
    showToast(`Order ${newOrder.id} confirmed`);
    return newOrder;
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    void verifyAdminAction().then((ok) => {
      if (!ok) return;
      setOrders((prev) =>
        prev.map((order) => (order.id === orderId ? { ...order, status } : order)),
      );
      showToast(`Updated ${orderId} to ${status}`);
    });
  };

  const handleDeleteOrder = (orderId: string) => {
    void verifyAdminAction().then((ok) => {
      if (!ok) return;
      setOrders((prev) => prev.filter((order) => order.id !== orderId));
      showToast(`Removed order ${orderId}`);
    });
  };

  const handleSaveProduct = (
    payload: ProductFormPayload,
    editingId?: string,
  ): { ok: boolean; error?: string } => {
    const now = new Date().toISOString();
    let nextProducts: Product[];

    if (editingId) {
      nextProducts = products.map((p) =>
        p.id === editingId
          ? {
              ...p,
              ...payload,
              isSample: false,
              updatedAt: now,
            }
          : p,
      );
    } else {
      const newProduct: Product = {
        id: `sc-prod-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        sku: generateSku(payload.category, products.length),
        ...payload,
        createdAt: now,
        updatedAt: now,
      };
      nextProducts = [newProduct, ...products];
    }

    if (!adminToken) {
      setAdminSessionNotice('Please sign in to modify products.');
      navigateToPath('/admin/login', true);
      return { ok: false, error: 'Administrator authentication required.' };
    }

    const persist = saveProducts(nextProducts);
    if (!persist.ok) {
      return persist;
    }

    setProducts(nextProducts);
    if (editingId) {
      setCart((prev) =>
        prev
          .map((item) => {
            if (item.productId !== editingId) return item;
            if (payload.stockQuantity <= 0) return null;
            return { ...item, quantity: Math.min(item.quantity, payload.stockQuantity) };
          })
          .filter((item): item is CartItem => item !== null),
      );
    }

    void verifyAdminAction();
    showToast(editingId ? `Updated ${payload.name}` : `Added ${payload.name}`);
    return { ok: true };
  };

  const handleDeleteProduct = (productId: string) => {
    void verifyAdminAction().then((ok) => {
      if (!ok) return;
      const nextProducts = products.filter((p) => p.id !== productId);
      setProducts(nextProducts);
      saveProducts(nextProducts);
      setCart((prev) => prev.filter((item) => item.productId !== productId));
      setWishlistIds((prev) => prev.filter((id) => id !== productId));
      showToast('Deleted product from catalog');
    });
  };

  const handleSubmitContactMessage = (payload: {
    fullName: string;
    phone: string;
    email?: string;
    topic: ContactInquiryTopic;
    orderId?: string;
    message: string;
  }): ContactMessage => {
    const newMsg: ContactMessage = {
      id: generateMessageId(messages.map((m) => m.id)),
      createdAt: new Date().toISOString(),
      status: 'New',
      ...payload,
    };
    setMessages((prev) => [newMsg, ...prev]);
    showToast(`Message ${newMsg.id} received`);
    return newMsg;
  };

  const handleUpdateMessageStatus = (messageId: string, status: ContactMessageStatus) => {
    void verifyAdminAction().then((ok) => {
      if (!ok) return;
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, status } : m)),
      );
      showToast(`Marked ${messageId} as ${status}`);
    });
  };

  const handleDeleteMessage = (messageId: string) => {
    void verifyAdminAction().then((ok) => {
      if (!ok) return;
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
      showToast(`Removed message ${messageId}`);
    });
  };

  const handleClearAllData = () => {
    void verifyAdminAction().then((ok) => {
      if (!ok) return;
      clearStoreData();
      setProducts([]);
      setOrders([]);
      setCart([]);
      setMessages([]);
      setWishlistIds([]);
      showToast('Cleared all saved products, orders, and messages');
    });
  };

  const handleRestoreSamples = () => {
    void verifyAdminAction().then((ok) => {
      if (!ok) return;
      const restored = resetToSampleProducts();
      setProducts(restored);
      showToast(`Restored ${restored.length} curated sample products`);
    });
  };

  const handleOpenAssistant = (prompt?: string) => {
    if (prompt) {
      setAssistantPrompt(prompt);
    }
    setAssistantOpen(true);
  };

  const handleAskAboutProduct = (product: Product) => {
    handleOpenAssistant(
      `Tell me about "${product.name}" (${formatPkr(product.pricePkr)}, ${product.category}, ${product.stockQuantity} in stock) and help me book an order if I want it.`,
    );
  };

  const handleSocialNotice = (platform: string) => {
    showToast(`${platform} link is not connected yet — reach us via Contact Us.`);
  };

  // Completely separate Admin Login & Protected Admin Dashboard routes
  if (activeView === 'admin-login' || (activeView === 'admin' && (!adminToken || !adminUser))) {
    return (
      <AdminLoginPage
        authStatus={adminAuthStatus}
        statusLoading={adminStatusLoading}
        sessionNotice={adminSessionNotice}
        onAuthenticated={handleAdminAuthenticated}
        onBackToStore={() => handleNavigateStorefront()}
      />
    );
  }

  if (activeView === 'admin' && adminToken && adminUser) {
    return (
      <div className="min-h-screen bg-white text-[#221c14]">
        <AdminDashboard
          initialTab={adminInitialTab}
          adminEmail={adminUser.email}
          orders={orders}
          products={products}
          messages={messages}
          onBackToStore={() => handleNavigateStorefront()}
          onLogout={() => void handleAdminLogout()}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onDeleteOrder={handleDeleteOrder}
          onUpdateMessageStatus={handleUpdateMessageStatus}
          onDeleteMessage={handleDeleteMessage}
          onSaveProduct={handleSaveProduct}
          onDeleteProduct={handleDeleteProduct}
          onRestoreSamples={handleRestoreSamples}
          onClearAllData={handleClearAllData}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="animate-fade-up fixed bottom-5 left-1/2 z-50 -translate-x-1/2 border border-[#d4af37] bg-[#fdfbf6] px-5 py-2.5 text-xs font-semibold text-[#7c590f] shadow-lg whitespace-nowrap"
          >
            {toast}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#221c14]">
      <Header
        activeView={activeView}
        activeCategory={activeCategory}
        cartCount={cartCount}
        wishlistCount={wishlistCount}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleOpenShop}
        onNavigateStorefront={handleNavigateStorefront}
        onOpenShop={handleOpenShop}
        onSelectCategory={handleSelectCategoryPage}
        onOpenWishlist={handleOpenWishlist}
        onOpenContact={openContact}
        onOpenAssistant={() => handleOpenAssistant()}
        onOpenCart={() => setCartOpen(true)}
      />

      {activeView === 'storefront' ? (
        <StorefrontHome
          products={products}
          onOpenShop={handleOpenShop}
          onSelectCollectionCategory={handleSelectCategoryPage}
          onOpenAssistant={handleOpenAssistant}
          onOpenContact={openContact}
        />
      ) : activeView === 'shop' || activeView === 'category' || activeView === 'wishlist' ? (
        <CategoryPage
          mode={activeView}
          category={activeCategory ?? undefined}
          products={products}
          wishlistIds={wishlistIds}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onToggleWishlist={handleToggleWishlist}
          onSelectProduct={setSelectedProduct}
          onAddToCart={(product) => handleAddToCart(product, 1)}
          onBuyNow={(product) => openDirectBooking(product, 1, 'Direct Buy Now')}
          onBackHome={() => handleNavigateStorefront()}
          onOpenShopAll={handleOpenShop}
          onOpenAssistant={() => handleOpenAssistant()}
          onOpenContact={openContact}
        />
      ) : (
        <ContactPage
          onBackToStore={() => handleNavigateStorefront()}
          onOpenAssistant={() => handleOpenAssistant()}
          onSubmitMessage={handleSubmitContactMessage}
        />
      )}

      <StorefrontFooter
        onNavigateStorefront={handleNavigateStorefront}
        onSelectCategory={(cat) => {
          if (cat === 'All') {
            handleOpenShop();
          } else {
            handleSelectCategoryPage(cat);
          }
        }}
        onOpenContact={openContact}
        onOpenAssistant={() => handleOpenAssistant()}
        onOpenCart={() => setCartOpen(true)}
        onSocialNotice={handleSocialNotice}
      />

      {/* Floating Ivory & Gold WhatsApp Button */}
      {!assistantOpen && !cartOpen && !checkoutOpen && (
        <a
          href={buildWhatsAppUrl(
            'Assalam-o-Alaikum Sunduz Collection! I would like to inquire about your collection.',
          )}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Chat on WhatsApp (${WHATSAPP_DISPLAY})`}
          className="gold-outline-btn fixed bottom-5 left-5 z-30 inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#fdfbf6]/95 px-4 py-2.5 text-xs font-semibold tracking-wide shadow-md backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99d28]"
        >
          <MessageCircle className="h-4 w-4 text-[#b88b1e]" aria-hidden="true" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      )}

      {/* Floating Golden Sunduz AI Assistant Button */}
      {!assistantOpen && !cartOpen && !checkoutOpen && (
        <button
          type="button"
          onClick={() => handleOpenAssistant()}
          aria-label="Open Sunduz AI Assistant"
          className="gold-btn fixed bottom-5 right-5 z-30 inline-flex min-h-[46px] items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold tracking-wide focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99d28]"
        >
          <Sparkles className="h-4 w-4 text-[#1f1910]" aria-hidden="true" />
          <span className="hidden sm:inline">Sunduz AI Assistant</span>
          <span className="sm:hidden">Assistant</span>
        </button>
      )}

      {/* Non-blocking Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-fade-up fixed bottom-20 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 truncate border border-[#d4af37] bg-[#fdfbf6] px-5 py-2.5 text-xs font-semibold text-[#7c590f] shadow-lg sm:bottom-5"
        >
          {toast}
        </div>
      )}

      {/* Interactive Drawers & Modals */}
      <ProductQuickView
        product={selectedProduct}
        isWishlisted={selectedProduct ? wishlistIds.includes(selectedProduct.id) : false}
        onToggleWishlist={handleToggleWishlist}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onBuyNow={(product, qty) => openDirectBooking(product, qty, 'Direct Buy Now')}
        onAskAboutProduct={handleAskAboutProduct}
      />

      <CartDrawer
        open={cartOpen}
        cart={cart}
        products={products}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onProceedToCheckout={() => {
          setCartOpen(false);
          setBookingProduct(null);
          setBookingSource('Cart Checkout');
          setCheckoutMode('cart');
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        mode={checkoutMode}
        bookingSource={bookingSource}
        initialProduct={bookingProduct}
        initialQuantity={bookingQuantity}
        cart={cart}
        products={products}
        onClose={() => setCheckoutOpen(false)}
        onConfirmOrder={handleConfirmOrder}
      />

      <AssistantDrawer
        open={assistantOpen}
        products={products}
        initialPrompt={assistantPrompt}
        onConsumeInitialPrompt={() => setAssistantPrompt(null)}
        onClose={() => setAssistantOpen(false)}
        onAddToCart={(product) => handleAddToCart(product, 1)}
        onConfirmOrder={handleConfirmOrder}
        onInspectProduct={(product) => {
          setAssistantOpen(false);
          setSelectedProduct(product);
        }}
      />
    </div>
  );
}
