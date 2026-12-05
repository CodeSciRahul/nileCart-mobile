import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { KeyRound, Lock, ShieldCheck } from "lucide-react-native";
import { changePassword, setPassword } from "@/services/authService";
import { useAuthStore } from "@/store/authStore";
import { useUiStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { colors, radius, spacing, typography } from "@/theme";

/**
 * Set or update customer account password, matching website CustomerPasswordSection.jsx.
 */
export function CustomerPasswordSection() {
  const user = useAuthStore((s) => s.user);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const showToast = useUiStore((s) => s.showToast);

  const hasPassword = Boolean(user?.hasPassword);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const resetForm = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
  };

  const handleSubmit = async () => {
    setError("");

    if (!newPassword || newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (hasPassword && !currentPassword) {
      setError("Please enter your current password.");
      return;
    }

    setLoading(true);
    try {
      if (hasPassword) {
        await changePassword({
          currentPassword,
          newPassword,
          confirmPassword,
        });
        showToast("Password changed successfully", "success");
      } else {
        await setPassword({
          password: newPassword,
          confirmPassword,
        });
        showToast("Password configured successfully", "success");
      }
      resetForm();
      await refreshProfile();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to update password.";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <View style={styles.iconBox}>
            <Lock size={16} color={colors.foreground} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Security & Password</Text>
            <Text style={styles.subtitle}>
              {hasPassword
                ? "Update your password anytime."
                : "Set a password to sign in without waiting for an OTP."}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.statusPill,
            hasPassword ? styles.statusConfigured : styles.statusOtp,
          ]}
        >
          {hasPassword ? (
            <ShieldCheck size={11} color={colors.success} />
          ) : null}
          <Text
            style={[
              styles.statusText,
              { color: hasPassword ? colors.success : colors.textSecondary },
            ]}
          >
            {hasPassword ? "Configured" : "OTP Only"}
          </Text>
        </View>
      </View>

      <View style={styles.formBody}>
        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {hasPassword ? (
          <PasswordInput
            label="Current password"
            value={currentPassword}
            onChangeText={(text) => {
              setError("");
              setCurrentPassword(text);
            }}
            placeholder="Enter current password"
            autoCapitalize="none"
          />
        ) : null}

        <PasswordInput
          label={hasPassword ? "New password" : "Create password"}
          value={newPassword}
          onChangeText={(text) => {
            setError("");
            setNewPassword(text);
          }}
          placeholder="At least 6 characters"
          autoCapitalize="none"
        />

        <PasswordInput
          label="Confirm new password"
          value={confirmPassword}
          onChangeText={(text) => {
            setError("");
            setConfirmPassword(text);
          }}
          placeholder="Re-enter password"
          autoCapitalize="none"
        />

        <Button
          title={hasPassword ? "Change Password" : "Set Password"}
          variant="amber"
          loading={loading}
          disabled={loading}
          leftIcon={<KeyRound size={15} color={colors.brandInk} />}
          onPress={handleSubmit}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: spacing.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    overflow: "hidden",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
    flex: 1,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: colors.amberMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 14.5,
    color: colors.foreground,
  },
  subtitle: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11.5,
    color: colors.textSecondary,
    marginTop: 1,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  statusConfigured: {
    backgroundColor: colors.successLight,
    borderColor: colors.successBorder,
  },
  statusOtp: {
    backgroundColor: colors.card,
    borderColor: colors.border,
  },
  statusText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 10.5,
  },
  formBody: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  errorBanner: {
    backgroundColor: colors.destructiveLight,
    borderWidth: 1,
    borderColor: colors.destructiveBorder,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  errorText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 12,
    color: colors.error,
  },
});

