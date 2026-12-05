import { useEffect } from "react";
import { BackHandler, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import {
  CheckCircle2,
  Lock,
  Package,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { colors, radius, spacing, typography } from "@/theme";

export default function CheckoutSuccessRoute() {
  const { orderNumber, orderId, paymentMethod } = useLocalSearchParams<{
    orderNumber?: string;
    orderId?: string;
    paymentMethod?: string;
  }>();

  const isOnline = paymentMethod === "online";

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      router.replace("/(tabs)");
      return true;
    });
    return () => sub.remove();
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <CheckCircle2 size={34} color={colors.success} strokeWidth={2} />
          </View>

          <Text style={styles.title}>Order placed successfully!</Text>
          <Text style={styles.body}>
            {isOnline
              ? "Thank you for your purchase. Your payment was confirmed and your order is being processed."
              : "Thank you for your purchase. Your Cash on Delivery order has been confirmed."}
          </Text>

          {orderNumber || orderId ? (
            <View style={styles.orderIdCard}>
              <Text style={styles.orderIdLabel}>Order ID</Text>
              <Text style={styles.orderIdValue}>
                {orderNumber || orderId}
              </Text>
            </View>
          ) : null}

          <View style={styles.noteBox}>
            <Package size={16} color={colors.brandAmber} style={{ marginTop: 2 }} />
            <Text style={styles.noteText}>
              {isOnline
                ? "You will receive updates as your order progresses."
                : "Pay with cash when your order is delivered. Keep your phone handy for delivery updates."}
            </Text>
          </View>

          <View style={styles.actions}>
            <Button
              title="View my orders"
              onPress={() => router.replace("/account/orders")}
            />
            <Button
              title="Continue shopping"
              variant="secondary"
              onPress={() => router.replace("/(tabs)")}
            />
          </View>

          <View style={styles.secureFoot}>
            <ShieldCheck size={14} color={colors.success} />
            <Text style={styles.secureFootText}>Secure Nilescart checkout</Text>
          </View>
        </View>

        <View style={styles.trustGrid}>
          <View style={styles.trustTile}>
            <Truck size={17} color={colors.foreground} />
            <Text style={styles.trustLabel}>Fast Dispatch</Text>
            <Text style={styles.trustSub}>Within 24 hrs</Text>
          </View>
          <View style={styles.trustTile}>
            <RotateCcw size={17} color={colors.foreground} />
            <Text style={styles.trustLabel}>7-Day Return</Text>
            <Text style={styles.trustSub}>Easy exchanges</Text>
          </View>
          <View style={styles.trustTile}>
            <ShieldCheck size={17} color={colors.foreground} />
            <Text style={styles.trustLabel}>100% Genuine</Text>
            <Text style={styles.trustSub}>Verified quality</Text>
          </View>
          <View style={styles.trustTile}>
            <Lock size={17} color={colors.foreground} />
            <Text style={styles.trustLabel}>Safe Pay</Text>
            <Text style={styles.trustSub}>Protected orders</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scrollContent: {
    flexGrow: 1,
    padding: spacing.lg,
    justifyContent: "center",
    gap: spacing.lg,
  },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing["2xl"],
    alignItems: "center",
    gap: spacing.md,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.successLight,
    borderWidth: 1,
    borderColor: colors.successBorder,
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
    lineHeight: 20,
    textAlign: "center",
  },
  orderIdCard: {
    width: "100%",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    alignItems: "center",
    gap: 2,
  },
  orderIdLabel: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 1.5,
    color: colors.textSecondary,
  },
  orderIdValue: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.md,
    color: colors.foreground,
  },
  noteBox: {
    width: "100%",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  noteText: {
    flex: 1,
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  actions: {
    width: "100%",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  secureFoot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: spacing.xs,
  },
  secureFootText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    color: colors.textSecondary,
  },
  trustGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  trustTile: {
    width: "48.8%",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 2,
  },
  trustLabel: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12.5,
    color: colors.foreground,
    marginTop: 2,
  },
  trustSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11,
    color: colors.textSecondary,
  },
});
