import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Edit3,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Truck,
} from "lucide-react-native";
import { queryKeys } from "@/constants/queryKeys";
import {
  getAddresses,
  getPaymentConfig,
  placeOrder,
} from "@/services/checkoutService";
import {
  clearPendingPaymentTransaction,
  getPendingPaymentTransaction,
  startOnlinePayment,
  type PendingPaymentTransaction,
} from "@/features/checkout/paymentFlow";
import { CouponInput } from "@/features/checkout/CouponInput";
import { PriceSummary } from "@/components/checkout/PriceSummary";
import { useCartQuery } from "@/hooks/useCart";
import { useAuthStore } from "@/store/authStore";
import { useUiStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/EmptyState";
import { AddressBottomSheet } from "@/components/address/AddressBottomSheet";
import { formatMoney } from "@/utils/format";
import { buildAuthHref } from "@/utils/navigation";
import { colors, radius, shadows, spacing, typography } from "@/theme";
import type { Address, CartItem } from "@/types/models";

type PaymentMethod = "cod" | "online";

export function CheckoutScreen() {
  const insets = useSafeAreaInsets();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authLoading = useAuthStore((s) => s.loading);
  const bootstrapped = useAuthStore((s) => s.bootstrapped);
  const showToast = useUiStore((s) => s.showToast);
  const queryClient = useQueryClient();
  const cartQuery = useCartQuery();

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [pendingTx, setPendingTx] = useState<PendingPaymentTransaction | null>(null);
  const submittingRef = useRef(false);

  const addressesQuery = useQuery({
    queryKey: queryKeys.addresses,
    queryFn: getAddresses,
    enabled: isAuthenticated,
  });

  const paymentConfigQuery = useQuery({
    queryKey: queryKeys.payment.config,
    queryFn: getPaymentConfig,
    staleTime: 5 * 60 * 1000,
  });

  const refreshPendingTx = useCallback(async () => {
    const tx = await getPendingPaymentTransaction();
    setPendingTx(tx);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setPendingTx(null);
      return;
    }
    void refreshPendingTx();
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        void refreshPendingTx();
      }
    });
    return () => sub.remove();
  }, [isAuthenticated, refreshPendingTx]);

  const placeOrderMutation = useMutation({
    mutationFn: placeOrder,
    onSuccess: async (data) => {
      await clearPendingPaymentTransaction();
      setPendingTx(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      await queryClient.invalidateQueries({ queryKey: queryKeys.orders({}) });
      const order = data.order;
      showToast(
        order?.orderNumber
          ? `Order ${order.orderNumber} placed`
          : "Order placed successfully",
        "success"
      );
      router.replace({
        pathname: "/checkout/success",
        params: {
          orderId: order?._id || "",
          orderNumber: order?.orderNumber || "",
          paymentMethod: "cod",
        },
      });
    },
    onError: (error: unknown) => {
      showToast(
        error instanceof Error
          ? error.message
          : "Could not place your order. Please try again.",
        "error"
      );
    },
  });

  const onlineMutation = useMutation({
    mutationFn: (addressId: string) => startOnlinePayment(addressId),
    onSuccess: async ({ verify, dismissedWithoutCallback }) => {
      await refreshPendingTx();
      await queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      await queryClient.invalidateQueries({ queryKey: queryKeys.orders({}) });

      if (!verify) {
        showToast(
          dismissedWithoutCallback
            ? "Payment window closed. Tap Verify Payment if you completed payment."
            : "Payment was not confirmed.",
          "error"
        );
        return;
      }

      if (verify.cancelled || verify.failed) {
        showToast(
          verify.cancelled
            ? "Payment cancelled. Your order was not confirmed."
            : "Payment failed. Stock has been restored.",
          "error"
        );
        return;
      }

      if (verify.paid || verify.alreadyPaid) {
        const order = verify.order;
        router.replace({
          pathname: "/checkout/success",
          params: {
            orderId: order?._id || "",
            orderNumber: order?.orderNumber || "",
            paymentMethod: "online",
          },
        });
        return;
      }

      showToast("Payment could not be confirmed yet. Check Orders.", "error");
    },
    onError: (error: unknown) => {
      void refreshPendingTx();
      showToast(
        error instanceof Error
          ? error.message
          : "Could not start payment. Please try again.",
        "error"
      );
    },
  });

  const addresses = (addressesQuery.data?.addresses || []) as Address[];
  const defaultAddressId = useMemo(() => {
    const preferred = addresses.find((a) => a.isDefault)?._id;
    return preferred || addresses[0]?._id || null;
  }, [addresses]);

  const activeAddressId =
    selectedAddressId && addresses.some((a) => a._id === selectedAddressId)
      ? selectedAddressId
      : defaultAddressId;

  const currency = paymentConfigQuery.data?.currency || "UGX";
  const onlineEnabled = paymentConfigQuery.data?.onlinePaymentsEnabled ?? false;
  const items = (cartQuery.data?.cart?.items ||
    cartQuery.data?.items ||
    []) as CartItem[];
  const orderTotal = cartQuery.data?.total ?? cartQuery.data?.subtotal ?? 0;
  const formattedTotal = formatMoney(orderTotal, currency);

  const hasStockIssue = items.some((item) => {
    const variant =
      item.variant ||
      item.product?.variants?.find((v) => v?.sku === item.variantSku);
    if (!variant) return false;
    const stock = Number(variant.stock) || 0;
    return stock <= 0 || item.quantity > stock;
  });

  const busy = placeOrderMutation.isPending || onlineMutation.isPending;

  const validateCheckout = () => {
    if (!items.length) {
      showToast("Your bag is empty. Add items before placing an order.", "error");
      return false;
    }
    if (hasStockIssue) {
      showToast("Adjust out-of-stock bag items before placing order.", "error");
      return false;
    }
    if (!activeAddressId) {
      showToast("Please select a delivery address.", "error");
      return false;
    }
    return true;
  };

  const handlePlaceOrder = async () => {
    if (busy || submittingRef.current) return;
    if (!validateCheckout() || !activeAddressId) return;

    submittingRef.current = true;
    try {
      if (paymentMethod === "cod") {
        await placeOrderMutation.mutateAsync({
          addressId: activeAddressId,
          paymentMethod: "cod",
        });
        return;
      }

      if (!onlineEnabled) {
        showToast("Online payments are not available right now.", "error");
        return;
      }

      await onlineMutation.mutateAsync(activeAddressId);
    } finally {
      submittingRef.current = false;
    }
  };

  if (!bootstrapped || authLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.brandAmber} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <EmptyState
        title="Sign in to checkout"
        description="Sign in to select your delivery address and place an order."
        actionLabel="Sign in"
        onAction={() => router.push(buildAuthHref("/checkout"))}
      />
    );
  }

  if (cartQuery.isLoading || addressesQuery.isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.brandAmber} />
        <Text style={styles.loadingText}>Preparing checkout...</Text>
      </View>
    );
  }

  if (cartQuery.isError) {
    return (
      <ErrorState
        description="Could not load checkout."
        onRetry={() => cartQuery.refetch()}
      />
    );
  }

  if (!items.length) {
    return (
      <EmptyState
        dashed
        title="Your bag is empty"
        description="Add items to your bag before proceeding to checkout."
        actionLabel="Continue shopping"
        onAction={() => router.push("/(tabs)")}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={cartQuery.isRefetching || addressesQuery.isRefetching}
            onRefresh={() => {
              void cartQuery.refetch();
              void addressesQuery.refetch();
              void refreshPendingTx();
            }}
            tintColor={colors.brandAmber}
          />
        }
      >
        {/* Pending Online Payment Recovery Banner (Prevents Duplicate Orders) */}
        {pendingTx ? (
          <View style={styles.recoveryCard}>
            <View style={styles.recoveryHeader}>
              <RefreshCw size={16} color={colors.warning} />
              <Text style={styles.recoveryTitle}>
                Pending Payment Verification
              </Text>
            </View>
            <Text style={styles.recoveryBody}>
              You recently started online payment{" "}
              {pendingTx.orderNumber ? `for ${pendingTx.orderNumber} ` : ""}
              (Ref: {pendingTx.txRef}). Verify its status before placing another order.
            </Text>
            <View style={styles.recoveryActions}>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/checkout/payment/callback",
                    params: { tx_ref: pendingTx.txRef },
                  })
                }
                style={styles.recoveryPrimaryBtn}
              >
                <Text style={styles.recoveryPrimaryText}>Verify Payment</Text>
              </Pressable>
              <Pressable
                onPress={async () => {
                  await clearPendingPaymentTransaction();
                  setPendingTx(null);
                }}
                style={styles.recoveryDismissBtn}
              >
                <Text style={styles.recoveryDismissText}>Dismiss</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {hasStockIssue ? (
          <View style={styles.stockWarningBox}>
            <AlertCircle size={16} color={colors.error} />
            <Text style={styles.stockWarningText}>
              Some items in your bag are out of stock or exceed available quantity. Edit your bag to continue.
            </Text>
          </View>
        ) : null}

        {/* Step 1: Delivery Address */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleBlock}>
              <Text style={styles.stepLabel}>Step 1</Text>
              <View style={styles.sectionHeadingRow}>
                <MapPin size={17} color={colors.brandAmber} />
                <Text style={styles.sectionHeading}>Delivery Address</Text>
              </View>
            </View>

            <Pressable
              onPress={() => {
                setEditingAddress(null);
                setIsAddressModalOpen(true);
              }}
              hitSlop={8}
              style={styles.headerActionBtn}
            >
              <Plus size={15} color={colors.foreground} />
              <Text style={styles.headerActionText}>Add New</Text>
            </Pressable>
          </View>

          <View style={styles.sectionBody}>
            {addresses.map((address) => {
              const selected = activeAddressId === address._id;
              return (
                <Pressable
                  key={address._id}
                  onPress={() => setSelectedAddressId(address._id)}
                  style={[
                    styles.addressCard,
                    selected && styles.addressCardActive,
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                >
                  <View style={styles.addressTopRow}>
                    <View style={styles.radioOuter}>
                      {selected ? <View style={styles.radioInner} /> : null}
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.addressHeaderRow}>
                        <Text style={styles.addressName}>{address.fullName}</Text>
                        {address.addressType ? (
                          <View style={styles.typeBadge}>
                            <Text style={styles.typeBadgeText}>
                              {address.addressType}
                            </Text>
                          </View>
                        ) : null}
                        {address.isDefault ? (
                          <View style={styles.defaultBadgeWrap}>
                            <CheckCircle2 size={12} color={colors.success} />
                            <Text style={styles.defaultBadge}>Default</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.addressBody}>
                        {address.addressLine}
                        {address.locality ? `, ${address.locality}` : ""},{" "}
                        {address.city}, {address.state}
                      </Text>
                      <Text style={styles.addressBody}>
                        {address.country || "Uganda"} - {address.pincode}
                      </Text>
                      <Text style={styles.addressPhone}>
                        Mobile: {address.mobileNumber}
                      </Text>
                    </View>

                    <Pressable
                      onPress={() => {
                        setEditingAddress(address);
                        setIsAddressModalOpen(true);
                      }}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={`Edit address for ${address.fullName}`}
                      style={styles.editAddressBtn}
                    >
                      <Edit3 size={14} color={colors.textSecondary} />
                    </Pressable>
                  </View>
                </Pressable>
              );
            })}

            {addresses.length === 0 ? (
              <View style={styles.noAddressBox}>
                <MapPin size={28} color={colors.brandAmber} />
                <Text style={styles.noAddressTitle}>No address found</Text>
                <Text style={styles.noAddressText}>
                  Add a delivery address to continue with your order.
                </Text>
                <Button
                  title="+ Add Address"
                  size="sm"
                  onPress={() => {
                    setEditingAddress(null);
                    setIsAddressModalOpen(true);
                  }}
                />
              </View>
            ) : null}
          </View>
        </View>

        {/* Step 2: Payment Method */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleBlock}>
              <Text style={styles.stepLabel}>Step 2</Text>
              <View style={styles.sectionHeadingRow}>
                <CreditCard size={17} color={colors.brandAmber} />
                <Text style={styles.sectionHeading}>Payment Method</Text>
              </View>
            </View>
          </View>

          <View style={styles.sectionBody}>
            <Pressable
              onPress={() => setPaymentMethod("cod")}
              style={[
                styles.payMethod,
                paymentMethod === "cod" && styles.payMethodActive,
              ]}
              accessibilityRole="radio"
              accessibilityState={{ selected: paymentMethod === "cod" }}
            >
              <View style={styles.payIconBox}>
                <Truck size={18} color={colors.foreground} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.payTitle}>Cash On Delivery</Text>
                <Text style={styles.payDesc}>
                  Pay cash when your order is delivered
                </Text>
              </View>
            </Pressable>

            <Pressable
              disabled={!onlineEnabled}
              onPress={() => onlineEnabled && setPaymentMethod("online")}
              style={[
                styles.payMethod,
                paymentMethod === "online" && styles.payMethodActive,
                !onlineEnabled && styles.payMethodDisabled,
              ]}
              accessibilityRole="radio"
              accessibilityState={{ selected: paymentMethod === "online" }}
            >
              <View style={styles.payIconBox}>
                <CreditCard size={18} color={colors.foreground} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.payTitle}>Pay Online</Text>
                <Text style={styles.payDesc}>
                  Card, mobile money, bank transfer
                </Text>
                {!onlineEnabled ? (
                  <Text style={styles.unavailableText}>
                    Currently unavailable
                  </Text>
                ) : null}
              </View>
            </Pressable>

            {paymentMethod === "online" && onlineEnabled ? (
              <View style={styles.flutterwaveNote}>
                <View style={styles.flwHeader}>
                  <Smartphone size={16} color={colors.brandAmber} />
                  <Text style={styles.flwTitle}>
                    Secure Flutterwave checkout
                  </Text>
                </View>
                <Text style={styles.flwItem}>
                  • Payment is verified on our server before confirmation
                </Text>
                <Text style={styles.flwItem}>
                  • Your order is created securely before redirect
                </Text>
                <Text style={styles.flwItem}>
                  • Stock is released if payment fails or is cancelled
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Step 3: Mini Bag Preview */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleBlock}>
              <Text style={styles.stepLabel}>Step 3</Text>
              <Text style={styles.sectionHeading}>
                Order Items ({items.length})
              </Text>
            </View>
            <Pressable
              onPress={() => router.push("/(tabs)/cart")}
              hitSlop={8}
            >
              <Text style={styles.editBagLink}>Edit bag</Text>
            </Pressable>
          </View>

          <View style={styles.miniItemsBody}>
            {items.slice(0, 4).map((item, idx) => {
              const variant =
                item.variant ||
                item.product?.variants?.find((v) => v?.sku === item.variantSku);
              return (
                <View
                  key={item._id}
                  style={[
                    styles.miniItemRow,
                    idx === Math.min(items.length, 4) - 1 && {
                      borderBottomWidth: 0,
                    },
                  ]}
                >
                  <Text style={styles.miniItemTitle} numberOfLines={1}>
                    {item.product?.title || "Product"}
                    {variant?.size ? ` · ${variant.size}` : ""}
                  </Text>
                  <Text style={styles.miniItemQty}>×{item.quantity}</Text>
                </View>
              );
            })}
            {items.length > 4 ? (
              <Text style={styles.moreItemsText}>
                +{items.length - 4} more items
              </Text>
            ) : null}
          </View>
        </View>

        {/* Coupon + Authoritative Server Price Summary */}
        <View style={styles.summaryCard}>
          <CouponInput
            appliedCoupon={
              cartQuery.data?.coupon?.code
                ? {
                    code: cartQuery.data.coupon.code,
                    description: cartQuery.data.coupon.description,
                  }
                : null
            }
            subtotal={cartQuery.data?.subtotal ?? 0}
            currency={currency}
            disabled={busy}
          />
          <View style={styles.cardDivider} />
          <PriceSummary
            cart={cartQuery.data}
            items={items}
            currency={currency}
          />
        </View>

        <View style={styles.trustRow}>
          <ShieldCheck size={14} color={colors.success} />
          <Text style={styles.trustText}>
            Verified server pricing · Safe & encrypted checkout
          </Text>
        </View>
      </ScrollView>

      {/* Docked Safe-Area Bottom Checkout Action */}
      <View
        style={[
          styles.dockedBar,
          { paddingBottom: Math.max(insets.bottom, spacing.md) },
        ]}
      >
        <View style={styles.dockedPriceCol}>
          <Text style={styles.dockedLabel}>Payable</Text>
          <Text style={styles.dockedTotal}>{formattedTotal}</Text>
        </View>
        <View style={styles.dockedCtaCol}>
          <Button
            title={
              paymentMethod === "online"
                ? `Pay ${formattedTotal}`
                : `Confirm Order`
            }
            loading={busy}
            disabled={busy || hasStockIssue || !activeAddressId}
            onPress={handlePlaceOrder}
          />
        </View>
      </View>

      <AddressBottomSheet
        visible={isAddressModalOpen}
        initialAddress={editingAddress}
        onClose={() => {
          setIsAddressModalOpen(false);
          setEditingAddress(null);
        }}
        onSuccess={(address) => {
          if (address?._id) {
            setSelectedAddressId(address._id);
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing["2xl"],
  },
  center: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  loadingText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  recoveryCard: {
    backgroundColor: colors.warningLight,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  recoveryHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  recoveryTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.sm,
    color: colors.warning,
  },
  recoveryBody: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    lineHeight: 17,
    color: colors.foreground,
  },
  recoveryActions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: 2,
  },
  recoveryPrimaryBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    borderRadius: radius.sm,
  },
  recoveryPrimaryText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12,
    color: colors.primaryForeground,
  },
  recoveryDismissBtn: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    borderRadius: radius.sm,
  },
  recoveryDismissText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.textSecondary,
  },
  stockWarningBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.destructiveLight,
    borderWidth: 1,
    borderColor: colors.destructiveBorder,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  stockWarningText: {
    flex: 1,
    fontFamily: typography.fontFamily.medium,
    fontSize: 12,
    color: colors.error,
    lineHeight: 17,
  },
  sectionCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  sectionTitleBlock: {
    gap: 2,
  },
  stepLabel: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 1.5,
    color: colors.textSecondary,
  },
  sectionHeadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sectionHeading: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.md,
    color: colors.foreground,
  },
  headerActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  headerActionText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11,
    textTransform: "uppercase",
    color: colors.foreground,
  },
  sectionBody: {
    padding: spacing.md,
    gap: spacing.sm + 2,
  },
  addressCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    backgroundColor: colors.background,
  },
  addressCardActive: {
    borderColor: colors.brandAmber,
    backgroundColor: colors.warningLight,
  },
  addressTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm + 2,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.foreground,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.brandAmber,
  },
  addressHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    flexWrap: "wrap",
    marginBottom: 4,
  },
  addressName: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.sm,
    color: colors.foreground,
  },
  typeBadge: {
    borderWidth: 1,
    borderColor: colors.amberBorder,
    backgroundColor: colors.card,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.xs,
  },
  typeBadgeText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    textTransform: "uppercase",
    color: colors.textSecondary,
  },
  defaultBadgeWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  defaultBadge: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10.5,
    color: colors.success,
  },
  addressBody: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12.5,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  addressPhone: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 12.5,
    color: colors.foreground,
    marginTop: 4,
  },
  editAddressBtn: {
    padding: 4,
  },
  noAddressBox: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.amberBorder,
    borderRadius: radius.md,
    padding: spacing.lg,
    alignItems: "center",
    gap: spacing.sm,
  },
  noAddressTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.md,
    color: colors.foreground,
  },
  noAddressText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    textAlign: "center",
  },
  payMethod: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    backgroundColor: colors.background,
  },
  payMethodActive: {
    borderColor: colors.brandAmber,
    backgroundColor: colors.warningLight,
  },
  payMethodDisabled: {
    opacity: 0.5,
  },
  payIconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  payTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.sm,
    color: colors.foreground,
  },
  payDesc: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  unavailableText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 10.5,
    color: colors.urgency,
    marginTop: 2,
  },
  flutterwaveNote: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
  flwHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  flwTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12.5,
    color: colors.foreground,
  },
  flwItem: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11.5,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  editBagLink: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11.5,
    textTransform: "uppercase",
    color: colors.foreground,
    textDecorationLine: "underline",
  },
  miniItemsBody: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
  },
  miniItemRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  miniItemTitle: {
    flex: 1,
    fontFamily: typography.fontFamily.medium,
    fontSize: 13,
    color: colors.foreground,
  },
  miniItemQty: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  moreItemsText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11.5,
    color: colors.textSecondary,
    paddingVertical: spacing.xs,
  },
  summaryCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  cardDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  trustRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  trustText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  dockedBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    ...shadows.lg,
  },
  dockedPriceCol: {
    flex: 0.9,
  },
  dockedLabel: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 11,
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  dockedTotal: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 17,
    color: colors.foreground,
    marginTop: 1,
  },
  dockedCtaCol: {
    flex: 1.4,
  },
});
