export type ProductImage = string | { url?: string | null };

export type ProductVariant = {
  sku: string;
  price?: number;
  mrp?: number;
  stock?: number;
  size?: string;
  color?: string;
  colorHex?: string;
  images?: ProductImage[];
};

export type CategoryRef = {
  _id?: string;
  slug?: string;
  name?: string;
};

export type BrandRef = {
  _id?: string;
  slug?: string;
  name?: string;
};

export type SellerSummary = {
  _id: string;
  storeName: string;
  storeSlug: string;
  logo?: string | { url?: string | null } | null;
  banner?: string | { url?: string | null } | null;
  description?: string;
  approvalStatus?: string;
  address?: {
    city?: string;
    state?: string;
    country?: string;
  };
  rating?: {
    average?: number;
    count?: number;
  };
};

export type SellerStoreResponse = {
  success?: boolean;
  seller?: SellerSummary;
};

export type Product = {
  _id: string;
  slug: string;
  title: string;
  brand?: string | BrandRef;
  description?: string;
  images?: ProductImage[];
  videos?: string[];
  price?: number;
  mrp?: number;
  discountPercent?: number;
  variants?: ProductVariant[];
  category?: CategoryRef;
  seller?: SellerSummary;
  tags?: string[];
  gender?: string;
  isOnSale?: boolean;
  isTrending?: boolean;
  isNewArrival?: boolean;
  rating?: number | { average?: number; count?: number };
  reviewCount?: number;
  isActive?: boolean;
};

export type ShopFacetBrand = {
  _id: string;
  name: string;
  slug: string;
};

export type ShopFacets = {
  brands: ShopFacetBrand[];
  sizes: string[];
  colors: string[];
  priceRange: {
    min: number;
    max: number;
  };
};

export type CategoryShopResponse = {
  success?: boolean;
  category?: Category & { description?: string; parent?: CategoryRef | null };
  children?: Category[];
  facets?: ShopFacets;
  products?: Product[];
  pagination?: ProductsPagination;
  total?: number;
};

export type ProductsPagination = {
  page?: number;
  limit?: number;
  total?: number;
  pages?: number;
};

export type ProductsResponse = {
  success?: boolean;
  products?: Product[];
  total?: number;
  page?: number;
  pages?: number;
  pagination?: ProductsPagination;
};

export type ProductDetailResponse = {
  success?: boolean;
  product?: Product;
  similarProducts?: Product[];
};

export type Category = {
  _id: string;
  name: string;
  slug: string;
  image?: string | { url?: string };
  department?: string;
  children?: Category[];
  subcategories?: Category[];
  parent?: string | CategoryRef;
};

export type CategoriesResponse = {
  success?: boolean;
  categories?: Category[];
  departments?: Array<{
    department?: string;
    slug?: string;
    label?: string;
    categories?: Category[];
  }>;
};

export type Banner = {
  _id?: string;
  title?: string;
  subtitle?: string;
  description?: string;
  image?: string | { url?: string | null } | null;
  mobileImage?: string | { url?: string | null } | null;
  link?: string;
  href?: string;
  ctaHref?: string;
  ctaLink?: string;
  ctaText?: string;
};

export type HomeSectionItem = {
  _id?: string;
  title?: string;
  subtitle?: string;
  caption?: string;
  price?: string;
  kicker?: string;
  link?: string;
  image?: string | { url?: string | null } | null;
  mobileImage?: string | { url?: string | null } | null;
  displayOrder?: number;
};

export type HomeCampaign = {
  _id?: string;
  title?: string;
  subtitle?: string;
  description?: string;
  type?: string;
  image?: string | { url?: string | null } | null;
  mobileImage?: string | { url?: string | null } | null;
  ctaText?: string;
  ctaLink?: string;
  popupFrequency?: string;
};

export type HomeFlashSale = {
  _id?: string;
  title?: string;
  subtitle?: string;
  description?: string;
  endsAt?: string;
  bannerImage?: string | { url?: string | null } | null;
  products?: Product[];
};

export type HomeCollection = {
  _id?: string;
  title?: string;
  name?: string;
  slug?: string;
  description?: string;
  image?: string | { url?: string | null } | null;
  products?: Product[];
};

export type HomeBrand = {
  _id?: string;
  name?: string;
  slug?: string;
  logo?: string | { url?: string | null } | null;
};

export type HomeSection = {
  _id?: string;
  key?: string;
  type?: string;
  title?: string;
  subtitle?: string;
  displayOrder?: number;
  isActive?: boolean;
  backgroundColor?: string | null;
  textColor?: string | null;
  ctaText?: string | null;
  ctaLink?: string | null;
  image?: string | { url?: string | null } | null;
  mobileImage?: string | { url?: string | null } | null;
  items?: HomeSectionItem[];
  config?: Record<string, unknown>;
  data?: {
    banners?: Banner[];
    products?: Product[];
    categories?: Category[];
    brands?: HomeBrand[];
    campaign?: HomeCampaign | null;
    flashSale?: HomeFlashSale | null;
    collection?: HomeCollection | null;
    title?: string;
  };
};

export type HomePopup = HomeSection & {
  frequency?: string;
};

export type HomeResponse = {
  success?: boolean;
  announcement?: {
    _id?: string;
    message?: string;
    dismissible?: boolean;
  } | null;
  sections?: HomeSection[];
  popup?: HomePopup | null;
};

export type User = {
  _id: string;
  email?: string;
  name?: string;
  fullName?: string;
  mobileNumber?: string;
  gender?: string;
  birthday?: string;
  avatar?: string | { url?: string; key?: string } | null;
  role?: string;
  hasPassword?: boolean;
  isVerified?: boolean;
};

export type AuthLookupResponse = {
  exists: boolean;
  hasPassword: boolean;
  role: string | null;
  isVerified: boolean;
  email: string;
};

export type AuthResponse = {
  success?: boolean;
  token?: string;
  user?: User;
  isNewUser?: boolean;
  message?: string;
};

export type CartItem = {
  _id: string;
  product?: Product;
  variantSku: string;
  quantity: number;
  variant?: ProductVariant;
  lineTotal?: number;
};

export type CartDocument = {
  _id?: string;
  items?: CartItem[];
  coupon?: string | null;
};

export type CartResponse = {
  success?: boolean;
  cart?: CartDocument;
  items?: CartItem[];
  itemCount?: number;
  subtotal?: number;
  discount?: number;
  shippingFee?: number;
  total?: number;
  freeShippingThreshold?: number;
  coupon?: {
    code?: string;
    description?: string;
    discountType?: string;
    value?: number;
    isActive?: boolean;
  } | null;
};

export type WishlistResponse = {
  success?: boolean;
  inWishlist?: boolean;
  items?: Array<{ product?: Product; _id?: string }>;
  products?: Product[];
  count?: number;
};

export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type Address = {
  _id: string;
  fullName: string;
  mobileNumber: string;
  pincode: string;
  addressLine: string;
  locality?: string;
  city: string;
  state: string;
  country: string;
  coordinates?: Coordinates;
  addressType: "Home" | "Work" | "Other";
  isDefault?: boolean;
};

export type AddressesResponse = {
  success?: boolean;
  addresses?: Address[];
};

export type OrderItem = {
  _id?: string;
  title?: string;
  quantity?: number;
  price?: number;
  variantSku?: string;
  image?: ProductImage;
  images?: ProductImage[];
  imageUrl?: string | null;
  thumbnail?: ProductImage;
  product?: {
    _id?: string;
    title?: string;
    slug?: string;
    image?: ProductImage;
    images?: ProductImage[];
    imageUrl?: string | null;
  };
  variant?: {
    sku?: string;
    image?: ProductImage;
    images?: ProductImage[];
  };
};

export type ShipmentTracking = {
  _id: string;
  shipmentNumber: string;
  type: "forward" | "return";
  status: string;
  seller?: {
    _id?: string;
    storeName?: string;
    storeSlug?: string;
  };
  items?: OrderItem[];
  trackingLink?: string | null;
  driver?: {
    name?: string;
    phone?: string | null;
    location?: {
      latitude: number;
      longitude: number;
      updatedAt?: string;
    } | null;
  } | null;
  deliveryOtp?: string | null;
  estimatedDeliveryAt?: string | null;
  scheduledDeliveryAt?: string | null;
  pickedUpAt?: string | null;
  deliveredAt?: string | null;
  attemptCount?: number;
  maxAttempts?: number;
  failureReason?: string | null;
  pod?: {
    signatureUrl?: string;
    imageUrls?: string[];
    notes?: string;
    completedAt?: string;
  } | null;
  statusHistory?: Array<{
    status: string;
    note?: string;
    source?: string;
    at?: string;
  }>;
};

export type OrderTrackingResponse = {
  success?: boolean;
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  paymentMethod?: string;
  paymentStatus?: string;
  shipments: ShipmentTracking[];
};

export type Order = {
  _id: string;
  orderNumber?: string;
  /** @deprecated prefer orderStatus */
  status?: string;
  orderStatus?: string;
  paymentMethod?: string;
  paymentStatus?: string;
  flutterwave?: {
    currency?: string;
    txRef?: string;
    transactionId?: string;
    paidAt?: string;
    channel?: string;
    checkoutUrl?: string;
  };
  total?: number;
  subtotal?: number;
  shippingFee?: number;
  discount?: number;
  refundedAmount?: number;
  items?: OrderItem[];
  shipments?: Array<{
    _id: string;
    shipmentNumber?: string;
    type?: string;
    status: string;
  }>;
  shippingAddress?: {
    fullName?: string;
    mobileNumber?: string;
    addressLine?: string;
    city?: string;
    state?: string;
    pincode?: string;
    coordinates?: Coordinates;
  };
  createdAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
};

export type OrdersResponse = {
  success?: boolean;
  orders?: Order[];
  pagination?: ProductsPagination;
};

export type OrderResponse = {
  success?: boolean;
  order?: Order;
};

export type PaymentConfig = {
  success?: boolean;
  currency?: string;
  onlinePaymentsEnabled?: boolean;
  publicKey?: string;
};

export type ApiErrorShape = {
  message: string;
  status?: number;
  data?: unknown;
};
