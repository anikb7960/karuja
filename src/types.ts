export type SariStyle = 'Traditional' | 'Modern';

export const SARI_FABRICS = [
  'Banarasi Silk',
  'Kanjeevaram',
  'Jamdani Muslin',
  'Silk Organza',
  'Satin Crepe',
  'Chanderi',
  'Georgette',
] as const;
export type SariFabric = (typeof SARI_FABRICS)[number];

export const SARI_OCCASIONS = [
  'Bridal',
  'Festive',
  'Reception',
  'Cocktail',
  'Daytime',
  'Ceremony',
] as const;
export type SariOccasion = (typeof SARI_OCCASIONS)[number];

export type PaymentMethod = 'Card (Verified)' | 'UPI Instant' | 'Cash on Delivery';
export type PaymentStatus = 'Paid' | 'COD Pending';
export type OrderStatus = 'Confirmed' | 'Packed' | 'Dispatched' | 'Delivered';

export const BLOUSE_PIECE_OPTIONS = [
  'Unstitched Blouse Piece (Included)',
  'Custom Stitched Blouse',
  'No Blouse Piece Needed',
] as const;
export type BlousePieceSelection = (typeof BLOUSE_PIECE_OPTIONS)[number];
export type MeasurementUnit = 'in' | 'cm';

export interface BlouseMeasurements {
  blousePieceSelection: BlousePieceSelection;
  bust: string;
  sleeveLength: string;
  unit: MeasurementUnit;
  notes: string;
}

export const ORDER_STATUS_STEPS: OrderStatus[] = [
  'Confirmed',
  'Packed',
  'Dispatched',
  'Delivered',
];

export interface Sari {
  id: string;
  sku: string;
  name: string;
  subtitle: string;
  style: SariStyle;
  fabric: SariFabric;
  occasion: SariOccasion;
  price: number;
  stock: number;
  colorName: string;
  colorHex: string;
  accentHex: string;
  imageUrl: string;
  description: string;
  weaversOrigin: string;
  blouseIncluded: boolean;
  drapeLength: string;
  care: string;
  active: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isStarterLocal?: boolean;
}

export interface CartItem {
  sariId: string;
  sku: string;
  name: string;
  fabric: string;
  colorName: string;
  price: number;
  quantity: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  phone: string;
  shippingAddress: string;
  city: string;
  postalCode: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  trackingNumber: string;
  courierName: string;
  labelPrinted: boolean;
  blouseStitching?: BlouseMeasurements;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WishlistItem {
  sariId: string;
  userId: string;
  name: string;
  price: number;
  fabric: string;
  imageUrl: string;
  createdAt?: unknown;
}

export const ADDRESS_LABELS = ['Home', 'Work', 'Other'] as const;
export type AddressLabel = (typeof ADDRESS_LABELS)[number];

export interface SavedAddress {
  id: string;
  userId: string;
  label: AddressLabel;
  recipientName: string;
  phone: string;
  shippingAddress: string;
  city: string;
  postalCode: string;
  createdAt?: unknown;
}

export interface Review {
  id: string;
  sariId: string;
  sariName: string;
  authorId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  isStarterLocal?: boolean;
}

export interface StylistAdvice {
  blousePairing: string;
  jewelry: string;
  drapeTip: string;
  hairAndMakeup: string;
  footwear: string;
}

export type AppView = 'collection' | 'tryon' | 'orders' | 'admin' | 'login';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export const ADMIN_EMAIL = 'anikb7960@gmail.com';
export const FREE_SHIPPING_THRESHOLD = 15000;
export const FLAT_SHIPPING_FEE = 450;

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

export function sanitizeId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  return cleaned || `item-${Date.now()}`;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatOrderDate(value: unknown): string {
  if (!value) return 'Just now';
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  if (value instanceof Date) {
    return value.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  return 'Recent';
}

export function formatBlouseSummary(blouse?: BlouseMeasurements): string {
  if (!blouse) return '';
  if (blouse.blousePieceSelection === 'Custom Stitched Blouse') {
    const parts = [`Bust ${blouse.bust} ${blouse.unit}`, `Sleeve ${blouse.sleeveLength} ${blouse.unit}`];
    if (blouse.notes.trim()) parts.push(blouse.notes.trim());
    return `Custom Stitched Blouse (${parts.join(' · ')})`;
  }
  return blouse.blousePieceSelection;
}
