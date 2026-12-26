export type ProductCategory =
  | 'Jewelry'
  | 'Bags'
  | 'Gift Boxes'
  | 'Fashion Accessories';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  pricePkr: number;
  stockQuantity: number;
  description: string;
  imageDataUrl?: string;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export type OrderStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';

export type OrderSource =
  | 'Direct Buy Now'
  | 'AI Assistant Booking'
  | 'Cart Checkout';

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  category: ProductCategory;
  pricePkr: number;
  quantity: number;
}

export interface CustomerDetails {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  notes?: string;
}

export interface DemoOrder {
  id: string;
  createdAt: string;
  status: OrderStatus;
  source?: OrderSource;
  customer: CustomerDetails;
  items: OrderItemSnapshot[];
  subtotalPkr: number;
  shippingPkr: number;
  totalPkr: number;
  paymentMethod: 'Demo Cash on Delivery Request';
}

export interface ChatOrderDraftItem {
  productId: string;
  quantity: number;
}

export interface ChatOrderDraft {
  items: ChatOrderDraftItem[];
  fullName?: string;
  phone?: string;
  address?: string;
  city?: string;
  notes?: string;
}

export type ChatAction = 'none' | 'open_booking' | 'show_summary';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendedProductIds?: string[];
  openBookingForm?: boolean;
  bookingProductId?: string;
  action?: ChatAction;
  orderDraft?: ChatOrderDraft;
  error?: boolean;
}

export type AppView = 'storefront' | 'admin';
