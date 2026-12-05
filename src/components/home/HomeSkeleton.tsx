import { StyleSheet, useWindowDimensions, View } from "react-native";
import { ProductCardSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { colors, radius, spacing } from "@/theme";

/**
 * Initial cold-load shimmer placeholder aligned cleanly to native Home layout.
 */
export function HomeSkeleton() {
  const { width } = useWindowDimensions();
  const horizontalInset = width >= 640 ? spacing.xl : spacing.md;
  const heroWidth = Math.max(width - horizontalInset * 2, 240);
  const cardWidth = Math.floor((width - spacing.md * 3) / 2);

  return (
    <View style={styles.container}>
      <View style={{ paddingHorizontal: horizontalInset, gap: spacing.sm + 2 }}>
        <Skeleton
          width={heroWidth}
          height={Math.min(Math.round(heroWidth * 0.96), 360)}
          borderRadius={radius["2xl"]}
        />
        <Skeleton height={42} borderRadius={radius.xl} />
      </View>

      <View style={styles.categoryCard}>
        <View style={styles.rowBetween}>
          <Skeleton height={18} width={140} />
          <Skeleton height={24} width={64} borderRadius={radius.full} />
        </View>
        <View style={styles.circleRow}>
          {[0, 1, 2, 3].map((idx) => (
            <View key={idx} style={styles.circleItem}>
              <Skeleton width={74} height={74} borderRadius={radius.full} />
              <Skeleton width={52} height={10} />
            </View>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Skeleton height={20} width={150} />
        <View style={styles.grid}>
          <View style={{ width: cardWidth }}>
            <ProductCardSkeleton />
          </View>
          <View style={{ width: cardWidth }}>
            <ProductCardSkeleton />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    paddingTop: spacing.md,
    paddingBottom: spacing["3xl"],
    gap: spacing.lg,
  },
  categoryCard: {
    marginHorizontal: spacing.md,
    padding: spacing.md + 2,
    borderRadius: radius["2xl"],
    backgroundColor: colors.white,
    gap: spacing.md,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  circleRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  circleItem: {
    alignItems: "center",
    gap: spacing.xs + 2,
  },
  section: {
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  grid: {
    flexDirection: "row",
    gap: spacing.md,
  },
});
