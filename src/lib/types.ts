export type Language = 'ar' | 'en';

export type MealTime = 'breakfast' | 'lunch' | 'dinner';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'cancelled';

export interface ProductSizeOption {
  labelAr: string;
  labelEn: string;
  priceYer: number;
}

export interface ProductAddonOption {
  labelAr: string;
  labelEn: string;
  priceYer: number;
}

export interface PublicBranch {
  id: number;
  slug: string;
  nameAr: string;
  nameEn: string;
  addressAr: string;
  addressEn: string;
  phone: string;
  mapsUrl: string;
  openingHoursAr: string;
  openingHoursEn: string;
  isAcceptingOrders: boolean;
  sortOrder: number;
  whatsappReady: boolean;
  whatsappConfigured: boolean;
  whatsappEnabled: boolean;
}

export interface AdminBranch extends PublicBranch {
  whatsappNumberMasked: string;
  whatsappLastTestedAt: string | null;
  whatsappUpdatedAt: string | null;
}

export interface CategoryItem {
  id: number;
  slug: string;
  parentCategoryId?: number | null;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  imageUrl: string;
  mealTimes: string;
  source: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ProductItem {
  id: number;
  categoryId: number;
  slug: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  priceYer: number;
  suggestedPriceYer: number;
  priceConfirmed: boolean;
  imageUrl: string;
  mealTimes: string;
  availabilityDays: string;
  sizesJson: string;
  addonsJson: string;
  isAvailable: boolean;
  isVisible: boolean;
  isFeatured: boolean;
  isNew: boolean;
  isPopular: boolean;
  needsReview: boolean;
  isDraftSample: boolean;
  source: string;
  sourceNote: string;
  prepTimeMinutes: number;
  notesAr: string;
  notesEn: string;
  sortOrder: number;
  categoryNameAr?: string;
  categoryNameEn?: string;
}

export interface OfferItem {
  id: number;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  offerPriceYer: number;
  originalPriceYer: number;
  imageUrl: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  isDraftSample: boolean;
  sortOrder: number;
}

export interface CartItem {
  productId: number;
  slug: string;
  nameAr: string;
  nameEn: string;
  priceYer: number;
  imageUrl: string;
  quantity: number;
  itemNotes: string;
}

export interface OrderItemDetail {
  id: number;
  orderId: number;
  productId: number | null;
  productNameArSnapshot: string;
  productNameEnSnapshot: string;
  unitPriceYerSnapshot: number;
  quantity: number;
  lineTotalYer: number;
  itemNotes: string;
}

export interface OrderRecord {
  id: number;
  orderNumber: string;
  branchId: number;
  branchNameAr?: string;
  branchNameEn?: string;
  branchSlug?: string;
  customerName: string;
  customerPhone: string;
  fulfillmentType: 'delivery' | 'pickup';
  deliveryAddress: string;
  customerNotes: string;
  subtotalYer: number;
  deliveryFeeYer: number;
  totalYer: number;
  status: OrderStatus;
  whatsappSentAttempt: boolean;
  whatsappTargetMasked: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItemDetail[];
}

export interface CustomerRecord {
  id: number;
  fullName: string;
  phone: string;
  defaultAddress: string;
  totalOrders: number;
  createdAt: string;
  updatedAt: string;
}

export interface GalleryPhoto {
  url: string;
  captionAr: string;
  captionEn: string;
}

export interface WebsiteSettingsMap {
  hero_title_ar: string;
  hero_title_en: string;
  hero_subtitle_ar: string;
  hero_subtitle_en: string;
  hero_image_url: string;
  about_title_ar: string;
  about_title_en: string;
  about_story_ar: string;
  about_story_en: string;
  contact_email: string;
  contact_phone: string;
  currency_ar: string;
  currency_en: string;
  delivery_fee_yer: string;
  ordering_enabled: string;
  menu_approved: string;
  show_unpriced_items: string;
  seo_title_ar: string;
  seo_title_en: string;
  seo_description_ar: string;
  seo_description_en: string;
  gallery_json: string;
  [key: string]: string;
}

export interface AdminProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  role: string;
  isActive: boolean;
  createdAt?: string;
  lastLoginAt?: string | null;
}

export interface AiProposedAction {
  id: string;
  type:
    | 'update_product_price'
    | 'update_product_description'
    | 'create_product'
    | 'create_category'
    | 'update_setting'
    | 'create_offer';
  summaryAr: string;
  summaryEn: string;
  payload: Record<string, unknown>;
}
