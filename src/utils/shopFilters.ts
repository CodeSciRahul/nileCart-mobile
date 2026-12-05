export const SORT_OPTIONS = [
  { value: "-createdAt", label: "Newest" },
  { value: "variants.0.price", label: "Price: Low to High" },
  { value: "-variants.0.price", label: "Price: High to Low" },
  { value: "-discountPercent", label: "Better Discount" },
] as const;

export type SortValue = (typeof SORT_OPTIONS)[number]["value"];

export type ShopFilterState = {
  brand: string[];
  size: string[];
  color: string[];
  minPrice: string;
  maxPrice: string;
  isOnSale: boolean;
  isTrending: boolean;
  sort: string;
};

export const DEFAULT_SHOP_FILTERS: ShopFilterState = {
  brand: [],
  size: [],
  color: [],
  minPrice: "",
  maxPrice: "",
  isOnSale: false,
  isTrending: false,
  sort: "-createdAt",
};

export function buildShopQueryParams(
  filters: ShopFilterState,
  page = 1,
  limit = 12
): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {
    page,
    limit,
  };

  if (filters.brand.length) params.brand = filters.brand.join(",");
  if (filters.size.length) params.size = filters.size.join(",");
  if (filters.color.length) params.color = filters.color.join(",");
  if (filters.minPrice.trim()) params.minPrice = filters.minPrice.trim();
  if (filters.maxPrice.trim()) params.maxPrice = filters.maxPrice.trim();
  if (filters.isOnSale) params.isOnSale = "true";
  if (filters.isTrending) params.isTrending = "true";
  if (filters.sort && filters.sort !== "-createdAt") params.sort = filters.sort;

  return params;
}

export function toggleFilterValue(values: string[], value: string): string[] {
  const next = new Set(values);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return [...next];
}

export function hasActiveFilters(filters: ShopFilterState): boolean {
  return countActiveFilters(filters) > 0;
}

export function countActiveFilters(filters: ShopFilterState): number {
  return (
    filters.brand.length +
    filters.size.length +
    filters.color.length +
    (filters.minPrice.trim() ? 1 : 0) +
    (filters.maxPrice.trim() ? 1 : 0) +
    (filters.isOnSale ? 1 : 0) +
    (filters.isTrending ? 1 : 0)
  );
}

export function getSortLabel(sortValue: string): string {
  return (
    SORT_OPTIONS.find((opt) => opt.value === sortValue)?.label ?? "Newest"
  );
}

const NAMED_COLOR_SWATCHES: Record<string, string> = {
  black: "#111111",
  white: "#FFFFFF",
  blue: "#2563EB",
  "midnight navy": "#1E293B",
  navy: "#1E3A8A",
  brown: "#78350F",
  silver: "#CBD5E1",
  red: "#DC2626",
  green: "#15803D",
  emerald: "#047857",
  beige: "#E5DEC9",
  cream: "#F5F0E6",
  yellow: "#EAB308",
  gold: "#E6A800",
  pink: "#EC4899",
  grey: "#71717A",
  gray: "#71717A",
};

export function resolveColorDot(name: string): string | null {
  const normalized = name.trim().toLowerCase();
  if (NAMED_COLOR_SWATCHES[normalized]) return NAMED_COLOR_SWATCHES[normalized]!;
  for (const [key, hex] of Object.entries(NAMED_COLOR_SWATCHES)) {
    if (normalized.includes(key)) return hex;
  }
  return null;
}

