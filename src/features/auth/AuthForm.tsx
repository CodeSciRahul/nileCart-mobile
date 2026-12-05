import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  type TextInput,
  View,
} from "react-native";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
} from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { OtpInput } from "@/components/auth/OtpInput";
import { useCountdown } from "@/hooks/useCountdown";
import {
  loginWithPassword,
  lookupAuthMethods,
  resetPassword,
  sendForgotPasswordOtp,
  sendOtp,
  verifyForgotPasswordOtp,
  verifyOtp,
} from "@/services/authService";
import { useAuthStore } from "@/store/authStore";
import { useUiStore } from "@/store/uiStore";
import { OTP_LENGTH, OTP_RESEND_COOLDOWN_SEC } from "@/constants";
import { colors, radius, spacing, typography } from "@/theme";

type AuthStep = "email" | "password" | "otp" | "forgot_password";
type ForgotStep = "email" | "otp" | "reset";

const isValidEmail = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const formatCountdown = (seconds: number) => {
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
};

function StepIndicator({ step }: { step: AuthStep }) {
  let step2Label = "Sign in";
  if (step === "otp") step2Label = "Verify";
  if (step === "password") step2Label = "Password";
  if (step === "forgot_password") step2Label = "Reset";

  const step1Complete = step !== "email";
  const step2Current = step !== "email";

  return (
    <View style={styles.stepRow} accessibilityRole="summary">
      <View style={styles.stepItem}>
        <View
          style={[
            styles.stepBadge,
            step1Complete ? styles.stepBadgeComplete : styles.stepBadgeCurrent,
          ]}
        >
          {step1Complete ? (
            <CheckCircle2 size={14} color={colors.foreground} strokeWidth={2.4} />
          ) : (
            <Text style={styles.stepNumCurrent}>1</Text>
          )}
        </View>
        <Text
          style={[
            styles.stepLabel,
            !step1Complete && styles.stepLabelActive,
          ]}
        >
          EMAIL
        </Text>
      </View>

      <View
        style={[
          styles.stepLine,
          step1Complete && styles.stepLineComplete,
        ]}
      />

      <View style={styles.stepItem}>
        <View
          style={[
            styles.stepBadge,
            step2Current ? styles.stepBadgeCurrent : styles.stepBadgeIdle,
          ]}
        >
          <Text
            style={
              step2Current ? styles.stepNumCurrent : styles.stepNumIdle
            }
          >
            2
          </Text>
        </View>
        <Text
          style={[
            styles.stepLabel,
            step2Current && styles.stepLabelActive,
          ]}
        >
          {step2Label.toUpperCase()}
        </Text>
      </View>
    </View>
  );
}

type Props = {
  onSuccess?: () => void | Promise<void>;
  autoFocus?: boolean;
};

/**
 * Unified mobile customer authentication form matching website `AuthForm.jsx`:
 * email method lookup -> password login or 6-digit OTP verification + 3-step forgot password reset.
 */
export function AuthForm({ onSuccess, autoFocus = true }: Props) {
  const setSession = useAuthStore((s) => s.setSession);
  const showToast = useUiStore((s) => s.showToast);

  const [step, setStep] = useState<AuthStep>("email");
  const [forgotStep, setForgotStep] = useState<ForgotStep>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const passwordInputRef = useRef<TextInput>(null);
  const confirmPasswordRef = useRef<TextInput>(null);
  const { seconds, isActive, start } = useCountdown(0);

  useEffect(() => {
    setError("");
  }, [step, forgotStep]);

  const clearError = () => setError("");

  const validateEmailField = (): string | null => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setError("Please enter your email address.");
      return null;
    }
    if (!isValidEmail(trimmed)) {
      setError("Please enter a valid email address.");
      return null;
    }
    return trimmed;
  };

  // Step 1: Lookup customer auth method (password vs OTP/auto-signup)
  const handleContinueEmail = async () => {
    clearError();
    const trimmed = validateEmailField();
    if (!trimmed) return;

    setLoading(true);
    try {
      const lookup = await lookupAuthMethods(trimmed);
      setEmail(trimmed);

      if (lookup.hasPassword) {
        setStep("password");
      } else {
        await sendOtp(trimmed);
        setOtp("");
        setStep("otp");
        start(OTP_RESEND_COOLDOWN_SEC);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to proceed. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPasswordMode = () => {
    clearError();
    const trimmed = email.trim().toLowerCase();
    if (trimmed) {
      if (!isValidEmail(trimmed)) {
        setError("Please enter a valid email address.");
        return;
      }
      setEmail(trimmed);
    }
    setStep("password");
  };

  const handleSelectOtpMode = async () => {
    clearError();
    const trimmed = validateEmailField();
    if (!trimmed) return;

    setLoading(true);
    try {
      await sendOtp(trimmed);
      setEmail(trimmed);
      setOtp("");
      setStep("otp");
      start(OTP_RESEND_COOLDOWN_SEC);
      showToast("Verification code sent to your email", "success");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send verification code."
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async () => {
    clearError();
    const trimmed = validateEmailField();
    if (!trimmed) return;

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      const data = await loginWithPassword({
        email: trimmed,
        password,
      });
      await setSession(data);
      showToast("Signed in successfully", "success");
      await onSuccess?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid email or password."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    clearError();
    const trimmed = email.trim().toLowerCase();
    if (otp.length !== OTP_LENGTH) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setLoading(true);
    try {
      const data = await verifyOtp({ email: trimmed, otp });
      await setSession(data);
      showToast("Signed in successfully", "success");
      await onSuccess?.();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Invalid verification code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (isActive || loading) return;
    clearError();
    const trimmed = email.trim().toLowerCase();

    setLoading(true);
    try {
      if (step === "forgot_password") {
        await sendForgotPasswordOtp(trimmed);
      } else {
        await sendOtp(trimmed);
      }
      setOtp("");
      start(OTP_RESEND_COOLDOWN_SEC);
      showToast("Verification code resent", "success");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to resend verification code."
      );
    } finally {
      setLoading(false);
    }
  };

  // Forgot password flow
  const handleStartForgotPassword = async () => {
    clearError();
    setStep("forgot_password");
    setForgotStep("email");
    setOtp("");
    setResetToken("");
    setNewPassword("");
    setConfirmPassword("");

    const trimmed = email.trim().toLowerCase();
    if (trimmed && isValidEmail(trimmed)) {
      setLoading(true);
      try {
        await sendForgotPasswordOtp(trimmed);
        setEmail(trimmed);
        setForgotStep("otp");
        start(OTP_RESEND_COOLDOWN_SEC);
        showToast("Password reset code sent to your email", "success");
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to send reset code."
        );
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSendForgotOtp = async () => {
    clearError();
    const trimmed = validateEmailField();
    if (!trimmed) return;

    setLoading(true);
    try {
      await sendForgotPasswordOtp(trimmed);
      setEmail(trimmed);
      setOtp("");
      setForgotStep("otp");
      start(OTP_RESEND_COOLDOWN_SEC);
      showToast("Password reset code sent", "success");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to send reset code."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyForgotOtp = async () => {
    clearError();
    if (otp.length !== OTP_LENGTH) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setLoading(true);
    try {
      const res = await verifyForgotPasswordOtp({
        email: email.trim().toLowerCase(),
        otp,
      });
      setResetToken(res.resetToken);
      setForgotStep("reset");
      showToast("Code verified. Please set your new password.", "success");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid verification code."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetPasswordSubmit = async () => {
    clearError();

    if (!newPassword || newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (newPassword.length > 128) {
      setError("Password must not exceed 128 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await resetPassword({
        resetToken,
        email: email.trim().toLowerCase(),
        newPassword,
        confirmPassword,
      });
      showToast("Password reset successfully. You can now sign in.", "success");
      setPassword(newPassword);
      setNewPassword("");
      setConfirmPassword("");
      setResetToken("");
      setOtp("");
      setForgotStep("email");
      setStep("password");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to reset password."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBackToEmail = () => {
    clearError();
    setOtp("");
    setPassword("");
    setResetToken("");
    setNewPassword("");
    setConfirmPassword("");
    setForgotStep("email");
    setStep("email");
  };

  return (
    <View style={styles.wrap}>
      <StepIndicator step={step} />

      {step !== "email" ? (
        <Pressable
          accessibilityRole="button"
          disabled={loading}
          hitSlop={8}
          onPress={handleBackToEmail}
          style={({ pressed }) => [
            styles.backLink,
            pressed && styles.pressed,
            loading && styles.disabled,
          ]}
        >
          <ArrowLeft size={15} color={colors.mutedForeground} />
          <Text style={styles.backLinkText}>
            {step === "forgot_password" ? "Back to sign in" : "Change email"}
          </Text>
        </Pressable>
      ) : null}

      {error ? (
        <View style={styles.errorBox} accessibilityRole="alert">
          <View style={styles.errorIcon}>
            <Text style={styles.errorIconText}>!</Text>
          </View>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {/* STEP 1: Email / Auto-detect */}
      {step === "email" ? (
        <View style={styles.form}>
          <Input
            label="Email address"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            textContentType="emailAddress"
            keyboardType="email-address"
            returnKeyType="next"
            autoFocus={autoFocus}
            placeholder="you@example.com"
            value={email}
            onChangeText={(value) => {
              clearError();
              setEmail(value);
            }}
            onSubmitEditing={handleContinueEmail}
            editable={!loading}
            leftSlot={<Mail size={18} color={colors.mutedForeground} />}
            hint="Sign in with password or receive a one-time code."
          />

          <Button
            title={loading ? "Checking account…" : "Continue"}
            variant="amber"
            size="lg"
            loading={loading}
            onPress={handleContinueEmail}
            rightIcon={
              !loading ? (
                <ArrowRight size={17} color={colors.foreground} strokeWidth={2.2} />
              ) : undefined
            }
          />

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or choose sign-in method</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.methodGrid}>
            <Button
              title="Password"
              variant="outline"
              size="sm"
              disabled={loading}
              onPress={handleSelectPasswordMode}
              leftIcon={<Lock size={14} color={colors.mutedForeground} />}
              style={styles.methodBtn}
            />
            <Button
              title="One-Time Code"
              variant="outline"
              size="sm"
              disabled={loading}
              onPress={handleSelectOtpMode}
              leftIcon={<KeyRound size={14} color={colors.mutedForeground} />}
              style={styles.methodBtn}
            />
          </View>
        </View>
      ) : null}

      {/* STEP 2: Password Login */}
      {step === "password" ? (
        <View style={styles.form}>
          <Input
            label="Email address"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            textContentType="emailAddress"
            keyboardType="email-address"
            returnKeyType="next"
            value={email}
            onChangeText={(val) => {
              clearError();
              setEmail(val);
            }}
            onSubmitEditing={() => passwordInputRef.current?.focus()}
            editable={!loading}
            leftSlot={<Mail size={18} color={colors.mutedForeground} />}
          />

          <View style={styles.passwordHeader}>
            <Text style={styles.fieldLabel}>Password</Text>
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              disabled={loading}
              onPress={handleStartForgotPassword}
            >
              <Text style={styles.forgotLink}>Forgot password?</Text>
            </Pressable>
          </View>

          <PasswordInput
            ref={passwordInputRef}
            placeholder="Enter your password"
            value={password}
            onChangeText={(val) => {
              clearError();
              setPassword(val);
            }}
            textContentType="password"
            autoComplete="password"
            returnKeyType="go"
            onSubmitEditing={handlePasswordLogin}
            autoFocus
            editable={!loading}
            leftSlot={<Lock size={17} color={colors.mutedForeground} />}
            containerStyle={styles.passwordInputWrap}
          />

          <Button
            title={loading ? "Signing in…" : "Sign in"}
            variant="amber"
            size="lg"
            loading={loading}
            onPress={handlePasswordLogin}
            rightIcon={
              !loading ? (
                <ArrowRight size={17} color={colors.foreground} strokeWidth={2.2} />
              ) : undefined
            }
          />

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <Button
            title="Sign in with one-time code instead"
            variant="outline"
            size="md"
            disabled={loading}
            onPress={handleSelectOtpMode}
          />
        </View>
      ) : null}

      {/* STEP 3: OTP Login */}
      {step === "otp" ? (
        <View style={styles.form}>
          <View style={styles.otpHeader}>
            <View style={styles.otpIconBadge}>
              <Mail size={22} color={colors.foreground} strokeWidth={1.85} />
            </View>
            <Text style={styles.otpTitle}>Enter verification code</Text>
            <Text style={styles.otpSub}>
              Sent to <Text style={styles.otpEmail}>{email}</Text>
            </Text>
          </View>

          <OtpInput
            value={otp}
            onChange={(value) => {
              clearError();
              setOtp(value);
            }}
            disabled={loading}
            autoFocus
            hasError={Boolean(error)}
          />

          <View style={styles.resendWrap}>
            {isActive ? (
              <Text style={styles.resendTimerText}>
                Resend code in{" "}
                <Text style={styles.resendCountdown}>
                  {formatCountdown(seconds)}
                </Text>
              </Text>
            ) : (
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                disabled={loading}
                onPress={handleResendOtp}
              >
                <Text style={styles.resendAction}>Resend verification code</Text>
              </Pressable>
            )}
          </View>

          <Button
            title={loading ? "Verifying…" : "Verify & continue"}
            variant="amber"
            size="lg"
            loading={loading}
            disabled={loading || otp.length !== OTP_LENGTH}
            onPress={handleVerifyOtp}
            rightIcon={
              !loading ? (
                <ArrowRight size={17} color={colors.foreground} strokeWidth={2.2} />
              ) : undefined
            }
          />

          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            disabled={loading}
            onPress={handleSelectPasswordMode}
            style={styles.switchModeBtn}
          >
            <Text style={styles.switchModeText}>Sign in with password instead</Text>
          </Pressable>
        </View>
      ) : null}

      {/* STEP 4: Forgot Password */}
      {step === "forgot_password" ? (
        <View style={styles.form}>
          {forgotStep === "email" ? (
            <>
              <Input
                label="Confirm your email"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                textContentType="emailAddress"
                keyboardType="email-address"
                returnKeyType="send"
                placeholder="you@example.com"
                value={email}
                onChangeText={(val) => {
                  clearError();
                  setEmail(val);
                }}
                onSubmitEditing={handleSendForgotOtp}
                editable={!loading}
                leftSlot={<Mail size={18} color={colors.mutedForeground} />}
              />
              <Button
                title={loading ? "Sending code…" : "Send Reset Code"}
                variant="amber"
                size="lg"
                loading={loading}
                onPress={handleSendForgotOtp}
              />
            </>
          ) : null}

          {forgotStep === "otp" ? (
            <>
              <View style={styles.otpHeader}>
                <Text style={styles.otpTitle}>Enter reset code</Text>
                <Text style={styles.otpSub}>
                  Sent to <Text style={styles.otpEmail}>{email}</Text>
                </Text>
              </View>

              <OtpInput
                value={otp}
                onChange={(value) => {
                  clearError();
                  setOtp(value);
                }}
                disabled={loading}
                autoFocus
                hasError={Boolean(error)}
              />

              <View style={styles.resendWrap}>
                {isActive ? (
                  <Text style={styles.resendTimerText}>
                    Resend code in{" "}
                    <Text style={styles.resendCountdown}>
                      {formatCountdown(seconds)}
                    </Text>
                  </Text>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    hitSlop={8}
                    disabled={loading}
                    onPress={handleResendOtp}
                  >
                    <Text style={styles.resendAction}>Resend code</Text>
                  </Pressable>
                )}
              </View>

              <Button
                title={loading ? "Verifying…" : "Confirm code"}
                variant="amber"
                size="lg"
                loading={loading}
                disabled={loading || otp.length !== OTP_LENGTH}
                onPress={handleVerifyForgotOtp}
              />
            </>
          ) : null}

          {forgotStep === "reset" ? (
            <>
              <PasswordInput
                label="New password"
                placeholder="At least 6 characters"
                value={newPassword}
                onChangeText={(val) => {
                  clearError();
                  setNewPassword(val);
                }}
                textContentType="newPassword"
                autoComplete="new-password"
                returnKeyType="next"
                onSubmitEditing={() => confirmPasswordRef.current?.focus()}
                autoFocus
                editable={!loading}
                leftSlot={<Lock size={17} color={colors.mutedForeground} />}
              />

              <PasswordInput
                ref={confirmPasswordRef}
                label="Confirm new password"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChangeText={(val) => {
                  clearError();
                  setConfirmPassword(val);
                }}
                textContentType="newPassword"
                autoComplete="new-password"
                returnKeyType="done"
                onSubmitEditing={handleResetPasswordSubmit}
                editable={!loading}
                leftSlot={<Lock size={17} color={colors.mutedForeground} />}
              />

              <Button
                title={loading ? "Updating password…" : "Save New Password"}
                variant="amber"
                size="lg"
                loading={loading}
                onPress={handleResetPasswordSubmit}
              />
            </>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.md,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  stepItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
  },
  stepBadge: {
    width: 26,
    height: 26,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBadgeCurrent: {
    backgroundColor: colors.foreground,
    borderWidth: 3,
    borderColor: colors.amberRing,
  },
  stepBadgeComplete: {
    backgroundColor: colors.brandAmber,
  },
  stepBadgeIdle: {
    backgroundColor: colors.surface,
  },
  stepNumCurrent: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11,
    color: colors.white,
  },
  stepNumIdle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11,
    color: colors.mutedForeground,
  },
  stepLabel: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11,
    letterSpacing: 0.7,
    color: colors.mutedForeground,
  },
  stepLabelActive: {
    color: colors.foreground,
  },
  stepLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  stepLineComplete: {
    backgroundColor: colors.brandAmber,
  },
  backLink: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    marginBottom: spacing.xs,
  },
  backLinkText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.size.sm,
    color: colors.mutedForeground,
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.5,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm + 2,
    backgroundColor: colors.destructiveLight,
    borderColor: colors.destructiveBorder,
    borderWidth: 1,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md,
  },
  errorIcon: {
    width: 20,
    height: 20,
    borderRadius: radius.full,
    backgroundColor: colors.destructiveMuted,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  errorIconText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11,
    color: colors.destructive,
  },
  errorText: {
    flex: 1,
    color: colors.destructive,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.size.sm,
    lineHeight: 19,
  },
  form: {
    gap: spacing.md,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginVertical: spacing.xs,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.mutedForeground,
  },
  methodGrid: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  methodBtn: {
    flex: 1,
  },
  passwordHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: -spacing.sm,
  },
  fieldLabel: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.xs,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    color: colors.foreground,
  },
  forgotLink: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.xs,
    color: colors.mutedForeground,
  },
  passwordInputWrap: {
    marginTop: 0,
  },
  otpHeader: {
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  otpIconBadge: {
    width: 48,
    height: 48,
    borderRadius: radius.xl,
    backgroundColor: colors.amberMuted,
    borderWidth: 1,
    borderColor: colors.amberBorder,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  otpTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.md,
    color: colors.foreground,
  },
  otpSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.mutedForeground,
    textAlign: "center",
  },
  otpEmail: {
    fontFamily: typography.fontFamily.semibold,
    color: colors.foreground,
  },
  resendWrap: {
    alignItems: "center",
    paddingVertical: spacing.xs,
  },
  resendTimerText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.mutedForeground,
  },
  resendCountdown: {
    fontFamily: typography.fontFamily.semibold,
    color: colors.foreground,
    fontVariant: ["tabular-nums"],
  },
  resendAction: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.sm,
    color: colors.foreground,
    textDecorationLine: "underline",
  },
  switchModeBtn: {
    alignSelf: "center",
    paddingVertical: spacing.xs,
  },
  switchModeText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.xs,
    color: colors.mutedForeground,
  },
});
