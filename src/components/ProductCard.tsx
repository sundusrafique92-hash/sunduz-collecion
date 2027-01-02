import { Heart, ShoppingBag, Star } from 'lucide-react';
import { Product } from '../types';
import { formatPkr } from '../utils/storage';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onToggleWishlist: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onBuyNow: (product: Product) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  onToggleWishlist,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
}: ProductCardProps) {
  const outOfStock = product.stockQuantity <= 0;
  const pricePending = product.pricePkr <= 0;
  const rating = product.rating ?? 4.8;
  const reviewCount = product.reviewCount ?? 18;
  const fullStars = Math.round(rating);

  return (
    <article className="luxury-card group flex flex-col border border-[#e8d8b5] bg-[#fdfbf6] p-3">
      {/* Product Image Area with Wishlist Toggle */}
      <div className="relative aspect-square w-full overflow-hidden border border-[#efe3c8] bg-white">
        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          aria-label={`View details for ${product.name}`}
          className="block h-full w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99d28]"
        >
          <ProductVisual
            product={product}
            className="object-center transition-transform duration-500 ease-out group-hover:scale-[1.05]"
          />
        </button>

        {/* Quiet Corner Label (max 1 subtle tag) */}
        {outOfStock ? (
          <span className="pointer-events-none absolute left-3 top-3 bg-[#1f1910]/85 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[#f5e6bf]">
            Sold Out
          </span>
        ) : product.isBestSeller ? (
          <span className="pointer-events-none absolute left-3 top-3 bg-[#fdfbf6]/92 px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] text-[#7c590f]">
            Best Seller
          </span>
        ) : null}

        {/* Wishlist Heart Affordance */}
        <button
          type="button"
          onClick={() => onToggleWishlist(product)}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={isWishlisted}
          className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center border border-[#e4cfa0] bg-[#fdfbf6]/95 text-[#8f6814] transition-colors hover:border-[#b88b1e] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99d28]"
        >
          <Heart
            className={`h-4 w-4 transition-transform duration-200 ${
              isWishlisted ? 'scale-110 fill-[#d4af37] text-[#b88b1e]' : 'text-[#7c590f]'
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Unboxed Clean Product Details */}
      <div className="mt-4 flex flex-1 flex-col px-1 pb-1">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#5f5443]">
          <p className="truncate tracking-wide">
            <span className="font-semibold text-[#9c7316]">{product.category}</span>
            <span aria-hidden="true" className="mx-1.5 text-[#d4af37]">·</span>
            <span className={outOfStock ? 'font-medium text-[#8c2d19]' : 'tabular-nums'}>
              {outOfStock ? 'Out of Stock' : `${product.stockQuantity} in stock`}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          className="mt-1.5 line-clamp-1 text-left font-serif text-[19px] font-semibold leading-snug text-[#221c14] transition-colors hover:text-[#8f6814]"
        >
          {product.name}
        </button>

        {/* Gold Star Rating & Price Row */}
        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
            <div className="flex items-center gap-0.5">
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
            </div>
            <span className="ml-1 text-[11px] text-[#5f5443] tabular-nums">
              {rating.toFixed(1)} ({reviewCount})
            </span>
          </div>

          <span className="shrink-0 text-[13px] font-bold text-[#8f6814] tabular-nums">
            {pricePending ? 'Price soon' : formatPkr(product.pricePkr)}
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#5f5443]">
          {product.description}
        </p>

        {/* Actions */}
        <div className="mt-auto flex items-center gap-2 pt-5">
          {pricePending ? (
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className="gold-outline-btn inline-flex min-h-[42px] flex-1 items-center justify-center whitespace-nowrap px-4 text-xs font-semibold tracking-wide"
            >
              View Details
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => onAddToCart(product)}
                aria-label={`Add ${product.name} to cart`}
                className="gold-btn inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-4 text-xs font-semibold tracking-wide"
              >
                <ShoppingBag className="h-3.5 w-3.5 text-[#1f1910]" aria-hidden="true" />
                {outOfStock ? 'Out of Stock' : 'Add to Cart'}
              </button>
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => onBuyNow(product)}
                className="gold-outline-btn inline-flex min-h-[42px] items-center justify-center whitespace-nowrap px-4 text-xs font-semibold disabled:opacity-50"
              >
                Buy Now
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
