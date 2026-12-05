import { useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { FlashList } from "@shopify/flash-list";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import { ChevronRight, Package, ShoppingBag, Star } from "lucide-react-native";
import { queryKeys } from "@/constants/queryKeys";
import { getMyOrders, getPaymentConfig } from "@/services/checkoutService";
import { useAuthStore } from "@/store/authStore";
import { ErrorState } from "@/components/ui/EmptyState";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { formatMoney, getOrderItemImage } from "@/utils/format";
import { colors, radius, shadows, spacing, textStyles, typography } from "@/theme";
import { Button } from "@/components/ui/Button";
import type { Order } from "@/types/models";

const STATUS_LABELS: Record<string, string> = {
  placed: "Placed",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
};

type StatusStyle = { bg: string; text: string; border: string };

function getStatusStyle(status: string): StatusStyle {
  const s = status?.toLowerCase();
  if (s === "delivered") {
    return {
      bg: "rgba(34, 197, 94, 0.1)",
      text: "#15803D",
      border: "rgba(34, 197, 94, 0.2)",
    };
  }
  if (s === "cancelled" || s === "returned") {
    return {
      bg: colors.destructiveMuted,
      text: colors.destructive,
      border: colors.destructiveBorder,
    };
  }
  if (s === "shipped" || s === "out_for_delivery") {
    return {
      bg: "rgba(59, 130, 246, 0.08)",
      text: "#1D4ED8",
      border: "rgba(59, 130, 246, 0.18)",
    };
  }
  return {
    bg: colors.amberMuted,
    text: "#92400E",
    border: colors.amberBorder,
  };
}

function formatOrderDate(dateStr?: string) {
  if (!dateStr) return null;
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function OrderCard({
  order,
  currency,
  onPress,
}: {
  order: Order;
  currency: string;
  onPress: () => void;
}) {
  const status = order.orderStatus || order.status || "placed";
  const statusStyle = getStatusStyle(status);
  const statusLabel = STATUS_LABELS[status] || status;

  const firstItem = order.items?.[0];
  const moreCount = (order.items?.length ?? 0) - 1;
  const itemWithImage =
    order.items?.find((it) => getOrderItemImage(it)) || firstItem;
  const thumbUri = getOrderItemImage(itemWithImage);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}
      accessibilityRole="button"
      accessibilityLabel={`Order ${order.orderNumber || order._id}`}
    >
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.cardOrderLabel}>ORDER</Text>
          <Text style={styles.cardOrderNumber}>
            #{order.orderNumber || order._id.slice(-8).toUpperCase()}
          </Text>
          {order.createdAt ? (
            <Text style={styles.cardDate}>{formatOrderDate(order.createdAt)}</Text>
          ) : null}
        </View>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: statusStyle.bg, borderColor: statusStyle.border },
          ]}
        >
          <Text style={[styles.statusText, { color: statusStyle.text }]}>
            {statusLabel}
          </Text>
        </View>
      </View>

      <View style={styles.cardDivider} />

      <View style={styles.cardBody}>
        <View style={styles.thumbWrap}>
          {thumbUri ? (
            <Image
              source={{ uri: thumbUri }}
              style={styles.thumb}
              contentFit="cover"
              transition={150}
            />
          ) : (
            <View style={[styles.thumb, styles.thumbFallback]}>
              <ShoppingBag size={18} color={colors.brandStone} strokeWidth={1.5} />
            </View>
          )}
        </View>

        <View style={styles.cardBodyText}>
          <Text style={styles.itemTitle} numberOfLines={2}>
            {firstItem?.title || firstItem?.product?.title || "Order items"}
          </Text>
          {moreCount > 0 ? (
            <Text style={styles.moreItems}>
              +{moreCount} more item{moreCount > 1 ? "s" : ""}
            </Text>
          ) : null}
          <Text style={styles.paymentMethod}>
            {order.paymentMethod ? order.paymentMethod.toUpperCase() : "—"}
          </Text>
        </View>

        <View style={styles.cardRight}>
          <Text style={styles.cardTotal}>{formatMoney(order.total, currency)}</Text>
          <ChevronRight size={16} color={colors.brandStone} strokeWidth={1.75} />
        </View>
      </View>

      {status === "delivered" ? (
        <View style={styles.deliveredPromptRow}>
          <View style={styles.deliveredPromptLeft}>
            <Star size={12} color={colors.brandAmber} fill={colors.brandAmber} />
            <Text style={styles.deliveredPromptText}>
              Delivered · Rate & review items
            </Text>
          </View>
          <ChevronRight size={13} color={colors.brandAmber} strokeWidth={2} />
        </View>
      ) : null}
    </Pressable>
  );
}

function OrdersContent() {
  const insets = useSafeAreaInsets();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const paymentConfigQuery = useQuery({
    queryKey: queryKeys.payment.config,
    queryFn: getPaymentConfig,
    staleTime: 5 * 60 * 1000,
  });
  const currency = paymentConfigQuery.data?.currency || "UGX";

  const ordersQuery = useInfiniteQuery({
    queryKey: queryKeys.orders({ paginated: true }),
    queryFn: ({ pageParam = 1 }) => getMyOrders({ page: pageParam, limit: 10 }),
    enabled: isAuthenticated,
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const current = lastPage.pagination?.page ?? allPages.length;
      const totalPages = lastPage.pagination?.pages ?? 1;
      return current < totalPages ? current + 1 : undefined;
    },
  });

  const orders = useMemo(() => {
    const pages = ordersQuery.data?.pages || [];
    const seen = new Set<string>();
    const list: Order[] = [];
    pages.forEach((p) => {
      (p.orders || []).forEach((o) => {
        if (!seen.has(o._id)) {
          seen.add(o._id);
          list.push(o);
        }
      });
    });
    return list;
  }, [ordersQuery.data?.pages]);

  const totalCount =
    ordersQuery.data?.pages?.[0]?.pagination?.total ?? orders.length;

  if (ordersQuery.isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (ordersQuery.isError) {
    return (
      <ErrorState
        description="Could not load orders."
        onRetry={() => ordersQuery.refetch()}
      />
    );
  }

  if (!orders.length) {
    return (
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[
          styles.emptyContent,
          { paddingBottom: Math.max(insets.bottom, spacing.xl) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.pageKicker}>My Orders</Text>
        <Text style={styles.pageSubtitle}>
          Track and review your recent purchases.
        </Text>
        <View style={styles.emptyBox}>
          <View style={styles.emptyIconWrap}>
            <Package size={36} color={colors.brandAmber} strokeWidth={1.5} />
          </View>
          <Text style={styles.emptyTitle}>No orders yet</Text>
          <Text style={styles.emptyBody}>
            When you place an order, it will appear here.
          </Text>
          <Button
            title="Start Shopping"
            onPress={() => router.push("/(tabs)")}
            style={styles.emptyBtn}
          />
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.screen}>
      <FlashList
        data={orders}
        keyExtractor={(item) => item._id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing["2xl"] },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={ordersQuery.isRefetching && !ordersQuery.isFetchingNextPage}
            onRefresh={() => {
              void ordersQuery.refetch();
            }}
            tintColor={colors.brandAmber}
          />
        }
        onEndReached={() => {
          if (ordersQuery.hasNextPage && !ordersQuery.isFetchingNextPage) {
            void ordersQuery.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <Text style={styles.pageKicker}>My Orders</Text>
            <Text style={styles.pageSubtitle}>
              {totalCount} order{totalCount !== 1 ? "s" : ""}
            </Text>
          </View>
        }
        ListFooterComponent={
          ordersQuery.hasNextPage ? (
            <View style={styles.loadMoreWrap}>
              <Pressable
                onPress={() => ordersQuery.fetchNextPage()}
                disabled={ordersQuery.isFetchingNextPage}
                style={styles.loadMoreBtn}
              >
                {ordersQuery.isFetchingNextPage ? (
                  <ActivityIndicator size="small" color={colors.foreground} />
                ) : (
                  <Text style={styles.loadMoreText}>Load More Orders</Text>
                )}
              </Pressable>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <OrderCard
            order={item}
            currency={currency}
            onPress={() => router.push(`/account/orders/${item._id}` as Href)}
          />
        )}
      />
    </View>
  );
}

export default function OrdersRoute() {
  return (
    <ProtectedRoute
      redirectPath="/account/orders"
      title="Sign in to view orders"
      description="Sign in to track and manage your Nilescart orders."
    >
      <OrdersContent />
    </ProtectedRoute>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing["5xl"] },
  listHeader: { paddingTop: spacing.lg, paddingBottom: spacing.md },
  pageKicker: {
    ...textStyles.eyebrow,
    color: colors.brandAmber,
    letterSpacing: 2,
    marginBottom: 4,
  },
  pageSubtitle: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.brandGray,
    marginBottom: spacing.xs,
  },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    marginBottom: spacing.md,
    overflow: "hidden",
    ...shadows.xs,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    padding: spacing.md,
  },
  cardOrderLabel: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 9.5,
    letterSpacing: 1.4,
    color: colors.brandStone,
  },
  cardOrderNumber: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.md,
    color: colors.foreground,
    marginTop: 1,
  },
  cardDate: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.brandGray,
    marginTop: 2,
  },
  statusBadge: {
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  statusText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11,
  },
  cardDivider: { height: 1, backgroundColor: colors.border },
  cardBody: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
  },
  thumbWrap: {
    width: 52,
    height: 64,
    borderRadius: radius.sm,
    overflow: "hidden",
    backgroundColor: colors.imagePlaceholder,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumb: { width: "100%", height: "100%" },
  thumbFallback: { alignItems: "center", justifyContent: "center" },
  cardBodyText: { flex: 1, minWidth: 0, gap: 2 },
  itemTitle: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.size.sm,
    color: colors.foreground,
  },
  moreItems: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.brandGray,
  },
  paymentMethod: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 10.5,
    color: colors.brandStone,
    marginTop: 2,
  },
  cardRight: {
    alignItems: "flex-end",
    gap: 4,
  },
  cardTotal: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.md,
    color: colors.foreground,
  },
  deliveredPromptRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.warningLight,
    borderTopWidth: 1,
    borderTopColor: colors.warningBorder,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  deliveredPromptLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  deliveredPromptText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11.5,
    color: colors.warning,
  },
  emptyContent: { padding: spacing.lg },
  emptyBox: {
    marginTop: spacing.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.amberBorder,
    borderRadius: radius.xl,
    padding: spacing["2xl"],
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.card,
  },
  emptyIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.amberMuted,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  emptyTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.lg,
    color: colors.foreground,
  },
  emptyBody: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.brandGray,
    textAlign: "center",
  },
  emptyBtn: { marginTop: spacing.md },
  loadMoreWrap: { alignItems: "center", paddingVertical: spacing.md },
  loadMoreBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  loadMoreText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13,
    color: colors.foreground,
  },
});
