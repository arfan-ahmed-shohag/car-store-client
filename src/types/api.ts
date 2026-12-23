// Shapes returned by the AutoSphere API (Backend_NestJS). Keep in sync with its mappers.

export type Currency = "USD" | "BDT";
export type Money = Record<Currency, number>;

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PageMeta;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
}

/** The live USD→BDT market rate from GET /admin/exchange-rate. */
export interface ExchangeRate {
  base: "USD";
  quote: "BDT";
  /** Taka per US dollar. */
  rate: number;
  source: "live" | "fallback";
  updatedAt: string | null;
}

export interface Paged<T> {
  items: T[];
  meta: PageMeta;
}

export interface ApiError {
  status: number;
  data?: { success: false; message: string; errors?: string[] };
}

export type Role = "user" | "admin";

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  role: Role;
  status: "active" | "blocked";
  gender: string | null;
  dateOfBirth: string | null;
  about: string | null;
  preferredCurrency: Currency | null;
  marketingOptIn: boolean;
  defaultAddress: Address | null;
  avatarUrl: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

/** One entry of an address dropdown (codes come from GET /locations/*). */
export interface LocationOption {
  code: string;
  name: string;
}

export interface LocationCountry extends LocationOption {
  callingCode: string;
  /** What each level is called there; `area` is null when the country has no third level. */
  levels: { region: string; city: string; area: string | null };
  /** Post offices (with postal codes) exist below the area. */
  postOffices: boolean;
}

/** The location part of an address as sent to the API. */
export interface LocationInput {
  countryCode: string;
  regionCode?: string;
  cityCode?: string;
  /** Only when the city is not listed (outside Bangladesh). */
  cityName?: string;
  areaCode?: string;
  postalCode?: string;
}

export type AddressLabel = "home" | "work" | "other";

export interface AddressInput extends LocationInput {
  label?: AddressLabel;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string;
  isDefault?: boolean;
}

export interface Address {
  id: string;
  label: AddressLabel;
  recipientName: string;
  phone: string;
  countryCode: string;
  regionCode: string | null;
  regionName: string | null;
  cityCode: string | null;
  cityName: string;
  areaCode: string | null;
  areaName: string | null;
  postalCode: string | null;
  line1: string;
  line2: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthPayload {
  accessToken: string;
  user: AuthUser;
}

export interface ProductVariant {
  id: string;
  name: string;
  /** Swatch hex colour. */
  color: string;
  colorName: string;
  colorSlug: string;
  stock: number;
  inStock: boolean;
  isDefault: boolean;
  images: string[];
}

export interface ProductCard {
  id: string;
  slug: string;
  name: string;
  model: string;
  year: number;
  mileage: number;
  description: string;
  price: Money;
  previousPrice: Money | null;
  brand: string;
  brandSlug: string;
  category: string;
  bodyType: string | null;
  fuelType: string | null;
  transmission: string | null;
  condition: string | null;
  rating: number;
  ratingCount: number;
  totalStock: number;
  inStock: boolean;
  isFeatured: boolean;
  createdAt: string;
  image: string | null;
  variants: ProductVariant[];
}

/** A saved car, as the wishlist API returns it. */
export interface WishlistCar extends ProductCard {
  savedAt: string;
}

export interface ProductDetail extends ProductCard {
  sku: string;
  engineSize: string | null;
  longDescription: string;
  tags: string[];
  soldCount: number;
  warranty: string | null;
  availability: string | null;
  features: string[];
  deal: (Money & { endsAt: string }) | null;
}

export type OptionGroupKey =
  | "brands" | "categories" | "bodyTypes" | "fuelTypes" | "transmissions"
  | "conditions" | "colors" | "features" | "warranties" | "availability";

export interface CatalogOption {
  id: string;
  group: OptionGroupKey;
  name: string;
  slug: string;
  active: boolean;
  color: string | null;
  logoUrl: string | null;
  logoScale: number | null;
  sortOrder: number;
  usageCount?: number;
}

export type CatalogOptions = Record<OptionGroupKey, CatalogOption[]> & { models: string[] };

export interface HeroSlide {
  id: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  detail: string | null;
  imageUrl: string;
  imageAlt: string;
  buttonLabel: string;
  href: string;
  sortOrder: number;
  active: boolean;
}

export interface Promotion {
  id: string;
  eyebrow: string | null;
  title: string;
  description: string | null;
  imageUrl: string;
  imageAlt: string;
  buttonLabel: string;
  href: string;
  sortOrder: number;
  active: boolean;
}

export interface HomeContent {
  heroSlides: HeroSlide[];
  brands: CatalogOption[];
  newArrivals: ProductCard[];
  promotions: Promotion[];
  featured: ProductCard[];
  explore: ProductCard[];
  deal: { id: string; price: Money; endsAt: string; product: ProductCard } | null;
  newsletter: { title: string; description: string; backgroundImage: string; buttonLabel: string } | null;
  cta: { title: string; description: string; image: string; buttonLabel: string; href: string } | null;
}

export type OrderStatus = "PENDING" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
export type PaymentStatus = "UNPAID" | "PAID" | "FAILED" | "EXPIRED" | "REFUNDED" | "PARTIALLY_REFUNDED";
/** STRIPE: paid online at checkout. COD: paid in cash when the car is delivered. */
export type PaymentMethod = "STRIPE" | "COD";

export interface OrderItem {
  id: string;
  productId: string;
  productSlug: string;
  variantId: string;
  name: string;
  variantName: string;
  color: string | null;
  image: string | null;
  sku: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  number: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  currency: Currency;
  paymentMethod: PaymentMethod;
  /** Items only; total = subtotal - discount + deliveryFee. */
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  couponCode: string | null;
  amountRefunded: number;
  itemCount: number;
  items: OrderItem[];
  shipping: { name: string; phone: string; address: string; city: string; region: string | null; area: string | null; postalCode: string | null; country: string };
  notes: string | null;
  checkoutUrl: string | null;
  canPay: boolean;
  canCancel: boolean;
  /** A PDF invoice can be downloaded (paid online, or placed for cash on delivery). */
  hasInvoice: boolean;
  expiresAt: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  cancelledAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  customer?: { id: string; name: string; email: string; phone: string | null };
}

/** What public order tracking shows: progress and items, not the address or payment details. */
export interface TrackedOrder {
  number: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  currency: Currency;
  total: number;
  itemCount: number;
  /** Area, city and region the order is going to. */
  destination: string;
  expiresAt: string | null;
  createdAt: string;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  items: { name: string; variantName: string; color: string | null; image: string | null; quantity: number; productSlug: string }[];
}

/** The checkout summary, priced by the server (deal prices, coupon and delivery). */
export interface OrderQuote {
  currency: Currency;
  itemCount: number;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  coupon: { code: string; description: string | null; productName: string | null } | null;
  /** Items total (after the coupon) from which delivery is free; null when it never is. */
  freeDeliveryOver: number | null;
  /** Whether each method can take this order (online payment has a per-order limit). */
  paymentMethods: Record<PaymentMethod, boolean>;
}

export interface CheckoutOptions {
  deliveryFee: Record<Currency, number>;
  freeDeliveryOver: Record<Currency, number | null>;
  paymentMethods: Record<PaymentMethod, boolean>;
  onlinePaymentLimit: number;
}

export interface CheckoutSettings {
  deliveryFeeUsd: number;
  deliveryFeeBdt: number;
  freeDeliveryOverUsd: number | null;
  freeDeliveryOverBdt: number | null;
  codEnabled: boolean;
}

export type CouponType = "PERCENT" | "FIXED";
export type CouponState = "ACTIVE" | "SCHEDULED" | "EXPIRED" | "USED_UP" | "INACTIVE";

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  type: CouponType;
  percentOff: number | null;
  amountOff: Record<Currency, number | null> | null;
  maxDiscount: Record<Currency, number | null> | null;
  minOrder: Record<Currency, number | null> | null;
  product: { id: string; name: string; slug: string } | null;
  startsAt: string;
  endsAt: string;
  usageLimit: number | null;
  usedCount: number;
  perUserLimit: number | null;
  active: boolean;
  state: CouponState;
  createdAt: string;
}

/** Whether the signed-in customer can review a car: only after it was delivered to them, once. */
export interface ReviewEligibility {
  canReview: boolean;
  reason: "ALREADY_REVIEWED" | "NOT_DELIVERED" | "NOT_PURCHASED" | null;
  reviewId: string | null;
}

/** A delivered car the customer hasn't reviewed yet. */
export interface PendingReview {
  productId: string;
  productSlug: string;
  name: string;
  variantName: string;
  image: string | null;
  orderNumber: string;
  deliveredAt: string | null;
}

export interface Review {
  id: string;
  rating: number;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
  updatedAt: string;
  author: { id: string; name: string };
  product: { id: string; slug: string; name: string; image: string | null };
}

/** A place with how many customers have it as their default address. */
export interface CustomerLocation {
  code: string;
  name: string;
  customers: number;
}

export interface AdminCustomer extends AuthUser {
  orderCount: number;
  totalSpent: Money;
}

export interface AdminProductRow {
  id: string;
  slug: string;
  name: string;
  sku: string;
  model: string;
  year: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  totalStock: number;
  isFeatured: boolean;
  updatedAt: string;
  brand: string;
  category: string;
  price: Money;
  colorCount: number;
  /** How many customers saved this car to their wishlist. */
  wishlistCount: number;
  image: string | null;
}

export interface AdminVariant {
  id?: string;
  colorId: string;
  name: string;
  sku?: string;
  stock: number;
  isDefault: boolean;
  active: boolean;
  color?: string;
  colorName?: string;
  images: { id?: string; url: string; publicId?: string | null; alt?: string | null }[];
}

export interface AdminProduct extends Omit<ProductDetail, "variants"> {
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  showInExplore: boolean;
  priceUsd: number;
  compareAtPriceUsd: number | null;
  priceBdt: number;
  compareAtPriceBdt: number | null;
  brandId: string;
  categoryId: string;
  bodyTypeId: string | null;
  fuelTypeId: string | null;
  transmissionId: string | null;
  conditionId: string | null;
  warrantyId: string | null;
  availabilityId: string | null;
  featureIds: string[];
  variants: (AdminVariant & { id: string; colorName: string; color: string })[];
}

export interface DashboardOverview {
  period: "week" | "month" | "quarter";
  range: { start: string; end: string };
  revenue: Money & { change: Money };
  orders: { count: number; change: number; toFulfil: number };
  customers: { total: number; new: number };
  inventory: { units: number; products: number };
  series: { date: string; USD: number; BDT: number; orders: number }[];
  stockByBodyType: { label: string; units: number }[];
  lowStock: { variantId: string; productId: string; name: string; variantName: string; stock: number; image: string | null }[];
  recentOrders: Order[];
  bestsellers: ProductCard[];
  salesByBrand: { brand: string; units: number }[];
  activities: { type: string; title: string; description: string; at: string }[];
}

export interface UploadSignature {
  timestamp: number;
  folder: string;
  allowed_formats: string;
  signature: string;
  apiKey: string;
  cloudName: string;
  uploadUrl: string;
  maxFileSizeBytes: number;
}
