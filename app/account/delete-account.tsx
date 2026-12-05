import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { AlertTriangle } from "lucide-react-native";
import { deleteAccount } from "@/services/authService";
import { useAuthStore } from "@/store/authStore";
import { useUiStore } from "@/store/uiStore";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { colors, radius, spacing, textStyles, typography } from "@/theme";

function DeleteAccountContent() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const clearLocalSession = useAuthStore((s) => s.clearLocalSession);
  const showToast = useUiStore((s) => s.showToast);
  const [confirmText, setConfirmText] = useState("");

  const canDelete = confirmText.trim().toUpperCase() === "DELETE";

  const deleteMutation = useMutation({
    mutationFn: deleteAccount,
    onSuccess: async () => {
      await clearLocalSession();
      showToast("Your account has been permanently deactivated.", "success");
      router.replace("/(tabs)");
    },
    onError: (err: unknown) => {
      showToast(
        err instanceof Error
          ? err.message
          : "Could not delete account. Please try again.",
        "error"
      );
    },
  });

  const handleConfirmPress = () => {
    if (!canDelete || deleteMutation.isPending) return;
    Alert.alert(
      "Permanently delete account?",
      "This will deactivate your account and remove access to your orders, addresses, and wishlist.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Account",
          style: "destructive",
          onPress: () => deleteMutation.mutate(),
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing["2xl"] },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.kicker}>Account Settings</Text>
        <Text style={styles.heading}>Delete Account</Text>
        <Text style={styles.subtitle}>
          Permanently deactivate your Nilescart account.
        </Text>

        <View style={styles.warningCard}>
          <AlertTriangle
            size={22}
            color={colors.error}
            style={{ marginTop: 2 }}
          />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.warningTitle}>This action cannot be undone</Text>
            <Text style={styles.warningBody}>
              Your account will be deactivated and you will lose access to your
              order history, saved addresses, and wishlists linked to{" "}
              <Text style={styles.emailBold}>{user?.email || "this account"}</Text>.
            </Text>
          </View>
        </View>

        <View style={styles.confirmBox}>
          <Text style={styles.confirmLabel}>
            Type <Text style={styles.deleteHighlight}>DELETE</Text> to confirm
          </Text>
          <Input
            value={confirmText}
            onChangeText={setConfirmText}
            placeholder="DELETE"
            autoCapitalize="characters"
            autoCorrect={false}
          />

          <Button
            title="Delete my account"
            variant="destructive"
            disabled={!canDelete || deleteMutation.isPending}
            loading={deleteMutation.isPending}
            onPress={handleConfirmPress}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export default function DeleteAccountRoute() {
  return (
    <ProtectedRoute
      redirectPath="/account/delete-account"
      title="Sign in to manage account"
      description="Please sign in to verify ownership before deleting your account."
    >
      <DeleteAccountContent />
    </ProtectedRoute>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  kicker: {
    ...textStyles.eyebrow,
    color: colors.error,
    letterSpacing: 2,
  },
  heading: {
    ...textStyles.sectionTitle,
  },
  subtitle: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  warningCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    backgroundColor: colors.destructiveLight,
    borderWidth: 1,
    borderColor: colors.destructiveBorder,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginTop: spacing.xs,
  },
  warningTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.sm,
    color: colors.error,
  },
  warningBody: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.error,
  },
  emailBold: {
    fontFamily: typography.fontFamily.bold,
  },
  confirmBox: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  confirmLabel: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.sm,
    color: colors.foreground,
  },
  deleteHighlight: {
    fontFamily: typography.fontFamily.bold,
    color: colors.error,
  },
});

