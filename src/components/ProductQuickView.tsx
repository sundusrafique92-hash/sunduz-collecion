import { useEffect, useState } from 'react';
import { Heart, MessageCircle, MessageSquare, Minus, Plus, ShoppingBag, Star, X } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/catalog';
import { Product } from '../types';
import { formatPkr } from '../utils/storage';
import { ProductVisual } from './ProductVisual';

interface ProductQuickViewProps {
  product: Product | null;
  isWishlisted: boolean;
  onToggleWishlist: (product: Product) => void;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
  onAskAboutProduct: (product: Product) => void;
}

export function ProductQuickView({
  product,
  isWishlisted,
  onToggleWishlist,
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
  const pricePending = product.pricePkr <= 0;
  const maxQty = Math.max(1, product.stockQuantity);
  const rating = product.rating ?? 4.8;
  const reviewCount = product.reviewCount ?? 18;
  const fullStars = Math.round(rating);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#221c14]/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-up relative grid w-full max-w-4xl grid-cols-1 overflow-hidden border border-[#d4af37]/80 bg-white shadow-xl md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute right-4 top-4 z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleWishlist(product)}
            aria-label={
              isWishlisted
                ? `Remove ${product.name} from wishlist`
                : `Add ${product.name} to wishlist`
            }
            aria-pressed={isWishlisted}
            className="flex h-10 w-10 items-center justify-center border border-[#d4af37] bg-[#fdfbf6]/95 text-[#7c590f] transition-colors hover:bg-[#f7f0e1]"
          >
            <Heart
              className={`h-4 w-4 ${
                isWishlisted ? 'fill-[#d4af37] text-[#b88b1e]' : 'text-[#7c590f]'
              }`}
            />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product preview"
            className="flex h-10 w-10 items-center justify-center border border-[#d4af37] bg-[#fdfbf6]/95 text-[#7c590f] transition-colors hover:bg-[#d4af37] hover:text-[#1f1910] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99d28]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="aspect-square w-full bg-[#f7f0e1] md:aspect-auto md:h-full">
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
              className="gold-heading mt-3 pr-16 font-serif text-3xl font-semibold leading-tight"
            >
              {product.name}
            </h2>

            <div className="mt-3 flex flex-wrap items-center gap-4">
              <p className="text-xl font-bold text-[#8f6814] tabular-nums">
                {pricePending ? 'Price coming soon' : formatPkr(product.pricePkr)}
              </p>
              <div className="flex items-center gap-1" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star
                    key={idx}
                    className={`h-3.5 w-3.5 ${
                      idx < fullStars
                        ? 'fill-[#d4af37] text-[#c89d28]'
                        : 'fill-transparent text-[#d8c8a2]'
                    }`}
                    aria-hidden="true"
                  />
                ))}
                <span className="ml-1 text-xs text-[#5f5443] tabular-nums">
                  {rating.toFixed(1)} ({reviewCount})
                </span>
              </div>
            </div>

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
            {pricePending ? (
              <div className="space-y-3">
                <div className="border border-[#e4cfa0] bg-[#fdfbf6] px-4 py-3 text-center text-xs font-medium text-[#7c590f]">
                  Price will be updated shortly. Save to your wishlist or inquire below.
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <a
                    href={buildWhatsAppUrl(
                      `Assalam-o-Alaikum Sunduz Collection! Please share the price for:\n${product.name} (SKU: ${product.sku})`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gold-btn flex h-11 w-full items-center justify-center gap-2 px-4 text-xs font-semibold"
                  >
                    <MessageCircle className="h-4 w-4 text-[#1f1910]" aria-hidden="true" />
                    Ask Price on WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onAskAboutProduct(product);
                    }}
                    className="gold-outline-btn flex h-11 w-full items-center justify-center gap-2 px-4 text-xs font-semibold"
                  >
                    <MessageSquare className="h-4 w-4 text-[#8f6814]" aria-hidden="true" />
                    Ask AI Assistant
                  </button>
                </div>
              </div>
            ) : isOutOfStock ? (
              <div className="border border-[#e9bcbc] bg-[#fdf2f2] px-4 py-3 text-center text-xs font-medium text-[#991b1b]">
                Currently out of stock. Ask our assistant for similar options.
              </div>
            ) : (
              <>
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

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(product, quantity);
                      onClose();
                    }}
                    className="gold-outline-btn flex h-10 w-full items-center justify-center gap-2 px-4 text-xs font-semibold tracking-wide"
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

                <a
                  href={buildWhatsAppUrl(
                    `Assalam-o-Alaikum Sunduz Collection! I would like to order:\n${product.name} (SKU: ${product.sku})\nQty: ${quantity}\nPrice: ${formatPkr(product.pricePkr * quantity)}`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-10 w-full items-center justify-center gap-2 border border-[#d4af37]/80 bg-white px-4 text-xs font-semibold tracking-wide text-[#7c590f] transition-colors hover:border-[#b88b1e] hover:bg-[#fdfbf6] hover:text-[#221c14]"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#b88b1e]" aria-hidden="true" />
                  Order on WhatsApp
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
