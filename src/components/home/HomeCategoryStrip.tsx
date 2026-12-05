import { memo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { ArrowRight } from "lucide-react-native";
import { CategoryCard } from "@/components/product/CategoryCard";
import { triggerHaptic } from "@/utils/haptics";
import { DEPARTMENT_LABELS, DEPARTMENT_ORDER } from "@/constants";
import { colors, radius, shadows, spacing, typography } from "@/theme";
import type { Category } from "@/types/models";

type Props = {
  title?: string;
  subtitle?: string;
  categories: Category[];
};

/**
 * Native horizontal story-ring category & department strip keeping discovery
 * compact, tactile, and free of hairline web boxes.
 */
function HomeCategoryStripComponent({
  title = "Shop by Category",
  subtitle,
  categories,
}: Props) {
  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="See all categories"
          hitSlop={8}
          onPress={() => {
            triggerHaptic("selection");
            router.push("/(tabs)/categories");
          }}
          style={({ pressed }) => [styles.seeAllBtn, pressed && styles.pressed]}
        >
          <Text style={styles.seeAllText}>View All</Text>
          <ArrowRight size={13} color={colors.brandInk} strokeWidth={2.2} />
        </Pressable>
      </View>

      {categories.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.circleList}
        >
          {categories.map((cat) => (
            <CategoryCard
              key={cat._id}
              category={cat}
              variant="circle"
              style={styles.circleItem}
            />
          ))}
        </ScrollView>
      ) : null}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.deptPills}
      >
        {DEPARTMENT_ORDER.map((key) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={`Shop ${DEPARTMENT_LABELS[key]}`}
            onPress={() => {
              triggerHaptic("selection");
              router.push(`/shop/${key}`);
            }}
            style={({ pressed }) => [styles.deptPill, pressed && styles.deptPressed]}
          >
            <Text style={styles.deptPillText}>{DEPARTMENT_LABELS[key]}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

export const HomeCategoryStrip = memo(HomeCategoryStripComponent);

const styles = StyleSheet.create({
  section: {
    backgroundColor: colors.white,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md + 2,
    borderRadius: radius["2xl"],
    marginHorizontal: spacing.md,
    ...shadows.card,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md + 2,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: typography.fontFamily.extrabold,
    fontSize: 16,
    lineHeight: 21,
    letterSpacing: -0.25,
    color: colors.brandInk,
  },
  subtitle: {
    marginTop: 2,
    fontFamily: typography.fontFamily.regular,
    fontSize: 11.5,
    color: colors.brandStone,
  },
  seeAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceWarm,
  },
  seeAllText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11,
    letterSpacing: 0.3,
    color: colors.brandInk,
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.96 }],
  },
  circleList: {
    paddingHorizontal: spacing.md + 2,
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  circleItem: {
    width: 78,
  },
  deptPills: {
    paddingHorizontal: spacing.md + 2,
    paddingTop: spacing.xs,
    gap: spacing.sm,
  },
  deptPill: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: 7,
  },
  deptPressed: {
    backgroundColor: colors.brandYellow,
    transform: [{ scale: 0.96 }],
  },
  deptPillText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11,
    letterSpacing: 0.45,
    textTransform: "uppercase",
    color: colors.foreground,
  },
});
