import { FormEvent, useEffect, useRef, useState } from 'react';
import { Heart, Menu, MessageCircle, Search, ShoppingBag, X } from 'lucide-react';
import {
  FREE_SHIPPING_THRESHOLD_PKR,
  OFFICIAL_LOGO_URL,
  WHATSAPP_DISPLAY,
  buildWhatsAppUrl,
} from '../data/catalog';
import { AppView, ProductCategory } from '../types';
import { formatPkr } from '../utils/storage';

interface HeaderProps {
  activeView: AppView;
  activeCategory: ProductCategory | null;
  cartCount: number;
  wishlistCount: number;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSearchSubmit: () => void;
  onNavigateStorefront: (sectionId?: string) => void;
  onOpenShop: () => void;
  onSelectCategory: (category: ProductCategory) => void;
  onOpenWishlist: () => void;
  onOpenContact: () => void;
  onOpenAssistant: () => void;
  onOpenCart: () => void;
}

export function Header({
  activeView,
  activeCategory,
  cartCount,
  wishlistCount,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onNavigateStorefront,
  onOpenShop,
  onSelectCategory,
  onOpenWishlist,
  onOpenContact,
  onOpenAssistant,
  onOpenCart,
}: HeaderProps) {
  const [announcementVisible, setAnnouncementVisible] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  const handleMobileNav = (action: () => void) => {
    setMobileMenuOpen(false);
    action();
  };

  const handleSearchFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearchSubmit();
    setSearchOpen(false);
  };

  const navLinkClass = (isActive = false) =>
    `whitespace-nowrap shrink-0 border-b-[1.5px] pb-0.5 text-[13px] font-medium tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c99d28] ${
      isActive
        ? 'border-[#d4af37] text-[#8f6814]'
        : 'border-transparent text-[#4a4134] hover:border-[#d4af37] hover:text-[#8f6814]'
    }`;

  return (
    <div className="sticky top-0 z-40">
      {/* Slim Luxury Announcement Bar */}
      {announcementVisible && (
        <div className="border-b border-[#8f6814]/40 bg-[#1f1910] text-[#f5e6bf]">
          <div className="relative mx-auto flex min-h-[34px] max-w-7xl items-center justify-center px-9 py-1.5 text-center text-[11px] font-medium tracking-[0.06em]">
            <p className="truncate">
              Complimentary Shipping on Orders Over {formatPkr(FREE_SHIPPING_THRESHOLD_PKR)}
              <span aria-hidden="true" className="mx-2 text-[#d4af37]">·</span>
              Signature Gold Ribbon Gift Wrapping Included
              <span className="hidden md:inline">
                <span aria-hidden="true" className="mx-2 text-[#d4af37]">·</span>
                <a
                  href={buildWhatsAppUrl(
                    'Assalam-o-Alaikum Sunduz Collection! I would like to inquire about your collection.',
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#f3d47c] underline-offset-2 transition-colors hover:text-white hover:underline tabular-nums"
                >
                  WhatsApp: {WHATSAPP_DISPLAY}
                </a>
              </span>
            </p>
            <button
              type="button"
              onClick={() => setAnnouncementVisible(false)}
              aria-label="Dismiss announcement"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#d4af37] transition-colors hover:text-[#fff6dc]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Sticky Navigation Header */}
      <header className="border-b border-[#e4cfa0] bg-[#fdfbf6]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
          {/* Official Unchanged Pure Gold Brand Logo */}
          <button
            type="button"
            onClick={() => onNavigateStorefront()}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c99d28]"
          >
            <img
              src={OFFICIAL_LOGO_URL}
              alt="Sunduz Collection logo"
              referrerPolicy="no-referrer"
              className="h-11 w-14 object-contain mix-blend-multiply sm:h-12 sm:w-16"
            />
            <span className="gold-heading font-serif text-xl font-semibold tracking-tight sm:text-2xl">
              Sunduz Collection
            </span>
          </button>

          {/* Primary Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-5 xl:gap-7 lg:flex"
          >
            <button
              type="button"
              onClick={() => onNavigateStorefront()}
              className={navLinkClass(activeView === 'storefront')}
            >
              Home
            </button>
            <button
              type="button"
              onClick={onOpenShop}
              className={navLinkClass(activeView === 'shop')}
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => onSelectCategory('Jewelry')}
              className={navLinkClass(activeView === 'category' && activeCategory === 'Jewelry')}
            >
              Jewelry
            </button>
            <button
              type="button"
              onClick={() => onSelectCategory('Gift Boxes')}
              className={navLinkClass(activeView === 'category' && activeCategory === 'Gift Boxes')}
            >
              Gift Boxes
            </button>
            <button
              type="button"
              onClick={() => onSelectCategory('Fashion Accessories')}
              className={navLinkClass(
                activeView === 'category' && activeCategory === 'Fashion Accessories',
              )}
            >
              Accessories
            </button>
            <button
              type="button"
              onClick={() => onNavigateStorefront('collections')}
              className={navLinkClass(false)}
            >
              Collections
            </button>
          </nav>

          {/* Right Utility Actions: Search, Wishlist, Cart, Mobile Toggle */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label={searchOpen ? 'Close search bar' : 'Search products'}
              aria-expanded={searchOpen}
              className="inline-flex h-10 w-10 items-center justify-center text-[#5f5443] transition-colors hover:text-[#8f6814] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99d28]"
            >
              {searchOpen ? <X className="h-[18px] w-[18px]" /> : <Search className="h-[18px] w-[18px]" />}
            </button>

            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label={`View wishlist with ${wishlistCount} saved items`}
              className="relative hidden h-10 w-10 items-center justify-center text-[#5f5443] transition-colors hover:text-[#8f6814] sm:inline-flex focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99d28]"
            >
              <Heart className="h-[18px] w-[18px]" />
              {wishlistCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center bg-[#d4af37] px-1 text-[9px] font-bold text-[#1f1910] tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open shopping bag with ${cartCount} items`}
              className="gold-btn inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap shrink-0 px-3.5 py-2 text-xs font-semibold tracking-wide sm:px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b88b1e]"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-[#1f1910]" aria-hidden="true" />
              <span className="tabular-nums">Cart ({cartCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center border border-[#d4af37] bg-white text-[#8f6814] lg:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99d28]"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Expandable Luxury Live Search Bar */}
        {searchOpen && (
          <div className="animate-fade-up border-t border-[#e4cfa0] bg-white">
            <form
              onSubmit={handleSearchFormSubmit}
              className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3 sm:px-6"
            >
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b88b1e]"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search jewelry, gift boxes, watches, bags, or pearl sets..."
                  aria-label="Search Sunduz Collection catalog"
                  className="h-11 w-full border border-[#d4af37]/80 bg-[#fdfbf6] pl-10 pr-9 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:bg-white focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search query"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5f5443] hover:text-[#221c14]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="gold-btn min-h-[44px] whitespace-nowrap shrink-0 px-5 text-xs font-semibold tracking-wide"
              >
                Search
              </button>
            </form>
          </div>
        )}

        {/* Mobile & Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="animate-fade-up border-t border-[#e4cfa0] bg-[#fdfbf6] px-4 py-4 lg:hidden"
          >
            <div className="flex flex-col divide-y divide-[#efe3c8] text-sm font-medium text-[#221c14]">
              <button
                type="button"
                onClick={() => handleMobileNav(() => onNavigateStorefront())}
                className="flex min-h-[44px] items-center justify-between text-left hover:text-[#8f6814]"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => handleMobileNav(onOpenShop)}
                className="flex min-h-[44px] items-center justify-between text-left hover:text-[#8f6814]"
              >
                Shop All
              </button>
              <button
                type="button"
                onClick={() => handleMobileNav(() => onSelectCategory('Gift Boxes'))}
                className="flex min-h-[44px] items-center justify-between text-left hover:text-[#8f6814]"
              >
                Gift Boxes
              </button>
              <button
                type="button"
                onClick={() => handleMobileNav(() => onSelectCategory('Jewelry'))}
                className="flex min-h-[44px] items-center justify-between text-left hover:text-[#8f6814]"
              >
                Jewelry
              </button>
              <button
                type="button"
                onClick={() => handleMobileNav(() => onSelectCategory('Bags'))}
                className="flex min-h-[44px] items-center justify-between text-left hover:text-[#8f6814]"
              >
                Bags
              </button>
              <button
                type="button"
                onClick={() => handleMobileNav(() => onSelectCategory('Watches'))}
                className="flex min-h-[44px] items-center justify-between text-left hover:text-[#8f6814]"
              >
                Watches
              </button>
              <button
                type="button"
                onClick={() => handleMobileNav(() => onSelectCategory('Fashion Accessories'))}
                className="flex min-h-[44px] items-center justify-between text-left hover:text-[#8f6814]"
              >
                Accessories
              </button>
              <button
                type="button"
                onClick={() => handleMobileNav(() => onNavigateStorefront('collections'))}
                className="flex min-h-[44px] items-center justify-between text-left hover:text-[#8f6814]"
              >
                Collections
              </button>
              <button
                type="button"
                onClick={() => handleMobileNav(onOpenWishlist)}
                className="flex min-h-[44px] items-center justify-between text-left hover:text-[#8f6814]"
              >
                <span>Wishlist</span>
                <span className="text-xs text-[#9c7316] tabular-nums">{wishlistCount} saved</span>
              </button>
              <button
                type="button"
                onClick={() => handleMobileNav(onOpenAssistant)}
                className="flex min-h-[44px] items-center justify-between text-left hover:text-[#8f6814]"
              >
                AI Shopping Assistant
              </button>
              <button
                type="button"
                onClick={() => handleMobileNav(onOpenContact)}
                className="flex min-h-[44px] items-center justify-between text-left hover:text-[#8f6814]"
              >
                Contact Us
              </button>
              <a
                href={buildWhatsAppUrl(
                  'Assalam-o-Alaikum Sunduz Collection! I would like to inquire about your collection.',
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center justify-between text-left font-semibold text-[#8f6814] hover:text-[#221c14]"
              >
                <span className="inline-flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-[#b88b1e]" aria-hidden="true" />
                  WhatsApp
                </span>
                <span className="text-xs tabular-nums">{WHATSAPP_DISPLAY}</span>
              </a>
            </div>
          </nav>
        )}
      </header>
    </div>
  );
}
