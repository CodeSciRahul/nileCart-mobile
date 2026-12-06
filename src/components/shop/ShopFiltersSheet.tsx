import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Check, ChevronDown } from "lucide-react-native";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { triggerHaptic } from "@/utils/haptics";
import {
  countActiveFilters,
  DEFAULT_SHOP_FILTERS,
  resolveColorDot,
  type ShopFilterState,
  toggleFilterValue,
} from "@/utils/shopFilters";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";
import type { ShopFacets } from "@/types/models";

type Props = {
  visible: boolean;
  facets?: ShopFacets;
  filters: ShopFilterState;
  supportsFacetLists?: boolean;
  onApply: (next: ShopFilterState) => void;
  onClose: () => void;
};

function Section({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <View style={styles.section}>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen((v) => !v)}
        style={styles.sectionHead}
      >
        <Text style={styles.sectionTitle}>{title}</Text>
        <ChevronDown
          size={16}
          color={colors.brandStone}
          style={open ? styles.chevronOpen : undefined}
        />
      </Pressable>
      {open ? <View style={styles.sectionBody}>{children}</View> : null}
    </View>
  );
}

/**
 * Faceted product filter bottom sheet matching nileCart-next-web ShopFilters.jsx.
 * Stages selections in local draft state until Apply to prevent redundant API calls.
 */
export function ShopFiltersSheet({
  visible,
  facets,
  filters,
  supportsFacetLists = true,
  onApply,
  onClose,
}: Props) {
  const [draft, setDraft] = useState<ShopFilterState>(filters);

  useEffect(() => {
    if (visible) {
      setDraft(filters);
    }
  }, [filters, visible]);

  const draftCount = countActiveFilters(draft);
  const priceMinHint = facets?.priceRange?.min ? String(facets.priceRange.min) : "0";
  const priceMaxHint = facets?.priceRange?.max ? String(facets.priceRange.max) : "Any";

  const handleReset = () => {
    triggerHaptic("selection");
    const reset: ShopFilterState = {
      ...DEFAULT_SHOP_FILTERS,
      sort: draft.sort,
    };
    setDraft(reset);
  };

  const handleConfirm = () => {
    triggerHaptic("light");
    onApply(draft);
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Filters"
      subtitle={
        draftCount > 0
          ? `${draftCount} active filter${draftCount === 1 ? "" : "s"}`
          : "Refine by price, variation, and offers"
      }
      maxHeightPct="88%"
      footer={
        <View style={styles.footerRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear all filters"
            disabled={draftCount === 0}
            onPress={handleReset}
            style={({ pressed }) => [
              styles.clearBtn,
              draftCount === 0 && styles.clearDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.clearBtnText,
                draftCount === 0 && styles.clearBtnTextDisabled,
              ]}
            >
              Reset
            </Text>
          </Pressable>
          <View style={styles.applyWrap}>
            <Button title="Apply Filters" onPress={handleConfirm} />
          </View>
        </View>
      }
    >
      <Section title="Price Range">
        <View style={styles.priceGrid}>
          <View style={styles.priceField}>
            <Text style={styles.inputLabel}>Min</Text>
            <TextInput
              value={draft.minPrice}
              onChangeText={(text) =>
                setDraft((prev) => ({
                  ...prev,
                  minPrice: text.replace(/[^0-9]/g, ""),
                }))
              }
              keyboardType="number-pad"
              placeholder={priceMinHint}
              placeholderTextColor={colors.disabledText}
              style={styles.priceInput}
              returnKeyType="done"
            />
          </View>
          <View style={styles.priceField}>
            <Text style={styles.inputLabel}>Max</Text>
            <TextInput
              value={draft.maxPrice}
              onChangeText={(text) =>
                setDraft((prev) => ({
                  ...prev,
                  maxPrice: text.replace(/[^0-9]/g, ""),
                }))
              }
              keyboardType="number-pad"
              placeholder={priceMaxHint}
              placeholderTextColor={colors.disabledText}
              style={styles.priceInput}
              returnKeyType="done"
            />
          </View>
        </View>
      </Section>

      <Section title="Highlights">
        <View style={styles.chipWrap}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: draft.isOnSale }}
            onPress={() => {
              triggerHaptic("selection");
              setDraft((prev) => ({ ...prev, isOnSale: !prev.isOnSale }));
            }}
            style={[styles.chip, draft.isOnSale && styles.chipActive]}
          >
            {draft.isOnSale ? (
              <GradientSurface
                colors={gradients.yellowCta}
                direction="horizontal"
                borderRadius={radius.full}
              />
            ) : null}
            <Text
              style={[styles.chipText, draft.isOnSale && styles.chipTextActive]}
            >
              On Sale
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: draft.isTrending }}
            onPress={() => {
              triggerHaptic("selection");
              setDraft((prev) => ({ ...prev, isTrending: !prev.isTrending }));
            }}
            style={[styles.chip, draft.isTrending && styles.chipActive]}
          >
            {draft.isTrending ? (
              <GradientSurface
                colors={gradients.yellowCta}
                direction="horizontal"
                borderRadius={radius.full}
              />
            ) : null}
            <Text
              style={[
                styles.chipText,
                draft.isTrending && styles.chipTextActive,
              ]}
            >
              Trending
            </Text>
          </Pressable>
        </View>
      </Section>

      {supportsFacetLists && facets?.sizes?.length ? (
        <Section title="Size">
          <View style={styles.chipWrap}>
            {facets.sizes.map((size) => {
              const active = draft.size.includes(size);
              return (
                <Pressable
                  key={size}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: active }}
                  onPress={() => {
                    triggerHaptic("selection");
                    setDraft((prev) => ({
                      ...prev,
                      size: toggleFilterValue(prev.size, size),
                    }));
                  }}
                  style={[styles.sizeChip, active && styles.chipActive]}
                >
                  {active ? (
                    <GradientSurface
                      colors={gradients.yellowCta}
                      direction="horizontal"
                      borderRadius={radius.lg}
                    />
                  ) : null}
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {size}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Section>
      ) : null}

      {supportsFacetLists && facets?.colors?.length ? (
        <Section title="Color">
          <View style={styles.chipWrap}>
            {facets.colors.map((colorName) => {
              const active = draft.color.includes(colorName);
              const dotHex = resolveColorDot(colorName);
              return (
                <Pressable
                  key={colorName}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: active }}
                  onPress={() => {
                    triggerHaptic("selection");
                    setDraft((prev) => ({
                      ...prev,
                      color: toggleFilterValue(prev.color, colorName),
                    }));
                  }}
                  style={[styles.colorChip, active && styles.chipActive]}
                >
                  {active ? (
                    <GradientSurface
                      colors={gradients.yellowCta}
                      direction="horizontal"
                      borderRadius={radius.full}
                    />
                  ) : null}
                  {dotHex ? (
                    <View
                      style={[
                        styles.colorDot,
                        { backgroundColor: dotHex },
                        dotHex === "#FFFFFF" && styles.colorDotLight,
                      ]}
                    />
                  ) : null}
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {colorName}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Section>
      ) : null}

      {supportsFacetLists && facets?.brands?.length ? (
        <Section title="Brand">
          <View style={styles.brandList}>
            {facets.brands.map((brand) => {
              const active = draft.brand.includes(brand.slug);
              return (
                <Pressable
                  key={brand._id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: active }}
                  onPress={() => {
                    triggerHaptic("selection");
                    setDraft((prev) => ({
                      ...prev,
                      brand: toggleFilterValue(prev.brand, brand.slug),
                    }));
                  }}
                  style={[styles.brandRow, active && styles.brandRowActive]}
                >
                  <Text
                    style={[
                      styles.brandName,
                      active && styles.brandNameActive,
                    ]}
                  >
                    {brand.name}
                  </Text>
                  <View
                    style={[styles.checkbox, active && styles.checkboxActive]}
                  >
                    {active ? (
                      <Check size={12} color={colors.white} strokeWidth={2.6} />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Section>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  section: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSoft,
    paddingVertical: spacing.md,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 2,
  },
  sectionTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12,
    letterSpacing: 1.1,
    textTransform: "uppercase",
    color: colors.foreground,
  },
  chevronOpen: {
    transform: [{ rotate: "180deg" }],
  },
  sectionBody: {
    marginTop: spacing.md,
  },
  priceGrid: {
    flexDirection: "row",
    gap: spacing.md,
  },
  priceField: {
    flex: 1,
    gap: spacing.xs,
  },
  inputLabel: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11,
    color: colors.brandStone,
  },
  priceInput: {
    height: 44,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceWarm,
    paddingHorizontal: spacing.md,
    fontFamily: typography.fontFamily.medium,
    fontSize: 14,
    color: colors.foreground,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md + 2,
    paddingVertical: 9,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceWarm,
    overflow: "hidden",
  },
  sizeChip: {
    minWidth: 50,
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceWarm,
    overflow: "hidden",
  },
  colorChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: 9,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceWarm,
    overflow: "hidden",
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: radius.full,
  },
  colorDotLight: {
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.brandYellow,
    ...shadows.xs,
  },
  chipText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12.5,
    color: colors.foreground,
  },
  chipTextActive: {
    color: colors.black,
    fontFamily: typography.fontFamily.bold,
  },
  brandList: {
    gap: spacing.xs + 2,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.sm + 3,
    paddingHorizontal: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceWarm,
  },
  brandRowActive: {
    backgroundColor: colors.white,
    ...shadows.xs,
  },
  brandName: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 13.5,
    color: colors.foreground,
  },
  brandNameActive: {
    fontFamily: typography.fontFamily.bold,
    color: colors.black,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.brandStone,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  checkboxActive: {
    backgroundColor: colors.black,
    borderColor: colors.black,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  clearBtn: {
    height: 48,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  clearDisabled: {
    opacity: 0.45,
  },
  clearBtnText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 13,
    color: colors.foreground,
  },
  clearBtnTextDisabled: {
    color: colors.disabledText,
  },
  applyWrap: {
    flex: 1,
  },
  pressed: {
    opacity: 0.78,
  },
});
