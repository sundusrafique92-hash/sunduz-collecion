import { FormEvent, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Info,
  MapPin,
  Mail,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  Truck,
} from 'lucide-react';
import {
  FLAT_SHIPPING_RATE_PKR,
  FREE_SHIPPING_THRESHOLD_PKR,
  WHATSAPP_DISPLAY,
  WHATSAPP_INTERNATIONAL,
  WHATSAPP_TEL_URL,
  buildWhatsAppUrl,
} from '../data/catalog';
import { ContactInquiryTopic, ContactMessage } from '../types';
import { formatPkr } from '../utils/storage';

interface ContactPageProps {
  onBackToStore: () => void;
  onOpenAssistant: () => void;
  onSubmitMessage: (payload: {
    fullName: string;
    phone: string;
    email?: string;
    topic: ContactInquiryTopic;
    orderId?: string;
    message: string;
  }) => ContactMessage;
}

const INQUIRY_TOPICS: ContactInquiryTopic[] = [
  'General Question',
  'Jewelry & Sizing',
  'Bags & Gift Boxes',
  'Order Status & Delivery',
  'Bridal / Bulk Order',
  'Exchange & Care',
];

interface FieldErrors {
  fullName?: string;
  phone?: string;
  email?: string;
  message?: string;
}

export function ContactPage({
  onBackToStore,
  onOpenAssistant,
  onSubmitMessage,
}: ContactPageProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<ContactInquiryTopic>('General Question');
  const [orderId, setOrderId] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submittedRecord, setSubmittedRecord] = useState<ContactMessage | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: FieldErrors = {};

    if (!fullName.trim() || fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name (at least 2 characters).';
    }

    const digits = phone.replace(/\D/g, '');
    if (!phone.trim() || digits.length < 10 || digits.length > 15) {
      nextErrors.phone = 'Please enter a valid WhatsApp / phone number (10–15 digits).';
    }

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address or leave this field blank.';
    }

    if (!message.trim() || message.trim().length < 8) {
      nextErrors.message = 'Please write a short message (at least 8 characters).';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const saved = onSubmitMessage({
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      topic,
      orderId: orderId.trim() || undefined,
      message: message.trim(),
    });

    setSubmittedRecord(saved);
    setFullName('');
    setPhone('');
    setEmail('');
    setTopic('General Question');
    setOrderId('');
    setMessage('');
    setErrors({});
  };

  const handleCopyRef = () => {
    if (!submittedRecord) return;
    void navigator.clipboard?.writeText(submittedRecord.id).then(() => {
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1800);
    });
  };

  return (
    <main className="bg-white">
      {/* Golden & Ivory Editorial Page Header */}
      <section className="border-b border-[#e4cfa0] bg-gradient-to-b from-[#fdfbf6] to-[#f7f0e1]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8f6814] transition-colors hover:text-[#221c14]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Collection
          </button>

          <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.18em] text-[#9c7316]">
                CUSTOMER CARE · SUNDUZ COLLECTION
              </p>
              <h1
                className="gold-heading mt-2 font-serif text-4xl font-semibold tracking-tight sm:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                Contact Us
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#4a4134] sm:text-base">
                Questions about jewelry sets, evening bags, custom gift boxes, PKR pricing, or delivery across Pakistan? Send us a message below or chat instantly with Sunduz AI Assistant in English, اردو, or Roman Urdu.
              </p>
            </div>

            <img
              src="/src/assets/images/sunduz_pure_gold_logo_1798286009945.jpg"
              alt="Sunduz Collection golden emblem"
              referrerPolicy="no-referrer"
              className="hidden h-24 w-32 shrink-0 object-contain mix-blend-multiply sm:block"
            />
          </div>
        </div>
      </section>

      {/* Main Content: Support Info + Interactive Contact Form */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Boutique Support Details */}
          <div className="space-y-6 lg:col-span-5">
            <div className="border border-[#e4cfa0] bg-[#fdfbf6] p-6">
              <h2 className="gold-heading font-serif text-2xl font-semibold">
                How We Can Help
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#5f5443]">
                Share your inquiry using the form and receive a unique reference number (SC-MSG-XXXX) for easy follow-up with our boutique team.
              </p>

              <ul className="mt-6 space-y-5 text-sm text-[#4a4134]">
                <li className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#d4af37]/75 bg-[#f7f0e1] text-[#8f6814]">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-[#7c590f]">Service Region</p>
                    <p className="mt-0.5 text-sm text-[#221c14]">All across Pakistan</p>
                    <p className="text-xs text-[#5f5443]">Lahore, Karachi, Islamabad, Rawalpindi &amp; nationwide cities</p>
                  </div>
                </li>

                <li className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#d4af37]/75 bg-[#f7f0e1] text-[#8f6814]">
                    <Truck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-[#7c590f]">Delivery Policy (PKR)</p>
                    <p className="mt-0.5 text-sm text-[#221c14] tabular-nums">
                      Flat {formatPkr(FLAT_SHIPPING_RATE_PKR)} · Free on {formatPkr(FREE_SHIPPING_THRESHOLD_PKR)}+
                    </p>
                    <p className="text-xs text-[#5f5443]">Estimated 3–5 working days (demo store policy)</p>
                  </div>
                </li>

                <li className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#d4af37]/75 bg-[#f7f0e1] text-[#8f6814]">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-[#7c590f]">Support Hours</p>
                    <p className="mt-0.5 text-sm text-[#221c14]">Monday – Saturday, 10:00 AM – 8:00 PM PKT</p>
                    <p className="text-xs text-[#5f5443]">24/7 product help via Sunduz AI Assistant</p>
                  </div>
                </li>

                <li className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#d4af37]/75 bg-[#f7f0e1] text-[#8f6814]">
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-[#7c590f]">WhatsApp &amp; Phone</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#221c14] tabular-nums">
                      {WHATSAPP_DISPLAY}
                      <span className="ml-1.5 text-xs font-normal text-[#5f5443]">
                        ({WHATSAPP_INTERNATIONAL})
                      </span>
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <a
                        href={buildWhatsAppUrl(
                          'Assalam-o-Alaikum Sunduz Collection! I would like to inquire about your collection.',
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="gold-btn inline-flex min-h-[36px] items-center gap-1.5 px-4 text-xs font-semibold"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-[#1f1910]" aria-hidden="true" />
                        Chat on WhatsApp
                      </a>
                      <a
                        href={WHATSAPP_TEL_URL}
                        className="gold-outline-btn inline-flex min-h-[36px] items-center gap-1.5 px-3.5 text-xs font-semibold"
                      >
                        <Phone className="h-3.5 w-3.5 text-[#8f6814]" aria-hidden="true" />
                        Call
                      </a>
                    </div>
                  </div>
                </li>

                <li className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#d4af37]/75 bg-[#f7f0e1] text-[#8f6814]">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-[#7c590f]">Inquiry Tracking</p>
                    <p className="mt-0.5 text-sm text-[#221c14]">Reference Tracking</p>
                    <p className="text-xs text-[#5f5443]">
                      Each message receives a unique reference code (SC-MSG-XXXX).
                    </p>
                  </div>
                </li>
              </ul>
            </div>

            {/* Instant AI Concierge Card */}
            <div className="border border-[#d4af37] bg-[#f7f0e1] p-6">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#b88b1e]" aria-hidden="true" />
                <div>
                  <h3 className="gold-heading font-serif text-xl font-semibold">
                    Need Instant Help?
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4a4134]">
                    Ask <strong>Sunduz AI Assistant</strong> in <strong>English, اردو, or Roman Urdu</strong> for budget recommendations, stock checks, delivery charges, or in-chat order booking.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenAssistant}
                    className="gold-btn mt-4 inline-flex min-h-[40px] items-center gap-2 px-5 text-xs font-semibold tracking-wide"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#3a2a0a]" aria-hidden="true" />
                    Open Sunduz AI Assistant
                  </button>
                </div>
              </div>
            </div>

            {/* Honest Notice */}
            <div className="border border-[#e4cfa0] bg-[#fdfbf6] p-4 text-xs leading-relaxed text-[#4a4134]">
              <div className="flex items-start gap-2.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#b88b1e]" aria-hidden="true" />
                <p>
                  <strong className="text-[#7c590f]">Note:</strong> Direct <strong>WhatsApp chat ({WHATSAPP_DISPLAY})</strong> is live — tap any WhatsApp button to message us instantly. The contact form below saves messages locally on this device without sending external emails.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Contact Form */}
          <div className="border border-[#d4af37]/80 bg-white p-6 shadow-[0_8px_28px_rgba(200,157,40,0.08)] sm:p-8 lg:col-span-7">
            {submittedRecord ? (
              <div className="py-10 text-center">
                <CheckCircle2
                  className="mx-auto h-12 w-12 text-[#c99d28]"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
                <div className="mt-4 inline-flex items-center gap-2 border border-[#d4af37] bg-[#f7f0e1] px-4 py-2">
                  <span className="font-mono text-xs font-semibold tracking-wider text-[#221c14]">
                    Ref: {submittedRecord.id}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyRef}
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

                <h2 className="gold-heading mt-4 font-serif text-3xl font-semibold">
                  Message Received — Thank You!
                </h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#4a4134]">
                  Thank you, <strong>{submittedRecord.fullName}</strong>. Your inquiry regarding{' '}
                  <strong>{submittedRecord.topic}</strong> has been recorded with your reference code above. No external email was sent — tap below to send this message directly on WhatsApp ({WHATSAPP_DISPLAY}).
                </p>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <a
                    href={buildWhatsAppUrl(
                      `Assalam-o-Alaikum Sunduz Collection!\nRef: ${submittedRecord.id}\nName: ${submittedRecord.fullName}\nPhone: ${submittedRecord.phone}\nTopic: ${submittedRecord.topic}${
                        submittedRecord.orderId ? `\nOrder ID: ${submittedRecord.orderId}` : ''
                      }\nMessage: ${submittedRecord.message}`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gold-btn inline-flex min-h-[42px] items-center gap-2 px-6 text-xs font-semibold"
                  >
                    <MessageCircle className="h-4 w-4 text-[#1f1910]" aria-hidden="true" />
                    Send on WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={onBackToStore}
                    className="gold-outline-btn min-h-[42px] px-5 text-xs font-semibold"
                  >
                    Back to Collection
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmittedRecord(null)}
                    className="inline-flex min-h-[42px] items-center px-4 text-xs font-semibold text-[#8f6814] underline-offset-4 hover:underline"
                  >
                    Send Another Message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="border-b border-[#e4cfa0] pb-4">
                  <h2 className="gold-heading font-serif text-2xl font-semibold sm:text-3xl">
                    Send Us a Message
                  </h2>
                  <p className="mt-1 text-xs text-[#5f5443]">
                    Share your question, gift request, or order inquiry below. Required fields are marked with *.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-semibold text-[#221c14]">
                      Full Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (errors.fullName) setErrors((p) => ({ ...p, fullName: undefined }));
                      }}
                      aria-invalid={Boolean(errors.fullName)}
                      placeholder="e.g. Ayesha Khan"
                      className="mt-1.5 h-11 w-full border border-[#d4af37]/75 bg-[#fdfbf6] px-3.5 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:bg-white focus:outline-none"
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-[11px] text-[#991b1b]">{errors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="contact-phone" className="block text-xs font-semibold text-[#221c14]">
                      WhatsApp / Phone Number *
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                      }}
                      aria-invalid={Boolean(errors.phone)}
                      placeholder="e.g. 0300 1234567"
                      className="mt-1.5 h-11 w-full border border-[#d4af37]/75 bg-[#fdfbf6] px-3.5 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:bg-white focus:outline-none"
                    />
                    {errors.phone && (
                      <p className="mt-1 text-[11px] text-[#991b1b]">{errors.phone}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-semibold text-[#221c14]">
                      Email Address (Optional)
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                      }}
                      aria-invalid={Boolean(errors.email)}
                      placeholder="you@example.com"
                      className="mt-1.5 h-11 w-full border border-[#d4af37]/75 bg-[#fdfbf6] px-3.5 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:bg-white focus:outline-none"
                    />
                    {errors.email && (
                      <p className="mt-1 text-[11px] text-[#991b1b]">{errors.email}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="contact-topic" className="block text-xs font-semibold text-[#221c14]">
                      Inquiry Topic *
                    </label>
                    <select
                      id="contact-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value as ContactInquiryTopic)}
                      className="mt-1.5 h-11 w-full border border-[#d4af37]/75 bg-[#fdfbf6] px-3 text-sm text-[#221c14] focus:border-[#b88b1e] focus:bg-white focus:outline-none"
                    >
                      {INQUIRY_TOPICS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-order-id" className="block text-xs font-semibold text-[#221c14]">
                    Order ID (Optional)
                  </label>
                  <input
                    id="contact-order-id"
                    type="text"
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    placeholder="e.g. SC-PK-1001-AB (if asking about an existing order)"
                    className="mt-1.5 h-11 w-full border border-[#d4af37]/75 bg-[#fdfbf6] px-3.5 font-mono text-xs text-[#221c14] placeholder:font-sans placeholder:text-sm placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-xs font-semibold text-[#221c14]">
                    Your Message *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (errors.message) setErrors((p) => ({ ...p, message: undefined }));
                    }}
                    aria-invalid={Boolean(errors.message)}
                    placeholder="Write your question, product inquiry, gift wrapping request, or message in English, Roman Urdu, or اردو..."
                    dir="auto"
                    className="mt-1.5 w-full border border-[#d4af37]/75 bg-[#fdfbf6] p-3.5 text-sm text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:bg-white focus:outline-none"
                  />
                  {errors.message && (
                    <p className="mt-1 text-[11px] text-[#991b1b]">{errors.message}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#e4cfa0] pt-4">
                  <p className="text-[11px] text-[#5f5443]">
                    Messages are recorded locally on this device (no external email sent).
                  </p>
                  <button
                    type="submit"
                    className="gold-btn inline-flex min-h-[44px] items-center gap-2 px-7 text-xs font-semibold tracking-wider"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    Send Message
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Quick FAQ Strip */}
      <section className="border-t border-[#e4cfa0] bg-[#fdfbf6]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="text-xs font-semibold tracking-wide text-[#9c7316]">
              Frequently Asked Questions
            </p>
            <h2 className="gold-heading mt-1 font-serif text-3xl font-semibold">
              Quick Answers
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="border border-[#e4cfa0] bg-white p-5">
              <h3 className="font-serif text-lg font-semibold text-[#7c590f]">
                What are the delivery charges?
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#4a4134]">
                Standard delivery across Pakistan is {formatPkr(FLAT_SHIPPING_RATE_PKR)}. Orders of {formatPkr(FREE_SHIPPING_THRESHOLD_PKR)} or more automatically qualify for free delivery.
              </p>
            </div>
            <div className="border border-[#e4cfa0] bg-white p-5">
              <h3 className="font-serif text-lg font-semibold text-[#7c590f]">
                How do I book an order?
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#4a4134]">
                Click <strong>Buy Now</strong> on any product card, use your Shopping Bag, or book directly inside <strong>Sunduz AI Assistant</strong> with your name, WhatsApp number, and delivery address.
              </p>
            </div>
            <div className="border border-[#e4cfa0] bg-white p-5">
              <h3 className="font-serif text-lg font-semibold text-[#7c590f]">
                How should I care for my jewelry?
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#4a4134]">
                Store gold-tone and pearl pieces inside a dry keepsake box or pouch away from perfume and moisture, and gently wipe with a soft dry cloth after wear.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
