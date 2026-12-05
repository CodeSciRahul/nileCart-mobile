import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, BackHandler, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle } from "lucide-react-native";
import { queryKeys } from "@/constants/queryKeys";
import { verifyPayment } from "@/services/checkoutService";
import {
  clearPendingPaymentTransaction,
  isTerminalPaymentResponse,
} from "@/features/checkout/paymentFlow";
import { Button } from "@/components/ui/Button";
import { colors, radius, spacing, typography } from "@/theme";

type UiState =
  | { status: "loading"; message: string }
  | { status: "error" | "cancelled"; message: string }
  | { status: "success"; message?: string; orderId?: string; orderNumber?: string };

const MISSING_REF =
  "Missing payment reference. Please contact support if you were charged.";

export default function PaymentCallbackScreen() {
  const params = useLocalSearchParams<{
    tx_ref?: string;
    txRef?: string;
    transaction_id?: string;
    transactionId?: string;
    status?: string;
  }>();
  const queryClient = useQueryClient();
  const attempted = useRef(false);

  const txRef = params.tx_ref || params.txRef || "";
  const transactionId = params.transaction_id || params.transactionId;
  const redirectStatus = params.status;

  const [state, setState] = useState<UiState>(() =>
    txRef
      ? {
          status: "loading",
          message:
            "Please wait while we confirm your payment securely with Flutterwave.",
        }
      : { status: "error", message: MISSING_REF }
  );

  useEffect(() => {
    if (attempted.current || !txRef) return;
    attempted.current = true;

    const run = async () => {
      try {
        if (redirectStatus === "cancelled" || redirectStatus === "canceled") {
          const data = await verifyPayment({
            txRef,
            transactionId,
            status: "cancelled",
          });
          await clearPendingPaymentTransaction();
          await queryClient.invalidateQueries({ queryKey: queryKeys.cart });
          setState({
            status: "cancelled",
            message: data.cancelled
              ? "Payment was cancelled. Your order was not confirmed and stock has been restored."
              : "Payment was cancelled.",
          });
          return;
        }

        const data = await verifyPayment({ txRef, transactionId });
        if (isTerminalPaymentResponse(data)) {
          await clearPendingPaymentTransaction();
        }
        await queryClient.invalidateQueries({ queryKey: queryKeys.cart });
        await queryClient.invalidateQueries({ queryKey: queryKeys.orders({}) });

        if (data.failed) {
          setState({
            status: "error",
            message:
              "Payment failed. Your order was cancelled and stock restored.",
          });
          return;
        }

        if (data.paid || data.alreadyPaid) {
          router.replace({
            pathname: "/checkout/success",
            params: {
              orderId: data.order?._id || "",
              orderNumber: data.order?.orderNumber || "",
              paymentMethod: "online",
            },
          });
          return;
        }

        setState({
          status: "error",
          message: "Payment could not be confirmed yet. Check your Orders.",
        });
      } catch (error) {
        setState({
          status: "error",
          message:
            error instanceof Error
              ? error.message
              : "Payment verification failed.",
        });
      }
    };

    void run();
  }, [txRef, transactionId, redirectStatus, queryClient]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (state.status === "loading") {
        return true;
      }
      router.replace("/(tabs)/cart");
      return true;
    });
    return () => sub.remove();
  }, [state.status]);

  const isLoading = state.status === "loading";
  const isCancelled = state.status === "cancelled";

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <View style={styles.screen}>
        <View style={styles.card}>
          <View style={styles.iconCenter}>
            {isLoading ? (
              <ActivityIndicator color={colors.brandAmber} size="large" />
            ) : (
              <AlertCircle
                size={46}
                color={isCancelled ? colors.warning : colors.error}
              />
            )}
          </View>

          <Text style={styles.title}>
            {isLoading
              ? "Verifying your payment"
              : isCancelled
                ? "Payment cancelled"
                : "Payment verification issue"}
          </Text>

          <Text style={styles.body}>{state.message || ""}</Text>

          {!isLoading && txRef ? (
            <View style={styles.refBox}>
              <Text style={styles.refText}>Reference: {txRef}</Text>
            </View>
          ) : null}

          {!isLoading ? (
            <View style={styles.actions}>
              <Button
                title={isCancelled ? "Try again" : "Back to checkout"}
                onPress={() => router.replace("/checkout")}
              />
              <Button
                title="View orders"
                variant="secondary"
                onPress={() => router.replace("/account/orders")}
              />
              <Button
                title="Back to bag"
                variant="outline"
                onPress={() => router.replace("/(tabs)/cart")}
              />
            </View>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.lg,
    justifyContent: "center",
  },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing["2xl"],
    gap: spacing.md,
  },
  iconCenter: {
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.xl,
    color: colors.foreground,
    textAlign: "center",
  },
  body: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  refBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  refText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 11.5,
    color: colors.textSecondary,
    textAlign: "center",
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
});
