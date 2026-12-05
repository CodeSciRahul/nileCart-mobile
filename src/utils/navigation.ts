import { router, type Href } from "expo-router";
import { useAuthStore } from "@/store/authStore";

export const PROTECTED_ROUTE_PREFIXES = ["/account", "/checkout"] as const;

/**
 * Checks whether a normalized route path requires authentication.
 */
export function isProtectedRoutePath(pathname: string): boolean {
  return PROTECTED_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Ensures redirect targets remain internal app paths (prevents open-redirect or malformed paths).
 */
export function sanitizeRedirectPath(rawRedirect?: string | string[]): string | null {
  const value = Array.isArray(rawRedirect) ? rawRedirect[0] : rawRedirect;
  if (!value || typeof value !== "string") return null;

  let decoded = value.trim();
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Keep original trimmed value if already decoded or contains literal %
  }

  if (!decoded.startsWith("/") || decoded.startsWith("//")) {
    return null;
  }

  return decoded;
}

/**
 * Builds the sign-in modal Href preserving an optional post-login redirect route.
 */
export function buildAuthHref(redirectPath?: string): Href {
  const safeRedirect = sanitizeRedirectPath(redirectPath);
  if (!safeRedirect || safeRedirect === "/auth" || safeRedirect.startsWith("/auth?")) {
    return "/auth";
  }
  return `/auth?redirect=${encodeURIComponent(safeRedirect)}` as Href;
}

/**
 * Pops back when possible; otherwise resets safely to a fallback tab route.
 */
export function navigateBackOrFallback(fallback: Href = "/(tabs)"): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallback);
  }
}

/**
 * Navigates to a protected route if authenticated, otherwise opens sign-in with redirect.
 */
export function navigateProtected(targetHref: Href, redirectPath: string): void {
  const { isAuthenticated } = useAuthStore.getState();
  if (!isAuthenticated) {
    router.push(buildAuthHref(redirectPath));
    return;
  }
  router.push(targetHref);
}

