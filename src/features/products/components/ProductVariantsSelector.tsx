import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AlertCircle, Check, Minus, Plus, Ruler } from "lucide-react-native";
import { colors, radius, typography } from "@/theme";
import type { ProductVariant } from "@/types/models";
import { getStockState, isColorLight } from "@/utils/product";
import { SizeGuideModal } from "./SizeGuideModal";

type ColorGroup = {
  key: string;
  color: string;
  colorHex: string;
  variants: ProductVariant[];
};

type Props = {
  colorGroups: ColorGroup[];
  selectedColorKey?: string;
  onSelectColor: (key: string) => void;
  sizeVariants: ProductVariant[];
  selectedSku: string | null;
  activeVariant?: ProductVariant | null;
  onSelectSku: (sku: string) => void;
  quantity: number;
  maxQuantity: number;
  onChangeQuantity: (qty: number) => void;
};

export function ProductVariantsSelector({
  colorGroups,
  selectedColorKey,
  onSelectColor,
  sizeVariants,
  selectedSku,
  activeVariant,
  onSelectSku,
  quantity,
  maxQuantity,
  onChangeQuantity,
}: Props) {
  const [sizeGuideVisible, setSizeGuideVisible] = useState(false);

  const selectedColorGroup =
    colorGroups.find((c) => c.key === selectedColorKey) || colorGroups[0];
  const stockInfo = getStockState(activeVariant?.stock);

  const hasColorSection = colorGroups.length > 0;
  const hasSizeSection = sizeVariants.some((v) => Boolean(v.size));

  if (!hasColorSection && !hasSizeSection && !activeVariant) {
    return null;
  }

  return (
    <View style={styles.container}>
      {/* Color Swatch Row */}
      {hasColorSection ? (
        <View style={styles.section}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>
              Color:{" "}
              <Text style={styles.labelValue}>
                {selectedColorGroup?.color || "Default"}
              </Text>
            </Text>
            {colorGroups.length > 1 ? (
              <Text style={styles.optionCount}>
                {colorGroups.length} options
              </Text>
            ) : null}
          </View>

          <View style={styles.swatchesRow}>
            {colorGroups.map((group) => {
              const selected =
                group.key === (selectedColorKey || colorGroups[0]?.key);
              const colorInStock = group.variants.some(
                (v) => (Number(v.stock) || 0) > 0
              );
              const lightSwatch = isColorLight(group.colorHex);

              return (
                <Pressable
                  key={group.key}
                  onPress={() => onSelectColor(group.key)}
                  style={[
                    styles.swatchOuter,
                    selected && styles.swatchOuterActive,
                    !colorInStock && styles.swatchOuterOos,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Select color ${group.color}${!colorInStock ? " (out of stock)" : ""}`}
                >
                  <View
                    style={[
                      styles.swatchFill,
                      { backgroundColor: group.colorHex || "#d4d4d4" },
                      lightSwatch && styles.swatchLightBorder,
                    ]}
                  >
                    {selected ? (
                      <Check
                        size={14}
                        color={lightSwatch ? colors.brandInk : colors.white}
                        strokeWidth={3}
                      />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Size Chips Row */}
      {hasSizeSection ? (
        <View style={styles.section}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>
              Select Size
              {activeVariant?.size ? (
                <Text style={styles.labelValue}>: {activeVariant.size}</Text>
              ) : null}
            </Text>
            <Pressable
              hitSlop={8}
              onPress={() => setSizeGuideVisible(true)}
              style={styles.sizeGuideBtn}
              accessibilityRole="button"
              accessibilityLabel="Open size guide"
            >
              <Ruler size={13} color={colors.foreground} />
              <Text style={styles.sizeGuideText}>Size Guide</Text>
            </Pressable>
          </View>

          <View style={styles.sizesRow}>
            {sizeVariants.map((variant) => {
              const stock = Number(variant.stock) || 0;
              const outOfStock = stock <= 0;
              const lowStock = stock > 0 && stock <= 5;
              const isSelected =
                (selectedSku || activeVariant?.sku) === variant.sku;

              return (
                <Pressable
                  key={variant.sku}
                  onPress={() => onSelectSku(variant.sku)}
                  style={[
                    styles.sizeChip,
                    isSelected && styles.sizeChipSelected,
                    outOfStock && styles.sizeChipOos,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Size ${variant.size || "One Size"}${outOfStock ? ", out of stock" : ""}`}
                >
                  <Text
                    style={[
                      styles.sizeText,
                      isSelected && styles.sizeTextSelected,
                      outOfStock && styles.sizeTextOos,
                    ]}
                  >
                    {variant.size || "One Size"}
                  </Text>
                  {lowStock ? (
                    <Text
                      style={[
                        styles.lowStockPill,
                        isSelected && styles.lowStockPillSelected,
                      ]}
                    >
                      {stock} left
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Quantity Stepper Row (Website Parity) */}
      <View style={styles.quantitySection}>
        <Text style={styles.label}>Quantity</Text>
        <View style={styles.quantityRight}>
          {stockInfo.key !== "oos" && maxQuantity > 0 ? (
            <Text style={styles.maxQtyHint}>
              {stockInfo.key === "available"
                ? `In stock (${Number(activeVariant?.stock) || maxQuantity})`
                : stockInfo.label}
            </Text>
          ) : null}
          <View
            style={[
              styles.stepperBox,
              stockInfo.key === "oos" && styles.stepperDisabled,
            ]}
          >
            <Pressable
              onPress={() => onChangeQuantity(Math.max(1, quantity - 1))}
              disabled={stockInfo.key === "oos" || quantity <= 1}
              hitSlop={6}
              style={styles.stepBtn}
              accessibilityRole="button"
              accessibilityLabel="Decrease quantity"
            >
              <Minus
                size={15}
                color={
                  stockInfo.key === "oos" || quantity <= 1
                    ? colors.disabledText
                    : colors.foreground
                }
              />
            </Pressable>
            <Text style={styles.qtyValue}>{quantity}</Text>
            <Pressable
              onPress={() =>
                onChangeQuantity(Math.min(maxQuantity, quantity + 1))
              }
              disabled={stockInfo.key === "oos" || quantity >= maxQuantity}
              hitSlop={6}
              style={styles.stepBtn}
              accessibilityRole="button"
              accessibilityLabel="Increase quantity"
            >
              <Plus
                size={15}
                color={
                  stockInfo.key === "oos" || quantity >= maxQuantity
                    ? colors.disabledText
                    : colors.foreground
                }
              />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Low Stock or Out-of-Stock Urgency Feedback */}
      {stockInfo.key === "low" && stockInfo.urgency ? (
        <View style={styles.urgencyRow}>
          <View style={styles.urgencyDot} />
          <Text style={styles.urgencyText}>{stockInfo.urgency}</Text>
        </View>
      ) : null}

      {stockInfo.key === "oos" ? (
        <View style={styles.oosNotice}>
          <AlertCircle size={15} color={colors.error} />
          <Text style={styles.oosNoticeText}>
            Selected option is currently out of stock. Pick another size or color.
          </Text>
        </View>
      ) : null}

      <SizeGuideModal
        visible={sizeGuideVisible}
        onClose={() => setSizeGuideVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    backgroundColor: colors.card,
    gap: 16,
  },
  section: {
    gap: 10,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  labelValue: {
    fontFamily: typography.fontFamily.semibold,
    color: colors.foreground,
  },
  optionCount: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  swatchesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  swatchOuter: {
    width: 38,
    height: 38,
    borderRadius: 19,
    padding: 3,
    borderWidth: 1.5,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  swatchOuterActive: {
    borderColor: colors.primary,
  },
  swatchOuterOos: {
    opacity: 0.45,
  },
  swatchFill: {
    width: "100%",
    height: "100%",
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  swatchLightBorder: {
    borderWidth: 1,
    borderColor: colors.border,
  },
  sizeGuideBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 3,
    paddingHorizontal: 6,
  },
  sizeGuideText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.foreground,
    textDecorationLine: "underline",
  },
  sizesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
  },
  sizeChip: {
    minWidth: 58,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  sizeChipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  sizeChipOos: {
    borderColor: colors.border,
    backgroundColor: colors.surface,
    opacity: 0.52,
  },
  sizeText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13.5,
    color: colors.foreground,
  },
  sizeTextSelected: {
    color: colors.primaryForeground,
  },
  sizeTextOos: {
    textDecorationLine: "line-through",
    color: colors.textSecondary,
  },
  lowStockPill: {
    marginTop: 2,
    fontFamily: typography.fontFamily.medium,
    fontSize: 9.5,
    color: colors.urgency,
  },
  lowStockPillSelected: {
    color: colors.brandYellow,
  },
  urgencyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: colors.warningLight,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  urgencyDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.urgency,
  },
  urgencyText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.warning,
  },
  oosNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.destructiveLight,
    borderWidth: 1,
    borderColor: colors.destructiveBorder,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  oosNoticeText: {
    flex: 1,
    fontFamily: typography.fontFamily.medium,
    fontSize: 12,
    color: colors.error,
    lineHeight: 17,
  },
  quantitySection: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 4,
  },
  quantityRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  maxQtyHint: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 11.5,
    color: colors.success,
  },
  stepperBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    height: 36,
  },
  stepperDisabled: {
    opacity: 0.48,
  },
  stepBtn: {
    width: 34,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  qtyValue: {
    minWidth: 28,
    textAlign: "center",
    fontFamily: typography.fontFamily.bold,
    fontSize: 14,
    color: colors.foreground,
  },
});
