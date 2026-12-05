import { useCallback, useEffect, useRef } from "react";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import { parseNilesCartUrl, resolveDeepLinkTarget } from "@/utils/deepLink";
import { useAuthStore } from "@/store/authStore";
import { useUiStore } from "@/store/uiStore";
import { buildAuthHref } from "@/utils/navigation";

const DEDUPE_WINDOW_MS = 1500;

export function useDeepLinkHandler() {
  const bootstrapped = useAuthStore((s) => s.bootstrapped);
  const showToast = useUiStore((s) => s.showToast);

  const lastProcessedUrlRef = useRef<string | null>(null);
  const lastProcessedTimeRef = useRef<number>(0);
  const pendingUrlRef = useRef<string | null>(null);

  const executeDeepLink = useCallback(
    (rawUrl: string) => {
      const parsed = parseNilesCartUrl(rawUrl);
      if (!parsed) return;

      const resolved = resolveDeepLinkTarget(parsed);

      if (__DEV__) {
        console.log("[DeepLink] Handling:", rawUrl, "->", resolved);
      }

      if (resolved.kind === "unsupported") {
        showToast("That page isn't available in the app yet.");
        router.replace(resolved.fallbackPathname as any);
        return;
      }

      const { isAuthenticated } = useAuthStore.getState();
      if (resolved.isProtected && !isAuthenticated) {
        router.push(buildAuthHref(resolved.redirectPath));
        return;
      }

      try {
        if (resolved.params && Object.keys(resolved.params).length > 0) {
          router.push({
            pathname: resolved.pathname as any,
            params: resolved.params,
          });
        } else {
          router.push(resolved.pathname as any);
        }
      } catch (err) {
        if (__DEV__) {
          console.warn("[DeepLink] Navigation failed:", resolved.pathname, err);
        }
      }
    },
    [showToast]
  );

  const queueOrHandleUrl = useCallback(
    (rawUrl: string | null) => {
      if (!rawUrl) return;

      const now = Date.now();
      if (
        lastProcessedUrlRef.current === rawUrl &&
        now - lastProcessedTimeRef.current < DEDUPE_WINDOW_MS
      ) {
        return;
      }

      lastProcessedUrlRef.current = rawUrl;
      lastProcessedTimeRef.current = now;

      const parsed = parseNilesCartUrl(rawUrl);
      if (!parsed) return;

      if (!useAuthStore.getState().bootstrapped) {
        pendingUrlRef.current = rawUrl;
        return;
      }

      executeDeepLink(rawUrl);
    },
    [executeDeepLink]
  );

  useEffect(() => {
    const subscription = Linking.addEventListener("url", (event) => {
      queueOrHandleUrl(event.url);
    });

    Linking.getInitialURL()
      .then((initialUrl) => {
        if (initialUrl) {
          queueOrHandleUrl(initialUrl);
        }
      })
      .catch(() => undefined);

    return () => {
      subscription.remove();
    };
  }, [queueOrHandleUrl]);

  // Flush any cold-start deep link once auth bootstrap settles (prevents protected-route race condition).
  useEffect(() => {
    if (!bootstrapped || !pendingUrlRef.current) return;
    const queuedUrl = pendingUrlRef.current;
    pendingUrlRef.current = null;
    executeDeepLink(queuedUrl);
  }, [bootstrapped, executeDeepLink]);
}
