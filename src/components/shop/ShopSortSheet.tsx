import { Pressable, StyleSheet, Text, View } from "react-native";
import { Check } from "lucide-react-native";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { SORT_OPTIONS } from "@/utils/shopFilters";
import { colors, radius, spacing, typography } from "@/theme";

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
    gap: spacing.xs,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.white,
  },
  rowSelected: {
    borderColor: colors.black,
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: 0.8,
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
    width: 24,
    height: 24,
    borderRadius: radius.full,
    backgroundColor: colors.brandYellow,
    alignItems: "center",
    justifyContent: "center",
  },
});

