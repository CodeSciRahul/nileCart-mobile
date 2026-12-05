import { Platform } from "react-native";
import { colors, gradients } from "./colors";

export { colors, gradients } from "./colors";

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  "4xl": 40,
  "5xl": 48,
} as const;

export const radius = {
  none: 0,
  xs: 2,
  sm: 4,
  md: 6,
  lg: 8,
  xl: 12,
  "2xl": 16,
  "3xl": 24,
  full: 9999,
} as const;

export const typography = {
  fontFamily: {
    thin: "Poppins-Regular",
    extralight: "Poppins-Regular",
    light: "Poppins-Regular",
    regular: "Poppins-Regular",
    italic: "Poppins-Regular",
    medium: "Poppins-Medium",
    mediumItalic: "Poppins-Medium",
    semibold: "Poppins-SemiBold",
    semiboldItalic: "Poppins-SemiBold",
    bold: "Poppins-Bold",
    boldItalic: "Poppins-Bold",
    extrabold: "Poppins-ExtraBold",
    black: "Poppins-Black",
    display: "Poppins-Bold",
    displayMedium: "Poppins-SemiBold",
  },
  size: {
    "2xs": 10,
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    "2xl": 24,
    "3xl": 28,
    "4xl": 32,
  },
  lineHeight: {
    tight: 1.2,
    normal: 1.4,
    relaxed: 1.6,
  },
  letterSpacing: {
    tighter: -0.6,
    tight: -0.3,
    normal: -0.1,
    wide: 0.4,
    wider: 1.2,
    widest: 2.2,
  },
} as const;

export const textStyles = {
  display: {
    fontFamily: typography.fontFamily.black,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.8,
    color: colors.foreground,
  },
  screenTitle: {
    fontFamily: typography.fontFamily.black,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.6,
    color: colors.foreground,
  },
  sectionTitle: {
    fontFamily: typography.fontFamily.black,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.4,
    color: colors.foreground,
  },
  cardTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 14,
    lineHeight: 19,
    color: colors.foreground,
  },
  productTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 13,
    lineHeight: 18,
    color: colors.foreground,
  },
  pdpTitle: {
    fontFamily: typography.fontFamily.black,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    color: colors.foreground,
  },
  eyebrow: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1.8,
    textTransform: "uppercase" as const,
    color: colors.brandStone,
  },
  body: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.1,
    color: colors.foreground,
  },
  bodySecondary: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 20,
    color: colors.mutedForeground,
  },
  caption: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11,
    lineHeight: 16,
    color: colors.brandStone,
  },
  price: {
    fontFamily: typography.fontFamily.black,
    fontSize: 14,
    lineHeight: 18,
    color: colors.black,
  },
  priceLarge: {
    fontFamily: typography.fontFamily.black,
    fontSize: 24,
    lineHeight: 30,
    color: colors.black,
  },
  priceStruck: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    lineHeight: 16,
    color: colors.mutedForeground,
    textDecorationLine: "line-through" as const,
  },
  discount: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    lineHeight: 14,
    color: colors.warning,
  },
  button: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 13,
    letterSpacing: 0.6,
    color: colors.primaryForeground,
  },
  input: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 15,
    color: colors.foreground,
  },
  nav: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 11,
    letterSpacing: 0.2,
    color: colors.brandGray,
  },
  badge: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: colors.foreground,
  },
  error: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 13,
    color: colors.destructive,
  },
} as const;

export const shadows = {
  none: {
    shadowColor: "transparent",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  xs: {
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  sm: {
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  lg: {
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 8,
  },
  card: Platform.select({
    ios: {
      shadowColor: colors.brandInk,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
    },
    default: {
      elevation: 3,
    },
  }),
  floating: Platform.select({
    ios: {
      shadowColor: colors.brandInk,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 20,
    },
    default: {
      elevation: 8,
    },
  }),
  sticky: Platform.select({
    ios: {
      shadowColor: colors.black,
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.08,
      shadowRadius: 12,
    },
    default: {
      elevation: 10,
    },
  }),
} as const;

export const theme = {
  colors,
  gradients,
  spacing,
  radius,
  typography,
  textStyles,
  shadows,
} as const;
