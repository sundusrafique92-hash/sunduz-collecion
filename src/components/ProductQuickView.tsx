import { useEffect, useState } from 'react';
import { MessageSquare, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { Product } from '../types';
import { formatPkr } from '../utils/storage';
import { ProductVisual } from './ProductVisual';

interface ProductQuickViewProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
  onAskAboutProduct: (product: Product) => void;
}

export function ProductQuickView({
  product,
  onClose,
  onAddToCart,
  onBuyNow,
  onAskAboutProduct,
}: ProductQuickViewProps) {
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setQuantity(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  const isOutOfStock = product.stockQuantity <= 0;
  const maxQty = Math.max(1, product.stockQuantity);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#221c14]/35 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-up relative grid w-full max-w-4xl grid-cols-1 overflow-hidden border border-[#d4af37]/80 bg-white shadow-xl md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product preview"
          className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center border border-[#d4af37] bg-[#fdfbf6]/95 text-[#7c590f] transition-colors hover:bg-[#d4af37] hover:text-[#1f1910] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99d28]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="aspect-[4/3] w-full bg-[#f7f0e1] md:aspect-auto md:h-full">
          <ProductVisual product={product} />
        </div>

        <div className="flex flex-col justify-between p-6 sm:p-8 lg:p-10">
          <div>
            <p className="text-xs tracking-wide text-[#8f6814]">
              {product.category}
              <span aria-hidden="true" className="mx-2 text-[#d4af37]">·</span>
              <span className="font-mono text-[11px] text-[#5f5443]">{product.sku}</span>
            </p>

            <h2
              id="quick-view-title"
              className="gold-heading mt-3 font-serif text-3xl font-semibold leading-tight"
            >
              {product.name}
            </h2>

            <p className="mt-3 text-xl font-bold text-[#9c7316] tabular-nums">
              {formatPkr(product.pricePkr)}
            </p>

            <div className="my-6 h-px bg-[#e4cfa0]" />

            <p className="text-sm leading-relaxed text-[#4a4134]">
              {product.description}
            </p>

            <dl className="mt-6 space-y-2 border-t border-[#f0e5cc] pt-4 text-xs text-[#5f5443]">
              <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                <dt className="font-medium text-[#221c14]">Availability</dt>
                <dd className={isOutOfStock ? 'font-medium text-[#991b1b]' : 'tabular-nums'}>
                  {isOutOfStock
                    ? 'Out of Stock'
                    : `${product.stockQuantity} in stock`}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                <dt className="font-medium text-[#221c14]">Delivery (Pakistan)</dt>
                <dd>Rs. 250 · Free on Rs. 5,000+</dd>
              </div>
            </dl>
          </div>

          <div className="mt-8 space-y-2.5">
            {isOutOfStock ? (
              <div className="border border-[#e9bcbc] bg-[#fdf2f2] px-4 py-3 text-center text-xs font-medium text-[#991b1b]">
                Currently out of stock. Ask our assistant for similar options.
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-[#d4af37] bg-[#fdfbf6]">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-11 w-10 items-center justify-center text-[#7c590f] transition-colors hover:bg-[#f7f0e1]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-semibold text-[#221c14] tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    className="flex h-11 w-10 items-center justify-center text-[#7c590f] transition-colors hover:bg-[#f7f0e1]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onBuyNow(product, quantity);
                  }}
                  className="gold-btn flex h-11 flex-1 items-center justify-center px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99d28]"
                >
                  Buy Now · {formatPkr(product.pricePkr * quantity)}
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => {
                  onAddToCart(product, quantity);
                  onClose();
                }}
                className="gold-outline-btn flex h-10 w-full items-center justify-center gap-2 px-4 text-xs font-semibold tracking-wide disabled:opacity-50"
              >
                <ShoppingBag className="h-3.5 w-3.5 text-[#b88b1e]" aria-hidden="true" />
                Add to Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAskAboutProduct(product);
                }}
                className="flex h-10 w-full items-center justify-center gap-2 border border-[#e4cfa0] bg-[#f7f0e1] px-4 text-xs font-semibold tracking-wide text-[#7c590f] transition-colors hover:border-[#c99d28] hover:bg-[#efe3c8]"
              >
                <MessageSquare className="h-3.5 w-3.5 text-[#b88b1e]" aria-hidden="true" />
                Ask AI Assistant
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
