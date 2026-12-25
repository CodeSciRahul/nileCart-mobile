import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import {
  CheckCircle2,
  ChevronLeft,
  Clock,
  CreditCard,
  ExternalLink,
  MapPin,
  Package,
  Phone,
  RotateCcw,
  ShieldCheck,
  Star,
  Truck,
  XCircle,
} from "lucide-react-native";
import { queryKeys } from "@/constants/queryKeys";
import {
  cancelOrder,
  getOrderById,
  getOrderTracking,
  requestOrderReturn,
  rescheduleShipment,
} from "@/services/checkoutService";
import { TrackingWebViewModal } from "@/components/orders/TrackingWebViewModal";
import { retryOnlinePayment } from "@/features/checkout/paymentFlow";
import { useAuthStore } from "@/store/authStore";
import { useUiStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/EmptyState";
import {
  CURRENCY_CONFIG,
  formatMoney,
  getImageUrl,
  getOrderItemImage,
} from "@/utils/format";
import { buildAuthHref } from "@/utils/navigation";
import { colors, radius, shadows, spacing, textStyles, typography } from "@/theme";
import { OrderItemReviewButton, getOrderItemProductId } from "@/components/reviews/OrderItemReviewButton";
import { WriteReviewModal } from "@/components/reviews/WriteReviewModal";
import type { Review } from "@/services/reviewService";
import type { Order, OrderItem } from "@/types/models";

// ─── Helpers ────────────────────────────────────────────────────────────────────
const PRE_PICKUP_STATUSES = new Set([
  "pending",
  "confirmed",
  "packed",
  "awaiting_assignment",
  "rider_assigned",
  "rider_accepted",
  "heading_to_pickup",
  "arrived_at_pickup",
  "pickup_failed",
]);

function canCancel(order: Order) {
  const status = order.orderStatus || order.status;
  if (!status || ["cancelled", "returned", "delivered"].includes(status)) return false;
  if (order.shipments?.length) {
    return order.shipments
      .filter((s) => s.type !== "return" && s.status !== "cancelled")
      .every((s) => PRE_PICKUP_STATUSES.has(s.status));
  }
  if (!["placed", "confirmed"].includes(status)) return false;
  if (order.paymentMethod === "card" && order.paymentStatus === "paid") return false;
  return true;
}

const STATUS_LABELS: Record<string, string> = {
  placed: "Order Placed",
  confirmed: "Confirmed",
  packed: "Packed",
  partially_shipped: "Partially Shipped",
  shipped: "Shipped",
  out_for_delivery: "Out for Delivery",
  partially_delivered: "Partially Delivered",
  delivered: "Delivered",
  delivery_failed: "Delivery Attempt Failed",
  cancelled: "Cancelled",
  returned: "Returned",
};

const SHIPMENT_LABELS: Record<string, string> = {
  pending: "Awaiting Seller",
  confirmed: "Confirmed",
  packed: "Packed & Ready",
  awaiting_assignment: "Finding Rider",
  rider_assigned: "Rider Assigned",
  rider_accepted: "Rider Accepted",
  heading_to_pickup: "Rider Heading to Store",
  arrived_at_pickup: "Rider at Store",
  picked_up: "Picked Up",
  out_for_delivery: "Out for Delivery",
  arrived_at_customer: "Rider Arrived",
  delivered: "Delivered",
  pickup_failed: "Pickup Delayed",
  delivery_failed: "Delivery Failed",
  rto_initiated: "Returning to Seller",
  returned: "Returned",
  cancelled: "Cancelled",
};

type StatusStyle = { bg: string; text: string; border: string; icon: typeof Package };

function getStatusMeta(status: string): StatusStyle {
  const s = status?.toLowerCase();
  if (s === "delivered")
    return { bg: "rgba(34,197,94,0.1)", text: "#15803D", border: "rgba(34,197,94,0.22)", icon: CheckCircle2 };
  if (s === "cancelled" || s === "returned")
    return { bg: colors.destructiveMuted, text: colors.destructive, border: colors.destructiveBorder, icon: XCircle };
  if (s === "shipped" || s === "out_for_delivery")
    return { bg: "rgba(59,130,246,0.08)", text: "#1D4ED8", border: "rgba(59,130,246,0.2)", icon: Truck };
  return { bg: colors.amberMuted, text: "#92400E", border: colors.amberBorder, icon: Package };
}

function formatDate(dateStr?: string) {
  if (!dateStr) return null;
  return new Date(dateStr).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// ─── Section label ──────────────────────────────────────────────────────────────
function SectionLabel({ title }: { title: string }) {
  return <Text style={styles.sectionLabel}>{title}</Text>;
}

// ─── Main screen ───────────────────────────────────────────────────────────────
export default function OrderDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authLoading = useAuthStore((s) => s.loading);
  const bootstrapped = useAuthStore((s) => s.bootstrapped);
  const showToast = useUiStore((s) => s.showToast);
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const busyRef = useRef(false);
  const [showCancelBlock, setShowCancelBlock] = useState(false);
  const [trackingModal, setTrackingModal] = useState<{
    visible: boolean;
    url: string | null;
    title: string;
  }>({ visible: false, url: null, title: "Live Delivery Tracking" });
  const [reviewModalData, setReviewModalData] = useState<{
    visible: boolean;
    item: OrderItem | null;
    existingReview?: Review | null;
  }>({
    visible: false,
    item: null,
    existingReview: null,
  });

  const orderQuery = useQuery({
    queryKey: queryKeys.orders({ id: String(id) }),
    queryFn: () => getOrderById(String(id)),
    enabled: isAuthenticated && Boolean(id),
  });

  const trackingQuery = useQuery({
    queryKey: queryKeys.orderTracking(String(id)),
    queryFn: () => getOrderTracking(String(id)),
    enabled: isAuthenticated && Boolean(id),
    refetchInterval: (query) => {
      const shipments = query.state.data?.shipments || [];
      const isLive = shipments.some((s) =>
        ["out_for_delivery", "arrived_at_customer", "heading_to_pickup"].includes(s.status)
      );
      return isLive ? 15000 : false;
    },
  });

  const currency = CURRENCY_CONFIG.currency;

  const cancelMutation = useMutation({
    mutationFn: () => cancelOrder(String(id), reason.trim() || undefined),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      showToast("Order cancelled", "success");
      orderQuery.refetch();
      setShowCancelBlock(false);
    },
    onError: (error: unknown) => {
      showToast(
        error instanceof Error ? error.message : "Could not cancel order.",
        "error"
      );
    },
  });

  const retryMutation = useMutation({
    mutationFn: () => retryOnlinePayment(String(id)),
    onSuccess: async ({ verify }) => {
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      await queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      if (verify?.paid || verify?.alreadyPaid) {
        showToast("Payment confirmed", "success");
        orderQuery.refetch();
        return;
      }
      if (verify?.failed || verify?.cancelled) {
        showToast("Payment was not completed.", "error");
        orderQuery.refetch();
        return;
      }
      showToast("Check order status after completing payment.", "success");
      orderQuery.refetch();
    },
    onError: (error: unknown) => {
      showToast(
        error instanceof Error ? error.message : "Could not retry payment.",
        "error"
      );
    },
  });

  const rescheduleMutation = useMutation({
    mutationFn: ({ shipmentId }: { shipmentId: string }) => {
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      return rescheduleShipment(String(id), shipmentId, {
        scheduledDeliveryAt: tomorrow,
      });
    },
    onSuccess: async () => {
      showToast("Delivery rescheduled for tomorrow", "success");
      await trackingQuery.refetch();
      await orderQuery.refetch();
    },
    onError: (error: unknown) => {
      showToast(
        error instanceof Error ? error.message : "Could not reschedule delivery.",
        "error"
      );
    },
  });

  const returnMutation = useMutation({
    mutationFn: ({ shipmentId }: { shipmentId: string }) =>
      requestOrderReturn(String(id), {
        shipmentId,
        reason: "Customer requested return",
      }),
    onSuccess: async () => {
      showToast("Return request submitted", "success");
      await trackingQuery.refetch();
      await orderQuery.refetch();
    },
    onError: (error: unknown) => {
      showToast(
        error instanceof Error ? error.message : "Could not request return.",
        "error"
      );
    },
  });

  if (!bootstrapped || authLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <EmptyState
        title="Sign in to view order"
        actionLabel="Sign in"
        onAction={() => router.push(buildAuthHref(`/account/orders/${id}`))}
      />
    );
  }

  if (orderQuery.isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (orderQuery.isError || !orderQuery.data?.order) {
    return (
      <ErrorState
        title="Order not found"
        description="This order could not be loaded."
        onRetry={() => orderQuery.refetch()}
      />
    );
  }

  const order = orderQuery.data.order;
  const status = order.orderStatus || order.status || "placed";
  const statusMeta = getStatusMeta(status);
  const StatusIcon = statusMeta.icon;
  const statusLabel = STATUS_LABELS[status] || status;
  const busy =
    cancelMutation.isPending ||
    retryMutation.isPending ||
    rescheduleMutation.isPending ||
    returnMutation.isPending;
  const shipments = trackingQuery.data?.shipments || [];
  const showRetry =
    order.paymentMethod === "card" &&
    order.paymentStatus === "pending" &&
    status !== "cancelled";

  // Price breakdown
  const subtotal = order.subtotal ?? order.total ?? 0;
  const shipping = order.shippingFee ?? 0;
  const discount = order.discount ?? 0;
  const total = order.total ?? 0;

  const TRACKING_STEPS = [
    { key: "placed", label: "Placed" },
    { key: "confirmed", label: "Confirmed" },
    { key: "packed", label: "Packed" },
    { key: "shipped", label: "Shipped" },
    { key: "out_for_delivery", label: "Out for Delivery" },
    { key: "delivered", label: "Delivered" },
  ];
  const currentStepIdx = TRACKING_STEPS.findIndex(
    (s) => s.key === status.toLowerCase()
  );

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) + 180 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Hero Status Banner ─────────────────────────────────────────── */}
        <View style={[styles.heroBanner, { backgroundColor: statusMeta.bg, borderColor: statusMeta.border }]}>
          <View style={[styles.heroIconWrap, { backgroundColor: statusMeta.border }]}>
            <StatusIcon size={22} color={statusMeta.text} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.heroStatus, { color: statusMeta.text }]}>{statusLabel}</Text>
            <Text style={styles.heroOrderNo}>
              Order #{order.orderNumber || order._id.slice(-8).toUpperCase()}
            </Text>
            {order.createdAt ? (
              <Text style={styles.heroDate}>{formatDate(order.createdAt)}</Text>
            ) : null}
          </View>
        </View>

        {/* ── Order Tracking Progress Stepper ────────────────────────────── */}
        {currentStepIdx >= 0 ? (
          <View style={styles.card}>
            <SectionLabel title="Order Tracking" />
            <View style={styles.trackingList}>
              {TRACKING_STEPS.map((step, idx) => {
                const done = idx <= currentStepIdx;
                const active = idx === currentStepIdx;
                return (
                  <View key={step.key} style={styles.trackStepRow}>
                    <View style={styles.trackAxisCol}>
                      <View
                        style={[
                          styles.trackDot,
                          done && styles.trackDotDone,
                          active && styles.trackDotActive,
                        ]}
                      />
                      {idx < TRACKING_STEPS.length - 1 ? (
                        <View
                          style={[
                            styles.trackLine,
                            idx < currentStepIdx && styles.trackLineDone,
                          ]}
                        />
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.trackLabel,
                        done && styles.trackLabelDone,
                        active && styles.trackLabelActive,
                      ]}
                    >
                      {step.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* ── Live Shipments & Tookan Delivery Cards ─────────────────────── */}
        {shipments.length > 0 ? (
          <View style={styles.card}>
            <SectionLabel title={`Delivery Tracking (${shipments.length})`} />
            {shipments.map((s) => {
              const label = SHIPMENT_LABELS[s.status] || s.status;
              const etaText = s.estimatedDeliveryAt
                ? new Date(s.estimatedDeliveryAt).toLocaleString("en-GB", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: CURRENCY_CONFIG.timezone,
                  })
                : null;
              return (
                <View key={s._id} style={styles.shipmentBox}>
                  <View style={styles.shipmentHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.shipmentTitle}>
                        {s.seller?.storeName || s.shipmentNumber}
                        {s.type === "return" ? " (Return)" : ""}
                      </Text>
                      <Text style={styles.shipmentSub}>{s.shipmentNumber}</Text>
                    </View>
                    <View style={styles.shipmentBadge}>
                      <Text style={styles.shipmentBadgeText}>{label}</Text>
                    </View>
                  </View>

                  {etaText && !["delivered", "cancelled", "returned"].includes(s.status) ? (
                    <View style={styles.shipmentInfoRow}>
                      <Clock size={13} color={colors.brandAmber} />
                      <Text style={styles.shipmentInfoText}>Est. Delivery: {etaText}</Text>
                    </View>
                  ) : null}

                  {s.driver?.name ? (
                    <View style={styles.shipmentInfoRow}>
                      <Truck size={13} color={colors.brandStone} />
                      <Text style={styles.shipmentInfoText}>
                        Rider: {s.driver.name}
                      </Text>
                      {s.driver.phone ? (
                        <Pressable
                          onPress={() => Linking.openURL(`tel:${s.driver?.phone}`)}
                          style={styles.callChip}
                        >
                          <Phone size={11} color={colors.brandInk} />
                          <Text style={styles.callChipText}>Call</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  ) : null}

                  {s.deliveryOtp ? (
                    <View style={styles.otpBanner}>
                      <ShieldCheck size={15} color="#92400E" />
                      <Text style={styles.otpText}>
                        Delivery OTP: <Text style={styles.otpCode}>{s.deliveryOtp}</Text>
                      </Text>
                    </View>
                  ) : null}

                  {s.failureReason ? (
                    <Text style={styles.failureText}>
                      Notice: {s.failureReason}
                    </Text>
                  ) : null}

                  <View style={styles.shipmentActions}>
                    {s.trackingLink ? (
                      <Pressable
                        onPress={() =>
                          setTrackingModal({
                            visible: true,
                            url: s.trackingLink || null,
                            title: `Track ${s.shipmentNumber}`,
                          })
                        }
                        style={styles.trackBtn}
                      >
                        <ExternalLink size={13} color={colors.brandInk} />
                        <Text style={styles.trackBtnText}>Track Live on Map</Text>
                      </Pressable>
                    ) : null}

                    {s.status === "delivery_failed" &&
                    (s.attemptCount || 0) < (s.maxAttempts || 3) ? (
                      <Pressable
                        disabled={busy}
                        onPress={() => rescheduleMutation.mutate({ shipmentId: s._id })}
                        style={styles.secondaryBtn}
                      >
                        <Text style={styles.secondaryBtnText}>Reschedule Tomorrow</Text>
                      </Pressable>
                    ) : null}

                    {s.type === "forward" && s.status === "delivered" ? (
                      <Pressable
                        disabled={busy}
                        onPress={() =>
                          Alert.alert(
                            "Request Return?",
                            "This will create a return pickup request for this shipment.",
                            [
                              { text: "Cancel", style: "cancel" },
                              {
                                text: "Request Return",
                                onPress: () => returnMutation.mutate({ shipmentId: s._id }),
                              },
                            ]
                          )
                        }
                        style={styles.secondaryBtn}
                      >
                        <Text style={styles.secondaryBtnText}>Request Return</Text>
                      </Pressable>
                    ) : null}
                  </View>

                  {s.pod?.signatureUrl || (s.pod?.imageUrls?.length ?? 0) > 0 ? (
                    <View style={styles.podRow}>
                      {s.pod?.signatureUrl ? (
                        <Pressable
                          onPress={() =>
                            Linking.openURL(s.pod?.signatureUrl || "")
                          }
                        >
                          <Text style={styles.podLink}>View Signature POD</Text>
                        </Pressable>
                      ) : null}
                      {s.pod?.imageUrls?.map((imgUrl, idx) => (
                        <Pressable
                          key={idx}
                          onPress={() => Linking.openURL(imgUrl)}
                        >
                          <Text style={styles.podLink}>Delivery Photo #{idx + 1}</Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}

        {/* ── Price Summary Card ─────────────────────────────────────────── */}
        <View style={styles.card}>
          <SectionLabel title="Order Summary" />

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Subtotal</Text>
            <Text style={styles.priceValue}>{formatMoney(subtotal, currency)}</Text>
          </View>
          {shipping > 0 && (
            <View style={styles.priceRow}>
              <View style={styles.rowWithIcon}>
                <Truck size={13} color={colors.brandStone} strokeWidth={1.75} />
                <Text style={styles.priceLabel}>Shipping</Text>
              </View>
              <Text style={styles.priceValue}>{formatMoney(shipping, currency)}</Text>
            </View>
          )}
          {discount > 0 && (
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Discount</Text>
              <Text style={styles.discountValue}>–{formatMoney(discount, currency)}</Text>
            </View>
          )}
          <View style={styles.priceDivider} />
          <View style={styles.priceRow}>
            <Text style={styles.totalLabel}>Total Paid</Text>
            <Text style={styles.totalValue}>{formatMoney(total, currency)}</Text>
          </View>

          {/* Payment method pill */}
          <View style={styles.paymentRow}>
            <View style={styles.paymentPill}>
              <CreditCard size={12} color={colors.brandStone} strokeWidth={1.75} />
              <Text style={styles.paymentText}>
                {order.paymentMethod ? order.paymentMethod.toUpperCase() : "—"}
                {order.paymentMethod === "card" &&
                order.flutterwave?.currency &&
                order.flutterwave.currency !== CURRENCY_CONFIG.currency
                  ? ` (${order.flutterwave.currency})`
                  : ""}
              </Text>
            </View>
            <View
              style={[
                styles.paymentStatusPill,
                order.paymentStatus === "paid"
                  ? styles.paidPill
                  : order.paymentStatus === "pending"
                  ? styles.pendingPill
                  : styles.defaultPill,
              ]}
            >
              <Text
                style={[
                  styles.paymentStatusText,
                  order.paymentStatus === "paid"
                    ? { color: "#15803D" }
                    : order.paymentStatus === "pending"
                    ? { color: "#92400E" }
                    : { color: colors.brandGray },
                ]}
              >
                {order.paymentStatus ?? "—"}
              </Text>
            </View>
          </View>
        </View>

        {/* ── Delivery Address Card ──────────────────────────────────────── */}
        {order.shippingAddress ? (
          <View style={styles.card}>
            <SectionLabel title="Delivery Address" />
            <View style={styles.addressRow}>
              <View style={styles.addressIconBox}>
                <MapPin size={16} color={colors.brandAmber} strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.addressName}>{order.shippingAddress.fullName}</Text>
                <Text style={styles.addressBody}>
                  {order.shippingAddress.addressLine}
                  {order.shippingAddress.city ? `, ${order.shippingAddress.city}` : ""}
                  {order.shippingAddress.state ? `, ${order.shippingAddress.state}` : ""}
                  {order.shippingAddress.pincode ? ` – ${order.shippingAddress.pincode}` : ""}
                </Text>
                {order.shippingAddress.mobileNumber ? (
                  <Text style={styles.addressPhone}>
                    📞 {order.shippingAddress.mobileNumber}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>
        ) : null}

        {/* ── Delivered Feedback Banner ─────────────────────────────────── */}
        {status === "delivered" ? (
          <View style={styles.deliveredFeedbackCard}>
            <View style={styles.deliveredFeedbackIconWrap}>
              <Star size={18} color={colors.brandAmber} fill={colors.brandAmber} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.deliveredFeedbackTitle}>How was your delivery?</Text>
              <Text style={styles.deliveredFeedbackSubtitle}>
                Rate and review your items below to share fit & styling impressions with other shoppers.
              </Text>
            </View>
          </View>
        ) : null}

        {/* ── Items Card ──────────────────────────────────────────────────── */}
        <View style={styles.card}>
          <SectionLabel title={`Items (${(order.items ?? []).length})`} />
          {(order.items ?? []).map((item, index) => {
            const imageUri = getOrderItemImage(item);
            return (
              <View
                key={`${item.variantSku}-${index}`}
                style={[
                  styles.itemBlock,
                  index < (order.items?.length ?? 0) - 1 && styles.itemRowBorder,
                ]}
              >
                <View style={styles.itemRow}>
                  {/* Thumb */}
                  <View style={styles.itemThumbWrap}>
                    {imageUri ? (
                      <Image
                        source={{ uri: imageUri }}
                        style={styles.itemThumb}
                        contentFit="cover"
                        transition={150}
                      />
                    ) : (
                      <View style={[styles.itemThumb, styles.itemThumbFallback]}>
                        <Package size={16} color={colors.brandStone} strokeWidth={1.5} />
                      </View>
                    )}
                  </View>

                  {/* Details */}
                  <View style={styles.itemDetails}>
                    <Text style={styles.itemTitle} numberOfLines={2}>
                      {item.title || item.product?.title || "Item"}
                    </Text>
                    <View style={styles.itemMetaRow}>
                      {item.variantSku ? (
                        <View style={styles.skuChip}>
                          <Text style={styles.skuText}>{item.variantSku}</Text>
                        </View>
                      ) : null}
                      <Text style={styles.qtyText}>Qty: {item.quantity ?? 1}</Text>
                    </View>
                  </View>

                  {/* Price */}
                  {item.price != null ? (
                    <Text style={styles.itemPrice}>{formatMoney(item.price, currency)}</Text>
                  ) : null}
                </View>

                {/* Delivered Item Review Action */}
                <OrderItemReviewButton
                  item={item}
                  orderId={order._id}
                  orderStatus={status}
                  onOpenReview={(selectedItem, existingReview) => {
                    setReviewModalData({
                      visible: true,
                      item: selectedItem,
                      existingReview: existingReview || null,
                    });
                  }}
                />
              </View>
            );
          })}
        </View>

        {/* ── Retry Payment ───────────────────────────────────────────────── */}
        {showRetry ? (
          <View style={styles.card}>
            <View style={styles.retryBanner}>
              <RotateCcw size={18} color={colors.brandAmber} strokeWidth={2} />
              <View style={{ flex: 1 }}>
                <Text style={styles.retryTitle}>Payment pending</Text>
                <Text style={styles.retryBody}>
                  Your payment hasn't been confirmed yet. Tap below to retry.
                </Text>
              </View>
            </View>
            <Button
              title="Retry Payment"
              loading={retryMutation.isPending}
              disabled={busy}
              onPress={() => {
                if (busyRef.current || busy) return;
                busyRef.current = true;
                retryMutation.mutate(undefined, {
                  onSettled: () => { busyRef.current = false; },
                });
              }}
              style={{ marginTop: spacing.md }}
            />
          </View>
        ) : null}

        {/* ── Cancel Order ────────────────────────────────────────────────── */}
        {canCancel(order) ? (
          <View style={styles.card}>
            <SectionLabel title="Cancel Order" />
            {!showCancelBlock ? (
              <Pressable
                onPress={() => setShowCancelBlock(true)}
                style={styles.cancelTrigger}
              >
                <XCircle size={16} color={colors.destructive} strokeWidth={1.75} />
                <Text style={styles.cancelTriggerText}>Request cancellation</Text>
              </Pressable>
            ) : (
              <>
                <Text style={styles.cancelHint}>
                  Please let us know why you'd like to cancel (optional).
                </Text>
                <TextInput
                  style={styles.reasonInput}
                  placeholder="Reason for cancellation…"
                  placeholderTextColor={colors.brandStone}
                  value={reason}
                  onChangeText={setReason}
                  editable={!busy}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
                <View style={styles.cancelActions}>
                  <Pressable
                    onPress={() => { setShowCancelBlock(false); setReason(""); }}
                    style={styles.cancelBack}
                  >
                    <ChevronLeft size={14} color={colors.brandGray} strokeWidth={2} />
                    <Text style={styles.cancelBackText}>Back</Text>
                  </Pressable>
                  <Button
                    title="Confirm cancellation"
                    variant="destructive"
                    loading={cancelMutation.isPending}
                    disabled={busy}
                    style={{ flex: 1 }}
                    onPress={() => {
                      Alert.alert(
                        "Cancel order?",
                        "Are you sure you want to cancel this order? This cannot be undone.",
                        [
                          { text: "Keep order", style: "cancel" },
                          {
                            text: "Yes, cancel",
                            style: "destructive",
                            onPress: () => {
                              if (busyRef.current || busy) return;
                              busyRef.current = true;
                              cancelMutation.mutate(undefined, {
                                onSettled: () => { busyRef.current = false; },
                              });
                            },
                          },
                        ]
                      );
                    }}
                  />
                </View>
              </>
            )}
          </View>
        ) : null}

        {/* Cancelled notice */}
        {status === "cancelled" && order.cancelledAt ? (
          <View style={styles.cancelledNotice}>
            <XCircle size={14} color={colors.destructive} strokeWidth={2} />
            <Text style={styles.cancelledText}>
              Cancelled on {formatDate(order.cancelledAt)}
              {order.cancelReason ? ` · ${order.cancelReason}` : ""}
            </Text>
          </View>
        ) : null}

        {/* ── Returns, Refunds & Support Info ─────────────────────────────── */}
        <View style={styles.card}>
          <SectionLabel title="Returns, Refunds & Help" />
          <Text style={styles.returnsBody}>
            Eligible items can be returned or exchanged within 7 days of delivery in original condition with tags intact. Any prepaid online amount for cancelled/returned items is automatically refunded to the original payment method.
          </Text>
          <Pressable
            onPress={() => router.push("/help" as never)}
            style={styles.helpLinkRow}
          >
            <Text style={styles.helpLinkText}>
              Contact Support or Read Return Policy →
            </Text>
          </Pressable>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>

      {/* ── Live Tracking Map Modal ──────────────────────────────────────── */}
      <TrackingWebViewModal
        visible={trackingModal.visible}
        url={trackingModal.url}
        title={trackingModal.title}
        onClose={() => setTrackingModal((m) => ({ ...m, visible: false }))}
      />

      {/* ── Review Modal ─────────────────────────────────────────────────── */}
      {reviewModalData.visible && reviewModalData.item ? (
        <WriteReviewModal
          visible={reviewModalData.visible}
          onClose={() =>
            setReviewModalData({
              visible: false,
              item: null,
              existingReview: null,
            })
          }
          productId={getOrderItemProductId(reviewModalData.item) || ""}
          productTitle={
            reviewModalData.item.title ||
            reviewModalData.item.product?.title ||
            "Product"
          }
          productImage={getOrderItemImage(reviewModalData.item)}
          orderId={order._id}
          existingReview={reviewModalData.existingReview}
          onSuccess={() => {
            orderQuery.refetch();
          }}
        />
      ) : null}
    </View>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },

  // Hero
  heroBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadows.sm,
  },
  heroIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  heroStatus: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.md,
    letterSpacing: -0.1,
  },
  heroOrderNo: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.sm,
    color: colors.foreground,
    marginTop: 2,
    letterSpacing: 0.2,
  },
  heroDate: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.brandGray,
    marginTop: 2,
  },

  // Card
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    ...shadows.sm,
  },
  sectionLabel: {
    ...textStyles.eyebrow,
    color: colors.brandAmber,
    letterSpacing: 1.5,
    marginBottom: 4,
  },

  // Price rows
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rowWithIcon: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  priceLabel: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.brandGray,
  },
  priceValue: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.size.sm,
    color: colors.foreground,
  },
  discountValue: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.size.sm,
    color: "#15803D",
  },
  priceDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
  totalLabel: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.md,
    color: colors.foreground,
  },
  totalValue: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.md,
    color: colors.foreground,
  },
  paymentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  paymentPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  paymentText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11,
    color: colors.brandGray,
    letterSpacing: 0.5,
  },
  paymentStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  paidPill: { backgroundColor: "rgba(34,197,94,0.08)", borderColor: "rgba(34,197,94,0.2)" },
  pendingPill: { backgroundColor: colors.amberMuted, borderColor: colors.amberBorder },
  defaultPill: { backgroundColor: colors.surface, borderColor: colors.borderSoft },
  paymentStatusText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11,
    letterSpacing: 0.3,
    textTransform: "capitalize",
  },

  // Address
  addressRow: {
    flexDirection: "row",
    gap: spacing.md,
    alignItems: "flex-start",
  },
  addressIconBox: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: colors.amberMuted,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  addressName: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.sm,
    color: colors.foreground,
    marginBottom: 3,
  },
  addressBody: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.brandGray,
    lineHeight: 20,
  },
  addressPhone: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.size.xs,
    color: colors.brandGray,
    marginTop: 4,
  },

  // Delivered feedback banner
  deliveredFeedbackCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(230, 168, 0, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(230, 168, 0, 0.25)",
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  deliveredFeedbackIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.brandCream,
    alignItems: "center",
    justifyContent: "center",
  },
  deliveredFeedbackTitle: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13,
    color: colors.foreground,
  },
  deliveredFeedbackSubtitle: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11,
    color: colors.brandGray,
    lineHeight: 16,
    marginTop: 2,
  },

  // Items
  itemBlock: {
    paddingVertical: spacing.sm,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  itemRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "rgba(221, 212, 196, 0.5)",
  },
  itemThumbWrap: {
    borderRadius: radius.md,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  itemThumb: {
    width: 58,
    height: 74,
  },
  itemThumbFallback: {
    backgroundColor: colors.brandCream,
    alignItems: "center",
    justifyContent: "center",
  },
  itemDetails: {
    flex: 1,
    gap: 5,
  },
  itemTitle: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.size.sm,
    color: colors.foreground,
    lineHeight: 19,
  },
  itemMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  skuChip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  skuText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 10,
    color: colors.brandGray,
    letterSpacing: 0.3,
  },
  qtyText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.brandGray,
  },
  itemPrice: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.sm,
    color: colors.foreground,
    marginLeft: "auto",
  },

  // Retry
  retryBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    backgroundColor: colors.amberMuted,
    borderWidth: 1,
    borderColor: colors.amberBorder,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  retryTitle: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.sm,
    color: colors.foreground,
  },
  retryBody: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.brandGray,
    lineHeight: 17,
    marginTop: 2,
  },

  // Cancel
  cancelTrigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  cancelTriggerText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.size.sm,
    color: colors.destructive,
  },
  cancelHint: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.brandGray,
    lineHeight: 18,
  },
  reasonInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.foreground,
    minHeight: 72,
    backgroundColor: colors.brandWhite,
  },
  cancelActions: {
    flexDirection: "row",
    gap: spacing.sm,
    alignItems: "center",
    marginTop: spacing.xs,
  },
  cancelBack: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.brandWhite,
  },
  cancelBackText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.size.sm,
    color: colors.brandGray,
  },

  // Cancelled notice
  cancelledNotice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    backgroundColor: colors.destructiveMuted,
    borderWidth: 1,
    borderColor: colors.destructiveBorder,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  cancelledText: {
    flex: 1,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.destructive,
    lineHeight: 17,
  },

  // Tracking & Returns
  trackingList: {
    gap: 2,
    marginTop: spacing.xs,
  },
  trackStepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    minHeight: 30,
  },
  trackAxisCol: {
    alignItems: "center",
    width: 16,
  },
  trackDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    marginTop: 3,
  },
  trackDotDone: {
    borderColor: colors.success,
    backgroundColor: colors.success,
  },
  trackDotActive: {
    borderColor: colors.brandAmber,
    backgroundColor: colors.brandAmber,
  },
  trackLine: {
    width: 2,
    height: 18,
    backgroundColor: colors.border,
    marginTop: 2,
  },
  trackLineDone: {
    backgroundColor: colors.success,
  },
  trackLabel: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  trackLabelDone: {
    fontFamily: typography.fontFamily.medium,
    color: colors.foreground,
  },
  trackLabelActive: {
    fontFamily: typography.fontFamily.bold,
    color: colors.foreground,
  },
  returnsBody: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12.5,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  helpLinkRow: {
    paddingTop: spacing.xs,
  },
  helpLinkText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12.5,
    color: colors.foreground,
    textDecorationLine: "underline",
  },
  shipmentBox: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.surface,
  },
  shipmentHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  shipmentTitle: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13.5,
    color: colors.foreground,
  },
  shipmentSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11,
    color: colors.brandGray,
  },
  shipmentBadge: {
    backgroundColor: colors.amberMuted,
    borderColor: colors.amberBorder,
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  shipmentBadgeText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11,
    color: "#92400E",
  },
  shipmentInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  shipmentInfoText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12.5,
    color: colors.foreground,
    flex: 1,
  },
  callChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.brandAmber,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  callChipText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11,
    color: colors.brandInk,
  },
  otpBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.amberMuted,
    borderWidth: 1,
    borderColor: colors.amberBorder,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  otpText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 12,
    color: "#92400E",
  },
  otpCode: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 14,
    letterSpacing: 1.5,
  },
  failureText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 12,
    color: colors.destructive,
  },
  shipmentActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  trackBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.brandAmber,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  trackBtnText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12,
    color: colors.brandInk,
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.brandWhite,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  secondaryBtnText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.foreground,
  },
  podRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    paddingTop: 4,
  },
  podLink: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: "#1D4ED8",
    textDecorationLine: "underline",
  },
});
