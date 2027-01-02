export type ProductCategory =
  | 'Jewelry'
  | 'Bags'
  | 'Gift Boxes'
  | 'Watches'
  | 'Fashion Accessories';

export type JewelrySubCategory =
  | 'Bangles'
  | 'Rings'
  | 'Locket Sets'
  | 'Earrings'
  | 'Bracelets';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  subCategory?: JewelrySubCategory;
  pricePkr: number;
  stockQuantity: number;
  description: string;
  imageDataUrl?: string;
  rating?: number;
  reviewCount?: number;
  isBestSeller?: boolean;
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

export type ContactInquiryTopic =
  | 'General Question'
  | 'Jewelry & Sizing'
  | 'Bags & Gift Boxes'
  | 'Order Status & Delivery'
  | 'Bridal / Bulk Order'
  | 'Exchange & Care';

export type ContactMessageStatus = 'New' | 'Read' | 'Replied';

export interface ContactMessage {
  id: string;
  createdAt: string;
  status: ContactMessageStatus;
  fullName: string;
  phone: string;
  email?: string;
  topic: ContactInquiryTopic;
  orderId?: string;
  message: string;
}

export interface AdminUser {
  email: string;
  role: 'admin';
}

export interface AdminAuthStatus {
  configured: boolean;
  setupRequired: boolean;
  envRequired?: boolean;
  mode?: 'env' | 'claimed' | 'unconfigured';
}

export type AppView =
  | 'storefront'
  | 'shop'
  | 'category'
  | 'wishlist'
  | 'contact'
  | 'admin-login'
  | 'admin';
