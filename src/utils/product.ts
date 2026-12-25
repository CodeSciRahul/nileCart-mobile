import type { BrandRef, Product, ProductVariant } from "@/types/models";
import { CURRENCY_CONFIG, getImageUrl, getProductImageUrls } from "@/utils/format";

export function getBrandName(brand?: string | BrandRef | null): string | undefined {
  if (!brand) return undefined;
  if (typeof brand === "string") {
    const trimmed = brand.trim();
    return trimmed || undefined;
  }
  const name = brand.name?.trim();
  return name || undefined;
}

export function getColorKey(variant: ProductVariant): string {
  return (
    (variant.colorHex || "").trim().toLowerCase() ||
    (variant.color || "").trim().toLowerCase() ||
    "default"
  );
}

export function pickInitialVariant(
  variants: ProductVariant[] = []
): ProductVariant | null {
  if (!variants.length) return null;
  const inStock = variants.find((v) => Number(v.stock) > 0);
  return inStock || variants[0] || null;
}

const COLOR_NAME_HEX: Record<string, string> = {
  black: "#111111",
  white: "#FFFFFF",
  ivory: "#FAF8F5",
  cream: "#F5EEDC",
  beige: "#D8C3A5",
  tan: "#C19A6B",
  brown: "#5C4033",
  espresso: "#3C281E",
  camel: "#C19A6B",
  navy: "#1E293B",
  blue: "#2563EB",
  "sky blue": "#38BDF8",
  green: "#15803D",
  olive: "#556B2F",
  sage: "#9CAF88",
  red: "#DC2626",
  burgundy: "#7F1D1D",
  maroon: "#6B1D2F",
  pink: "#EC4899",
  rose: "#F43F5E",
  purple: "#7C3AED",
  yellow: "#EAB308",
  gold: "#D4AF37",
  orange: "#EA580C",
  grey: "#71717A",
  gray: "#71717A",
  charcoal: "#374151",
  silver: "#CBD5E1",
};

export function resolveColorHex(color?: string, colorHex?: string): string {
  const explicit = (colorHex || "").trim();
  if (explicit) return explicit;
  const key = (color || "").trim().toLowerCase();
  if (key && COLOR_NAME_HEX[key]) return COLOR_NAME_HEX[key];
  return "#d4d4d4";
}

export function getColorOptions(variants: ProductVariant[] = []) {
  const map = new Map<
    string,
    {
      key: string;
      color: string;
      colorHex: string;
      variants: ProductVariant[];
    }
  >();

  variants.forEach((variant) => {
    const key = getColorKey(variant);

    if (!map.has(key)) {
      map.set(key, {
        key,
        color: variant.color || "Default",
        colorHex: resolveColorHex(variant.color, variant.colorHex),
        variants: [],
      });
    }
    map.get(key)?.variants.push(variant);
  });

  return Array.from(map.values());
}

/**
 * Returns true for light swatch colors (whites, creams, light yellows)
 * so selection checkmarks invert cleanly for high contrast.
 */
export function isColorLight(hex?: string | null): boolean {
  if (!hex || typeof hex !== "string") return false;
  let clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return false;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.72;
}

export function getGalleryMedia(
  product: Product,
  selectedVariant?: ProductVariant | null
) {
  const fromVariant = (selectedVariant?.images || [])
    .map(getImageUrl)
    .filter((url): url is string => Boolean(url));
  const fromProduct = getProductImageUrls(product);

  if (!fromVariant.length) return fromProduct;
  // Append product gallery shots that differ from variant-specific images
  const merged = [...fromVariant];
  fromProduct.forEach((url) => {
    if (!merged.includes(url)) {
      merged.push(url);
    }
  });
  return merged;
}

export function getStockState(stock?: number) {
  const n = Number(stock) || 0;
  if (n <= 0) return { key: "oos" as const, label: "Out of Stock", urgency: null };
  if (n <= 5) {
    return {
      key: "low" as const,
      label: "Low Stock",
      urgency: `Only ${n} left — Order soon`,
    };
  }
  return { key: "available" as const, label: "In Stock", urgency: null };
}

export function getEstimatedDelivery(pincode?: string) {
  const clean = (pincode || "").trim();
  const isMetro =
    clean.startsWith("110") ||
    clean.startsWith("400") ||
    clean.startsWith("560") ||
    clean.startsWith("700");

  const now = new Date();
  const addDays = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    return d.toLocaleDateString(CURRENCY_CONFIG.locale, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  if (isMetro) {
    return {
      minDate: addDays(2),
      maxDate: addDays(3),
      text: `Get it by ${addDays(2)} - ${addDays(3)}`,
      express: true,
    };
  }

  return {
    minDate: addDays(4),
    maxDate: addDays(5),
    text: `Get it between ${addDays(4)} - ${addDays(5)}`,
    express: false,
  };
}
