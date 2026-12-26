import { useEffect, useMemo, useState } from 'react';
import { MessageSquare, PackagePlus, Plus, Search, Sparkles, X } from 'lucide-react';
import {
  FLAT_SHIPPING_RATE_PKR,
  FREE_SHIPPING_THRESHOLD_PKR,
  HERO_IMAGE_URL,
  PRODUCT_CATEGORIES,
} from './data/catalog';
import {
  AppView,
  CartItem,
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
  generateOrderId,
  generateSku,
  loadCart,
  loadOrders,
  loadProducts,
  resetToSampleProducts,
  saveCart,
  saveOrders,
  saveProducts,
} from './utils/storage';
import { AdminDashboard, ProductFormPayload } from './components/AdminDashboard';
import { AssistantDrawer } from './components/AssistantDrawer';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { Header } from './components/Header';
import { ProductQuickView } from './components/ProductQuickView';
import { ProductVisual } from './components/ProductVisual';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('storefront');
  const [adminInitialTab, setAdminInitialTab] = useState<'products' | 'orders'>('products');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [products, setProducts] = useState<Product[]>(() => loadProducts());
  const [cart, setCart] = useState<CartItem[]>(() => loadCart());
  const [orders, setOrders] = useState<DemoOrder[]>(() => loadOrders());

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
    saveOrders(orders);
  }, [orders]);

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

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'All' || product.category === selectedCategory;
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const handleNavigateStorefront = (sectionId?: string) => {
    setActiveView('storefront');
    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openAdmin = (tab: 'products' | 'orders' = 'products') => {
    setAdminInitialTab(tab);
    setActiveView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    showToast(`Added ${product.name} to bag`);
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

    // Reduce stock quantity cleanly for booked items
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
    showToast(`Order ${newOrder.id} confirmed & saved in Admin`);
    return newOrder;
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((order) => (order.id === orderId ? { ...order, status } : order)),
    );
    showToast(`Updated ${orderId} to ${status}`);
  };

  const handleDeleteOrder = (orderId: string) => {
    setOrders((prev) => prev.filter((order) => order.id !== orderId));
    showToast(`Removed order ${orderId}`);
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

    const persist = saveProducts(nextProducts);
    if (!persist.ok) {
      return persist;
    }

    setProducts(nextProducts);
    // Keep cart quantities within updated stock if edited down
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

    showToast(editingId ? `Updated ${payload.name}` : `Added ${payload.name}`);
    return { ok: true };
  };

  const handleDeleteProduct = (productId: string) => {
    const nextProducts = products.filter((p) => p.id !== productId);
    setProducts(nextProducts);
    saveProducts(nextProducts);
    setCart((prev) => prev.filter((item) => item.productId !== productId));
    showToast('Deleted product from catalog');
  };

  const handleClearAllData = () => {
    clearStoreData();
    setProducts([]);
    setOrders([]);
    setCart([]);
    showToast('Cleared all saved products and orders');
  };

  const handleRestoreSamples = () => {
    const restored = resetToSampleProducts();
    setProducts(restored);
    showToast('Restored 9 sample products (editable PKR)');
  };

  const handleAskAboutProduct = (product: Product) => {
    setAssistantPrompt(
      `Tell me about "${product.name}" (${formatPkr(product.pricePkr)}, ${product.category}, ${product.stockQuantity} in stock) and help me book an order if I want it.`,
    );
    setAssistantOpen(true);
  };

  return (
    <div className="min-h-screen bg-white text-[#221c14]">
      <Header
        activeView={activeView}
        cartCount={cartCount}
        onNavigateStorefront={handleNavigateStorefront}
        onOpenAssistant={() => setAssistantOpen(true)}
        onOpenAdmin={() => openAdmin('products')}
        onOpenCart={() => setCartOpen(true)}
      />

      {activeView === 'storefront' ? (
        <main>
          {/* Radiant Official Golden, Ivory & White Editorial Hero */}
          <section className="relative overflow-hidden border-b border-[#e4cfa0] bg-[#fdfbf6]">
            <img
              src={HERO_IMAGE_URL}
              alt="Sunduz Collection gold necklaces, bangles, pearl earrings, and ivory gift box on sunlit marble"
              className="absolute inset-0 h-full w-full object-cover object-right"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#fdfbf6] via-[#fdfbf6]/92 to-[#fdfbf6]/12 sm:via-[#fdfbf6]/82"
              aria-hidden="true"
            />

            <div className="relative mx-auto flex min-h-[440px] max-w-7xl items-center px-4 py-16 sm:px-6 md:min-h-[520px] lg:px-8 lg:py-24">
              <div className="max-w-xl">
                <p className="text-xs font-semibold tracking-[0.18em] text-[#9c7316]">
                  JEWELRY · BAGS · GIFT BOXES · ACCESSORIES
                </p>
                <h1
                  className="gold-heading mt-4 font-serif text-4xl font-semibold leading-[1.06] tracking-tight sm:text-5xl lg:text-6xl"
                  style={{ textWrap: 'balance' }}
                >
                  Sunduz Collection
                </h1>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-[#4a4134] sm:text-base">
                  Refined jewelry, evening bags, keepsake gift boxes, and fashion accessories across Pakistan—priced in PKR with a Gemini-powered AI shopping assistant and easy order booking.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => handleNavigateStorefront('collection')}
                    className="gold-btn min-h-[44px] px-7 text-xs font-semibold tracking-wider whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99d28]"
                  >
                    Shop Collection
                  </button>
                  <button
                    type="button"
                    onClick={() => setAssistantOpen(true)}
                    className="gold-outline-btn inline-flex min-h-[44px] items-center gap-2 px-6 text-xs font-semibold tracking-wide whitespace-nowrap shrink-0"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-[#b88b1e]" aria-hidden="true" />
                    Ask AI Assistant
                  </button>
                </div>

                <p className="mt-8 text-xs text-[#5f5443]">
                  Prices in PKR (Rs.) · Sample catalog editable in Admin · Free delivery on Rs. 5,000+
                </p>
              </div>
            </div>
          </section>

          {/* Collection Catalog Section */}
          <section
            id="collection"
            className="mx-auto max-w-7xl scroll-mt-20 bg-white px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
          >
            <div className="flex flex-col justify-between gap-6 border-b border-[#e4cfa0] pb-6 lg:flex-row lg:items-end">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#9c7316]">
                  Editable Sample Catalog · PKR Storefront
                </p>
                <h2 className="gold-heading mt-2 font-serif text-3xl font-semibold sm:text-4xl">
                  Collection
                </h2>
              </div>

              <div className="relative w-full lg:w-72">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#c99d28]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products..."
                  aria-label="Search products"
                  className="h-10 w-full border border-[#d4af37]/75 bg-[#fdfbf6] pl-9 pr-8 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:bg-white focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5f5443] hover:text-[#221c14]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <div
                role="tablist"
                aria-label="Filter products by category"
                className="flex flex-wrap items-center gap-2"
              >
                {(['All', ...PRODUCT_CATEGORIES] as const).map((cat) => {
                  const isActive = selectedCategory === cat;
                  const count =
                    cat === 'All'
                      ? products.length
                      : products.filter((p) => p.category === cat).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedCategory(cat)}
                      className={`min-h-[38px] px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99d28] ${
                        isActive
                          ? 'gold-btn'
                          : 'border border-[#e4cfa0] bg-[#f7f0e1] text-[#6d4f10] hover:border-[#d4af37] hover:bg-[#efe3c8]'
                      }`}
                    >
                      {cat} ({count})
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-[#5f5443] tabular-nums">
                Showing {filteredProducts.length} of {products.length} products
              </p>
            </div>

            {products.length === 0 ? (
              <div className="mt-10 border border-[#e4cfa0] bg-[#fdfbf6] px-6 py-20 text-center">
                <PackagePlus className="mx-auto h-9 w-9 text-[#d4af37]" strokeWidth={1.4} aria-hidden="true" />
                <h3 className="gold-heading mt-4 font-serif text-3xl font-semibold">
                  Ready for your real products
                </h3>
                <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#5f5443]">
                  Add your own Jewelry, Bags, Gift Boxes, or Fashion Accessories in PKR inside the Admin Dashboard, or restore the editable sample catalog anytime.
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => openAdmin('products')}
                    className="gold-btn min-h-[42px] px-6 text-xs font-semibold tracking-wide"
                  >
                    Add Your First Product
                  </button>
                  <button
                    type="button"
                    onClick={handleRestoreSamples}
                    className="gold-outline-btn min-h-[42px] px-6 text-xs font-semibold tracking-wide"
                  >
                    Restore Sample Products
                  </button>
                </div>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="mt-10 border border-[#e4cfa0] bg-[#fdfbf6] px-6 py-16 text-center">
                <p className="gold-heading font-serif text-2xl font-semibold">
                  No products in {selectedCategory === 'All' ? 'this search' : selectedCategory} yet
                </p>
                <p className="mt-2 text-xs text-[#5f5443]">
                  Try another category filter or add a new product in the Admin Dashboard.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('All');
                    }}
                    className="gold-btn px-5 py-2.5 text-xs font-semibold"
                  >
                    Show All Products
                  </button>
                  <button
                    type="button"
                    onClick={() => openAdmin('products')}
                    className="gold-outline-btn px-5 py-2.5 text-xs font-semibold"
                  >
                    Add Product
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-10 grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                {filteredProducts.map((product) => {
                  const outOfStock = product.stockQuantity <= 0;
                  return (
                    <article
                      key={product.id}
                      className="group flex flex-col border border-[#e8d8b5] bg-[#fdfbf6] p-3 transition-shadow hover:border-[#d4af37] hover:shadow-[0_6px_22px_rgba(200,157,40,0.12)]"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(product)}
                        className="relative aspect-[4/3] w-full overflow-hidden border border-[#efe3c8] bg-white text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99d28]"
                      >
                        <ProductVisual
                          product={product}
                          className="transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                        />
                      </button>

                      <div className="mt-4 flex flex-1 flex-col px-1 pb-1">
                        <p className="text-[11px] tracking-wide text-[#5f5443]">
                          <span className="font-semibold text-[#9c7316]">{product.category}</span>
                          <span aria-hidden="true" className="mx-1.5 text-[#d4af37]">·</span>
                          <span className={outOfStock ? 'font-medium text-[#991b1b]' : 'tabular-nums'}>
                            {outOfStock ? 'Out of Stock' : `${product.stockQuantity} in stock`}
                          </span>
                        </p>

                        <div className="mt-1.5 flex items-baseline justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedProduct(product)}
                            className="text-left font-serif text-lg font-semibold leading-snug text-[#221c14] transition-colors hover:text-[#8f6814]"
                          >
                            {product.name}
                          </button>
                          <span className="shrink-0 text-[15px] font-bold text-[#9c7316] tabular-nums">
                            {formatPkr(product.pricePkr)}
                          </span>
                        </div>

                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#5f5443]">
                          {product.description}
                        </p>

                        <div className="mt-auto flex items-center gap-2 pt-5">
                          <button
                            type="button"
                            disabled={outOfStock}
                            onClick={() => openDirectBooking(product, 1, 'Direct Buy Now')}
                            className="gold-btn inline-flex min-h-[40px] flex-1 items-center justify-center px-4 text-xs font-semibold tracking-wide"
                          >
                            {outOfStock ? 'Out of Stock' : 'Buy Now'}
                          </button>
                          <button
                            type="button"
                            disabled={outOfStock}
                            onClick={() => handleAddToCart(product)}
                            aria-label={`Add ${product.name} to bag`}
                            className="gold-outline-btn inline-flex min-h-[40px] items-center justify-center gap-1 px-3.5 text-xs font-semibold disabled:opacity-50"
                          >
                            <Plus className="h-3.5 w-3.5 text-[#b88b1e]" aria-hidden="true" />
                            Bag
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* About & Transparent Demo Notice */}
          <section
            id="story"
            className="scroll-mt-20 border-y border-[#e4cfa0] bg-[#f7f0e1]"
          >
            <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-16 lg:px-8 lg:py-24">
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold tracking-wide text-[#9c7316]">
                  Sunduz Collection · Pakistan
                </p>
                <h2
                  className="gold-heading mt-3 font-serif text-3xl font-semibold leading-tight sm:text-4xl"
                  style={{ textWrap: 'balance' }}
                >
                  Simple catalog management paired with guided PKR ordering
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#4a4134]">
                  Upload photos, enter prices in Pakistani Rupees (Rs.), manage stock quantities, and edit products anytime in the Admin Dashboard. Every change updates both the storefront Collection and the Gemini AI Shopping Assistant immediately.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => openAdmin('products')}
                    className="gold-btn min-h-[42px] px-6 text-xs font-semibold tracking-wide"
                  >
                    Open Product Manager
                  </button>
                  <button
                    type="button"
                    onClick={() => openAdmin('orders')}
                    className="gold-outline-btn min-h-[42px] px-6 text-xs font-semibold tracking-wide"
                  >
                    View Orders
                  </button>
                </div>
              </div>

              <div className="space-y-5 border-t border-[#d4af37]/60 pt-8 text-xs leading-relaxed text-[#4a4134] lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
                <div>
                  <h3 className="text-sm font-semibold text-[#7c590f]">Pakistani Rupees (PKR)</h3>
                  <p className="mt-1">
                    All prices, subtotals, delivery charges ({formatPkr(FLAT_SHIPPING_RATE_PKR)}, free on {formatPkr(FREE_SHIPPING_THRESHOLD_PKR)}+), and orders use PKR formatted as Rs. 1,500.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#7c590f]">Browser-Local Storage</h3>
                  <p className="mt-1">
                    Products, uploaded images, stock counts, and orders are saved safely in your browser&apos;s{' '}
                    <code className="font-mono text-[11px]">localStorage</code> on this device.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#7c590f]">No Live Payment or WhatsApp Link</h3>
                  <p className="mt-1">
                    Order booking records a demo Cash on Delivery request only. No payment gateway or real WhatsApp sending integration is configured.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </main>
      ) : (
        <AdminDashboard
          initialTab={adminInitialTab}
          orders={orders}
          products={products}
          onBackToStore={() => handleNavigateStorefront()}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onDeleteOrder={handleDeleteOrder}
          onSaveProduct={handleSaveProduct}
          onDeleteProduct={handleDeleteProduct}
          onRestoreSamples={handleRestoreSamples}
          onClearAllData={handleClearAllData}
        />
      )}

      {/* Bright Ivory & Golden Footer */}
      <footer className="border-t border-[#d4af37]/60 bg-[#fdfbf6] text-[#4a4134]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 py-12 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="flex items-start gap-4">
            <img
              src="/src/assets/images/sunduz_pure_gold_logo_1798286009945.jpg"
              alt="Sunduz Collection logo"
              referrerPolicy="no-referrer"
              className="h-16 w-20 shrink-0 object-contain mix-blend-multiply"
            />
            <div>
              <p className="gold-heading font-serif text-2xl font-semibold">Sunduz Collection</p>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#5f5443]">
                Pakistan boutique storefront for Jewelry, Bags, Gift Boxes, and Fashion Accessories with a Gemini-powered shopping assistant and PKR order booking.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-semibold text-[#7c590f]">
            <button
              type="button"
              onClick={() => handleNavigateStorefront('collection')}
              className="hover:text-[#b88b1e]"
            >
              Collection
            </button>
            <button
              type="button"
              onClick={() => setAssistantOpen(true)}
              className="hover:text-[#b88b1e]"
            >
              AI Assistant
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="hover:text-[#b88b1e]"
            >
              Shopping Bag
            </button>
            <button
              type="button"
              onClick={() => openAdmin('products')}
              className="hover:text-[#b88b1e]"
            >
              Admin Dashboard
            </button>
          </div>
        </div>
        <div className="border-t border-[#e4cfa0] bg-[#f7f0e1]">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 px-4 py-4 text-[11px] text-[#5f5443] sm:flex-row sm:px-6 lg:px-8">
            <span>© 2026 Sunduz Collection · Pakistan (PKR)</span>
            <span>Free delivery on orders {formatPkr(FREE_SHIPPING_THRESHOLD_PKR)}+ · Saved locally in browser</span>
          </div>
        </div>
      </footer>

      {/* Floating Golden Sunduz AI Assistant Button */}
      {!assistantOpen && !cartOpen && !checkoutOpen && (
        <button
          type="button"
          onClick={() => setAssistantOpen(true)}
          aria-label="Open Sunduz AI Assistant"
          className="gold-btn fixed bottom-5 right-5 z-30 inline-flex min-h-[48px] items-center gap-2.5 rounded-full px-5 py-2.5 text-xs font-semibold tracking-wide transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99d28]"
        >
          <Sparkles className="h-4 w-4 text-[#3a2a0a]" aria-hidden="true" />
          <span>Sunduz AI Assistant</span>
        </button>
      )}

      {/* Non-blocking Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-fade-up fixed bottom-5 left-1/2 z-50 -translate-x-1/2 border border-[#d4af37] bg-[#fdfbf6] px-5 py-2.5 text-xs font-semibold text-[#7c590f] shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}

      {/* Interactive Drawers & Modals */}
      <ProductQuickView
        product={selectedProduct}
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
        onOpenAdmin={() => openAdmin('orders')}
      />

      <AssistantDrawer
        open={assistantOpen}
        products={products}
        initialPrompt={assistantPrompt}
        onConsumeInitialPrompt={() => setAssistantPrompt(null)}
        onClose={() => setAssistantOpen(false)}
        onAddToCart={(product) => handleAddToCart(product, 1)}
        onConfirmOrder={handleConfirmOrder}
        onOpenAdminOrders={() => openAdmin('orders')}
        onInspectProduct={(product) => {
          setAssistantOpen(false);
          setSelectedProduct(product);
        }}
      />
    </div>
  );
}
