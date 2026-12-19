/**
 * Utility functions for parsing and mapping NilesCart HTTPS Universal Links,
 * Android App Links, and custom URL schemes to mobile router targets.
 */

import { isProtectedRoutePath } from "@/utils/navigation";

export type ParsedDeepLink = {
  pathname: string;
  slug?: string;
  queryParams: Record<string, string>;
  isProduct: boolean;
  fullPath: string;
};

export type ResolvedDeepLink =
  | {
      kind: "route";
      pathname: string;
      params?: Record<string, string>;
      isProtected: boolean;
      redirectPath: string;
    }
  | {
      kind: "unsupported";
      fallbackPathname: string;
      originalPathname: string;
    };

/**
 * Normalizes and extracts pathname and parameters from an incoming deep link URL.
 * Supports:
 * - https://nilescart.com/product/12345
 * - https://www.nilescart.com/shop/dresses?sort=price_asc
 * - nilescart://search?q=top
 * - nilescart:///account/orders
 */
export function parseNilesCartUrl(rawUrl: string | null | undefined): ParsedDeepLink | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;

  try {
    let cleanUrl = rawUrl.trim();

    // Ignore internal Expo Dev Client / Metro launcher URLs
    if (cleanUrl.includes("expo-development-client")) {
      return null;
    }

    if (cleanUrl.startsWith("nilescart://")) {
      const remainder = cleanUrl.replace(/^nilescart:\/\/?\/?/, "");
      cleanUrl = `https://nilescart.com/${remainder}`;
    }

    const url = new URL(cleanUrl);
    const host = url.hostname.toLowerCase();
    const isNilesCartDomain =
      host === "nilescart.com" ||
      host === "www.nilescart.com" ||
      host === "localhost" ||
      host.endsWith(".nilescart.com");

    if (!isNilesCartDomain && !rawUrl.startsWith("nilescart://")) {
      return null;
    }

    const pathname = url.pathname.replace(/\/+$/, "") || "/";
    const queryParams: Record<string, string> = {};
    url.searchParams.forEach((val, key) => {
      queryParams[key] = val;
    });

    const productMatch = pathname.match(/^\/product\/([^/]+)/);
    const slug = productMatch?.[1] ? decodeURIComponent(productMatch[1]) : undefined;
    const querySuffix = url.search || "";

    return {
      pathname,
      slug,
      queryParams,
      isProduct: Boolean(slug),
      fullPath: `${pathname}${querySuffix}`,
    };
  } catch {
    return null;
  }
}

/**
 * Maps a parsed website/deep-link URL onto supported Expo Router destinations.
 */
export function resolveDeepLinkTarget(parsed: ParsedDeepLink): ResolvedDeepLink {
  const { pathname, queryParams } = parsed;

  // Product detail
  const productMatch = pathname.match(/^\/product\/([^/]+)/);
  if (productMatch?.[1]) {
    const slug = decodeURIComponent(productMatch[1]);
    return {
      kind: "route",
      pathname: "/product/[slug]",
      params: { ...queryParams, slug },
      isProtected: false,
      redirectPath: `/product/${slug}`,
    };
  }

  // Category / shop listing
  const shopMatch = pathname.match(/^\/shop\/([^/]+)/);
  if (shopMatch?.[1]) {
    const slug = decodeURIComponent(shopMatch[1]);
    return {
      kind: "route",
      pathname: "/shop/[slug]",
      params: { ...queryParams, slug },
      isProtected: false,
      redirectPath: `/shop/${slug}`,
    };
  }

  if (pathname === "/sale") {
    return {
      kind: "route",
      pathname: "/shop/[slug]",
      params: { ...queryParams, slug: "sale" },
      isProtected: false,
      redirectPath: "/shop/sale",
    };
  }

  if (pathname === "/collections") {
    return {
      kind: "route",
      pathname: "/collections",
      isProtected: false,
      redirectPath: "/collections",
    };
  }

  if (pathname === "/categories") {
    return {
      kind: "route",
      pathname: "/(tabs)/categories",
      isProtected: false,
      redirectPath: "/(tabs)/categories",
    };
  }

  if (pathname === "/search") {
    return {
      kind: "route",
      pathname: "/search",
      params: queryParams,
      isProtected: false,
      redirectPath: parsed.fullPath,
    };
  }

  if (pathname === "/wishlist") {
    return {
      kind: "route",
      pathname: "/(tabs)/wishlist",
      isProtected: false,
      redirectPath: "/(tabs)/wishlist",
    };
  }

  if (pathname === "/checkout/bag" || pathname === "/cart") {
    return {
      kind: "route",
      pathname: "/(tabs)/cart",
      isProtected: false,
      redirectPath: "/(tabs)/cart",
    };
  }

  if (
    pathname === "/checkout" ||
    pathname === "/checkout/address" ||
    pathname === "/checkout/payment"
  ) {
    return {
      kind: "route",
      pathname: "/checkout",
      params: queryParams,
      isProtected: true,
      redirectPath: "/checkout",
    };
  }

  if (pathname === "/checkout/success") {
    return {
      kind: "route",
      pathname: "/checkout/success",
      params: queryParams,
      isProtected: true,
      redirectPath: parsed.fullPath,
    };
  }

  if (pathname === "/checkout/payment/callback") {
    return {
      kind: "route",
      pathname: "/checkout/payment/callback",
      params: queryParams,
      isProtected: true,
      redirectPath: parsed.fullPath,
    };
  }

  if (pathname === "/account") {
    return {
      kind: "route",
      pathname: "/(tabs)/account",
      isProtected: false,
      redirectPath: "/(tabs)/account",
    };
  }

  const orderMatch = pathname.match(/^\/account\/orders\/([^/]+)/);
  if (orderMatch?.[1]) {
    const id = decodeURIComponent(orderMatch[1]);
    return {
      kind: "route",
      pathname: "/account/orders/[id]",
      params: { ...queryParams, id },
      isProtected: true,
      redirectPath: `/account/orders/${id}`,
    };
  }

  if (
    pathname === "/account/orders" ||
    pathname === "/account/addresses" ||
    pathname === "/account/profile" ||
    pathname === "/account/coupons" ||
    pathname === "/account/delete-account"
  ) {
    return {
      kind: "route",
      pathname,
      params: queryParams,
      isProtected: true,
      redirectPath: parsed.fullPath,
    };
  }

  if (
    pathname === "/help" ||
    pathname === "/about" ||
    pathname === "/lookbook" ||
    pathname === "/terms-and-conditions" ||
    pathname === "/privacy-policy"
  ) {
    return {
      kind: "route",
      pathname,
      params: queryParams,
      isProtected: false,
      redirectPath: parsed.fullPath,
    };
  }

  if (pathname === "/auth") {
    return {
      kind: "route",
      pathname: "/auth",
      params: queryParams,
      isProtected: false,
      redirectPath: "/auth",
    };
  }

  if (pathname === "/" || pathname === "/home") {
    return {
      kind: "route",
      pathname: "/(tabs)",
      isProtected: false,
      redirectPath: "/(tabs)",
    };
  }

  if (pathname.startsWith("/store/")) {
    const rawSlug = pathname.slice("/store/".length).split("/")[0];
    const slug = rawSlug ? decodeURIComponent(rawSlug) : "";
    if (slug) {
      return {
        kind: "route",
        pathname: "/store/[slug]",
        params: { ...queryParams, slug },
        isProtected: false,
        redirectPath: parsed.fullPath,
      };
    }
  }

  if (isProtectedRoutePath(pathname)) {
    return {
      kind: "unsupported",
      fallbackPathname: "/(tabs)",
      originalPathname: pathname,
    };
  }

  return {
    kind: "unsupported",
    fallbackPathname: "/(tabs)",
    originalPathname: pathname,
  };
}

/**
 * Resolves any website/CMS link (full URL, path like "/sale" or "/shop/tops", or bare slug like "women")
 * to an Expo Router target cleanly without unmatched-route errors.
 */
export function resolveStorefrontRoute(
  rawHref?: string | null,
  fallback = "/shop/all"
): { pathname: string; params?: Record<string, string> } {
  const trimmed = rawHref?.trim();
  if (!trimmed) {
    return { pathname: fallback };
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate) && !candidate.startsWith("nilescart://")) {
    if (!candidate.startsWith("/")) {
      candidate = `/shop/${candidate}`;
    }
    candidate = `https://nilescart.com${candidate}`;
  }

  const parsed = parseNilesCartUrl(candidate);
  if (parsed) {
    const resolved = resolveDeepLinkTarget(parsed);
    if (resolved.kind === "route") {
      return {
        pathname: resolved.pathname,
        params: resolved.params,
      };
    }
    return { pathname: resolved.fallbackPathname };
  }

  return { pathname: fallback };
}
