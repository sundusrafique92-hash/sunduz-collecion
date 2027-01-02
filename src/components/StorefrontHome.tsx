import { FormEvent, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Gift,
  Mail,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import {
  CUSTOMER_TESTIMONIALS,
  FEATURED_COLLECTIONS,
  FLAT_SHIPPING_RATE_PKR,
  FREE_SHIPPING_THRESHOLD_PKR,
  HERO_IMAGE_URL,
  SPECIAL_GIFT_BANNER_URL,
  STORY_ATELIER_IMAGE_URL,
} from '../data/catalog';
import { Product, ProductCategory } from '../types';
import { formatPkr, saveNewsletterEmail } from '../utils/storage';

interface StorefrontHomeProps {
  products: Product[];
  onOpenShop: () => void;
  onSelectCollectionCategory: (category: ProductCategory) => void;
  onOpenAssistant: (prompt?: string) => void;
  onOpenContact: () => void;
}

export function StorefrontHome({
  products,
  onOpenShop,
  onSelectCollectionCategory,
  onOpenAssistant,
  onOpenContact,
}: StorefrontHomeProps) {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterState, setNewsletterState] = useState<
    'idle' | 'subscribed' | 'duplicate' | 'error'
  >('idle');
  const [newsletterMessage, setNewsletterMessage] = useState('');

  const handleNewsletterSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newsletterEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setNewsletterState('error');
      setNewsletterMessage('Please enter a valid email address to subscribe.');
      return;
    }

    const result = saveNewsletterEmail(trimmed);
    if (result.duplicate) {
      setNewsletterState('duplicate');
      setNewsletterMessage('This email is already on our Sunduz Collection invitation list.');
      return;
    }

    setNewsletterState('subscribed');
    setNewsletterMessage(
      'Welcome to Sunduz Collection. Your email is saved locally for preview purposes (live email dispatch is not connected).',
    );
    setNewsletterEmail('');
  };

  return (
    <main className="bg-white">
      {/* 1. LUXURY HERO BANNER */}
      <section className="relative overflow-hidden border-b border-[#e4cfa0] bg-[#fdfbf6]">
        <img
          src={HERO_IMAGE_URL}
          alt="Luxury ivory and gold keepsake gift boxes with satin champagne ribbons, pearl necklace, and brushed gold bangles"
          referrerPolicy="no-referrer"
          className="animate-slow-zoom absolute inset-0 h-full w-full object-cover object-right"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(250,245,234,0.96)_0%,rgba(250,245,234,0.90)_24%,rgba(250,245,234,0.68)_40%,rgba(250,245,234,0.24)_56%,rgba(250,245,234,0)_74%)]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#faf5ea]/55 to-transparent"
          aria-hidden="true"
        />

        <div className="relative mx-auto flex min-h-[480px] max-w-7xl items-center px-4 py-16 sm:min-h-[540px] sm:px-6 lg:min-h-[600px] lg:px-8 lg:py-24">
          <div className="animate-hero-reveal max-w-xl">
            <p className="text-[11px] font-semibold tracking-[0.22em] text-[#8f6814]">
              SUNDUZ COLLECTION · PAKISTAN
            </p>
            <h1
              className="gold-heading mt-4 font-serif text-4xl font-semibold leading-[1.04] tracking-tight sm:text-5xl lg:text-[62px]"
              style={{ textWrap: 'balance' }}
            >
              Make Every Moment Special
            </h1>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-[#4a4134] sm:text-[15px]">
              Curated luxury gift boxes, luminous pearl jewelry, sculpted gold watches, evening bags, and silk accessories—wrapped with signature golden elegance.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onOpenShop}
                className="gold-btn inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap px-7 text-xs font-semibold tracking-[0.08em]"
              >
                Shop Collection
                <ArrowRight className="h-3.5 w-3.5 text-[#1f1910]" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onSelectCollectionCategory('Gift Boxes')}
                className="gold-outline-btn inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap px-6 text-xs font-semibold tracking-wide"
              >
                <Gift className="h-3.5 w-3.5 text-[#b88b1e]" aria-hidden="true" />
                Explore Gift Boxes
              </button>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#e4cfa0] pt-5 text-xs text-[#5f5443]">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-[#b88b1e]" aria-hidden="true" />
                Free delivery over {formatPkr(FREE_SHIPPING_THRESHOLD_PKR)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Gift className="h-3.5 w-3.5 text-[#b88b1e]" aria-hidden="true" />
                Signature ribbon wrapping
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#b88b1e]" aria-hidden="true" />
                Cash on Delivery (PKR)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED COLLECTIONS (Each card opens its own dedicated category page) */}
      <section
        id="collections"
        className="mx-auto max-w-7xl scroll-mt-24 bg-white px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-[#e4cfa0] pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#9c7316]">
              Curated Categories
            </p>
            <h2 className="gold-heading mt-2 font-serif text-3xl font-semibold sm:text-4xl">
              Featured Collections
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenShop}
            className="gold-outline-btn inline-flex min-h-[40px] w-fit items-center gap-2 whitespace-nowrap px-5 text-xs font-semibold tracking-wide"
          >
            View All Pieces
            <ArrowRight className="h-3.5 w-3.5 text-[#b88b1e]" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 lg:gap-8">
          {FEATURED_COLLECTIONS.map((col, idx) => {
            const itemCount = products.filter((p) => p.category === col.category).length;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => onSelectCollectionCategory(col.category)}
                className={`group flex flex-col items-center text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c99d28] ${
                  idx === 4 ? 'col-span-2 sm:col-span-1' : ''
                }`}
              >
                <div className="relative aspect-square w-full max-w-[164px] overflow-hidden rounded-full border border-[#e4cfa0] bg-[#f5efe4] shadow-[0_6px_18px_rgba(184,139,30,0.08)] transition-all duration-300 group-hover:-translate-y-1 group-hover:border-[#b88b1e] group-hover:shadow-[0_12px_26px_rgba(184,139,30,0.2)]">
                  <img
                    src={col.imageUrl}
                    alt={col.alt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.08]"
                  />
                </div>
                <h3 className="mt-4 font-serif text-lg font-semibold leading-tight text-[#221c14] transition-colors group-hover:text-[#8f6814]">
                  {col.title}
                </h3>
                <p className="mt-0.5 text-[11px] font-medium text-[#7c590f] tabular-nums">
                  {itemCount} {itemCount === 1 ? 'Piece' : 'Pieces'}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. SPECIAL GIFT COLLECTION PROMOTIONAL BANNER */}
      <section className="relative overflow-hidden border-y border-[#d4af37]/60 bg-[#1f1910]">
        <img
          src={SPECIAL_GIFT_BANNER_URL}
          alt="Curated champagne gold and ivory gift hampers tied with satin ribbons beside a gold necklace and quilted clutch"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-right opacity-85"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1f1910]/96 via-[#1f1910]/82 to-[#1f1910]/20"
          aria-hidden="true"
        />

        <div className="relative mx-auto flex min-h-[380px] max-w-7xl items-center px-4 py-16 sm:px-6 lg:min-h-[440px] lg:px-8 lg:py-20">
          <div className="max-w-lg">
            <p className="text-[11px] font-semibold tracking-[0.22em] text-[#e7c96f]">
              LIMITED SEASONAL PRESENTATION
            </p>
            <h2
              className="gold-heading-light mt-3 font-serif text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              The Special Gift Collection
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#ede0be]">
              From bridal keepsake hampers to Eid surprises and milestone birthdays, every Sunduz box arrives cushioned in ivory silk paper and sealed with our signature champagne satin bow.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onSelectCollectionCategory('Gift Boxes')}
                className="gold-btn inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap px-6 text-xs font-semibold tracking-[0.08em]"
              >
                Shop Gift Boxes
                <ArrowRight className="h-3.5 w-3.5 text-[#1f1910]" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenAssistant(
                    'Help me put together a thoughtful luxury gift box under Rs. 5,000 for a special occasion.',
                  )
                }
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap border border-[#d4af37] bg-[#1f1910]/65 px-5 text-xs font-semibold tracking-wide text-[#f5e6bf] transition-colors hover:bg-[#d4af37] hover:text-[#1f1910]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Curate With AI Concierge
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. ABOUT SUNDUZ COLLECTION BRAND STORY */}
      <section
        id="story"
        className="scroll-mt-24 border-b border-[#e4cfa0] bg-[#f7f0e1]"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-8 lg:py-24">
          <div className="overflow-hidden border border-[#d4af37]/70 bg-white lg:col-span-5">
            <img
              src={STORY_ATELIER_IMAGE_URL}
              alt="Sunduz Collection jewelry styling table with golden pieces and warm ivory textures"
              referrerPolicy="no-referrer"
              className="aspect-[4/3] h-full w-full object-cover lg:aspect-auto"
            />
          </div>

          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#9c7316]">
              Our Brand Story
            </p>
            <h2
              className="gold-heading mt-3 font-serif text-3xl font-semibold leading-tight sm:text-4xl lg:text-[42px]"
              style={{ textWrap: 'balance' }}
            >
              Crafted for grace, gifted with warmth
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#4a4134]">
              Born from a love for timeless gold finishes and unforgettable gifting, Sunduz Collection brings together luminous jewelry, structured evening bags, delicate watches, and keepsake ribbon boxes tailored for celebrations across Pakistan.
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#4a4134]">
              Every piece is selected to coordinate effortlessly—so whether you are dressing for a wedding evening or surprising someone special on Eid, our collection makes presentation effortless.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-6 border-t border-[#d4af37]/60 pt-6 sm:grid-cols-3">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#7c590f]">Signature Wrapping</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5f5443]">
                  Warm ivory boxes finished with satin champagne ribbon ready for gifting.
                </p>
              </div>
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#7c590f]">Transparent PKR</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5f5443]">
                  Flat {formatPkr(FLAT_SHIPPING_RATE_PKR)} delivery nationwide, complimentary over {formatPkr(FREE_SHIPPING_THRESHOLD_PKR)}.
                </p>
              </div>
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#7c590f]">Personal Concierge</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5f5443]">
                  Chat in English, اردو, or Roman Urdu for styling tips and instant booking.
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onOpenAssistant()}
                className="gold-btn inline-flex min-h-[42px] items-center gap-2 px-6 text-xs font-semibold tracking-wide"
              >
                <MessageSquare className="h-3.5 w-3.5 text-[#1f1910]" aria-hidden="true" />
                Ask AI Assistant
              </button>
              <button
                type="button"
                onClick={onOpenContact}
                className="gold-outline-btn min-h-[42px] px-6 text-xs font-semibold tracking-wide"
              >
                Contact Our Team
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. CUSTOMER TESTIMONIALS */}
      <section className="mx-auto max-w-7xl bg-white px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#9c7316]">
            Kind Words
          </p>
          <h2 className="gold-heading mt-2 font-serif text-3xl font-semibold sm:text-4xl">
            Cherished Across Pakistan
          </h2>
          <p className="mt-2 text-xs text-[#5f5443]">
            Featured customer impressions from celebratory gifting, festive styling, and everyday wear.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {CUSTOMER_TESTIMONIALS.map((review) => (
            <blockquote
              key={review.id}
              className="luxury-card flex flex-col border border-[#e4cfa0] bg-[#fdfbf6] p-7"
            >
              <div className="flex items-center gap-0.5" aria-label={`Rated ${review.rating} out of 5`}>
                {Array.from({ length: review.rating }).map((_, idx) => (
                  <Star
                    key={idx}
                    className="h-3.5 w-3.5 fill-[#d4af37] text-[#c89d28]"
                    aria-hidden="true"
                  />
                ))}
              </div>
              <p className="mt-4 flex-1 text-sm leading-relaxed text-[#3a3125]">
                &ldquo;{review.quote}&rdquo;
              </p>
              <footer className="mt-6 border-t border-[#e8d8b5] pt-4 text-xs">
                <p className="font-serif text-base font-semibold text-[#221c14]">
                  {review.name}
                </p>
                <p className="mt-0.5 text-[#7c590f]">
                  {review.city}
                  <span aria-hidden="true" className="mx-1.5 text-[#d4af37]">·</span>
                  <span className="text-[#5f5443]">{review.itemPurchased}</span>
                </p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* 6. NEWSLETTER SUBSCRIPTION */}
      <section className="border-t border-[#e4cfa0] bg-gradient-to-b from-[#fdfbf6] to-[#f7f0e1]">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-20">
          <Mail className="mx-auto h-7 w-7 text-[#b88b1e]" strokeWidth={1.5} aria-hidden="true" />
          <h2 className="gold-heading mt-4 font-serif text-3xl font-semibold sm:text-4xl">
            Join the Golden Circle
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#5f5443]">
            Be the first to discover limited festive gift boxes, new pearl arrivals, and private seasonal previews from Sunduz Collection.
          </p>

          <form
            onSubmit={handleNewsletterSubmit}
            noValidate
            className="mx-auto mt-7 flex max-w-md flex-col gap-3 sm:flex-row"
          >
            <input
              type="email"
              value={newsletterEmail}
              onChange={(e) => {
                setNewsletterEmail(e.target.value);
                if (newsletterState !== 'idle') setNewsletterState('idle');
              }}
              placeholder="Enter your email address"
              aria-label="Email address for Sunduz Collection newsletter"
              className="h-12 flex-1 border border-[#d4af37] bg-white px-4 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#8f6814] focus:outline-none"
            />
            <button
              type="submit"
              className="gold-btn inline-flex min-h-[48px] items-center justify-center whitespace-nowrap px-7 text-xs font-semibold tracking-[0.08em]"
            >
              Subscribe
            </button>
          </form>

          {newsletterState !== 'idle' && (
            <p
              role="status"
              aria-live="polite"
              className={`mt-4 inline-flex items-center justify-center gap-1.5 text-xs font-medium ${
                newsletterState === 'error' ? 'text-[#8c2d19]' : 'text-[#7c590f]'
              }`}
            >
              {newsletterState !== 'error' && (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#b88b1e]" aria-hidden="true" />
              )}
              <span>{newsletterMessage}</span>
            </p>
          )}

          <p className="mt-4 text-[11px] text-[#7c6d54]">
            Your details stay respectful and private. Demo note: subscriptions are saved locally in this browser.
          </p>
        </div>
      </section>
    </main>
  );
}
