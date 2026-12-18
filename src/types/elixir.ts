export type BottleSize = '30ml' | '50ml' | '100ml';

export type Audience = 'Women' | 'Men' | 'Unisex';

export type FragranceFamily = 'Oud' | 'Floral' | 'Woody' | 'Fresh' | 'Amber';

export type CollectionSlug =
  | 'signature'
  | 'oud'
  | 'floral'
  | 'woody'
  | 'fresh'
  | 'exclusive';

export type ScentProfile = 'Fresh' | 'Sweet' | 'Woody' | 'Floral' | 'Spicy';
export type OccasionType = 'Everyday' | 'Special' | 'Versatile';
export type IntensityLevel = 'Subtle' | 'Balanced' | 'Bold';

export interface NoteLayer {
  ingredients: string[];
  description: string;
  botanicalOrigin: string;
  accentHex: string;
}

export interface Bottle3DSpec {
  liquidColor: string;
  glassTint: string;
  capStyle: 'cylinder' | 'faceted' | 'crown';
  capMetal: 'champagne' | 'antique-gold' | 'brushed-bronze';
  silhouette: 'architectural' | 'faceted' | 'apothecary';
  labelTone: 'ivory' | 'obsidian' | 'emerald';
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  audience: Audience;
  family: FragranceFamily;
  collection: CollectionSlug;
  originalPrice: number; // Base 50ml price in PKR
  discountedPrice: number; // Base 50ml discounted price in PKR
  sizes: BottleSize[];
  images: string[];
  notes: {
    top: NoteLayer;
    heart: NoteLayer;
    base: NoteLayer;
  };
  description: string;
  craftStory: string;
  rating: number;
  reviewCount: number;
  stock: number;
  isBestSeller: boolean;
  isNewArrival: boolean;
  concentration: string;
  longevityHours: string;
  sillage: 'Intimate' | 'Moderate' | 'Strong' | 'Enormous';
  scentProfiles: ScentProfile[];
  occasion: OccasionType;
  intensity: IntensityLevel;
  bottle3D: Bottle3DSpec;
  createdAt: string;
}

export interface CollectionItem {
  slug: CollectionSlug;
  title: string;
  tagline: string;
  description: string;
  image: string;
  familyFilter?: FragranceFamily;
  accentColor: string;
}

export interface CartItem {
  id: string; // `${productId}__${size}`
  productId: string;
  size: BottleSize;
  quantity: number;
}

export type PaymentMethod =
  | 'Cash on Delivery'
  | 'Bank Transfer (Demo)'
  | 'Easypaisa (Demo)'
  | 'JazzCash (Demo)';

export type OrderStatus =
  | 'Pending'
  | 'Preparing'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled';

export interface OrderCustomer {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  postalCode: string;
}

export interface OrderLineItem {
  productId: string;
  productName: string;
  size: BottleSize;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  createdAt: string;
  customer: OrderCustomer;
  items: OrderLineItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  promoCode?: string;
  paymentMethod: PaymentMethod;
  paymentNote: string;
  status: OrderStatus;
}

export interface SampleReview {
  id: string;
  customerName: string;
  city: string;
  rating: number;
  comment: string;
  productSlug: string;
  productName: string;
  date: string;
  isSample: true;
}

export interface FinderPreferences {
  family: FragranceFamily | 'Any';
  scentProfile: ScentProfile;
  occasion: OccasionType;
  intensity: IntensityLevel;
  budget: 'under-16000' | '16000-24000' | 'over-24000';
}

export interface NewsletterEntry {
  email: string;
  subscribedAt: string;
}
