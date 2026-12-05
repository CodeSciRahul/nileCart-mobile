import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { ArrowDown, ArrowUp } from "lucide-react-native";
import { colors, radius, spacing, typography } from "@/theme";

type Props = {
  isFetchingNextPage: boolean;
  hasMore: boolean;
  loadedCount: number;
  totalCount: number;
  noun?: "products" | "results";
  onLoadMore?: () => void;
  onBackToTop?: () => void;
};

/**
 * Shared infinite-scroll / pagination footer for Shop and Search screens
 * matching ShopPage.jsx and SearchPage.jsx.
 */
export function ProductListFooter({
  isFetchingNextPage,
  hasMore,
  loadedCount,
  totalCount,
  noun = "products",
  onLoadMore,
  onBackToTop,
}: Props) {
  if (loadedCount === 0 && !isFetchingNextPage) return null;

  const remaining = Math.max(0, totalCount - loadedCount);

  return (
    <View style={styles.wrap}>
      {isFetchingNextPage ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={colors.black} />
          <Text style={styles.loadingText}>
            Loading more {noun}...
          </Text>
        </View>
      ) : hasMore && onLoadMore ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Load more ${noun}`}
          onPress={onLoadMore}
          style={({ pressed }) => [styles.loadMoreBtn, pressed && styles.pressed]}
        >
          <ArrowDown size={14} color={colors.black} strokeWidth={2.2} />
          <Text style={styles.loadMoreText}>
            Load More {noun === "results" ? "Results" : "Products"}
            {remaining > 0 ? ` (${remaining} remaining)` : ""}
          </Text>
        </Pressable>
      ) : (
        <View style={styles.endWrap}>
          <Text style={styles.endText}>
            You&apos;ve viewed all {totalCount || loadedCount} {noun}
          </Text>
          {onBackToTop ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to top"
              hitSlop={8}
              onPress={onBackToTop}
              style={({ pressed }) => [styles.topBtn, pressed && styles.pressed]}
            >
              <ArrowUp size={13} color={colors.black} strokeWidth={2.2} />
              <Text style={styles.topBtnText}>BACK TO TOP</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    alignItems: "center",
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  loadingText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.textSecondary,
  },
  loadMoreBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: spacing.xl,
    paddingVertical: 10,
    backgroundColor: colors.white,
  },
  loadMoreText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12,
    color: colors.black,
  },
  endWrap: {
    width: "100%",
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
    paddingTop: spacing.xl,
    alignItems: "center",
    gap: spacing.sm,
  },
  endText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.brandStone,
    textAlign: "center",
  },
  topBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: spacing.sm,
  },
  topBtnText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.black,
  },
  pressed: {
    opacity: 0.72,
  },
});

