import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { FLAT_SHIPPING_RATE_PKR, FREE_SHIPPING_THRESHOLD_PKR } from '../data/catalog';
import {
  ChatOrderDraft,
  CustomerDetails,
  DemoOrder,
  OrderItemSnapshot,
  OrderSource,
  Product,
} from '../types';
import { formatPkr } from '../utils/storage';

export type ChatOrderStage = 'form' | 'summary' | 'confirmed';

interface ChatOrderCardProps {
  products: Product[];
  draft: ChatOrderDraft;
  stage: ChatOrderStage;
  confirmedOrder: DemoOrder | null;
  onDraftChange: (next: ChatOrderDraft) => void;
  onStageChange: (stage: ChatOrderStage) => void;
  onClose: () => void;
  onConfirmOrder: (payload: {
    customer: CustomerDetails;
    items: OrderItemSnapshot[];
    source: OrderSource;
    clearCart: boolean;
  }) => DemoOrder;
  onOrderConfirmed: (order: DemoOrder) => void;
  onOpenAdminOrders: () => void;
}

interface FieldErrors {
  items?: string;
  fullName?: string;
  phone?: string;
  address?: string;
  city?: string;
}

export function ChatOrderCard({
  products,
  draft,
  stage,
  confirmedOrder,
  onDraftChange,
  onStageChange,
  onClose,
  onConfirmOrder,
  onOrderConfirmed,
  onOpenAdminOrders,
}: ChatOrderCardProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [productToAdd, setProductToAdd] = useState('');
  const [copiedId, setCopiedId] = useState(false);

  const productMap = new Map(products.map((p) => [p.id, p]));
  const inStockProducts = products.filter((p) => p.stockQuantity > 0);
  const availableToAdd = inStockProducts.filter(
    (p) => !draft.items.some((entry) => entry.productId === p.id),
  );

  useEffect(() => {
    if (availableToAdd.length > 0 && !availableToAdd.some((p) => p.id === productToAdd)) {
      setProductToAdd(availableToAdd[0].id);
    } else if (availableToAdd.length === 0) {
      setProductToAdd('');
    }
  }, [availableToAdd, productToAdd]);

  const lineItems: OrderItemSnapshot[] = draft.items
    .map((entry) => {
      const prod = productMap.get(entry.productId);
      if (!prod || prod.stockQuantity <= 0) return null;
      return {
        productId: prod.id,
        name: prod.name,
        category: prod.category,
        pricePkr: prod.pricePkr,
        quantity: Math.max(1, Math.min(prod.stockQuantity, entry.quantity)),
      };
    })
    .filter((entry): entry is OrderItemSnapshot => entry !== null);

  const totalUnits = lineItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalPkr = lineItems.reduce((sum, item) => sum + item.pricePkr * item.quantity, 0);
  const shippingPkr =
    lineItems.length === 0
      ? 0
      : subtotalPkr >= FREE_SHIPPING_THRESHOLD_PKR
        ? 0
        : FLAT_SHIPPING_RATE_PKR;
  const totalPkr = subtotalPkr + shippingPkr;

  const updateItemQty = (productId: string, nextQty: number) => {
    const prod = productMap.get(productId);
    if (!prod) return;
    if (nextQty <= 0) {
      onDraftChange({
        ...draft,
        items: draft.items.filter((i) => i.productId !== productId),
      });
      return;
    }
    const clamped = Math.min(prod.stockQuantity, nextQty);
    onDraftChange({
      ...draft,
      items: draft.items.map((i) =>
        i.productId === productId ? { ...i, quantity: clamped } : i,
      ),
    });
    if (errors.items) setErrors((prev) => ({ ...prev, items: undefined }));
  };

  const addSelectedProduct = () => {
    if (!productToAdd) return;
    const prod = productMap.get(productToAdd);
    if (!prod || prod.stockQuantity <= 0) return;
    const existing = draft.items.find((i) => i.productId === prod.id);
    if (existing) {
      updateItemQty(prod.id, existing.quantity + 1);
      return;
    }
    onDraftChange({
      ...draft,
      items: [...draft.items, { productId: prod.id, quantity: 1 }],
    });
    if (errors.items) setErrors((prev) => ({ ...prev, items: undefined }));
  };

  const handleReviewSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: FieldErrors = {};

    if (lineItems.length === 0) {
      nextErrors.items = 'Please select at least one in-stock product.';
    }
    if (!draft.fullName || draft.fullName.trim().length < 2) {
      nextErrors.fullName = 'Enter your full name (min 2 characters).';
    }
    const digits = (draft.phone ?? '').replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      nextErrors.phone = 'Enter a valid WhatsApp number (10–15 digits).';
    }
    if (!draft.address || draft.address.trim().length < 6) {
      nextErrors.address = 'Enter your complete delivery address.';
    }
    if (!draft.city || draft.city.trim().length < 2) {
      nextErrors.city = 'Enter your city in Pakistan.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onStageChange('summary');
  };

  const handleConfirm = () => {
    if (lineItems.length === 0) return;
    const created = onConfirmOrder({
      customer: {
        fullName: (draft.fullName ?? '').trim(),
        phone: (draft.phone ?? '').trim(),
        address: (draft.address ?? '').trim(),
        city: (draft.city ?? '').trim(),
        notes: (draft.notes ?? '').trim() || undefined,
      },
      items: lineItems,
      source: 'AI Assistant Booking',
      clearCart: false,
    });
    onOrderConfirmed(created);
  };

  const handleCopyId = () => {
    if (!confirmedOrder) return;
    void navigator.clipboard?.writeText(confirmedOrder.id).then(() => {
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1800);
    });
  };

  return (
    <div className="rounded-xl border border-[#d4af37] bg-[#fdfbf6] shadow-[0_6px_20px_rgba(200,157,40,0.14)] overflow-hidden">
      {/* Card Header */}
      <div className="flex items-center justify-between border-b border-[#e4cfa0] bg-[#f7f0e1] px-3.5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <ClipboardCheck className="h-4 w-4 shrink-0 text-[#b88b1e]" aria-hidden="true" />
          <p className="truncate text-xs font-semibold text-[#7c590f]">
            {stage === 'form' && 'Order Booking Details'}
            {stage === 'summary' && 'Review Order Summary'}
            {stage === 'confirmed' && 'Order Confirmed (Demo)'}
          </p>
        </div>
        {stage !== 'confirmed' && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Hide order card"
            className="flex h-6 w-6 items-center justify-center rounded-md text-[#7c590f] transition-colors hover:bg-[#efe3c8]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {stage === 'form' && (
        <form onSubmit={handleReviewSubmit} noValidate className="space-y-3 p-3.5 text-xs">
          {/* Selected Products */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#221c14]">
                Selected Products ({totalUnits})
              </span>
              {subtotalPkr > 0 && (
                <span className="font-semibold text-[#9c7316] tabular-nums">
                  {formatPkr(subtotalPkr)}
                </span>
              )}
            </div>

            {lineItems.length === 0 ? (
              <p className="rounded-md border border-dashed border-[#d4af37]/80 bg-white px-3 py-2 text-[11px] text-[#5f5443]">
                No items selected yet. Choose a product below or tap <strong>Order</strong> on any recommendation.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {lineItems.map((item) => {
                  const stock = productMap.get(item.productId)?.stockQuantity ?? item.quantity;
                  return (
                    <li
                      key={item.productId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#e4cfa0] bg-white px-2.5 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-[#221c14]">{item.name}</p>
                        <p className="text-[10px] text-[#9c7316] tabular-nums">
                          {formatPkr(item.pricePkr)} each · {stock} left
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateItemQty(item.productId, item.quantity - 1)}
                          aria-label={`Decrease quantity for ${item.name}`}
                          className="flex h-6 w-6 items-center justify-center rounded border border-[#d4af37]/80 bg-[#fdfbf6] text-[#7c590f] hover:bg-[#f7f0e1]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-5 text-center text-[11px] font-bold text-[#221c14] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= stock}
                          onClick={() => updateItemQty(item.productId, item.quantity + 1)}
                          aria-label={`Increase quantity for ${item.name}`}
                          className="flex h-6 w-6 items-center justify-center rounded border border-[#d4af37]/80 bg-[#fdfbf6] text-[#7c590f] hover:bg-[#f7f0e1] disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateItemQty(item.productId, 0)}
                          aria-label={`Remove ${item.name}`}
                          className="ml-0.5 flex h-6 w-6 items-center justify-center rounded text-[#991b1b]/80 hover:bg-[#fdf2f2]"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {availableToAdd.length > 0 && (
              <div className="flex gap-1.5">
                <select
                  aria-label="Add product to order"
                  value={productToAdd}
                  onChange={(e) => setProductToAdd(e.target.value)}
                  className="h-8 min-w-0 flex-1 rounded-md border border-[#d4af37]/75 bg-white px-2 text-[11px] text-[#221c14] focus:border-[#b88b1e] focus:outline-none"
                >
                  {availableToAdd.map((prod) => (
                    <option key={prod.id} value={prod.id}>
                      {prod.name} ({formatPkr(prod.pricePkr)})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={addSelectedProduct}
                  className="gold-outline-btn inline-flex h-8 shrink-0 items-center gap-1 rounded-md px-2.5 text-[11px] font-semibold"
                >
                  <Plus className="h-3 w-3" />
                  Add
                </button>
              </div>
            )}

            {errors.items && <p className="text-[11px] text-[#991b1b]">{errors.items}</p>}
          </div>

          {/* Customer Details */}
          <div className="grid grid-cols-1 gap-2.5 border-t border-[#e4cfa0] pt-2.5">
            <div>
              <label htmlFor="chat-order-name" className="block text-[11px] font-semibold text-[#221c14]">
                Full Name *
              </label>
              <input
                id="chat-order-name"
                type="text"
                value={draft.fullName ?? ''}
                onChange={(e) => {
                  onDraftChange({ ...draft, fullName: e.target.value });
                  if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                }}
                placeholder="e.g. Ayesha Khan"
                className="mt-1 h-9 w-full rounded-md border border-[#d4af37]/75 bg-white px-2.5 text-xs text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:outline-none"
              />
              {errors.fullName && <p className="mt-0.5 text-[10px] text-[#991b1b]">{errors.fullName}</p>}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="chat-order-phone" className="block text-[11px] font-semibold text-[#221c14]">
                  WhatsApp Number *
                </label>
                <input
                  id="chat-order-phone"
                  type="tel"
                  value={draft.phone ?? ''}
                  onChange={(e) => {
                    onDraftChange({ ...draft, phone: e.target.value });
                    if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                  }}
                  placeholder="0300 1234567"
                  className="mt-1 h-9 w-full rounded-md border border-[#d4af37]/75 bg-white px-2.5 text-xs text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:outline-none"
                />
                {errors.phone && <p className="mt-0.5 text-[10px] text-[#991b1b]">{errors.phone}</p>}
              </div>

              <div>
                <label htmlFor="chat-order-city" className="block text-[11px] font-semibold text-[#221c14]">
                  City *
                </label>
                <input
                  id="chat-order-city"
                  type="text"
                  value={draft.city ?? ''}
                  onChange={(e) => {
                    onDraftChange({ ...draft, city: e.target.value });
                    if (errors.city) setErrors((prev) => ({ ...prev, city: undefined }));
                  }}
                  placeholder="Lahore / Karachi"
                  className="mt-1 h-9 w-full rounded-md border border-[#d4af37]/75 bg-white px-2.5 text-xs text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:outline-none"
                />
                {errors.city && <p className="mt-0.5 text-[10px] text-[#991b1b]">{errors.city}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="chat-order-address" className="block text-[11px] font-semibold text-[#221c14]">
                Complete Delivery Address *
              </label>
              <input
                id="chat-order-address"
                type="text"
                value={draft.address ?? ''}
                onChange={(e) => {
                  onDraftChange({ ...draft, address: e.target.value });
                  if (errors.address) setErrors((prev) => ({ ...prev, address: undefined }));
                }}
                placeholder="House/Flat, Street, Block, Area"
                className="mt-1 h-9 w-full rounded-md border border-[#d4af37]/75 bg-white px-2.5 text-xs text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:outline-none"
              />
              {errors.address && <p className="mt-0.5 text-[10px] text-[#991b1b]">{errors.address}</p>}
            </div>

            <div>
              <label htmlFor="chat-order-notes" className="block text-[11px] font-semibold text-[#221c14]">
                Gift Note (Optional)
              </label>
              <input
                id="chat-order-notes"
                type="text"
                value={draft.notes ?? ''}
                onChange={(e) => onDraftChange({ ...draft, notes: e.target.value })}
                placeholder="Optional card message or delivery preference"
                className="mt-1 h-9 w-full rounded-md border border-[#d4af37]/75 bg-white px-2.5 text-xs text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#e4cfa0] pt-2.5">
            <div className="text-[11px] text-[#5f5443] tabular-nums">
              Total: <strong className="text-[#9c7316]">{formatPkr(totalPkr)}</strong>
              {lineItems.length > 0 && (
                <span className="ml-1 text-[10px]">
                  ({shippingPkr === 0 ? 'Free delivery' : `+${formatPkr(shippingPkr)} ship`})
                </span>
              )}
            </div>
            <button
              type="submit"
              className="gold-btn inline-flex h-9 items-center justify-center rounded-md px-4 text-[11px] font-semibold whitespace-nowrap"
            >
              Review Summary
            </button>
          </div>
        </form>
      )}

      {stage === 'summary' && (
        <div className="space-y-3 p-3.5 text-xs">
          <div className="rounded-lg border border-[#e4cfa0] bg-white p-2.5 text-[#4a4134] space-y-1">
            <p className="font-semibold text-[#7c590f]">{draft.fullName}</p>
            <p className="tabular-nums">WhatsApp: {draft.phone}</p>
            <p>
              {draft.address}, {draft.city}
            </p>
            {draft.notes && <p className="italic text-[#5f5443]">Note: {draft.notes}</p>}
          </div>

          <ul className="divide-y divide-[#efe3c8] rounded-lg border border-[#e4cfa0] bg-white px-2.5">
            {lineItems.map((item) => (
              <li key={item.productId} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#221c14]">{item.name}</p>
                  <p className="text-[10px] text-[#5f5443] tabular-nums">
                    {formatPkr(item.pricePkr)} × {item.quantity}
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-[#9c7316] tabular-nums">
                  {formatPkr(item.pricePkr * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="space-y-1 border-t border-[#e4cfa0] pt-2 text-[11px]">
            <div className="flex justify-between text-[#5f5443]">
              <dt>Subtotal ({totalUnits})</dt>
              <dd className="tabular-nums">{formatPkr(subtotalPkr)}</dd>
            </div>
            <div className="flex justify-between text-[#5f5443]">
              <dt>Delivery (Pakistan)</dt>
              <dd className="tabular-nums">{shippingPkr === 0 ? 'Free' : formatPkr(shippingPkr)}</dd>
            </div>
            <div className="flex justify-between border-t border-[#d4af37] pt-1.5 text-xs font-bold text-[#7c590f]">
              <dt>Total (PKR)</dt>
              <dd className="tabular-nums">{formatPkr(totalPkr)}</dd>
            </div>
          </dl>

          <p className="rounded-md bg-[#f7f0e1] px-2.5 py-2 text-[10px] leading-relaxed text-[#5f5443]">
            Demo Cash on Delivery request saved locally in the Admin Dashboard. No message is sent through WhatsApp and no online payment is charged.
          </p>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onStageChange('form')}
              className="gold-outline-btn inline-flex h-9 items-center gap-1 rounded-md px-3 text-[11px] font-semibold"
            >
              <ArrowLeft className="h-3 w-3" />
              Edit
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="gold-btn inline-flex h-9 flex-1 items-center justify-center rounded-md px-4 text-[11px] font-semibold"
            >
              Confirm Order
            </button>
          </div>
        </div>
      )}

      {stage === 'confirmed' && confirmedOrder && (
        <div className="space-y-3 p-4 text-center text-xs">
          <CheckCircle2 className="mx-auto h-9 w-9 text-[#c99d28]" strokeWidth={1.7} aria-hidden="true" />
          <div>
            <p className="gold-heading font-serif text-xl font-semibold">Order Confirmed!</p>
            <p className="mt-0.5 text-[11px] text-[#5f5443]">
              Saved in Admin Dashboard (demo record · no WhatsApp sent)
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-md border border-[#d4af37] bg-[#f7f0e1] px-3 py-1.5">
            <span className="font-mono text-[11px] font-semibold text-[#221c14]">
              {confirmedOrder.id}
            </span>
            <button
              type="button"
              onClick={handleCopyId}
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#8f6814] hover:text-[#221c14]"
            >
              {copiedId ? (
                <>
                  <Check className="h-3 w-3" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy
                </>
              )}
            </button>
          </div>

          <p className="text-[11px] text-[#4a4134]">
            Thank you, <strong>{confirmedOrder.customer.fullName}</strong>! Total:{' '}
            <strong className="text-[#9c7316] tabular-nums">{formatPkr(confirmedOrder.totalPkr)}</strong>
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={onOpenAdminOrders}
              className="gold-outline-btn inline-flex h-8 flex-1 items-center justify-center rounded-md px-3 text-[11px] font-semibold"
            >
              View in Admin
            </button>
            <button
              type="button"
              onClick={onClose}
              className="gold-btn inline-flex h-8 flex-1 items-center justify-center rounded-md px-3 text-[11px] font-semibold"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
