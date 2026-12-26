import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { AppView } from '../types';

interface HeaderProps {
  activeView: AppView;
  cartCount: number;
  onNavigateStorefront: (sectionId?: string) => void;
  onOpenAssistant: () => void;
  onOpenAdmin: () => void;
  onOpenCart: () => void;
}

export function Header({
  activeView,
  cartCount,
  onNavigateStorefront,
  onOpenAssistant,
  onOpenAdmin,
  onOpenCart,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleMobileNav = (action: () => void) => {
    setMobileMenuOpen(false);
    action();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#e4cfa0] bg-[#fdfbf6]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Official Brand Logo Emblem & Golden Wordmark */}
        <button
          type="button"
          onClick={() => onNavigateStorefront()}
          className="flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c99d28]"
        >
          <img
            src="/src/assets/images/sunduz_pure_gold_logo_1798286009945.jpg"
            alt="Sunduz Collection logo"
            referrerPolicy="no-referrer"
            className="h-12 w-16 object-contain mix-blend-multiply"
          />
          <span className="gold-heading font-serif text-2xl font-semibold tracking-tight">
            Sunduz Collection
          </span>
        </button>

        {/* Zone 2: Concise single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-[#5f5443]"
        >
          <button
            type="button"
            onClick={() => onNavigateStorefront('collection')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c99d28] ${
              activeView === 'storefront'
                ? 'border-b-2 border-[#d4af37] text-[#8f6814]'
                : 'border-b-2 border-transparent hover:border-[#d4af37] hover:text-[#8f6814]'
            }`}
          >
            Collection
          </button>
          <button
            type="button"
            onClick={() => onNavigateStorefront('story')}
            className="whitespace-nowrap shrink-0 border-b-2 border-transparent pb-0.5 transition-colors hover:border-[#d4af37] hover:text-[#8f6814] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c99d28]"
          >
            About
          </button>
          <button
            type="button"
            onClick={onOpenAssistant}
            className="whitespace-nowrap shrink-0 border-b-2 border-transparent pb-0.5 transition-colors hover:border-[#d4af37] hover:text-[#8f6814] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c99d28]"
          >
            Assistant
          </button>
          <button
            type="button"
            onClick={onOpenAdmin}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c99d28] ${
              activeView === 'admin'
                ? 'border-b-2 border-[#d4af37] text-[#8f6814]'
                : 'border-b-2 border-transparent hover:border-[#d4af37] hover:text-[#8f6814]'
            }`}
          >
            Admin
          </button>
        </nav>

        {/* Zone 3: Single Primary Golden Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping bag with ${cartCount} items`}
            className="gold-btn inline-flex min-h-[40px] items-center gap-2 px-4 py-2 text-xs font-semibold tracking-wide whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b88b1e]"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#3a2a0a]" aria-hidden="true" />
            <span className="tabular-nums">Bag ({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center border border-[#d4af37] bg-white text-[#8f6814] md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99d28]"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#e4cfa0] bg-[#fdfbf6] px-4 py-4 md:hidden"
        >
          <div className="flex flex-col divide-y divide-[#efe3c8] text-sm font-medium text-[#221c14]">
            <button
              type="button"
              onClick={() => handleMobileNav(() => onNavigateStorefront('collection'))}
              className="flex min-h-[44px] items-center justify-between text-left hover:text-[#8f6814]"
            >
              Collection
            </button>
            <button
              type="button"
              onClick={() => handleMobileNav(() => onNavigateStorefront('story'))}
              className="flex min-h-[44px] items-center justify-between text-left hover:text-[#8f6814]"
            >
              About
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
              onClick={() => handleMobileNav(onOpenAdmin)}
              className="flex min-h-[44px] items-center justify-between text-left hover:text-[#8f6814]"
            >
              Admin Dashboard
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
