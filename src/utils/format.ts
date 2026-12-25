export const CURRENCY_CONFIG = {
  currency: "UGX",
  currencySymbol: "USh",
  currencyName: "Ugandan Shilling",
  countryCode: "UG",
  locale: "en-UG",
  timezone: "Africa/Kampala",
  fractionDigits: 0,
} as const;

const ZERO_DECIMAL_CURRENCIES = new Set(["UGX", "RWF", "JPY", "KRW"]);

const CURRENCY_SYMBOLS: Record<string, string> = {
  UGX: "USh",
  NGN: "₦",
  KES: "KSh",
  GHS: "GH₵",
  USD: "$",
  EUR: "€",
  GBP: "£",
  INR: "₹",
};

/**
 * Format monetary values in Ugandan Shillings (`USh 5,000`).
 * Preserves actual foreign gateway transaction currencies only when an explicit
 * non-UGX currency code (such as `NGN`) is supplied.
 */
export function formatCurrency(
  amount: number | undefined | null,
  currency: string = CURRENCY_CONFIG.currency
): string {
  const rawCode = String(currency || CURRENCY_CONFIG.currency).trim();
  const normalizedCode = rawCode.toUpperCase();
  const isUgx =
    !rawCode ||
    normalizedCode === "UGX" ||
    rawCode === "USh" ||
    normalizedCode === "USH";

  const value = Number(amount);
  const safeValue = Number.isFinite(value) ? value : 0;
  const sign = safeValue < 0 ? "-" : "";
  const absValue = Math.abs(safeValue);

  if (isUgx) {
    const rounded = Math.round(absValue);
    return `${sign}${CURRENCY_CONFIG.currencySymbol} ${rounded.toLocaleString("en-US")}`;
  }

  const symbol = CURRENCY_SYMBOLS[normalizedCode] || rawCode;
  const zeroDecimal = ZERO_DECIMAL_CURRENCIES.has(normalizedCode);
  const formattedNumber = zeroDecimal
    ? Math.round(absValue).toLocaleString("en-US")
    : absValue.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

  const spacer = symbol.length > 1 ? " " : "";
  return `${sign}${symbol}${spacer}${formattedNumber}`;
}

export const formatMoney = formatCurrency;

export function getImageUrl(
  image: unknown
): string | null {
  if (!image) return null;
  let raw: string | null = null;
  if (typeof image === "string") {
    const trimmed = image.trim();
    if (trimmed.length > 0) raw = trimmed;
  } else if (typeof image === "object" && image !== null) {
    const obj = image as Record<string, unknown>;
    const candidate =
      obj.url ||
      obj.src ||
      obj.uri ||
      obj.secure_url ||
      obj.path;
    if (typeof candidate === "string" && candidate.trim()) {
      raw = candidate.trim();
    }
  }
  if (!raw) return null;
  if (raw.startsWith("//")) return `https:${raw}`;
  if (raw.startsWith("/")) {
    const serverUrl = (
      process.env.EXPO_PUBLIC_API_URL ||
      "https://lightcollection-server.onrender.com/api"
    ).replace(/\/api\/?$/, "");
    return `${serverUrl}${raw}`;
  }
  return raw;
}

/**
 * Returns deduplicated ordered image URLs for responsive platform rendering.
 */
export function getResponsiveImageCandidates({
  mobileImage,
  image,
  preferMobile = true,
}: {
  mobileImage?: unknown;
  image?: unknown;
  preferMobile?: boolean;
}): string[] {
  const mobileUri = getImageUrl(mobileImage);
  const desktopUri = getImageUrl(image);
  const ordered = preferMobile
    ? [mobileUri, desktopUri]
    : [desktopUri, mobileUri];
  const unique: string[] = [];
  for (const uri of ordered) {
    if (uri && !unique.includes(uri)) {
      unique.push(uri);
    }
  }
  return unique;
}

/**
 * Returns true when a dedicated mobile image is configured and differs from the website image.
 */
export function hasDistinctMobileImage({
  mobileImage,
  image,
}: {
  mobileImage?: unknown;
  image?: unknown;
}): boolean {
  const mobileUri = getImageUrl(mobileImage);
  if (!mobileUri) return false;
  const desktopUri = getImageUrl(image);
  return mobileUri !== desktopUri;
}

/**
 * Resolves a mobile-cropped CMS asset first on portrait phones and
 * falls back cleanly to the website image when no mobile variant exists.
 */
export function resolveResponsiveImageUrl({
  mobileImage,
  image,
  preferMobile = true,
}: {
  mobileImage?: unknown;
  image?: unknown;
  preferMobile?: boolean;
}): string | null {
  return getResponsiveImageCandidates({ mobileImage, image, preferMobile })[0] ?? null;
}

export function getProductImageUrls(product: {
  images?: Array<string | { url?: string | null }>;
}): string[] {
  return (product.images || [])
    .map((image) => getImageUrl(image))
    .filter((url): url is string => Boolean(url));
}

export function getOrderItemImage(item: unknown): string | null {
  if (!item || typeof item !== "object") return null;
  const it = item as Record<string, unknown>;

  // 1. Direct image property (used by backend for order item snapshots)
  const directImage = getImageUrl(it.image);
  if (directImage) return directImage;

  // 2. Direct imageUrl or uri
  const directUrl = getImageUrl(it.imageUrl || it.uri);
  if (directUrl) return directUrl;

  // 3. Direct images array (it.images[0])
  if (Array.isArray(it.images) && it.images.length > 0) {
    const fromImages = getImageUrl(it.images[0]);
    if (fromImages) return fromImages;
  }

  // 4. item.thumbnail
  const fromThumb = getImageUrl(it.thumbnail);
  if (fromThumb) return fromThumb;

  // 5. item.product (if populated)
  if (it.product && typeof it.product === "object") {
    const prod = it.product as Record<string, unknown>;

    const prodImage = getImageUrl(prod.image);
    if (prodImage) return prodImage;

    if (Array.isArray(prod.images) && prod.images.length > 0) {
      const fromProdImages = getImageUrl(prod.images[0]);
      if (fromProdImages) return fromProdImages;
    }

    const prodUrl = getImageUrl(prod.imageUrl || prod.thumbnail);
    if (prodUrl) return prodUrl;
  }

  // 6. item.variant (if populated)
  if (it.variant && typeof it.variant === "object") {
    const variant = it.variant as Record<string, unknown>;
    const variantImage = getImageUrl(variant.image);
    if (variantImage) return variantImage;

    if (Array.isArray(variant.images) && variant.images.length > 0) {
      const fromVarImages = getImageUrl(variant.images[0]);
      if (fromVarImages) return fromVarImages;
    }
  }

  return null;
}

export function getDiscountPercent(price?: number, mrp?: number) {
  const p = Number(price);
  const m = Number(mrp);
  if (!Number.isFinite(p) || !Number.isFinite(m) || m <= p || m <= 0) return 0;
  return Math.round(((m - p) / m) * 100);
}

