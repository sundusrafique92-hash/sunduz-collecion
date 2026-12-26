import { useEffect } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { FLAT_SHIPPING_RATE_PKR, FREE_SHIPPING_THRESHOLD_PKR } from '../data/catalog';
import { CartItem, Product } from '../types';
import { formatPkr } from '../utils/storage';
import { ProductVisual } from './ProductVisual';

interface CartDrawerProps {
  open: boolean;
  cart: CartItem[];
  products: Product[];
  onClose: () => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onProceedToCheckout: () => void;
}

export function CartDrawer({
  open,
  cart,
  products,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
}: CartDrawerProps) {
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
  const detailedItems = cart
    .map((item) => {
      const product = productMap.get(item.productId);
      return product ? { product, quantity: item.quantity } : null;
    })
    .filter((entry): entry is { product: Product; quantity: number } => entry !== null);

  const subtotalPkr = detailedItems.reduce(
    (sum, entry) => sum + entry.product.pricePkr * entry.quantity,
    0,
  );
  const qualifiesForFreeShipping = subtotalPkr >= FREE_SHIPPING_THRESHOLD_PKR;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_PKR - subtotalPkr);
  const shippingPkr =
    detailedItems.length === 0 ? 0 : qualifiesForFreeShipping ? 0 : FLAT_SHIPPING_RATE_PKR;
  const totalPkr = subtotalPkr + shippingPkr;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#221c14]/30 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
      onClick={onClose}
    >
      <aside
        className="animate-drawer-in flex h-full w-full max-w-md flex-col border-l border-[#d4af37]/70 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#e4cfa0] bg-[#fdfbf6] px-6 py-5">
          <div>
            <h2 className="gold-heading font-serif text-2xl font-semibold">Your Bag</h2>
            <p className="text-xs text-[#5f5443] tabular-nums">
              {detailedItems.reduce((sum, i) => sum + i.quantity, 0)} item(s)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="flex h-10 w-10 items-center justify-center border border-[#d4af37] bg-white text-[#7c590f] transition-colors hover:bg-[#d4af37] hover:text-[#1f1910]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {detailedItems.length > 0 && (
          <div className="border-b border-[#e4cfa0] bg-[#f7f0e1] px-6 py-3 text-xs text-[#4a4134]">
            {qualifiesForFreeShipping ? (
              <span className="font-medium text-[#7c590f]">Free delivery across Pakistan unlocked.</span>
            ) : (
              <span>
                Add{' '}
                <strong className="font-semibold text-[#9c7316] tabular-nums">
                  {formatPkr(remainingForFreeShipping)}
                </strong>{' '}
                more for free delivery (orders {formatPkr(FREE_SHIPPING_THRESHOLD_PKR)}+).
              </span>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {detailedItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <ShoppingBag className="h-8 w-8 text-[#d4af37]" strokeWidth={1.4} aria-hidden="true" />
              <p className="gold-heading mt-4 font-serif text-xl font-semibold">Your bag is empty</p>
              <p className="mt-2 max-w-[260px] text-xs leading-relaxed text-[#5f5443]">
                Add products from the collection to place an order in PKR.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="gold-btn mt-6 px-5 py-2.5 text-xs font-semibold tracking-wide"
              >
                Continue Browsing
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#f0e5cc]">
              {detailedItems.map(({ product, quantity }) => (
                <li key={product.id} className="flex gap-4 py-4 first:pt-0">
                  <div className="h-20 w-24 shrink-0 overflow-hidden border border-[#e4cfa0] bg-[#fdfbf6]">
                    <ProductVisual product={product} />
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-medium text-[#8f6814]">{product.category}</p>
                        <h3 className="text-sm font-semibold leading-snug text-[#221c14]">
                          {product.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="p-1 text-[#7c6d54] transition-colors hover:text-[#991b1b]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center border border-[#d4af37] bg-[#fdfbf6]">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${product.name}`}
                          onClick={() => onUpdateQuantity(product.id, quantity - 1)}
                          className="flex h-8 w-8 items-center justify-center text-[#7c590f] hover:bg-[#f7f0e1]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold text-[#221c14] tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${product.name}`}
                          onClick={() =>
                            onUpdateQuantity(
                              product.id,
                              Math.min(Math.max(1, product.stockQuantity), quantity + 1),
                            )
                          }
                          className="flex h-8 w-8 items-center justify-center text-[#7c590f] hover:bg-[#f7f0e1]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-[#9c7316] tabular-nums">
                        {formatPkr(product.pricePkr * quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {detailedItems.length > 0 && (
          <div className="border-t border-[#e4cfa0] bg-[#fdfbf6] px-6 py-5">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between text-[#5f5443]">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{formatPkr(subtotalPkr)}</dd>
              </div>
              <div className="flex justify-between text-[#5f5443]">
                <dt>Delivery (Pakistan)</dt>
                <dd className="tabular-nums">
                  {shippingPkr === 0 ? 'Free' : formatPkr(shippingPkr)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#e4cfa0] pt-3 text-base font-bold text-[#7c590f]">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatPkr(totalPkr)}</dd>
              </div>
            </dl>
            <p className="mt-3 text-[11px] leading-relaxed text-[#5f5443]">
              Demo order booking only. No real payment or WhatsApp integration is configured.
            </p>
            <button
              type="button"
              onClick={onProceedToCheckout}
              className="gold-btn mt-4 flex h-12 w-full items-center justify-center text-sm font-semibold tracking-wide"
            >
              Proceed to Order Booking
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
