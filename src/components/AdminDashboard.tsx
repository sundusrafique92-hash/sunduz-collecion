import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Download,
  ImagePlus,
  LogOut,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { JEWELRY_SUBCATEGORIES, PRODUCT_CATEGORIES } from '../data/catalog';
import {
  ContactMessage,
  ContactMessageStatus,
  DemoOrder,
  JewelrySubCategory,
  OrderStatus,
  Product,
  ProductCategory,
} from '../types';
import { processProductImageFile } from '../utils/imageUpload';
import { formatPkr, STORAGE_KEYS } from '../utils/storage';
import { ProductVisual } from './ProductVisual';

export interface ProductFormPayload {
  name: string;
  category: ProductCategory;
  subCategory?: JewelrySubCategory;
  pricePkr: number;
  stockQuantity: number;
  description: string;
  imageDataUrl?: string;
}

interface AdminDashboardProps {
  initialTab?: 'products' | 'orders' | 'messages';
  adminEmail: string;
  orders: DemoOrder[];
  products: Product[];
  messages: ContactMessage[];
  onBackToStore: () => void;
  onLogout: () => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onDeleteOrder: (orderId: string) => void;
  onUpdateMessageStatus: (messageId: string, status: ContactMessageStatus) => void;
  onDeleteMessage: (messageId: string) => void;
  onSaveProduct: (payload: ProductFormPayload, editingId?: string) => { ok: boolean; error?: string };
  onDeleteProduct: (productId: string) => void;
  onRestoreSamples: () => void;
  onClearAllData: () => void;
}

const ORDER_STATUSES: OrderStatus[] = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];

const STATUS_STYLES: Record<OrderStatus, string> = {
  Pending: 'text-[#9c7316]',
  Confirmed: 'text-[#221c14]',
  Completed: 'text-[#166534]',
  Cancelled: 'text-[#991b1b]',
};

export function AdminDashboard({
  initialTab = 'products',
  adminEmail,
  orders,
  products,
  messages,
  onBackToStore,
  onLogout,
  onUpdateOrderStatus,
  onDeleteOrder,
  onUpdateMessageStatus,
  onDeleteMessage,
  onSaveProduct,
  onDeleteProduct,
  onRestoreSamples,
  onClearAllData,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'products' | 'orders' | 'messages'>(initialTab);
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  // Product management form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Jewelry');
  const [subCategory, setSubCategory] = useState<JewelrySubCategory | ''>('');
  const [priceInput, setPriceInput] = useState('');
  const [stockInput, setStockInput] = useState('1');
  const [description, setDescription] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const formCardRef = useRef<HTMLDivElement>(null);

  const filteredOrders =
    statusFilter === 'All'
      ? orders
      : orders.filter((order) => order.status === statusFilter);

  const totalVolumePkr = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalPkr, 0);
  const pendingCount = orders.filter((o) => o.status === 'Pending').length;
  const totalStockUnits = products.reduce((sum, p) => sum + p.stockQuantity, 0);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCategory('Jewelry');
    setSubCategory('');
    setPriceInput('');
    setStockInput('1');
    setDescription('');
    setImageDataUrl(undefined);
    setFormError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleEditStart = (product: Product) => {
    setEditingId(product.id);
    setName(product.name);
    setCategory(product.category);
    setSubCategory(product.subCategory ?? '');
    setPriceInput(String(product.pricePkr));
    setStockInput(String(product.stockQuantity));
    setDescription(product.description);
    setImageDataUrl(product.imageDataUrl);
    setFormError(null);
    setFormSuccess(null);
    setActiveTab('products');
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setFormError(null);
    try {
      const processed = await processProductImageFile(file);
      setImageDataUrl(processed);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmitProduct = (e: FormEvent) => {
    e.preventDefault();
    setFormSuccess(null);

    if (!name.trim() || name.trim().length < 2) {
      setFormError('Please enter a product name.');
      return;
    }

    const numericPrice = Number(priceInput.replace(/,/g, '').trim());
    if (!priceInput.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      setFormError('Please enter a valid price in PKR (e.g. 1500).');
      return;
    }

    const numericStock = Math.floor(Number(stockInput));
    if (stockInput.trim() === '' || !Number.isFinite(numericStock) || numericStock < 0) {
      setFormError('Please enter a valid available stock quantity (0 or more).');
      return;
    }

    if (!description.trim() || description.trim().length < 4) {
      setFormError('Please enter a product description.');
      return;
    }

    const result = onSaveProduct(
      {
        name: name.trim(),
        category,
        subCategory: category === 'Jewelry' && subCategory ? subCategory : undefined,
        pricePkr: Math.round(numericPrice),
        stockQuantity: numericStock,
        description: description.trim(),
        imageDataUrl,
      },
      editingId ?? undefined,
    );

    if (!result.ok) {
      setFormError(result.error ?? 'Could not save product.');
      return;
    }

    setFormSuccess(
      editingId
        ? `Saved changes to "${name.trim()}".`
        : `Added "${name.trim()}" to the Collection & AI Assistant.`,
    );
    resetForm();
  };

  const handleExportOrders = () => {
    const blob = new Blob([JSON.stringify(orders, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sunduz-collection-orders-pkr.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="flex flex-col justify-between gap-4 border-b border-[#e4cfa0] pb-6 md:flex-row md:items-end">
        <div>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8f6814] transition-colors hover:text-[#63460a]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Storefront
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="gold-heading mt-3 font-serif text-3xl font-semibold sm:text-4xl">
              Admin Dashboard
            </h1>
            <span className="mt-3 inline-flex items-center gap-1.5 border border-[#e4cfa0] bg-[#fdfbf6] px-2.5 py-1 text-[11px] font-medium text-[#7c590f]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#b88b1e]" aria-hidden="true" />
              {adminEmail}
            </span>
          </div>
          <p className="mt-1 text-sm text-[#5f5443]">
            Manage real products in PKR (Rs.), upload photos, track stock, and review customer orders and messages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex min-h-[40px] items-center gap-2 border border-[#d4af37] bg-[#1f1910] px-4 text-xs font-semibold text-[#e7c96f] transition-colors hover:bg-[#2e2517]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Logout
          </button>
          <button
            type="button"
            onClick={onRestoreSamples}
            className="inline-flex min-h-[40px] items-center gap-2 border border-[#d4af37] bg-[#f7f0e1] px-4 text-xs font-semibold text-[#7c590f] transition-colors hover:border-[#b88b1e] hover:bg-[#efe3c8]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#b88b1e]" aria-hidden="true" />
            Restore Samples
          </button>
          <button
            type="button"
            onClick={handleExportOrders}
            className="gold-outline-btn inline-flex min-h-[40px] items-center gap-2 px-4 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export Orders
          </button>
          {confirmClear ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  resetForm();
                  setConfirmClear(false);
                }}
                className="min-h-[40px] bg-[#991b1b] px-4 text-xs font-medium text-white"
              >
                Confirm Clear All
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[40px] border border-[#e4cfa0] px-3 text-xs text-[#4a4134]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex min-h-[40px] items-center gap-2 border border-[#e4cfa0] bg-white px-4 text-xs font-medium text-[#5f5443] transition-colors hover:border-[#991b1b] hover:text-[#991b1b]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear Store Data
            </button>
          )}
        </div>
      </div>

      {/* KPI Summary Row */}
      <section
        aria-label="Store metrics"
        className="mt-8 grid grid-cols-2 divide-y divide-[#e4cfa0] border border-[#d4af37]/75 bg-[#fdfbf6] lg:grid-cols-4 lg:divide-x lg:divide-y-0"
      >
        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-[#5f5443]">Active Products</p>
          <p className="gold-heading mt-2 font-serif text-3xl font-semibold tabular-nums">
            {products.length}
          </p>
        </div>
        <div className="border-l border-[#e4cfa0] p-5 sm:p-6 lg:border-l-0">
          <p className="text-xs font-medium text-[#5f5443]">Available Stock Units</p>
          <p className="gold-heading mt-2 font-serif text-3xl font-semibold tabular-nums">
            {totalStockUnits}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-[#5f5443]">Pending Orders</p>
          <p className="gold-heading mt-2 font-serif text-3xl font-semibold tabular-nums">
            {pendingCount}
          </p>
        </div>
        <div className="border-l border-[#e4cfa0] p-5 sm:p-6 lg:border-l-0">
          <p className="text-xs font-medium text-[#5f5443]">Order Volume (PKR)</p>
          <p className="gold-heading mt-2 font-serif text-3xl font-semibold tabular-nums">
            {formatPkr(totalVolumePkr)}
          </p>
        </div>
      </section>

      {/* Honest Storage Explanation */}
      <div className="mt-6 border border-[#e4cfa0] bg-[#f7f0e1] px-5 py-4 text-xs leading-relaxed text-[#4a4134]">
        <strong className="font-semibold text-[#7c590f]">Storage Method:</strong> Because cloud database setup was declined, all products (including uploaded images), inventory counts, and customer orders are saved privately in your browser&apos;s{' '}
        <code className="font-mono text-[11px]">localStorage</code> (keys:{' '}
        <code className="font-mono text-[11px]">{STORAGE_KEYS.PRODUCTS}</code> and{' '}
        <code className="font-mono text-[11px]">{STORAGE_KEYS.ORDERS}</code>). No real payment gateway or WhatsApp integration is configured.
      </div>

      {/* Section Tabs */}
      <div className="mt-8 flex items-center gap-1 border-b border-[#e4cfa0]">
        <button
          type="button"
          onClick={() => setActiveTab('products')}
          className={`px-5 py-3 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'products'
              ? 'border-b-2 border-[#d4af37] text-[#8f6814]'
              : 'border-b-2 border-transparent text-[#5f5443] hover:text-[#8f6814]'
          }`}
        >
          Product Management ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`px-5 py-3 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'orders'
              ? 'border-b-2 border-[#d4af37] text-[#8f6814]'
              : 'border-b-2 border-transparent text-[#5f5443] hover:text-[#8f6814]'
          }`}
        >
          Orders ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('messages')}
          className={`px-5 py-3 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'messages'
              ? 'border-b-2 border-[#d4af37] text-[#8f6814]'
              : 'border-b-2 border-transparent text-[#5f5443] hover:text-[#8f6814]'
          }`}
        >
          Messages ({messages.length})
        </button>
      </div>

      {activeTab === 'products' && (
        <section className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Add / Edit Product Form */}
          <div
            ref={formCardRef}
            className="scroll-mt-24 border border-[#d4af37]/75 bg-[#fdfbf6] p-6 lg:col-span-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="gold-heading font-serif text-2xl font-semibold">
                  {editingId ? 'Edit Product' : 'Add New Product'}
                </h2>
                <p className="mt-1 text-xs text-[#5f5443]">
                  Saved products appear automatically on the Collection page and inside the AI Shopping Assistant.
                </p>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-[#8f6814] underline underline-offset-2 hover:text-[#221c14] whitespace-nowrap"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <form onSubmit={handleSubmitProduct} className="mt-6 space-y-4">
              {formError && (
                <div className="border border-[#e9bcbc] bg-[#fdf2f2] px-3 py-2.5 text-xs text-[#991b1b]">
                  {formError}
                </div>
              )}

              {formSuccess && (
                <div className="border border-[#b9d9c0] bg-[#f2f9f4] px-3 py-2.5 text-xs text-[#166534]">
                  {formSuccess}
                </div>
              )}

              {/* Image Upload */}
              <div>
                <label className="block text-xs font-semibold text-[#221c14]">
                  Product Image
                </label>
                <div className="mt-1.5 flex items-center gap-4">
                  <div className="relative h-20 w-24 shrink-0 overflow-hidden border border-[#d4af37]/80 bg-white">
                    {imageDataUrl ? (
                      <>
                        <img
                          src={imageDataUrl}
                          alt="Product preview"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setImageDataUrl(undefined);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          aria-label="Remove uploaded image"
                          className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center bg-[#221c14]/75 text-white hover:bg-[#991b1b]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </>
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#c99d28]">
                        <ImagePlus className="h-5 w-5" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1">
                    <input
                      ref={fileInputRef}
                      id="product-image-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="sr-only"
                    />
                    <label
                      htmlFor="product-image-upload"
                      className="gold-outline-btn inline-flex min-h-[38px] cursor-pointer items-center gap-2 px-4 text-xs font-semibold"
                    >
                      <ImagePlus className="h-3.5 w-3.5 text-[#b88b1e]" aria-hidden="true" />
                      {uploadingImage
                        ? 'Processing...'
                        : imageDataUrl
                          ? 'Change Image'
                          : 'Upload Image'}
                    </label>
                    <p className="mt-1.5 text-[10px] text-[#5f5443]">
                      JPG, PNG, or WebP. Automatically resized to fit browser storage.
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="prod-name" className="block text-xs font-semibold text-[#221c14]">
                  Product Name *
                </label>
                <input
                  id="prod-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your product name"
                  className="mt-1 h-10 w-full border border-[#d4af37]/75 bg-white px-3 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="prod-cat" className="block text-xs font-semibold text-[#221c14]">
                  Product Category *
                </label>
                <select
                  id="prod-cat"
                  value={category}
                  onChange={(e) => {
                    const next = e.target.value as ProductCategory;
                    setCategory(next);
                    if (next !== 'Jewelry') setSubCategory('');
                  }}
                  className="mt-1 h-10 w-full border border-[#d4af37]/75 bg-white px-2.5 text-sm text-[#221c14] focus:border-[#b88b1e] focus:outline-none"
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {category === 'Jewelry' && (
                <div>
                  <label htmlFor="prod-subcat" className="block text-xs font-semibold text-[#221c14]">
                    Jewelry Section (optional)
                  </label>
                  <select
                    id="prod-subcat"
                    value={subCategory}
                    onChange={(e) => setSubCategory(e.target.value as JewelrySubCategory | '')}
                    className="mt-1 h-10 w-full border border-[#d4af37]/75 bg-white px-2.5 text-sm text-[#221c14] focus:border-[#b88b1e] focus:outline-none"
                  >
                    <option value="">Auto-detect from name</option>
                    {JEWELRY_SUBCATEGORIES.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub === 'Locket Sets' ? 'Necklace & Locket Sets' : sub}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prod-price" className="block text-xs font-semibold text-[#221c14]">
                    Price in PKR (Rs.) *
                  </label>
                  <input
                    id="prod-price"
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    placeholder="e.g. 1500"
                    className="mt-1 h-10 w-full border border-[#d4af37]/75 bg-white px-3 text-sm text-[#221c14] placeholder:text-[#9e917b] tabular-nums focus:border-[#b88b1e] focus:outline-none"
                  />
                  {Number(priceInput) > 0 && (
                    <p className="mt-1 text-[10px] font-semibold text-[#9c7316] tabular-nums">
                      Preview: {formatPkr(Number(priceInput))}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="prod-stock" className="block text-xs font-semibold text-[#221c14]">
                    Available Stock / Qty *
                  </label>
                  <input
                    id="prod-stock"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={stockInput}
                    onChange={(e) => setStockInput(e.target.value)}
                    placeholder="e.g. 10"
                    className="mt-1 h-10 w-full border border-[#d4af37]/75 bg-white px-3 text-sm text-[#221c14] placeholder:text-[#9e917b] tabular-nums focus:border-[#b88b1e] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="prod-desc" className="block text-xs font-semibold text-[#221c14]">
                  Product Description *
                </label>
                <textarea
                  id="prod-desc"
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe material, size, color, or occasion."
                  className="mt-1 w-full border border-[#d4af37]/75 bg-white p-3 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={uploadingImage}
                className="gold-btn flex h-11 w-full items-center justify-center text-xs font-semibold tracking-wide"
              >
                {editingId ? 'Save Product Changes' : 'Save Product to Catalog'}
              </button>
            </form>
          </div>

          {/* Product Inventory List */}
          <div className="lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="gold-heading font-serif text-2xl font-semibold">
                Your Products
              </h2>
              <span className="text-xs text-[#5f5443] tabular-nums">
                {products.length} item{products.length === 1 ? '' : 's'} saved
              </span>
            </div>

            {products.length === 0 ? (
              <div className="border border-[#e4cfa0] bg-white px-6 py-16 text-center">
                <p className="gold-heading font-serif text-2xl font-semibold">Your catalog is empty</p>
                <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-[#5f5443]">
                  Use the form on the left to add your first real product with a photo, category, PKR price, and stock quantity.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#f0e5cc] border border-[#e4cfa0] bg-white">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex flex-1 items-center gap-4 min-w-0">
                      <div className="h-16 w-20 shrink-0 overflow-hidden border border-[#e4cfa0] bg-[#fdfbf6]">
                        <ProductVisual product={product} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] text-[#5f5443]">
                          <span className="font-medium text-[#8f6814]">{product.category}</span>
                          <span aria-hidden="true" className="mx-1.5 text-[#d4af37]">·</span>
                          <span className="font-mono">{product.sku}</span>
                          <span aria-hidden="true" className="mx-1.5 text-[#d4af37]">·</span>
                          <span
                            className={
                              product.stockQuantity <= 0
                                ? 'font-medium text-[#991b1b]'
                                : 'tabular-nums'
                            }
                          >
                            {product.stockQuantity <= 0
                              ? 'Out of stock'
                              : `Stock: ${product.stockQuantity}`}
                          </span>
                          {product.isSample && (
                            <>
                              <span aria-hidden="true" className="mx-1.5 text-[#d4af37]">·</span>
                              <span className="font-medium text-[#9c7316]">Sample</span>
                            </>
                          )}
                        </p>
                        <p className="truncate text-sm font-semibold text-[#221c14]">
                          {product.name}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-xs text-[#5f5443]">
                          {product.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <span className="text-sm font-bold text-[#9c7316] tabular-nums whitespace-nowrap">
                        {formatPkr(product.pricePkr)}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleEditStart(product)}
                          aria-label={`Edit ${product.name}`}
                          className="gold-outline-btn inline-flex h-9 items-center gap-1 px-2.5 text-xs font-semibold"
                        >
                          <Pencil className="h-3 w-3 text-[#b88b1e]" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingId === product.id) resetForm();
                            onDeleteProduct(product.id);
                          }}
                          aria-label={`Delete ${product.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center border border-[#e4cfa0] bg-white text-[#5f5443] transition-colors hover:border-[#991b1b] hover:text-[#991b1b]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {activeTab === 'orders' && (
        <section className="mt-6">
          <div className="flex flex-wrap items-center gap-2 pb-4">
            {(['All', ...ORDER_STATUSES] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === status
                    ? 'gold-btn'
                    : 'border border-[#e4cfa0] bg-white text-[#5f5443] hover:border-[#d4af37] hover:bg-[#f7f0e1] hover:text-[#7c590f]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="border border-[#e4cfa0] bg-[#fdfbf6] px-6 py-16 text-center">
              <p className="gold-heading font-serif text-2xl font-semibold">No orders recorded yet</p>
              <p className="mt-2 text-xs text-[#5f5443]">
                Confirmed customer orders from Buy Now, Cart Checkout, or the AI Assistant will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-[#e4cfa0] bg-white">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#e4cfa0] bg-[#f7f0e1] text-xs font-semibold text-[#7c590f]">
                    <th className="px-5 py-3.5">Order ID</th>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Items</th>
                    <th className="px-5 py-3.5">Total (PKR)</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0e5cc]">
                  {filteredOrders.map((order) => {
                    const isExpanded = expandedOrderId === order.id;
                    const formattedDate = new Date(order.createdAt).toLocaleDateString(
                      'en-PK',
                      { month: 'short', day: 'numeric', year: 'numeric' },
                    );
                    const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);

                    return (
                      <OrderRowGroup
                        key={order.id}
                        order={order}
                        formattedDate={formattedDate}
                        itemCount={itemCount}
                        isExpanded={isExpanded}
                        onToggle={() =>
                          setExpandedOrderId((prev) => (prev === order.id ? null : order.id))
                        }
                        onUpdateStatus={(status) => onUpdateOrderStatus(order.id, status)}
                        onDelete={() => onDeleteOrder(order.id)}
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === 'messages' && (
        <section className="mt-6">
          {messages.length === 0 ? (
            <div className="border border-[#e4cfa0] bg-[#fdfbf6] px-6 py-16 text-center">
              <p className="gold-heading font-serif text-2xl font-semibold">No contact messages yet</p>
              <p className="mt-2 text-xs text-[#5f5443]">
                Inquiries submitted through the Contact Us page will appear here with their reference number.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => {
                const dateLabel = new Date(msg.createdAt).toLocaleString('en-PK', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                });
                return (
                  <article
                    key={msg.id}
                    className="border border-[#e4cfa0] bg-[#fdfbf6] p-5 transition-colors hover:border-[#d4af37]"
                  >
                    <div className="flex flex-col justify-between gap-4 border-b border-[#efe3c8] pb-4 sm:flex-row sm:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#221c14]">
                            {msg.id}
                          </span>
                          <span className="border border-[#e4cfa0] bg-[#f7f0e1] px-2 py-0.5 text-[11px] font-medium text-[#7c590f]">
                            {msg.topic}
                          </span>
                          {msg.orderId && (
                            <span className="font-mono text-[11px] text-[#8f6814]">
                              Order: {msg.orderId}
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-sm font-semibold text-[#221c14]">
                          {msg.fullName}
                          <span className="ml-2 text-xs font-normal text-[#5f5443] tabular-nums">
                            {msg.phone}
                          </span>
                          {msg.email && (
                            <span className="ml-2 text-xs font-normal text-[#5f5443]">
                              · {msg.email}
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#5f5443]">{dateLabel}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label={`Update status for ${msg.id}`}
                          value={msg.status}
                          onChange={(e) =>
                            onUpdateMessageStatus(msg.id, e.target.value as ContactMessageStatus)
                          }
                          className="h-9 border border-[#d4af37]/75 bg-white px-2.5 text-xs font-semibold text-[#7c590f] focus:border-[#b88b1e] focus:outline-none"
                        >
                          <option value="New">New</option>
                          <option value="Read">Read</option>
                          <option value="Replied">Replied</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => onDeleteMessage(msg.id)}
                          aria-label={`Delete message ${msg.id}`}
                          className="flex h-9 w-9 items-center justify-center border border-[#e4cfa0] bg-white text-[#5f5443] hover:border-[#991b1b] hover:text-[#991b1b]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <p
                      dir="auto"
                      className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#4a4134]"
                    >
                      {msg.message}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

interface OrderRowGroupProps {
  order: DemoOrder;
  formattedDate: string;
  itemCount: number;
  isExpanded: boolean;
  onToggle: () => void;
  onUpdateStatus: (status: OrderStatus) => void;
  onDelete: () => void;
}

function OrderRowGroup({
  order,
  formattedDate,
  itemCount,
  isExpanded,
  onToggle,
  onUpdateStatus,
  onDelete,
}: OrderRowGroupProps) {
  return (
    <>
      <tr className="transition-colors hover:bg-[#fdfbf6]">
        <td className="px-5 py-4 align-middle">
          <p className="font-mono text-xs font-medium text-[#221c14]">{order.id}</p>
          <p className="mt-0.5 text-[11px] text-[#5f5443]">{formattedDate}</p>
        </td>
        <td className="px-5 py-4 align-middle">
          <p className="font-medium text-[#221c14]">{order.customer.fullName}</p>
          <p className="mt-0.5 text-xs text-[#5f5443]">{order.customer.city}</p>
        </td>
        <td className="px-5 py-4 align-middle text-xs text-[#4a4134] tabular-nums">
          {itemCount} item{itemCount === 1 ? '' : 's'}
        </td>
        <td className="px-5 py-4 align-middle font-bold text-[#9c7316] tabular-nums">
          {formatPkr(order.totalPkr)}
        </td>
        <td className="px-5 py-4 align-middle">
          <select
            aria-label={`Order status for ${order.id}`}
            value={order.status}
            onChange={(e) => onUpdateStatus(e.target.value as OrderStatus)}
            className={`border border-[#d4af37]/80 bg-white px-2.5 py-1.5 text-xs font-semibold focus:border-[#b88b1e] focus:outline-none ${STATUS_STYLES[order.status]}`}
          >
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st} className="text-[#221c14]">
                {st}
              </option>
            ))}
          </select>
        </td>
        <td className="px-5 py-4 text-right align-middle">
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={onToggle}
              aria-expanded={isExpanded}
              className="gold-outline-btn inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold"
            >
              Details
              {isExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Delete order ${order.id}`}
              className="p-2 text-[#5f5443] hover:text-[#991b1b]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </td>
      </tr>

      {isExpanded && (
        <tr className="bg-[#fdfbf6]">
          <td colSpan={6} className="px-5 py-5">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="text-xs leading-relaxed text-[#4a4134]">
                <p className="font-semibold text-[#7c590f]">Customer &amp; Delivery</p>
                <p className="mt-2">{order.customer.fullName}</p>
                <p className="tabular-nums">WhatsApp Phone: {order.customer.phone}</p>
                <p>
                  {order.customer.address}, {order.customer.city}
                </p>
                {order.customer.notes && (
                  <p className="mt-2 italic text-[#5f5443]">Note: {order.customer.notes}</p>
                )}
                <p className="mt-2 text-[#5f5443]">
                  {order.paymentMethod}
                  {order.source ? ` · ${order.source}` : ''}
                </p>
              </div>
              <div className="text-xs">
                <p className="font-semibold text-[#7c590f]">Line Items</p>
                <ul className="mt-2 divide-y divide-[#e4cfa0]">
                  {order.items.map((item) => (
                    <li key={`${order.id}-${item.productId}`} className="flex justify-between py-1.5">
                      <span>
                        {item.name} ({item.category}) × {item.quantity}
                      </span>
                      <span className="font-semibold text-[#9c7316] tabular-nums">
                        {formatPkr(item.pricePkr * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex justify-between border-t border-[#d4af37] pt-2 font-bold text-[#7c590f]">
                  <span>
                    Total (incl. {order.shippingPkr === 0 ? 'free' : formatPkr(order.shippingPkr)} delivery)
                  </span>
                  <span className="tabular-nums">{formatPkr(order.totalPkr)}</span>
                </div>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
