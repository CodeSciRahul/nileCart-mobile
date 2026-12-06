import { Pressable, StyleSheet, Text, View } from "react-native";
import { Check } from "lucide-react-native";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { triggerHaptic } from "@/utils/haptics";
import { SORT_OPTIONS } from "@/utils/shopFilters";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";

type Props = {
  visible: boolean;
  value: string;
  onSelect: (nextSort: string) => void;
  onClose: () => void;
};

/**
 * Reusable mobile sort selector matching nileCart-next-web SORT_OPTIONS.
 */
export function ShopSortSheet({ visible, value, onSelect, onClose }: Props) {
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Sort by"
      subtitle="Reorder matching products"
      maxHeightPct="60%"
    >
      <View style={styles.list}>
        {SORT_OPTIONS.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => {
                triggerHaptic("selection");
                onSelect(option.value);
                onClose();
              }}
              style={({ pressed }) => [
                styles.row,
                selected && styles.rowSelected,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[styles.label, selected && styles.labelSelected]}
              >
                {option.label}
              </Text>
              {selected ? (
                <View style={styles.checkWrap}>
                  <GradientSurface
                    colors={gradients.yellowCta}
                    direction="horizontal"
                    borderRadius={radius.full}
                  />
                  <Check size={14} color={colors.black} strokeWidth={2.5} />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md + 1,
    paddingHorizontal: spacing.md + 2,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceWarm,
  },
  rowSelected: {
    backgroundColor: colors.white,
    ...shadows.card,
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.99 }],
  },
  label: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 14,
    color: colors.foreground,
  },
  labelSelected: {
    fontFamily: typography.fontFamily.bold,
    color: colors.black,
  },
  checkWrap: {
    width: 26,
    height: 26,
    borderRadius: radius.full,
    backgroundColor: colors.brandYellow,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});

