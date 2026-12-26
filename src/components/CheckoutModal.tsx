import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, Copy, Info, Minus, Plus, X } from 'lucide-react';
import { FLAT_SHIPPING_RATE_PKR, FREE_SHIPPING_THRESHOLD_PKR } from '../data/catalog';
import {
  CartItem,
  CustomerDetails,
  DemoOrder,
  OrderItemSnapshot,
  OrderSource,
  Product,
} from '../types';
import { formatPkr } from '../utils/storage';

type CheckoutStep = 'form' | 'summary' | 'confirmed';

interface CheckoutModalProps {
  open: boolean;
  mode: 'cart' | 'direct';
  bookingSource: OrderSource;
  initialProduct?: Product | null;
  initialQuantity?: number;
  cart: CartItem[];
  products: Product[];
  onClose: () => void;
  onConfirmOrder: (payload: {
    customer: CustomerDetails;
    items: OrderItemSnapshot[];
    source: OrderSource;
    clearCart: boolean;
  }) => DemoOrder;
  onOpenAdmin: () => void;
}

interface FieldErrors {
  fullName?: string;
  phone?: string;
  address?: string;
  city?: string;
  product?: string;
  quantity?: string;
}

export function CheckoutModal({
  open,
  mode,
  bookingSource,
  initialProduct,
  initialQuantity = 1,
  cart,
  products,
  onClose,
  onConfirmOrder,
  onOpenAdmin,
}: CheckoutModalProps) {
  const [step, setStep] = useState<CheckoutStep>('form');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [confirmedOrder, setConfirmedOrder] = useState<DemoOrder | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const inStockProducts = products.filter((p) => p.stockQuantity > 0);

  useEffect(() => {
    if (open) {
      setStep('form');
      setFieldErrors({});
      setConfirmedOrder(null);
      setCopiedId(false);
      if (mode === 'direct') {
        const defaultProd =
          initialProduct && initialProduct.stockQuantity > 0
            ? initialProduct
            : inStockProducts[0] ?? products[0];
        setSelectedProductId(defaultProd?.id ?? '');
        const maxQty = defaultProd ? Math.max(1, defaultProd.stockQuantity) : 1;
        setQuantity(Math.min(maxQty, Math.max(1, initialQuantity)));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, initialProduct?.id, initialQuantity]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const productMap = new Map(products.map((p) => [p.id, p]));
  const selectedDirectProduct = productMap.get(selectedProductId);
  const maxDirectQty = selectedDirectProduct ? Math.max(1, selectedDirectProduct.stockQuantity) : 1;

  const lineItems: OrderItemSnapshot[] =
    mode === 'direct'
      ? (() => {
          if (!selectedDirectProduct || selectedDirectProduct.stockQuantity <= 0) return [];
          return [
            {
              productId: selectedDirectProduct.id,
              name: selectedDirectProduct.name,
              category: selectedDirectProduct.category,
              pricePkr: selectedDirectProduct.pricePkr,
              quantity: Math.min(selectedDirectProduct.stockQuantity, quantity),
            },
          ];
        })()
      : cart
          .map((entry) => {
            const prod = productMap.get(entry.productId);
            if (!prod) return null;
            return {
              productId: prod.id,
              name: prod.name,
              category: prod.category,
              pricePkr: prod.pricePkr,
              quantity: entry.quantity,
            };
          })
          .filter((entry): entry is OrderItemSnapshot => entry !== null);

  const subtotalPkr = lineItems.reduce((sum, item) => sum + item.pricePkr * item.quantity, 0);
  const shippingPkr =
    lineItems.length === 0
      ? 0
      : subtotalPkr >= FREE_SHIPPING_THRESHOLD_PKR
        ? 0
        : FLAT_SHIPPING_RATE_PKR;
  const totalPkr = subtotalPkr + shippingPkr;
  const totalUnits = lineItems.reduce((sum, item) => sum + item.quantity, 0);

  const validateAndReview = (e: FormEvent) => {
    e.preventDefault();
    const errors: FieldErrors = {};

    if (mode === 'direct') {
      if (!selectedDirectProduct) {
        errors.product = 'Please add a product in the Admin Dashboard first.';
      } else if (selectedDirectProduct.stockQuantity <= 0) {
        errors.product = 'Selected product is currently out of stock.';
      } else if (!Number.isFinite(quantity) || quantity < 1 || quantity > selectedDirectProduct.stockQuantity) {
        errors.quantity = `Quantity must be between 1 and ${selectedDirectProduct.stockQuantity} (available stock).`;
      }
    } else if (lineItems.length === 0) {
      errors.product = 'Your shopping bag is empty.';
    }

    if (!fullName.trim() || fullName.trim().length < 2) {
      errors.fullName = 'Please enter your full name (at least 2 characters).';
    }

    const digitsOnly = phone.replace(/\D/g, '');
    if (!phone.trim() || digitsOnly.length < 10 || digitsOnly.length > 15) {
      errors.phone = 'Please enter a valid WhatsApp phone number (10–15 digits, e.g. 0300 1234567).';
    }

    if (!address.trim() || address.trim().length < 6) {
      errors.address = 'Please enter your complete delivery address.';
    }

    if (!city.trim() || city.trim().length < 2) {
      errors.city = 'Please enter your city in Pakistan.';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setStep('summary');
  };

  const handleFinalConfirm = () => {
    if (lineItems.length === 0) return;
    const order = onConfirmOrder({
      customer: {
        fullName: fullName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        notes: notes.trim() || undefined,
      },
      items: lineItems,
      source: bookingSource,
      clearCart: mode === 'cart',
    });
    setConfirmedOrder(order);
    setStep('confirmed');
  };

  const handleCopyOrderId = () => {
    if (!confirmedOrder) return;
    void navigator.clipboard?.writeText(confirmedOrder.id).then(() => {
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1800);
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#221c14]/35 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-up flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden border border-[#d4af37]/80 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#e4cfa0] bg-[#fdfbf6] px-6 py-5">
          <div>
            <p className="text-[11px] font-medium tracking-wide text-[#8f6814]">
              {step === 'form' && `Step 1 of 2 · ${bookingSource}`}
              {step === 'summary' && 'Step 2 of 2 · Order Summary & Confirmation'}
              {step === 'confirmed' && 'Order Confirmed (Demo Mode)'}
            </p>
            <h2 id="checkout-title" className="gold-heading font-serif text-2xl font-semibold">
              {step === 'form' && 'Book Your Order'}
              {step === 'summary' && 'Confirm Your Order Summary'}
              {step === 'confirmed' && 'Order Booking Successful'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order booking modal"
            className="flex h-10 w-10 items-center justify-center border border-[#d4af37] bg-white text-[#7c590f] transition-colors hover:bg-[#d4af37] hover:text-[#1f1910]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {step === 'form' && (
            <form id="demo-order-form" onSubmit={validateAndReview} noValidate className="space-y-5">
              <div className="border border-[#e4cfa0] bg-[#f7f0e1] p-4 text-xs leading-relaxed text-[#4a4134]">
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#b88b1e]" aria-hidden="true" />
                  <p>
                    <strong className="text-[#7c590f]">Demo Order Booking:</strong> Real WhatsApp messaging and online payments are <strong>not configured</strong>. Confirming saves your order with a unique Order ID inside the Admin Dashboard (<code className="font-mono text-[11px]">localStorage</code>).
                  </p>
                </div>
              </div>

              {mode === 'direct' ? (
                products.length === 0 ? (
                  <div className="border border-[#e4cfa0] bg-[#fdfbf6] p-5 text-center text-xs text-[#5f5443]">
                    No products have been added yet. Please add a real product in the Admin Dashboard before booking an order.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 border-b border-[#f0e5cc] pb-5 sm:grid-cols-4">
                    <div className="sm:col-span-3">
                      <label htmlFor="booking-product" className="block text-xs font-semibold text-[#221c14]">
                        Product Name *
                      </label>
                      <select
                        id="booking-product"
                        value={selectedProductId}
                        onChange={(e) => {
                          setSelectedProductId(e.target.value);
                          const chosen = productMap.get(e.target.value);
                          if (chosen) {
                            setQuantity((q) => Math.min(Math.max(1, chosen.stockQuantity), Math.max(1, q)));
                          }
                          setFieldErrors((prev) => ({ ...prev, product: undefined, quantity: undefined }));
                        }}
                        aria-invalid={Boolean(fieldErrors.product)}
                        className="mt-1.5 h-11 w-full border border-[#d4af37]/80 bg-white px-3 text-sm text-[#221c14] focus:border-[#b88b1e] focus:outline-none"
                      >
                        {products.map((prod) => (
                          <option key={prod.id} value={prod.id} disabled={prod.stockQuantity <= 0}>
                            {prod.name} — {prod.category} ({formatPkr(prod.pricePkr)})
                            {prod.stockQuantity <= 0 ? ' [Out of Stock]' : ` [${prod.stockQuantity} left]`}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.product && (
                        <p className="mt-1 text-[11px] text-[#991b1b]">{fieldErrors.product}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="booking-qty" className="block text-xs font-semibold text-[#221c14]">
                        Quantity *
                      </label>
                      <div className="mt-1.5 flex h-11 items-center border border-[#d4af37]/80 bg-[#fdfbf6]">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          className="flex h-full w-9 items-center justify-center text-[#7c590f] hover:bg-[#f7f0e1]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <input
                          id="booking-qty"
                          type="number"
                          min={1}
                          max={maxDirectQty}
                          value={quantity}
                          onChange={(e) => {
                            const parsed = Number(e.target.value);
                            setQuantity(
                              Number.isFinite(parsed)
                                ? Math.min(maxDirectQty, Math.max(1, parsed))
                                : 1,
                            );
                            setFieldErrors((prev) => ({ ...prev, quantity: undefined }));
                          }}
                          aria-invalid={Boolean(fieldErrors.quantity)}
                          className="h-full w-full bg-white text-center text-sm font-semibold text-[#221c14] tabular-nums focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => setQuantity((q) => Math.min(maxDirectQty, q + 1))}
                          className="flex h-full w-9 items-center justify-center text-[#7c590f] hover:bg-[#f7f0e1]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {fieldErrors.quantity && (
                        <p className="mt-1 text-[11px] text-[#991b1b]">{fieldErrors.quantity}</p>
                      )}
                    </div>
                  </div>
                )
              ) : (
                <div className="border-b border-[#f0e5cc] pb-4">
                  <h3 className="text-xs font-semibold text-[#7c590f]">
                    Selected Products ({totalUnits})
                  </h3>
                  <ul className="mt-3 divide-y divide-[#f0e5cc] text-sm">
                    {lineItems.map((item) => (
                      <li key={item.productId} className="flex justify-between py-2">
                        <span className="text-[#4a4134]">
                          {item.name}{' '}
                          <span className="text-xs text-[#5f5443]">× {item.quantity}</span>
                        </span>
                        <span className="font-semibold text-[#9c7316] tabular-nums">
                          {formatPkr(item.pricePkr * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {fieldErrors.product && (
                    <p className="mt-2 text-[11px] text-[#991b1b]">{fieldErrors.product}</p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="customer-name" className="block text-xs font-semibold text-[#221c14]">
                    Customer Full Name *
                  </label>
                  <input
                    id="customer-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: undefined }));
                    }}
                    aria-invalid={Boolean(fieldErrors.fullName)}
                    placeholder="e.g. Ayesha Khan"
                    className="mt-1.5 h-11 w-full border border-[#d4af37]/75 bg-white px-3 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:outline-none"
                  />
                  {fieldErrors.fullName && (
                    <p className="mt-1 text-[11px] text-[#991b1b]">{fieldErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="customer-phone" className="block text-xs font-semibold text-[#221c14]">
                    WhatsApp Phone Number *
                  </label>
                  <input
                    id="customer-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
                    }}
                    aria-invalid={Boolean(fieldErrors.phone)}
                    placeholder="e.g. +92 300 1234567"
                    className="mt-1.5 h-11 w-full border border-[#d4af37]/75 bg-white px-3 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:outline-none"
                  />
                  {fieldErrors.phone ? (
                    <p className="mt-1 text-[11px] text-[#991b1b]">{fieldErrors.phone}</p>
                  ) : (
                    <p className="mt-1 text-[10px] text-[#5f5443]">
                      Saved for demo record only (no WhatsApp message is sent).
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label htmlFor="customer-address" className="block text-xs font-semibold text-[#221c14]">
                    Complete Delivery Address *
                  </label>
                  <input
                    id="customer-address"
                    type="text"
                    required
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      if (fieldErrors.address) setFieldErrors((p) => ({ ...p, address: undefined }));
                    }}
                    aria-invalid={Boolean(fieldErrors.address)}
                    placeholder="House/Flat, street, block, area"
                    className="mt-1.5 h-11 w-full border border-[#d4af37]/75 bg-white px-3 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:outline-none"
                  />
                  {fieldErrors.address && (
                    <p className="mt-1 text-[11px] text-[#991b1b]">{fieldErrors.address}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="customer-city" className="block text-xs font-semibold text-[#221c14]">
                    City *
                  </label>
                  <input
                    id="customer-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      if (fieldErrors.city) setFieldErrors((p) => ({ ...p, city: undefined }));
                    }}
                    aria-invalid={Boolean(fieldErrors.city)}
                    placeholder="e.g. Lahore"
                    className="mt-1.5 h-11 w-full border border-[#d4af37]/75 bg-white px-3 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:outline-none"
                  />
                  {fieldErrors.city && (
                    <p className="mt-1 text-[11px] text-[#991b1b]">{fieldErrors.city}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="customer-notes" className="block text-xs font-semibold text-[#221c14]">
                  Gift Note or Delivery Instructions (Optional)
                </label>
                <textarea
                  id="customer-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional card message or delivery preference"
                  className="mt-1.5 w-full border border-[#d4af37]/75 bg-white p-3 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:outline-none"
                />
              </div>
            </form>
          )}

          {step === 'summary' && (
            <div className="space-y-6">
              <div className="border border-[#e4cfa0] bg-[#fdfbf6] p-4 text-xs text-[#4a4134]">
                Please review your customer details, product name, quantity, and PKR total below, then click <strong>Confirm Order</strong> to generate your unique Order ID.
              </div>

              <div className="grid grid-cols-1 gap-6 border-b border-[#e4cfa0] pb-6 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold text-[#8f6814]">Customer &amp; WhatsApp Contact</h3>
                  <p className="mt-2 text-sm font-medium text-[#221c14]">{fullName}</p>
                  <p className="mt-1 text-sm text-[#4a4134] tabular-nums">{phone}</p>
                  <p className="mt-1 text-[11px] text-[#5f5443]">Booking Channel: {bookingSource}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#8f6814]">Complete Delivery Address</h3>
                  <p className="mt-2 text-sm text-[#4a4134]">{address}</p>
                  <p className="text-sm text-[#4a4134]">{city}</p>
                  {notes && (
                    <p className="mt-2 text-xs italic text-[#5f5443]">Note: {notes}</p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#8f6814]">Complete Order Summary</h3>
                <ul className="mt-3 divide-y divide-[#f0e5cc] text-sm">
                  {lineItems.map((item) => (
                    <li key={item.productId} className="flex justify-between py-2.5">
                      <div>
                        <p className="font-medium text-[#221c14]">{item.name}</p>
                        <p className="text-xs text-[#5f5443]">
                          {item.category} · {formatPkr(item.pricePkr)} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-semibold text-[#9c7316] tabular-nums">
                        {formatPkr(item.pricePkr * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <dl className="mt-4 space-y-2 border-t border-[#e4cfa0] pt-4 text-sm">
                  <div className="flex justify-between text-[#5f5443]">
                    <dt>Subtotal ({totalUnits} item{totalUnits === 1 ? '' : 's'})</dt>
                    <dd className="tabular-nums">{formatPkr(subtotalPkr)}</dd>
                  </div>
                  <div className="flex justify-between text-[#5f5443]">
                    <dt>Delivery (Pakistan)</dt>
                    <dd className="tabular-nums">
                      {shippingPkr === 0 ? 'Free' : formatPkr(shippingPkr)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-[#5f5443]">
                    <dt>Payment Method</dt>
                    <dd>Demo Cash on Delivery Request</dd>
                  </div>
                  <div className="flex justify-between border-t border-[#d4af37] pt-3 text-base font-bold text-[#7c590f]">
                    <dt>Total Amount (PKR)</dt>
                    <dd className="tabular-nums">{formatPkr(totalPkr)}</dd>
                  </div>
                </dl>
              </div>

              <div className="border border-[#e4cfa0] bg-[#f7f0e1] p-4 text-xs leading-relaxed text-[#4a4134]">
                <strong className="text-[#7c590f]">Important:</strong> Confirming saves this demo order in the Admin Dashboard inside your browser&apos;s <code className="font-mono text-[11px]">localStorage</code>. No message is sent through WhatsApp and no online payment is processed.
              </div>
            </div>
          )}

          {step === 'confirmed' && confirmedOrder && (
            <div className="py-4 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#c99d28]" strokeWidth={1.6} aria-hidden="true" />
              <div className="mt-4 inline-flex items-center gap-2 border border-[#d4af37] bg-[#f7f0e1] px-4 py-2">
                <span className="font-mono text-xs font-semibold tracking-wider text-[#221c14]">
                  Order ID: {confirmedOrder.id}
                </span>
                <button
                  type="button"
                  onClick={handleCopyOrderId}
                  aria-label="Copy Order ID"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8f6814] hover:text-[#221c14]"
                >
                  {copiedId ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </button>
              </div>

              <h3 className="gold-heading mt-3 font-serif text-3xl font-semibold">
                Thank You — Order Confirmed
              </h3>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#4a4134]">
                Thank you, {confirmedOrder.customer.fullName}. Your demo order totaling{' '}
                <strong className="font-bold text-[#9c7316] tabular-nums">
                  {formatPkr(confirmedOrder.totalPkr)}
                </strong>{' '}
                has been saved in the <strong>Admin Dashboard</strong>. No message was sent through WhatsApp and no payment was charged.
              </p>

              <div className="mx-auto mt-6 max-w-md border border-[#e4cfa0] bg-[#fdfbf6] p-4 text-left text-xs text-[#4a4134]">
                <p className="font-semibold text-[#7c590f]">Booking Receipt Summary</p>
                <p className="mt-1 text-[#5f5443]">
                  WhatsApp Phone: <span className="tabular-nums">{confirmedOrder.customer.phone}</span>
                </p>
                <p className="text-[#5f5443]">
                  Address: {confirmedOrder.customer.address}, {confirmedOrder.customer.city}
                </p>
                <ul className="mt-3 space-y-1.5 border-t border-[#e4cfa0] pt-2.5">
                  {confirmedOrder.items.map((item) => (
                    <li key={item.productId} className="flex justify-between">
                      <span>
                        {item.name} × {item.quantity}
                      </span>
                      <span className="font-semibold text-[#9c7316] tabular-nums">
                        {formatPkr(item.pricePkr * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e4cfa0] bg-[#fdfbf6] px-6 py-4">
          {step === 'form' && (
            <>
              <p className="text-xs text-[#5f5443] tabular-nums">
                Estimated Total: <strong className="text-[#9c7316]">{formatPkr(totalPkr)}</strong>
              </p>
              <button
                type="submit"
                form="demo-order-form"
                disabled={lineItems.length === 0}
                className="gold-btn min-h-[42px] px-6 text-xs font-semibold tracking-wide"
              >
                Review Order Summary
              </button>
            </>
          )}

          {step === 'summary' && (
            <>
              <button
                type="button"
                onClick={() => setStep('form')}
                className="gold-outline-btn inline-flex min-h-[42px] items-center gap-1.5 px-4 text-xs font-semibold"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to Edit
              </button>
              <button
                type="button"
                onClick={handleFinalConfirm}
                className="gold-btn min-h-[42px] px-6 text-xs font-semibold tracking-wide"
              >
                Confirm Order
              </button>
            </>
          )}

          {step === 'confirmed' && (
            <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
                className="gold-outline-btn min-h-[42px] px-5 text-xs font-semibold"
              >
                View in Admin Dashboard
              </button>
              <button
                type="button"
                onClick={onClose}
                className="gold-btn min-h-[42px] px-6 text-xs font-semibold"
              >
                Continue Shopping
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
