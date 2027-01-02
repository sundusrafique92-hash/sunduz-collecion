import { useMemo, useState } from 'react';
import { ArrowLeft, Heart, PackagePlus, Search, X } from 'lucide-react';
import {
  FEATURED_COLLECTIONS,
  inferJewelrySubCategory,
  JEWELRY_SECTIONS,
  SHOP_ALL_BANNER_URL,
  SPECIAL_GIFT_BANNER_URL,
} from '../data/catalog';
import { Product, ProductCategory } from '../types';
import { ProductCard } from './ProductCard';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating-desc';

interface CategoryPageProps {
  mode: 'shop' | 'category' | 'wishlist';
  category?: ProductCategory;
  products: Product[];
  wishlistIds: string[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onToggleWishlist: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onBackHome: () => void;
  onOpenShopAll: () => void;
  onOpenAssistant: () => void;
  onOpenContact: () => void;
}

const CATEGORY_COPY: Record<ProductCategory, { eyebrow: string; title: string; subtitle: string }> = {
  'Gift Boxes': {
    eyebrow: 'Signature Presentation',
    title: 'Luxury Gift Boxes',
    subtitle: 'Ivory and champagne keepsake boxes tied with satin gold ribbon—ready for weddings, Eid, and heartfelt gifting.',
  },
  Jewelry: {
    eyebrow: 'Timeless Radiance',
    title: 'Jewelry',
    subtitle: 'Explore separate curated sections for Bangles, Rings, Locket Sets, Earrings, and Bracelets crafted in warm golden finishes.',
  },
  Bags: {
    eyebrow: 'Evening Grace',
    title: 'Bags',
    subtitle: 'Structured quilted clutches and shoulder bags accented with warm antique gold clasps and woven chain straps.',
  },
  Watches: {
    eyebrow: 'Refined Timepieces',
    title: 'Watches',
    subtitle: 'Delicate gold mesh and sculpted bangle watches featuring minimalist mother-of-pearl dials.',
  },
  'Fashion Accessories': {
    eyebrow: 'Finishing Touches',
    title: 'Accessories',
    subtitle: 'Silk-feel ivory scarves with golden borders, open cuffs, and coordinated styling accents.',
  },
};

export function CategoryPage({
  mode,
  category,
  products,
  wishlistIds,
  searchQuery,
  onSearchChange,
  onToggleWishlist,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  onBackHome,
  onOpenShopAll,
  onOpenAssistant,
  onOpenContact,
}: CategoryPageProps) {
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const wishlistSet = useMemo(() => new Set(wishlistIds), [wishlistIds]);

  const headerMeta = useMemo(() => {
    if (mode === 'wishlist') {
      return {
        eyebrow: 'Saved Favorites',
        title: 'Your Wishlist',
        subtitle: 'Pieces you saved with the golden heart so you can return, compare, or add them to your cart anytime.',
        bannerImage: undefined as string | undefined,
      };
    }
    if (mode === 'category' && category) {
      const card = FEATURED_COLLECTIONS.find((c) => c.category === category);
      return {
        ...CATEGORY_COPY[category],
        bannerImage:
          category === 'Gift Boxes' ? SPECIAL_GIFT_BANNER_URL : card?.imageUrl,
      };
    }
    return {
      eyebrow: 'Complete Boutique Catalog · PKR',
      title: 'Shop All Pieces',
      subtitle: 'Browse our entire collection of luxury gift boxes, jewelry, evening bags, gold watches, and accessories across Pakistan.',
      bannerImage: SHOP_ALL_BANNER_URL,
    };
  }, [mode, category]);

  const visibleProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const base = products.filter((product) => {
      const matchesMode =
        mode === 'wishlist'
          ? wishlistSet.has(product.id)
          : mode === 'category' && category
            ? product.category === category
            : true;

      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        (product.subCategory?.toLowerCase().includes(query) ?? false) ||
        product.description.toLowerCase().includes(query);

      return matchesMode && matchesSearch;
    });

    if (sortBy === 'price-asc') {
      return [...base].sort((a, b) => a.pricePkr - b.pricePkr);
    }
    if (sortBy === 'price-desc') {
      return [...base].sort((a, b) => b.pricePkr - a.pricePkr);
    }
    if (sortBy === 'rating-desc') {
      return [...base].sort((a, b) => (b.rating ?? 4.8) - (a.rating ?? 4.8));
    }
    return base;
  }, [products, mode, category, wishlistSet, searchQuery, sortBy]);

  const isJewelryPage = mode === 'category' && category === 'Jewelry';

  const jewelryGroups = useMemo(() => {
    if (!isJewelryPage) return null;
    const isSearching = Boolean(searchQuery.trim());
    const sections = JEWELRY_SECTIONS.map((meta) => ({
      ...meta,
      items: visibleProducts.filter((p) => inferJewelrySubCategory(p) === meta.subCategory),
    })).filter((section) => (isSearching ? section.items.length > 0 : true));

    const assignedIds = new Set(sections.flatMap((s) => s.items.map((i) => i.id)));
    const otherItems = visibleProducts.filter((p) => !assignedIds.has(p.id));
    if (otherItems.length > 0) {
      sections.push({
        id: 'jewelry-more',
        subCategory: 'Locket Sets',
        title: 'More Jewelry',
        subtitle: 'Additional curated pieces from our jewelry collection.',
        imageUrl: '',
        alt: '',
        items: otherItems,
      });
    }
    return sections;
  }, [isJewelryPage, visibleProducts, searchQuery]);

  return (
    <main className="min-h-[65vh] bg-white">
      {/* Full-Width Bright Luxury Banner */}
      {headerMeta.bannerImage ? (
        <section className="relative flex min-h-[290px] w-full items-center overflow-hidden border-b border-[#e4cfa0] bg-[#fdfbf6] sm:min-h-[340px] lg:min-h-[400px]">
          <img
            src={headerMeta.bannerImage}
            alt={headerMeta.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-right brightness-[1.05] contrast-[1.05]"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,#faf5ea_0%,rgba(250,245,234,0.94)_24%,rgba(250,245,234,0.72)_40%,rgba(250,245,234,0.25)_56%,rgba(250,245,234,0)_72%)]"
            aria-hidden="true"
          />

          <div className="relative mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <div className="max-w-lg">
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7c590f] transition-colors hover:text-[#221c14]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to Home
              </button>

              <p className="mt-5 text-[11px] font-semibold tracking-[0.2em] text-[#8f6814]">
                {headerMeta.eyebrow}
              </p>
              <h1 className="gold-heading mt-2 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">
                {headerMeta.title}
              </h1>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#3a3125]">
                {headerMeta.subtitle}
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section className="overflow-hidden border-b border-[#e4cfa0] bg-gradient-to-b from-[#fdfbf6] to-[#f7f0e1]">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8f6814] transition-colors hover:text-[#221c14]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Home
            </button>

            <p className="mt-5 text-[11px] font-semibold tracking-[0.2em] text-[#9c7316]">
              {headerMeta.eyebrow}
            </p>
            <h1 className="gold-heading mt-2 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">
              {headerMeta.title}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#4a4134]">
              {headerMeta.subtitle}
            </p>
          </div>
        </section>
      )}

      {/* Circular "Find Your Perfect Piece" Category Showcase on Jewelry Page (Jewelry only) */}
      {isJewelryPage && (
        <section className="border-b border-[#efe3c8] bg-white">
          <div className="mx-auto max-w-5xl px-4 py-12 text-center sm:px-6 lg:px-8 lg:py-16">
            <p className="text-[11px] font-semibold tracking-[0.22em] text-[#9c7316]">
              BROWSE BY CATEGORY
            </p>
            <h2 className="gold-heading mt-2 font-serif text-3xl font-semibold sm:text-4xl">
              Find Your Perfect Piece
            </h2>

            <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 lg:gap-6">
              {[
                {
                  id: 'jewelry-locket-sets',
                  label: 'Necklaces',
                  imageUrl: '/src/assets/images/product_jewelry_necklace_1798134493535.jpg',
                  alt: 'Necklace and locket sets',
                },
                {
                  id: 'jewelry-earrings',
                  label: 'Earrings',
                  imageUrl: '/src/assets/images/product_jewelry_earrings_1798134493343.jpg',
                  alt: 'Pearl hoop earrings',
                },
                {
                  id: 'jewelry-rings',
                  label: 'Rings',
                  imageUrl: '/src/assets/images/product_jewelry_ring_set_1798135004002.jpg',
                  alt: 'Gold signet and pearl rings',
                },
                {
                  id: 'jewelry-bracelets',
                  label: 'Bracelets',
                  imageUrl: '/src/assets/images/product_jewelry_bracelet_1798135002948.jpg',
                  alt: 'Delicate pearl chain bracelets',
                },
                {
                  id: 'jewelry-bangles',
                  label: 'Bangles',
                  imageUrl: '/src/assets/images/product_jewelry_bangles_1798135002116.jpg',
                  alt: 'Sculpted gold bangle stacks',
                },
              ].map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (searchQuery.trim()) onSearchChange('');
                    window.setTimeout(() => {
                      const el = document.getElementById(item.id);
                      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 40);
                  }}
                  className={`group flex flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c99d28] ${
                    idx === 4 ? 'col-span-2 sm:col-span-1' : ''
                  }`}
                >
                  <div className="relative aspect-square w-full max-w-[148px] overflow-hidden rounded-full border border-[#e4cfa0] bg-[#f5efe4] shadow-[0_6px_18px_rgba(184,139,30,0.08)] transition-all duration-300 group-hover:-translate-y-1 group-hover:border-[#b88b1e] group-hover:shadow-[0_12px_26px_rgba(184,139,30,0.2)]">
                    <img
                      src={item.imageUrl}
                      alt={item.alt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.08]"
                    />
                  </div>
                  <span className="mt-3.5 text-sm font-semibold text-[#221c14] transition-colors group-hover:text-[#8f6814]">
                    {item.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Clean Toolbar + Products (Grouped into Bangles, Rings, Necklace & Locket Sets, Earrings & Bracelets on Jewelry page) */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="flex flex-col justify-between gap-4 border-b border-[#e4cfa0] pb-6 sm:flex-row sm:items-center">
          <p className="text-xs font-medium text-[#5f5443] tabular-nums">
            Showing {visibleProducts.length}{' '}
            {visibleProducts.length === 1 ? 'piece' : 'pieces'}
            {searchQuery.trim() ? ` for "${searchQuery.trim()}"` : ''}
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b88b1e]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search pieces..."
                aria-label={`Search ${headerMeta.title}`}
                className="h-10 w-full border border-[#d4af37]/75 bg-[#fdfbf6] pl-9 pr-8 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5f5443] hover:text-[#221c14]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className="h-10 border border-[#d4af37]/75 bg-[#fdfbf6] px-3 text-xs font-semibold text-[#4a4134] focus:border-[#b88b1e] focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="rating-desc">Sort: Highest Rated</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {visibleProducts.length === 0 ? (
          <div className="mt-10 border border-[#e4cfa0] bg-[#fdfbf6] px-6 py-20 text-center">
            {mode === 'wishlist' ? (
              <Heart className="mx-auto h-9 w-9 text-[#d4af37]" strokeWidth={1.4} aria-hidden="true" />
            ) : (
              <PackagePlus className="mx-auto h-9 w-9 text-[#d4af37]" strokeWidth={1.4} aria-hidden="true" />
            )}
            <h2 className="gold-heading mt-4 font-serif text-3xl font-semibold">
              {mode === 'wishlist'
                ? 'Your wishlist is empty'
                : searchQuery.trim()
                  ? 'No matching pieces found'
                  : 'New pieces arriving soon'}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#5f5443]">
              {mode === 'wishlist'
                ? 'Tap the golden heart on any product to save your favorites here.'
                : searchQuery.trim()
                  ? 'Try clearing your search or browse our full collection.'
                  : 'We are updating this collection. Explore all available pieces or reach out via Contact Us.'}
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              {searchQuery.trim() ? (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="gold-btn min-h-[42px] px-6 text-xs font-semibold tracking-wide"
                >
                  Clear Search
                </button>
              ) : mode !== 'shop' ? (
                <button
                  type="button"
                  onClick={onOpenShopAll}
                  className="gold-btn min-h-[42px] px-6 text-xs font-semibold tracking-wide"
                >
                  Browse All Pieces
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenContact}
                  className="gold-btn min-h-[42px] px-6 text-xs font-semibold tracking-wide"
                >
                  Contact Us
                </button>
              )}
              <button
                type="button"
                onClick={onOpenAssistant}
                className="gold-outline-btn min-h-[42px] px-6 text-xs font-semibold tracking-wide"
              >
                Ask AI Assistant
              </button>
            </div>
          </div>
        ) : isJewelryPage && jewelryGroups ? (
          <div className="mt-10 space-y-16">
            {jewelryGroups.map((group) => (
              <section key={group.id} id={group.id} className="scroll-mt-28">
                <div className="flex flex-col justify-between gap-2 border-b border-[#e4cfa0] pb-4 sm:flex-row sm:items-end">
                  <div>
                    <h2 className="gold-heading font-serif text-3xl font-semibold">
                      {group.title}
                    </h2>
                    <p className="mt-1 text-xs text-[#5f5443]">{group.subtitle}</p>
                  </div>
                  <p className="text-xs font-medium text-[#7c590f] tabular-nums">
                    {group.items.length} {group.items.length === 1 ? 'piece' : 'pieces'}
                  </p>
                </div>

                {group.items.length === 0 ? (
                  <div className="mt-7 border border-dashed border-[#e4cfa0] bg-[#fdfbf6] px-6 py-10 text-center">
                    <p className="font-serif text-xl font-medium text-[#7c590f]">
                      New {group.title.toLowerCase()} arriving soon
                    </p>
                    <p className="mt-1 text-xs text-[#5f5443]">
                      More curated designs will be added to this section shortly.
                    </p>
                  </div>
                ) : (
                  <div
                    className={`mt-7 grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 ${
                      group.items.length >= 4 ? 'xl:grid-cols-4' : ''
                    }`}
                  >
                    {group.items.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        isWishlisted={wishlistSet.has(product.id)}
                        onToggleWishlist={onToggleWishlist}
                        onSelectProduct={onSelectProduct}
                        onAddToCart={onAddToCart}
                        onBuyNow={onBuyNow}
                      />
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {visibleProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlistSet.has(product.id)}
                onToggleWishlist={onToggleWishlist}
                onSelectProduct={onSelectProduct}
                onAddToCart={onAddToCart}
                onBuyNow={onBuyNow}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
