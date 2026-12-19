import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as WebBrowser from "expo-web-browser";
import { WebView, type WebViewNavigation } from "react-native-webview";
import { ExternalLink, RefreshCw, WifiOff } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { colors, radius, spacing, textStyles, typography } from "@/theme";

type LegalWebViewScreenProps = {
  url: string;
  title: string;
};

const ALLOWED_WEBVIEW_HOSTS = new Set([
  "beta.nilescart.com",
  "nilescart.com",
  "www.nilescart.com",
]);

function isAllowedInWebView(targetUrl: string): boolean {
  if (targetUrl === "about:blank") return true;
  try {
    const parsed = new URL(targetUrl);
    return (
      parsed.protocol === "https:" &&
      ALLOWED_WEBVIEW_HOSTS.has(parsed.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

export function LegalWebViewScreen({ url, title }: LegalWebViewScreenProps) {
  const insets = useSafeAreaInsets();
  const webViewRef = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);

  const handleRetry = useCallback(() => {
    setLoadError(null);
    setLoading(true);
    webViewRef.current?.reload();
  }, []);

  const handleOpenExternal = useCallback(() => {
    void WebBrowser.openBrowserAsync(url).catch(() => {
      void Linking.openURL(url);
    });
  }, [url]);

  const handleShouldStartLoad = useCallback(
    (request: { url: string; navigationType?: string }) => {
      const target = request.url;
      if (!target) return false;

      if (isAllowedInWebView(target)) {
        return true;
      }

      if (/^(mailto|tel):/i.test(target)) {
        void Linking.openURL(target).catch(() => undefined);
        return false;
      }

      if (/^https?:\/\//i.test(target)) {
        void WebBrowser.openBrowserAsync(target).catch(() => {
          void Linking.openURL(target).catch(() => undefined);
        });
        return false;
      }

      return false;
    },
    []
  );

  const handleNavigationStateChange = useCallback(
    (_navState: WebViewNavigation) => {
      // Reserved for future navigation controls if needed
    },
    []
  );

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      {loading && !loadError ? (
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.max(10, Math.round(progress * 100))}%` },
            ]}
          />
        </View>
      ) : null}

      {loadError ? (
        <View style={styles.errorState}>
          <View style={styles.errorIconWrap}>
            <WifiOff size={26} color={colors.foreground} strokeWidth={1.75} />
          </View>
          <Text style={styles.errorTitle}>Unable to load {title}</Text>
          <Text style={styles.errorBody}>{loadError}</Text>
          <View style={styles.errorActions}>
            <Button
              title="Try again"
              onPress={handleRetry}
              leftIcon={
                <RefreshCw
                  size={16}
                  color={colors.primaryForeground}
                  strokeWidth={2}
                />
              }
            />
            <Pressable
              accessibilityRole="button"
              onPress={handleOpenExternal}
              style={styles.externalBtn}
            >
              <ExternalLink
                size={15}
                color={colors.foreground}
                strokeWidth={1.75}
              />
              <Text style={styles.externalBtnText}>Open in browser</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.webWrap}>
          <WebView
            ref={webViewRef}
            source={{ uri: url }}
            style={styles.webview}
            allowsBackForwardNavigationGestures
            sharedCookiesEnabled={false}
            thirdPartyCookiesEnabled={false}
            setSupportMultipleWindows={false}
            javaScriptEnabled
            domStorageEnabled
            startInLoadingState
            onLoadStart={() => {
              setLoading(true);
              setLoadError(null);
            }}
            onLoadProgress={({ nativeEvent }) => {
              setProgress(nativeEvent.progress);
            }}
            onLoadEnd={() => {
              setLoading(false);
            }}
            onError={(event) => {
              setLoading(false);
              setLoadError(
                event.nativeEvent.description ||
                  "Please check your internet connection and try again."
              );
            }}
            onHttpError={(event) => {
              if (event.nativeEvent.statusCode >= 400) {
                setLoading(false);
                setLoadError(
                  `The page returned an error (${event.nativeEvent.statusCode}).`
                );
              }
            }}
            onShouldStartLoadWithRequest={handleShouldStartLoad}
            onNavigationStateChange={handleNavigationStateChange}
            renderLoading={() => (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color={colors.brandAmber} />
                <Text style={styles.loadingText}>Loading {title}…</Text>
              </View>
            )}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  progressTrack: {
    height: 2,
    width: "100%",
    backgroundColor: colors.border,
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.brandAmber,
  },
  webWrap: {
    flex: 1,
    backgroundColor: colors.background,
  },
  webview: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.background,
  },
  loadingText: {
    ...textStyles.bodySecondary,
  },
  errorState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing["2xl"],
    gap: spacing.sm,
  },
  errorIconWrap: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.brandCream,
    borderWidth: 1,
    borderColor: colors.amberBorder,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  errorTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.lg,
    color: colors.foreground,
    textAlign: "center",
  },
  errorBody: {
    ...textStyles.bodySecondary,
    textAlign: "center",
    marginBottom: spacing.md,
  },
  errorActions: {
    width: "100%",
    maxWidth: 260,
    gap: spacing.sm,
  },
  externalBtn: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  externalBtnText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.sm,
    color: colors.foreground,
  },
});
