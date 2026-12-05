/**
 * Centralized color tokens matching nileCart-next-web (src/app/globals.css & components).
 */
export const colors = {
  // Core brand palette (from globals.css @theme inline)
  brandAmber: "#E6A800",
  brandYellow: "#FDD835",
  brandCream: "#F4F4F5",
  brandInk: "#111111",
  brandStone: "#71717A",
  brandSand: "#E4E4E7",
  brandGray: "#71717A",
  brandWhite: "#FFFFFF",
  black: "#000000",
  white: "#FFFFFF",

  // Semantic surfaces & text (from globals.css :root)
  background: "#FAF9F6",
  foreground: "#171717",
  surface: "#F4F4F5",
  card: "#FFFFFF",
  cardForeground: "#171717",
  popover: "#FFFFFF",
  popoverForeground: "#171717",

  // Interactive roles (website primary = black #000000)
  primary: "#000000",
  primaryForeground: "#FFFFFF",
  secondary: "#F4F4F5",
  secondaryForeground: "#111111",
  accent: "#F4F4F5",
  accentForeground: "#111111",

  text: "#171717",
  textSecondary: "#666666",
  muted: "#F4F4F5",
  mutedForeground: "#666666",

  border: "#E5E5E5",
  input: "#E5E5E5",
  ring: "#000000",

  // Status colors matching website Tailwind classes
  success: "#047857",
  successLight: "#ECFDF5",
  successBorder: "#A7F3D0",
  successMuted: "rgba(4, 120, 87, 0.08)",

  warning: "#B45309",
  warningLight: "#FFFBEB",
  warningBorder: "#FDE68A",
  urgency: "#EA580C",

  error: "#DC2626",
  destructive: "#E11D48",
  destructiveLight: "#FEF2F2",
  destructiveMuted: "rgba(225, 29, 72, 0.08)",
  destructiveBorder: "rgba(225, 29, 72, 0.25)",

  // Component surfaces
  productCard: "#FFFFFF",
  surfaceWarm: "#F7F5F0",
  surfaceElevated: "#FFFFFF",
  shimmerBase: "#EBE7DD",
  shimmerHighlight: "#F7F5EE",
  imagePlaceholder: "#F5F5F5",
  imageFallbackAmber: "#FFECB3",
  star: "#FDD835",
  overlay: "rgba(17, 17, 17, 0.45)",
  overlayScrim: "rgba(17, 17, 17, 0.72)",
  lightbox: "#111111",

  // Translucent helpers
  amberMuted: "rgba(230, 168, 0, 0.14)",
  amberBorder: "rgba(230, 168, 0, 0.30)",
  amberRing: "rgba(230, 168, 0, 0.20)",
  creamMuted: "rgba(244, 244, 245, 0.85)",
  creamSoft: "rgba(244, 244, 245, 0.55)",
  borderSoft: "rgba(229, 229, 229, 0.7)",
  inkMuted: "rgba(17, 17, 17, 0.06)",
  inkFaint: "rgba(17, 17, 17, 0.4)",
  whiteOverlay: "rgba(255, 255, 255, 0.92)",
  whiteMuted: "rgba(255, 255, 255, 0.22)",
  disabled: "#F4F4F5",
  disabledText: "#A3A3A3",
} as const;

/**
 * Brand-aligned linear gradient stop tuples derived directly from NileCart tokens.
 */
export const gradients = {
  primaryCta: ["#1F1F23", "#09090B"] as const,
  amberCta: ["#FFE04D", "#E6A800"] as const,
  yellowCta: ["#FFF066", "#FDD835"] as const,
  obsidianPromo: ["#111111", "#231E14", "#18181B"] as const,
  saleBadge: ["#F43F5E", "#DC2626"] as const,
  trendingBadge: ["#1E1E22", "#000000"] as const,
  amberSoftWash: ["rgba(253, 216, 53, 0.22)", "rgba(230, 168, 0, 0.08)"] as const,
  creamSurface: ["#FAF9F6", "#F3EFE6"] as const,
  storyRing: ["#FDD835", "#E6A800", "#111111"] as const,
  shimmer: ["#EBE7DD", "#F9F7F2", "#EBE7DD"] as const,
  scrimDark: ["rgba(17, 17, 17, 0)", "rgba(17, 17, 17, 0.68)"] as const,
} as const;

export type ColorToken = keyof typeof colors;
