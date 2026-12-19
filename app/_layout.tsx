import { useEffect } from "react";
import { Pressable } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import { ApiError } from "@/api/client";
import { useAuthStore, registerAuthCacheHook } from "@/store/authStore";
import { queryKeys } from "@/constants/queryKeys";
import { useDeepLinkHandler } from "@/hooks/useDeepLinkHandler";
import { ToastHost } from "@/components/ui/ToastHost";
import { CheckoutSecureBadge, StackHeaderActions } from "@/components/layout/AppHeader";
import { navigateBackOrFallback } from "@/utils/navigation";
import { colors, typography } from "@/theme";

SplashScreen.preventAutoHideAsync().catch(() => undefined);
SplashScreen.setOptions({
  duration: 400,
  fade: true,
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status && error.status < 500) {
          return false;
        }
        return failureCount < 2;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 4000),
      staleTime: 60_000,
      gcTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});

registerAuthCacheHook({
  clearUserCaches: () => {
    queryClient.removeQueries({ queryKey: queryKeys.cart });
    queryClient.removeQueries({ queryKey: queryKeys.wishlist });
    queryClient.removeQueries({ queryKey: ["orders"] });
    queryClient.removeQueries({ queryKey: queryKeys.addresses });
    queryClient.removeQueries({ queryKey: queryKeys.profile });
    queryClient.removeQueries({ queryKey: ["reviews"] });
  },
  refreshUserCaches: () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
    void queryClient.invalidateQueries({ queryKey: queryKeys.wishlist });
    void queryClient.invalidateQueries({ queryKey: ["orders"] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.addresses });
    void queryClient.invalidateQueries({ queryKey: queryKeys.profile });
    void queryClient.invalidateQueries({ queryKey: ["reviews"] });
  },
});

function AuthBootstrap({ children }: { children: React.ReactNode }) {
  const bootstrap = useAuthStore((s) => s.bootstrap);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  return children;
}

function ModalCloseButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Close"
      hitSlop={10}
      onPress={() => navigateBackOrFallback("/(tabs)")}
      style={{ paddingHorizontal: 4, paddingVertical: 4 }}
    >
      <X size={20} color={colors.foreground} strokeWidth={2} />
    </Pressable>
  );
}

export default function RootLayout() {
  useDeepLinkHandler();

  const [fontsLoaded] = useFonts({
    "Poppins-Regular": require("../assets/fonts/Poppins-Regular.ttf"),
    "Poppins-Medium": require("../assets/fonts/Poppins-Medium.ttf"),
    "Poppins-SemiBold": require("../assets/fonts/Poppins-SemiBold.ttf"),
    "Poppins-Bold": require("../assets/fonts/Poppins-Bold.ttf"),
    "Poppins-ExtraBold": require("../assets/fonts/Poppins-ExtraBold.ttf"),
    "Poppins-Black": require("../assets/fonts/Poppins-Black.ttf"),
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthBootstrap>
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerShadowVisible: false,
                headerTintColor: colors.foreground,
                headerBackButtonDisplayMode: "minimal",
                gestureEnabled: true,
                headerTitleStyle: {
                  fontFamily: typography.fontFamily.semibold,
                  fontSize: 17,
                  color: colors.foreground,
                },
                headerStyle: { backgroundColor: colors.background },
                contentStyle: { backgroundColor: colors.background },
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen
                name="product/[slug]"
                options={{ headerShown: false, gestureEnabled: true }}
              />
              <Stack.Screen
                name="shop/[slug]"
                options={{
                  title: "Shop",
                  headerRight: () => <StackHeaderActions />,
                }}
              />
              <Stack.Screen
                name="store/[slug]"
                options={{
                  title: "Storefront",
                  headerRight: () => <StackHeaderActions />,
                }}
              />
              <Stack.Screen
                name="collections"
                options={{
                  title: "Collections",
                  headerRight: () => <StackHeaderActions />,
                }}
              />
              <Stack.Screen
                name="search"
                options={{
                  title: "Search",
                  presentation: "modal",
                  headerBackVisible: false,
                  headerRight: () => <ModalCloseButton />,
                }}
              />
              <Stack.Screen
                name="auth"
                options={{
                  title: "Sign in",
                  presentation: "modal",
                  headerBackVisible: false,
                  headerRight: () => <ModalCloseButton />,
                }}
              />
              <Stack.Screen
                name="checkout/index"
                options={{
                  title: "Checkout",
                  headerRight: () => <CheckoutSecureBadge />,
                }}
              />
              <Stack.Screen
                name="checkout/success"
                options={{
                  title: "Order confirmed",
                  headerBackVisible: false,
                  gestureEnabled: false,
                }}
              />
              <Stack.Screen
                name="checkout/payment/callback"
                options={{
                  title: "Payment",
                  headerBackVisible: false,
                  gestureEnabled: false,
                }}
              />
              <Stack.Screen
                name="account/orders"
                options={{
                  title: "Orders",
                  headerRight: () => <StackHeaderActions showSearch={false} />,
                }}
              />
              <Stack.Screen
                name="account/orders/[id]"
                options={{ title: "Order details" }}
              />
              <Stack.Screen
                name="account/addresses"
                options={{ title: "Addresses" }}
              />
              <Stack.Screen name="account/profile" options={{ title: "Profile" }} />
              <Stack.Screen
                name="account/coupons"
                options={{
                  title: "Coupons",
                  headerRight: () => <StackHeaderActions showSearch={false} />,
                }}
              />
              <Stack.Screen
                name="account/delete-account"
                options={{ title: "Delete Account" }}
              />
              <Stack.Screen
                name="help"
                options={{
                  title: "Help & Support",
                  headerRight: () => <StackHeaderActions />,
                }}
              />
              <Stack.Screen
                name="about"
                options={{
                  title: "About Nilescart",
                  headerRight: () => <StackHeaderActions />,
                }}
              />
              <Stack.Screen
                name="lookbook"
                options={{
                  title: "Lookbook",
                  headerRight: () => <StackHeaderActions />,
                }}
              />
              <Stack.Screen
                name="terms-and-conditions"
                options={{
                  title: "Terms & Conditions",
                }}
              />
              <Stack.Screen
                name="privacy-policy"
                options={{
                  title: "Privacy Policy",
                }}
              />
            </Stack>
            <ToastHost />
          </AuthBootstrap>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
