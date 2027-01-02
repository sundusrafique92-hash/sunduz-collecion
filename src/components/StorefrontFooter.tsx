import { Instagram, Mail, MapPin, MessageCircle, Phone, Share2 } from 'lucide-react';
import {
  CONTACT_EMAIL,
  FREE_SHIPPING_THRESHOLD_PKR,
  OFFICIAL_LOGO_URL,
  WHATSAPP_DISPLAY,
  WHATSAPP_INTERNATIONAL,
  WHATSAPP_TEL_URL,
  buildWhatsAppUrl,
} from '../data/catalog';
import { ProductCategory } from '../types';
import { formatPkr } from '../utils/storage';

interface StorefrontFooterProps {
  onNavigateStorefront: (sectionId?: string) => void;
  onSelectCategory: (category: 'All' | ProductCategory) => void;
  onOpenContact: () => void;
  onOpenAssistant: () => void;
  onOpenCart: () => void;
  onSocialNotice: (label: string) => void;
}

export function StorefrontFooter({
  onNavigateStorefront,
  onSelectCategory,
  onOpenContact,
  onOpenAssistant,
  onOpenCart,
  onSocialNotice,
}: StorefrontFooterProps) {
  return (
    <footer className="border-t border-[#d4af37]/60 bg-[#fdfbf6] text-[#4a4134]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:py-16">
        {/* Column 1: Official Pure Gold Brand Logo & Story */}
        <div className="lg:col-span-4">
          <div className="flex items-center gap-3">
            <img
              src={OFFICIAL_LOGO_URL}
              alt="Sunduz Collection golden logo"
              referrerPolicy="no-referrer"
              className="h-16 w-20 shrink-0 object-contain mix-blend-multiply"
            />
            <p className="gold-heading font-serif text-2xl font-semibold tracking-tight">
              Sunduz Collection
            </p>
          </div>
          <p className="mt-4 max-w-xs text-xs leading-relaxed text-[#5f5443]">
            Refined luxury jewelry, keepsake gift boxes, evening bags, gold watches, and silk accessories—curated with warmth for Pakistan&apos;s special moments.
          </p>
          <div className="mt-5 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSocialNotice('Instagram')}
              aria-label="Follow Sunduz Collection on Instagram"
              className="inline-flex h-9 w-9 items-center justify-center border border-[#d4af37]/80 bg-white text-[#8f6814] transition-colors hover:border-[#b88b1e] hover:bg-[#f7f0e1] hover:text-[#5d4109]"
            >
              <Instagram className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onSocialNotice('Facebook')}
              aria-label="Follow Sunduz Collection on Facebook"
              className="inline-flex h-9 w-9 items-center justify-center border border-[#d4af37]/80 bg-white text-[#8f6814] transition-colors hover:border-[#b88b1e] hover:bg-[#f7f0e1] hover:text-[#5d4109]"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
            </button>
            <a
              href={buildWhatsAppUrl(
                'Assalam-o-Alaikum Sunduz Collection! I would like to inquire about your collection.',
              )}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Chat with Sunduz Collection on WhatsApp at ${WHATSAPP_DISPLAY}`}
              className="inline-flex h-9 w-9 items-center justify-center border border-[#d4af37]/80 bg-white text-[#8f6814] transition-colors hover:border-[#b88b1e] hover:bg-[#f7f0e1] hover:text-[#5d4109]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Column 2: Explore */}
        <div className="lg:col-span-2">
          <h3 className="font-serif text-lg font-semibold text-[#7c590f]">Explore</h3>
          <ul className="mt-4 space-y-2.5 text-xs font-medium text-[#5f5443]">
            <li>
              <button
                type="button"
                onClick={() => onNavigateStorefront()}
                className="transition-colors hover:text-[#b88b1e]"
              >
                Home
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onSelectCategory('All')}
                className="transition-colors hover:text-[#b88b1e]"
              >
                Shop All
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigateStorefront('collections')}
                className="transition-colors hover:text-[#b88b1e]"
              >
                Featured Collections
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigateStorefront('story')}
                className="transition-colors hover:text-[#b88b1e]"
              >
                About Our Brand
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={onOpenContact}
                className="transition-colors hover:text-[#b88b1e]"
              >
                Contact Us
              </button>
            </li>
          </ul>
        </div>

        {/* Column 3: Categories */}
        <div className="lg:col-span-2">
          <h3 className="font-serif text-lg font-semibold text-[#7c590f]">Collections</h3>
          <ul className="mt-4 space-y-2.5 text-xs font-medium text-[#5f5443]">
            <li>
              <button
                type="button"
                onClick={() => onSelectCategory('Gift Boxes')}
                className="transition-colors hover:text-[#b88b1e]"
              >
                Luxury Gift Boxes
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onSelectCategory('Jewelry')}
                className="transition-colors hover:text-[#b88b1e]"
              >
                Jewelry
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onSelectCategory('Bags')}
                className="transition-colors hover:text-[#b88b1e]"
              >
                Evening Bags
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onSelectCategory('Watches')}
                className="transition-colors hover:text-[#b88b1e]"
              >
                Gold Watches
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onSelectCategory('Fashion Accessories')}
                className="transition-colors hover:text-[#b88b1e]"
              >
                Accessories
              </button>
            </li>
          </ul>
        </div>

        {/* Column 4: Contact & WhatsApp */}
        <div className="lg:col-span-4">
          <h3 className="font-serif text-lg font-semibold text-[#7c590f]">Contact &amp; Care</h3>
          <ul className="mt-4 space-y-3 text-xs text-[#5f5443]">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b88b1e]" aria-hidden="true" />
              <span>Nationwide Delivery across Pakistan · Cash on Delivery Requests</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b88b1e]" aria-hidden="true" />
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="transition-colors hover:text-[#8f6814]"
              >
                {CONTACT_EMAIL}
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <MessageCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b88b1e]" aria-hidden="true" />
              <a
                href={buildWhatsAppUrl(
                  'Assalam-o-Alaikum Sunduz Collection! I would like to inquire about an order.',
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#7c590f] transition-colors hover:text-[#221c14] tabular-nums"
              >
                WhatsApp: {WHATSAPP_DISPLAY} ({WHATSAPP_INTERNATIONAL})
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b88b1e]" aria-hidden="true" />
              <a
                href={WHATSAPP_TEL_URL}
                className="transition-colors hover:text-[#8f6814] tabular-nums"
              >
                Call: {WHATSAPP_DISPLAY}
              </a>
            </li>
          </ul>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onOpenAssistant}
              className="gold-btn min-h-[38px] px-4 text-[11px] font-semibold tracking-wide"
            >
              Ask AI Assistant
            </button>
            <button
              type="button"
              onClick={onOpenCart}
              className="gold-outline-btn min-h-[38px] px-4 text-[11px] font-semibold tracking-wide"
            >
              View Shopping Cart
            </button>
          </div>
        </div>
      </div>

      {/* Previous Light Cream & Gold Bottom Bar */}
      <div className="border-t border-[#e4cfa0] bg-[#f7f0e1]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 px-4 py-4 text-[11px] text-[#5f5443] sm:flex-row sm:px-6 lg:px-8">
          <span>© 2026 Sunduz Collection · Pakistan (PKR)</span>
          <span>
            Free delivery on orders {formatPkr(FREE_SHIPPING_THRESHOLD_PKR)}+ · Saved locally in browser
          </span>
        </div>
      </div>
    </footer>
  );
}
