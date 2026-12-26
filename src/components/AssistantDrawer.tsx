import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Plus,
  RotateCcw,
  Send,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ChatAction,
  ChatMessage,
  ChatOrderDraft,
  CustomerDetails,
  DemoOrder,
  OrderItemSnapshot,
  OrderSource,
  Product,
} from '../types';
import { formatPkr } from '../utils/storage';
import { ChatOrderCard, ChatOrderStage } from './ChatOrderCard';
import { ProductVisual } from './ProductVisual';

interface AssistantDrawerProps {
  open: boolean;
  products: Product[];
  initialPrompt?: string | null;
  onConsumeInitialPrompt: () => void;
  onClose: () => void;
  onAddToCart: (product: Product) => void;
  onConfirmOrder: (payload: {
    customer: CustomerDetails;
    items: OrderItemSnapshot[];
    source: OrderSource;
    clearCart: boolean;
  }) => DemoOrder;
  onOpenAdminOrders: () => void;
  onInspectProduct: (product: Product) => void;
}

const STARTER_PROMPTS = [
  'Show me jewelry sets under Rs. 4,500',
  '5000 ke andar gift box aur jewelry dikhayein',
  'مجھے شادی کے لیے گولڈ جیولری دکھائیں',
  'What are delivery charges in Pakistan?',
];

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'Assalam-o-Alaikum and welcome to Sunduz Collection! I can help you in English, اردو, or Roman Urdu—ask for recommendations by budget, check PKR prices, or book your order right here.',
};

const EMPTY_DRAFT: ChatOrderDraft = {
  items: [],
  fullName: '',
  phone: '',
  address: '',
  city: '',
  notes: '',
};

function hasUrduScript(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

export function AssistantDrawer({
  open,
  products,
  initialPrompt,
  onConsumeInitialPrompt,
  onClose,
  onAddToCart,
  onConfirmOrder,
  onOpenAdminOrders,
  onInspectProduct,
}: AssistantDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  // In-chat interactive order booking state
  const [orderDraft, setOrderDraft] = useState<ChatOrderDraft>(EMPTY_DRAFT);
  const [orderCardOpen, setOrderCardOpen] = useState(false);
  const [orderStage, setOrderStage] = useState<ChatOrderStage>('form');
  const [confirmedOrder, setConfirmedOrder] = useState<DemoOrder | null>(null);

  const scrollEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const productMap = new Map(products.map((p) => [p.id, p]));
  const draftUnits = orderDraft.items.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = window.setTimeout(() => inputRef.current?.focus(), 180);
      return () => window.clearTimeout(timer);
    }
  }, [open, messages.length, isLoading, orderCardOpen, orderStage]);

  const selectProductForChatOrder = (product: Product) => {
    if (product.stockQuantity <= 0) return;
    setConfirmedOrder(null);
    setOrderStage('form');
    setOrderDraft((prev) => {
      const existing = prev.items.find((i) => i.productId === product.id);
      if (existing) {
        return {
          ...prev,
          items: prev.items.map((i) =>
            i.productId === product.id
              ? { ...i, quantity: Math.min(product.stockQuantity, i.quantity + 1) }
              : i,
          ),
        };
      }
      return {
        ...prev,
        items: [...prev.items, { productId: product.id, quantity: 1 }],
      };
    });
    setOrderCardOpen(true);
  };

  const openBlankBookingCard = () => {
    setConfirmedOrder(null);
    setOrderStage('form');
    setOrderCardOpen(true);
  };

  const sendMessage = async (rawPrompt: string) => {
    const prompt = rawPrompt.trim();
    if (!prompt || isLoading) return;

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome' && !m.error)
      .slice(-12)
      .map((m) => ({ role: m.role, text: m.text }));

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: prompt,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLastFailedPrompt(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: prompt,
          history: historyPayload,
          currentDraft: orderDraft,
          catalog: products.map((p) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            pricePkr: p.pricePkr,
            stockQuantity: p.stockQuantity,
            description: p.description,
          })),
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      const isJson = contentType.includes('application/json');
      const data = isJson
        ? ((await response.json().catch(() => ({}))) as {
            reply?: string;
            recommendedProductIds?: string[];
            action?: ChatAction;
            openBookingForm?: boolean;
            bookingProductId?: string;
            orderDraft?: ChatOrderDraft;
            error?: string;
          })
        : {};

      if (!response.ok || !isJson) {
        const errorText =
          typeof data.error === 'string' && data.error.trim()
            ? data.error
            : !isJson
              ? 'Sunduz AI Assistant backend endpoint (/api/chat) is not reachable on this host. If deployed on Netlify, deploy via Git with netlify.toml and set GEMINI_API_KEY in Site Environment Variables. You can still browse and place demo orders below.'
              : 'Sunduz AI Assistant is temporarily unavailable. Please try again in a moment.';
        setLastFailedPrompt(prompt);
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text: errorText,
            error: true,
          },
        ]);
        return;
      }

      // Sync grounded server draft back into the interactive in-chat booking card
      if (data.orderDraft && typeof data.orderDraft === 'object') {
        const nextItems = Array.isArray(data.orderDraft.items)
          ? data.orderDraft.items.filter((i) => {
              const p = productMap.get(i.productId);
              return Boolean(p && p.stockQuantity > 0);
            })
          : orderDraft.items;

        setOrderDraft({
          items: nextItems,
          fullName: data.orderDraft.fullName || orderDraft.fullName || '',
          phone: data.orderDraft.phone || orderDraft.phone || '',
          address: data.orderDraft.address || orderDraft.address || '',
          city: data.orderDraft.city || orderDraft.city || '',
          notes: data.orderDraft.notes || orderDraft.notes || '',
        });
      }

      const action: ChatAction =
        data.action === 'open_booking' || data.action === 'show_summary'
          ? data.action
          : data.openBookingForm
            ? 'open_booking'
            : 'none';

      if (action === 'show_summary') {
        setConfirmedOrder(null);
        setOrderStage('summary');
        setOrderCardOpen(true);
      } else if (action === 'open_booking' && products.length > 0) {
        setConfirmedOrder(null);
        setOrderStage('form');
        setOrderCardOpen(true);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `asst-${Date.now()}`,
          role: 'assistant',
          text:
            data.reply ||
            'Assalam-o-Alaikum! I would be delighted to help you explore Sunduz Collection.',
          recommendedProductIds: Array.isArray(data.recommendedProductIds)
            ? data.recommendedProductIds
            : [],
          action,
          openBookingForm: Boolean(data.openBookingForm),
          bookingProductId:
            typeof data.bookingProductId === 'string' ? data.bookingProductId : undefined,
        },
      ]);
    } catch {
      setLastFailedPrompt(prompt);
      setMessages((prev) => [
        ...prev,
        {
          id: `net-${Date.now()}`,
          role: 'assistant',
          text: 'Connection lost. Please check your internet connection or verify the app server is running, then retry.',
          error: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (open && initialPrompt) {
      const promptToSend = initialPrompt;
      onConsumeInitialPrompt();
      void sendMessage(promptToSend);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPrompt]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleReset = () => {
    setMessages([WELCOME_MESSAGE]);
    setLastFailedPrompt(null);
    setInput('');
    setOrderDraft(EMPTY_DRAFT);
    setOrderCardOpen(false);
    setOrderStage('form');
    setConfirmedOrder(null);
  };

  const handleOrderConfirmed = (order: DemoOrder) => {
    setConfirmedOrder(order);
    setOrderStage('confirmed');
    setOrderDraft(EMPTY_DRAFT);
    setMessages((prev) => [
      ...prev,
      {
        id: `confirm-${Date.now()}`,
        role: 'assistant',
        text: `JazakAllah, ${order.customer.fullName}! Your demo order ${order.id} totaling ${formatPkr(order.totalPkr)} has been confirmed and saved in the Admin Dashboard. (Note: no WhatsApp message or online payment was sent.)`,
      },
    ]);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-[#221c14]/20 sm:bg-transparent sm:pointer-events-none"
      role="dialog"
      aria-modal="true"
      aria-label="Sunduz AI Assistant"
    >
      <div
        className="pointer-events-auto animate-fade-up flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-[#d4af37] bg-white shadow-[0_18px_50px_rgba(34,28,20,0.18),0_4px_20px_rgba(200,157,40,0.18)] sm:mb-5 sm:mr-5 sm:h-[min(680px,calc(100vh-40px))] sm:w-[430px] sm:rounded-2xl"
      >
        {/* Header with Official Brand Logo & Metallic Gold Accents */}
        <div className="flex items-center justify-between border-b border-[#e4cfa0] bg-gradient-to-r from-[#fdfbf6] via-[#f7f0e1] to-[#fdfbf6] px-4 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/src/assets/images/sunduz_pure_gold_logo_1798286009945.jpg"
              alt="Sunduz Collection logo"
              referrerPolicy="no-referrer"
              className="h-11 w-14 shrink-0 object-contain mix-blend-multiply"
            />
            <div className="min-w-0">
              <h2 className="gold-heading truncate font-serif text-xl font-semibold leading-tight tracking-wide">
                Sunduz AI Assistant
              </h2>
              <p className="truncate text-[11px] font-medium text-[#8f6814]">
                English · اردو · Roman Urdu · PKR
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              aria-label="Start new chat"
              title="New conversation"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#d4af37]/80 bg-white text-[#7c590f] transition-colors hover:bg-[#f7f0e1]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Sunduz AI Assistant"
              title="Close chat"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#d4af37]/80 bg-white text-[#7c590f] transition-colors hover:bg-[#d4af37] hover:text-[#1f1910]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 space-y-4 overflow-y-auto bg-white px-4 py-4">
          {messages.map((message) => {
            const isUser = message.role === 'user';
            const isUrdu = hasUrduScript(message.text);
            const recommendations = (message.recommendedProductIds ?? [])
              .map((id) => productMap.get(id))
              .filter((p): p is Product => Boolean(p));

            return (
              <div
                key={message.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  dir={isUrdu ? 'rtl' : 'auto'}
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                    isUrdu ? 'font-["Noto_Nastaliq_Urdu",sans-serif] leading-[2.1] text-[13.5px]' : ''
                  } ${
                    isUser
                      ? 'rounded-br-sm border border-[#b88b1e] bg-gradient-to-br from-[#d4af37] via-[#e5c667] to-[#c89d28] font-medium text-[#1f1910] shadow-sm'
                      : message.error
                        ? 'rounded-bl-sm border border-[#e9bcbc] bg-[#fdf2f2] text-[#991b1b]'
                        : 'rounded-bl-sm border border-[#e4cfa0] bg-[#fdfbf6] text-[#221c14]'
                  }`}
                >
                  {message.error && (
                    <span className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-[#991b1b]">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Assistant Notice
                    </span>
                  )}
                  {message.text}
                </div>

                {/* Live Catalog Product Recommendations */}
                {recommendations.length > 0 && (
                  <div className="mt-2.5 w-full space-y-2">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#8f6814]">
                      <Sparkles className="h-3 w-3 text-[#c99d28]" aria-hidden="true" />
                      From Sunduz Collection Catalog
                    </p>
                    {recommendations.map((product) => {
                      const outOfStock = product.stockQuantity <= 0;
                      return (
                        <div
                          key={product.id}
                          className="flex gap-3 rounded-xl border border-[#e4cfa0] bg-[#fdfbf6] p-2.5 transition-colors hover:border-[#d4af37]"
                        >
                          <button
                            type="button"
                            onClick={() => onInspectProduct(product)}
                            className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#efe3c8] bg-white"
                            aria-label={`View ${product.name}`}
                          >
                            <ProductVisual product={product} />
                          </button>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => onInspectProduct(product)}
                                className="truncate text-left text-xs font-semibold text-[#221c14] hover:text-[#8f6814]"
                              >
                                {product.name}
                              </button>
                              <span className="shrink-0 text-xs font-bold text-[#9c7316] tabular-nums">
                                {formatPkr(product.pricePkr)}
                              </span>
                            </div>
                            <p className="mt-0.5 line-clamp-1 text-[10px] text-[#5f5443]">
                              {product.description}
                            </p>
                            <div className="mt-1.5 flex items-center justify-between gap-2">
                              <span
                                className={`text-[10px] font-medium ${
                                  outOfStock ? 'text-[#991b1b]' : 'text-[#7c590f]'
                                }`}
                              >
                                {outOfStock ? 'Out of Stock' : `${product.stockQuantity} in stock`}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={outOfStock}
                                  onClick={() => selectProductForChatOrder(product)}
                                  className="gold-btn inline-flex h-7 items-center justify-center rounded-md px-2.5 text-[11px] font-semibold whitespace-nowrap"
                                >
                                  {outOfStock ? 'Sold Out' : 'Order'}
                                </button>
                                <button
                                  type="button"
                                  disabled={outOfStock}
                                  onClick={() => onAddToCart(product)}
                                  aria-label={`Add ${product.name} to bag`}
                                  title="Add to Shopping Bag"
                                  className="gold-outline-btn inline-flex h-7 items-center justify-center gap-1 rounded-md px-2 text-[11px] font-semibold disabled:opacity-40"
                                >
                                  <Plus className="h-3 w-3" aria-hidden="true" />
                                  Bag
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* Quick Prompts on Fresh Chat */}
          {messages.length === 1 && !isLoading && !orderCardOpen && (
            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-semibold text-[#8f6814]">
                Quick Questions (English · Roman Urdu · اردو)
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {STARTER_PROMPTS.map((prompt) => {
                  const isUrdu = hasUrduScript(prompt);
                  return (
                    <button
                      key={prompt}
                      type="button"
                      dir={isUrdu ? 'rtl' : 'ltr'}
                      onClick={() => void sendMessage(prompt)}
                      className={`rounded-xl border border-[#e4cfa0] bg-[#fdfbf6] px-3 py-2 text-left text-xs text-[#4a4134] transition-colors hover:border-[#d4af37] hover:bg-[#f7f0e1] ${
                        isUrdu ? 'text-right font-["Noto_Nastaliq_Urdu",sans-serif] leading-loose' : ''
                      }`}
                    >
                      {prompt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Typing / Loading State */}
          {isLoading && (
            <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-[#e4cfa0] bg-[#fdfbf6] px-3.5 py-2.5 text-xs text-[#5f5443]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#c99d28]" aria-hidden="true" />
              <span>Checking Sunduz Collection catalog...</span>
            </div>
          )}

          {/* Retry + Offline Manual Order Option */}
          {lastFailedPrompt && !isLoading && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void sendMessage(lastFailedPrompt)}
                className="text-xs font-semibold text-[#8f6814] underline underline-offset-4 hover:text-[#221c14]"
              >
                Retry message
              </button>
              {products.length > 0 && (
                <button
                  type="button"
                  onClick={openBlankBookingCard}
                  className="text-xs font-semibold text-[#7c590f] underline underline-offset-4 hover:text-[#221c14]"
                >
                  Open Order Form directly
                </button>
              )}
            </div>
          )}

          {/* Interactive In-Chat Order Booking Card */}
          {orderCardOpen && products.length > 0 && (
            <ChatOrderCard
              products={products}
              draft={orderDraft}
              stage={orderStage}
              confirmedOrder={confirmedOrder}
              onDraftChange={setOrderDraft}
              onStageChange={setOrderStage}
              onClose={() => setOrderCardOpen(false)}
              onConfirmOrder={onConfirmOrder}
              onOrderConfirmed={handleOrderConfirmed}
              onOpenAdminOrders={() => {
                onClose();
                onOpenAdminOrders();
              }}
            />
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Footer Composer */}
        <form onSubmit={handleSubmit} className="border-t border-[#e4cfa0] bg-[#fdfbf6] px-3.5 py-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="truncate text-[10px] text-[#5f5443]">
              Demo orders save locally in Admin (no WhatsApp sent)
            </span>
            {products.length > 0 && !orderCardOpen && (
              <button
                type="button"
                onClick={openBlankBookingCard}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#d4af37] bg-[#f7f0e1] px-2 py-0.5 text-[10px] font-semibold text-[#7c590f] hover:bg-[#efe3c8] whitespace-nowrap"
              >
                <ShoppingBag className="h-3 w-3" aria-hidden="true" />
                {draftUnits > 0 ? `Order (${draftUnits})` : 'Book Order'}
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              dir="auto"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
              maxLength={1200}
              placeholder="Ask in English, Roman Urdu, or اردو..."
              aria-label="Message Sunduz AI Assistant"
              className="h-10 flex-1 rounded-xl border border-[#d4af37]/80 bg-white px-3.5 text-xs text-[#221c14] placeholder:text-[#9e917b] focus:border-[#b88b1e] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              aria-label="Send message"
              className="gold-btn inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
