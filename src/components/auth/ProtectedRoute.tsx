import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { Lock } from "lucide-react-native";
import { useAuthStore } from "@/store/authStore";
import { EmptyState } from "@/components/ui/EmptyState";
import { buildAuthHref } from "@/utils/navigation";
import { colors } from "@/theme";

type Props = {
  children: ReactNode;
  redirectPath: string;
  title?: string;
  description?: string;
  actionLabel?: string;
};

/**
 * Auth guard wrapper matching website AccountShell/AuthGate behavior.
 * Waits for session bootstrap, prompts sign-in with redirect preservation, and renders children when authenticated.
 */
export function ProtectedRoute({
  children,
  redirectPath,
  title = "Sign in to continue",
  description = "Sign in to your Nilescart account to view this page.",
  actionLabel = "Sign in",
}: Props) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const loading = useAuthStore((s) => s.loading);
  const bootstrapped = useAuthStore((s) => s.bootstrapped);

  if (!bootstrapped || loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <EmptyState
        icon={<Lock size={28} color={colors.mutedForeground} strokeWidth={1.75} />}
        title={title}
        description={description}
        actionLabel={actionLabel}
        onAction={() => router.push(buildAuthHref(redirectPath))}
      />
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
});

