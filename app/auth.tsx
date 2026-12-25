import { useRef } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, ArrowRight, CheckCircle2, Lock } from "lucide-react-native";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/Button";
import { AuthForm } from "@/features/auth/AuthForm";
import { useAuthStore } from "@/store/authStore";
import { resumePendingAuthIntent } from "@/store/authIntentStore";
import { navigateBackOrFallback, sanitizeRedirectPath } from "@/utils/navigation";
import { colors, radius, shadows, spacing, textStyles, typography } from "@/theme";

export default function AuthRoute() {
  const { redirect } = useLocalSearchParams<{ redirect?: string | string[] }>();
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authLoading = useAuthStore((s) => s.loading);
  const bootstrapped = useAuthStore((s) => s.bootstrapped);
  const completedSignInRef = useRef(false);

  const safeRedirect = sanitizeRedirectPath(redirect);

  const handleSuccess = async () => {
    completedSignInRef.current = true;
    await resumePendingAuthIntent(queryClient);

    if (safeRedirect) {
      router.replace(safeRedirect as any);
      return;
    }
    navigateBackOrFallback("/(tabs)");
  };

  if (!bootstrapped || authLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={["bottom"]}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.brandAmber} />
          <Text style={styles.loadingHint}>Preparing a secure sign-in…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (isAuthenticated && !completedSignInRef.current) {
    return (
      <SafeAreaView style={styles.safe} edges={["bottom"]}>
        <View style={styles.signedInWrap}>
          <View style={styles.signedInBadge}>
            <CheckCircle2 size={28} color={colors.foreground} strokeWidth={2} />
          </View>
          <BrandLogo size="md" style={styles.signedInLogo} />
          <Text style={styles.signedInTitle}>You're already signed in</Text>
          <Text style={styles.signedInSub}>
            Continue browsing or head back to your bag anytime.
          </Text>
          <Button
            title="Continue"
            variant="amber"
            size="lg"
            onPress={() =>
              safeRedirect
                ? router.replace(safeRedirect as any)
                : navigateBackOrFallback("/(tabs)")
            }
            rightIcon={<ArrowRight size={17} color={colors.foreground} strokeWidth={2} />}
            style={styles.signedInBtn}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          {/* Website mobile header row: BrandLogo + Secure pill */}
          <View style={styles.topRow}>
            <BrandLogo size="md" />
            <View style={styles.securePill}>
              <Lock size={12} color={colors.foreground} strokeWidth={2} />
              <Text style={styles.secureLabel}>Secure</Text>
            </View>
          </View>

          <Text style={styles.title}>Welcome to Nilescart</Text>
          <Text style={styles.subtitle}>
            Sign in or create an account with your email — no password needed.
          </Text>

          <View style={styles.card}>
            <AuthForm onSuccess={handleSuccess} autoFocus={false} />
          </View>

          <View style={styles.termsRow}>
            <Lock size={13} color={colors.mutedForeground} style={styles.termsIcon} />
            <Text style={styles.termsText}>
              By continuing, you agree to our{" "}
              <Text
                accessibilityRole="link"
                onPress={() => router.push("/terms-and-conditions" as never)}
                style={styles.termsLink}
              >
                Terms &amp; Conditions
              </Text>{" "}
              and{" "}
              <Text
                accessibilityRole="link"
                onPress={() => router.push("/privacy-policy" as never)}
                style={styles.termsLink}
              >
                Privacy Policy
              </Text>
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            hitSlop={10}
            onPress={() => navigateBackOrFallback("/(tabs)")}
            style={({ pressed }) => [styles.guestBtn, pressed && styles.pressed]}
          >
            <ArrowLeft size={14} color={colors.mutedForeground} />
            <Text style={styles.guestLabel}>Continue browsing</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.background,
  },
  loadingHint: {
    ...textStyles.bodySecondary,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing["5xl"],
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xl,
  },
  securePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.amberBorder,
  },
  secureLabel: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 0.9,
    color: colors.foreground,
  },
  title: {
    fontFamily: typography.fontFamily.black,
    fontSize: typography.size["2xl"],
    color: colors.foreground,
    letterSpacing: -0.4,
  },
  subtitle: {
    marginTop: spacing.xs + 2,
    ...textStyles.bodySecondary,
    lineHeight: 20,
    marginBottom: spacing.xl,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius["2xl"],
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg + 2,
    ...shadows.sm,
  },
  termsRow: {
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
  },
  termsIcon: {
    marginTop: 2,
  },
  termsText: {
    flex: 1,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.mutedForeground,
    textAlign: "center",
    lineHeight: 18,
  },
  termsLink: {
    fontFamily: typography.fontFamily.semibold,
    color: colors.foreground,
    textDecorationLine: "underline",
  },
  guestBtn: {
    marginTop: spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: spacing.sm,
  },
  guestLabel: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.size.sm,
    color: colors.mutedForeground,
  },
  pressed: {
    opacity: 0.7,
  },
  signedInWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing["2xl"],
  },
  signedInBadge: {
    width: 60,
    height: 60,
    borderRadius: radius.xl,
    backgroundColor: colors.amberMuted,
    borderWidth: 1,
    borderColor: colors.amberBorder,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },
  signedInLogo: {
    marginBottom: spacing.md,
  },
  signedInTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.xl,
    color: colors.foreground,
    textAlign: "center",
  },
  signedInSub: {
    marginTop: spacing.xs,
    ...textStyles.bodySecondary,
    textAlign: "center",
    marginBottom: spacing.xl,
  },
  signedInBtn: {
    width: "100%",
    maxWidth: 260,
  },
});
