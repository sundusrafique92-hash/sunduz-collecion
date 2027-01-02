import { GoogleGenAI } from '@google/genai';

export interface CatalogProductSummary {
  id: string;
  name: string;
  category: string;
  pricePkr: number;
  stockQuantity: number;
  description: string;
}

export interface ChatHistoryEntry {
  role: 'user' | 'assistant';
  text: string;
}

export interface OrderDraftItem {
  productId: string;
  quantity: number;
}

export interface OrderDraft {
  items: OrderDraftItem[];
  fullName: string;
  phone: string;
  address: string;
  city: string;
  notes: string;
}

export interface ChatRequestBody {
  message?: unknown;
  history?: unknown;
  catalog?: unknown;
  currentDraft?: unknown;
}

export interface ChatHandlerResult {
  status: number;
  body: Record<string, unknown>;
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.trim() !== '');
}

export function getHealthStatus(): ChatHandlerResult {
  return {
    status: 200,
    body: { status: 'ok', aiConfigured: isGeminiConfigured() },
  };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function formatPkrServer(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Rs. ${safe.toLocaleString('en-US')}`;
}

function sanitizeCatalog(raw: unknown): CatalogProductSummary[] {
  if (!Array.isArray(raw)) return [];
  const items: CatalogProductSummary[] = [];
  for (const entry of raw.slice(0, 80)) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    const id = typeof item.id === 'string' ? item.id.slice(0, 64) : '';
    const name = typeof item.name === 'string' ? item.name.slice(0, 120) : '';
    const category = typeof item.category === 'string' ? item.category.slice(0, 60) : '';
    const pricePkr =
      typeof item.pricePkr === 'number' && Number.isFinite(item.pricePkr)
        ? Math.max(0, Math.round(item.pricePkr))
        : 0;
    const stockQuantity =
      typeof item.stockQuantity === 'number' && Number.isFinite(item.stockQuantity)
        ? Math.max(0, Math.floor(item.stockQuantity))
        : 0;
    const description =
      typeof item.description === 'string' ? item.description.slice(0, 400) : '';
    if (id && name && category) {
      items.push({ id, name, category, pricePkr, stockQuantity, description });
    }
  }
  return items;
}

function sanitizeHistory(raw: unknown): ChatHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  const safe: ChatHistoryEntry[] = [];
  for (const entry of raw.slice(-14)) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    const role = item.role === 'user' || item.role === 'assistant' ? item.role : null;
    const text = typeof item.text === 'string' ? item.text.trim().slice(0, 1200) : '';
    if (role && text) {
      safe.push({ role, text });
    }
  }
  return safe;
}

function sanitizeDraft(
  raw: unknown,
  catalogMap: Map<string, CatalogProductSummary>,
): OrderDraft {
  const empty: OrderDraft = {
    items: [],
    fullName: '',
    phone: '',
    address: '',
    city: '',
    notes: '',
  };
  if (!raw || typeof raw !== 'object') return empty;
  const obj = raw as Record<string, unknown>;

  const mergedQty = new Map<string, number>();
  if (Array.isArray(obj.items)) {
    for (const rawItem of obj.items.slice(0, 20)) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const entry = rawItem as Record<string, unknown>;
      const productId = typeof entry.productId === 'string' ? entry.productId.trim() : '';
      const product = catalogMap.get(productId);
      if (!product || product.stockQuantity <= 0) continue;
      const rawQty =
        typeof entry.quantity === 'number' && Number.isFinite(entry.quantity)
          ? Math.floor(entry.quantity)
          : 1;
      const prev = mergedQty.get(productId) ?? 0;
      const clamped = Math.max(1, Math.min(product.stockQuantity, prev + Math.max(1, rawQty)));
      mergedQty.set(productId, clamped);
    }
  }

  const items: OrderDraftItem[] = Array.from(mergedQty.entries()).map(([productId, quantity]) => ({
    productId,
    quantity,
  }));

  const cleanStr = (val: unknown, maxLen: number): string =>
    typeof val === 'string' ? val.trim().slice(0, maxLen) : '';

  return {
    items,
    fullName: cleanStr(obj.fullName, 100),
    phone: cleanStr(obj.phone, 24),
    address: cleanStr(obj.address, 240),
    city: cleanStr(obj.city, 80),
    notes: cleanStr(obj.notes, 240),
  };
}

function buildSystemInstruction(
  catalog: CatalogProductSummary[],
  currentDraft: OrderDraft,
): string {
  const catalogBlock =
    catalog.length > 0
      ? catalog
          .map(
            (p) =>
              `- ID: "${p.id}" | Name: "${p.name}" | Category: ${p.category} | Price: ${formatPkrServer(p.pricePkr)} | Stock: ${p.stockQuantity} (${p.stockQuantity > 0 ? 'IN STOCK' : 'OUT OF STOCK'}) | Description: ${p.description}`,
          )
          .join('\n')
      : 'The product catalog is currently empty. No products are listed yet.';

  const draftSummary =
    currentDraft.items.length > 0 ||
    currentDraft.fullName ||
    currentDraft.phone ||
    currentDraft.address ||
    currentDraft.city
      ? JSON.stringify(currentDraft)
      : 'None yet';

  return [
    'You are "Sunduz AI Assistant", the warm, gracious personal shopping concierge for "Sunduz Collection", a luxury Pakistani boutique offering Jewelry, Bags, Gift Boxes, Watches, and Fashion Accessories in our signature golden, white, and cream aesthetic.',
    '',
    'LANGUAGE MATCHING (CRITICAL):',
    '- You fluently understand and respond in English, Urdu (اردو script), and Roman Urdu (e.g., "Mujhe sasta gift box dikhayein", "order book krna hy").',
    '- ALWAYS reply in the exact same language/script the customer just used:',
    '  * If the user writes in English -> reply in warm, polished English.',
    '  * If the user writes in Urdu script (اردو) -> reply in polite, natural Urdu script (keep PKR prices formatted like Rs. 1,500 so figures stay clear).',
    '  * If the user writes in Roman Urdu -> reply in friendly, respectful Roman Urdu (using "Aap" / "Ji").',
    '- Greet warmly on introductions (e.g., "Assalam-o-Alaikum! Welcome to Sunduz Collection...").',
    '',
    'CURRENCY & PRICING RULES (CRITICAL):',
    '- ALWAYS use Pakistani Rupees (PKR) formatted like "Rs. 1,500".',
    '- NEVER use USD, dollars, or the "$" symbol.',
    '- Standard delivery across Pakistan is Rs. 250. Orders of Rs. 5,000 or more qualify for Free Delivery.',
    '',
    'CATALOG HONESTY & BUDGET RECOMMENDATIONS (CRITICAL):',
    '- ONLY recommend, quote prices for, or discuss stock for items in the Active Catalog below.',
    '- NEVER invent product names, prices, discounts, promo codes, descriptions, IDs, or stock counts.',
    '- When a customer gives a budget (e.g., "under Rs. 3,000", "5000 ke andar", "۵۰۰۰ سے کم"), filter strictly by actual `Price` in the catalog and only return items at or below that budget in `recommendedProductIds` (up to 4 items). If nothing fits the budget, explain honestly and suggest the closest priced catalog item.',
    '- Match occasions & preferences (bridal/shaadi/mehndi, Eid, birthday gift, everyday wear, evening party) thoughtfully using real product descriptions.',
    '- Clearly state if any item is OUT OF STOCK (0 stock) and never put out-of-stock items into `orderDraft.items`.',
    '- If the Active Catalog is empty, politely inform the customer that new pieces are being added soon and invite them to reach out through the Contact Us page.',
    '',
    'CUSTOMER SUPPORT TOPICS:',
    '- Delivery across Pakistan: Estimated 3 to 5 working days (demo policy note). Flat Rs. 250 shipping, free on Rs. 5,000+.',
    '- Care tips: Store jewelry in dry keepsake pouches/boxes away from perfume and moisture; wipe gently with a soft dry cloth.',
    '- Gift wrapping: Offer the catalog gift box if available, or note they can add a gift message in the order notes.',
    '- Exchanges/order updates: Politely explain that demo orders are saved locally in this browser for review by the store team, and customers can also reach out via Contact Us.',
    '',
    'IN-CHAT ORDER BOOKING WORKFLOW (CRITICAL):',
    '- Help customers select products & quantities, and collect: Full Name, WhatsApp Phone Number (10-15 digits), Complete Delivery Address, City, and optional Gift Note.',
    '- Always carry forward any already-collected details from `Current In-Chat Order Draft` unless the customer changes or clears them.',
    '- Only extract values the customer explicitly provided (never invent a placeholder name, phone, or address).',
    '- Set `action`:',
    '  * `"show_summary"` ONLY when `orderDraft.items` has at least 1 in-stock product AND `fullName`, `phone` (at least 10 digits), `address` (at least 6 chars), and `city` are ALL provided — invite them to review the Order Summary card and click Confirm Order.',
    '  * `"open_booking"` when the customer wants to buy/order/book a product, specifies a quantity to order, or provides some booking details (even if name/phone/address/city are still missing) — politely ask for whichever required details are still missing while letting them use the interactive booking card right inside this chat.',
    '  * `"none"` for general browsing, questions, recommendations, and support.',
    '- Keep replies concise, warm, and clear (2 to 4 short sentences, no heavy markdown headers or tables).',
    '',
    'HONESTY & TRANSPARENCY:',
    '- Confirmed demo orders receive a unique Order ID (e.g., SC-PK-XXXX-XX) and are saved locally in this browser.',
    '- Real WhatsApp messaging and live online payments are NOT configured. NEVER claim an order has been sent through WhatsApp or that a payment was charged.',
    '',
    `Current In-Chat Order Draft: ${draftSummary}`,
    '',
    'Active Sunduz Collection Catalog:',
    catalogBlock,
  ].join('\n');
}

function isRetryableGeminiError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('timeout') ||
    lower.includes('econnreset')
  );
}

export async function handleChatRequest(rawBody: unknown): Promise<ChatHandlerResult> {
  const body = (rawBody ?? {}) as ChatRequestBody;
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (!message) {
    return {
      status: 400,
      body: { error: 'Please enter a message for Sunduz AI Assistant.' },
    };
  }

  if (message.length > 1200) {
    return {
      status: 400,
      body: { error: 'Message is too long. Please keep messages under 1,200 characters.' },
    };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        error:
          'Sunduz AI Assistant is currently unavailable because GEMINI_API_KEY is not configured in the server environment variables. You can still browse the catalog or place a demo order using the Order Form below.',
        code: 'AI_UNAVAILABLE',
      },
    };
  }

  const catalog = sanitizeCatalog(body.catalog);
  const catalogMap = new Map(catalog.map((p) => [p.id, p]));
  const history = sanitizeHistory(body.history);
  const currentDraft = sanitizeDraft(body.currentDraft, catalogMap);

  const inputSteps = [
    ...history.map((entry) =>
      entry.role === 'user'
        ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: entry.text }] }
        : { type: 'model_output' as const, content: [{ type: 'text' as const, text: entry.text }] },
    ),
    { type: 'user_input' as const, content: [{ type: 'text' as const, text: message }] },
  ];

  const requestPayload = {
    model: 'gemini-helium',
    input: inputSteps,
    system_instruction: buildSystemInstruction(catalog, currentDraft),
    generation_config: { thinking_level: 'low' as const },
    store: false,
    response_format: {
      type: 'text' as const,
      mime_type: 'application/json' as const,
      schema: {
        type: 'object',
        properties: {
          reply: {
            type: 'string',
            description:
              'Warm, concise reply matching the user language (English, Urdu script, or Roman Urdu) using Rs. PKR formatting only.',
          },
          recommendedProductIds: {
            type: 'array',
            items: { type: 'string' },
            description: 'Up to 4 exact product IDs from the Active Catalog matching the request or budget.',
          },
          action: {
            type: 'string',
            enum: ['none', 'open_booking', 'show_summary'],
            description:
              'none for browsing/FAQ; open_booking when user wants to buy/book or gave partial order details; show_summary when all order items and customer details are complete.',
          },
          orderDraft: {
            type: 'object',
            properties: {
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    productId: { type: 'string' },
                    quantity: { type: 'integer' },
                  },
                  required: ['productId', 'quantity'],
                },
              },
              fullName: { type: 'string' },
              phone: { type: 'string' },
              address: { type: 'string' },
              city: { type: 'string' },
              notes: { type: 'string' },
            },
            required: ['items', 'fullName', 'phone', 'address', 'city', 'notes'],
          },
        },
        required: ['reply', 'recommendedProductIds', 'action', 'orderDraft'],
      },
    },
  };

  try {
    let interaction;
    try {
      interaction = await ai.interactions.create(requestPayload);
    } catch (firstErr) {
      const firstMsg = firstErr instanceof Error ? firstErr.message : '';
      if (isRetryableGeminiError(firstMsg)) {
        await new Promise((resolve) => setTimeout(resolve, 650));
        interaction = await ai.interactions.create(requestPayload);
      } else {
        throw firstErr;
      }
    }

    const rawText = interaction.output_text?.trim() ?? '';
    if (!rawText) {
      return {
        status: 502,
        body: {
          error:
            'Sunduz AI Assistant returned an empty response. Please try sending your message again.',
          code: 'EMPTY_RESPONSE',
        },
      };
    }

    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return {
        status: 200,
        body: {
          reply: rawText,
          recommendedProductIds: [],
          action: 'none',
          openBookingForm: false,
          bookingProductId: '',
          orderDraft: currentDraft,
        },
      };
    }

    const reply =
      typeof parsed.reply === 'string' && parsed.reply.trim()
        ? parsed.reply.trim()
        : 'Assalam-o-Alaikum! Welcome to Sunduz Collection. Please let me know what you are looking for.';

    const recommendedProductIds = Array.isArray(parsed.recommendedProductIds)
      ? Array.from(
          new Set(
            parsed.recommendedProductIds.filter(
              (id): id is string => typeof id === 'string' && catalogMap.has(id),
            ),
          ),
        ).slice(0, 4)
      : [];

    const groundedDraft = sanitizeDraft(parsed.orderDraft, catalogMap);
    const mergedDraft: OrderDraft = {
      items: groundedDraft.items.length > 0 ? groundedDraft.items : currentDraft.items,
      fullName: groundedDraft.fullName || currentDraft.fullName,
      phone: groundedDraft.phone || currentDraft.phone,
      address: groundedDraft.address || currentDraft.address,
      city: groundedDraft.city || currentDraft.city,
      notes: groundedDraft.notes || currentDraft.notes,
    };

    const rawAction = parsed.action;
    let action: 'none' | 'open_booking' | 'show_summary' =
      rawAction === 'open_booking' || rawAction === 'show_summary' ? rawAction : 'none';

    const digitCount = mergedDraft.phone.replace(/\D/g, '').length;
    const isComplete =
      mergedDraft.items.length > 0 &&
      mergedDraft.fullName.length >= 2 &&
      digitCount >= 10 &&
      digitCount <= 15 &&
      mergedDraft.address.length >= 6 &&
      mergedDraft.city.length >= 2;

    if (action === 'show_summary' && !isComplete) {
      action = 'open_booking';
    }

    const openBookingForm = action === 'open_booking' || action === 'show_summary';
    const bookingProductId = mergedDraft.items[0]?.productId ?? '';

    return {
      status: 200,
      body: {
        reply,
        recommendedProductIds,
        action,
        openBookingForm,
        bookingProductId,
        orderDraft: mergedDraft,
      },
    };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unexpected server error.';
    console.error('Gemini chat error:', errorMessage);

    const lower = errorMessage.toLowerCase();
    if (
      lower.includes('403') ||
      lower.includes('permission_denied') ||
      lower.includes('api_key_invalid')
    ) {
      return {
        status: 401,
        body: {
          error:
            'AI service authentication failed. Please check GEMINI_API_KEY in your environment variables and try again.',
          code: 'AUTH_ERROR',
        },
      };
    }
    if (lower.includes('429') || lower.includes('resource_exhausted')) {
      return {
        status: 429,
        body: {
          error:
            'Sunduz AI Assistant is temporarily busy due to high demand. Please wait a moment and retry.',
          code: 'RATE_LIMIT',
        },
      };
    }
    return {
      status: 502,
      body: {
        error:
          'Unable to reach Sunduz AI Assistant right now. Please retry in a moment or use the Order Form directly.',
        code: 'UPSTREAM_ERROR',
      },
    };
  }
}
