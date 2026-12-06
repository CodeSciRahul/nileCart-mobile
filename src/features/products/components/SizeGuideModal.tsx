import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Info } from "lucide-react-native";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { triggerHaptic } from "@/utils/haptics";
import { colors, radius, shadows, typography } from "@/theme";

type Props = {
  visible: boolean;
  onClose: () => void;
};

type Unit = "in" | "cm";

const SIZE_CHART = [
  { size: "XS", bust: { in: "32-34", cm: "81-86" }, waist: { in: "24-26", cm: "61-66" }, hip: { in: "34-36", cm: "86-91" }, length: { in: "38.5", cm: "98" } },
  { size: "S", bust: { in: "34-36", cm: "86-91" }, waist: { in: "26-28", cm: "66-71" }, hip: { in: "36-38", cm: "91-96" }, length: { in: "39.4", cm: "100" } },
  { size: "M", bust: { in: "36-38", cm: "91-96" }, waist: { in: "28-30", cm: "71-76" }, hip: { in: "38-40", cm: "96-101" }, length: { in: "40.2", cm: "102" } },
  { size: "L", bust: { in: "38-40", cm: "96-101" }, waist: { in: "30-32", cm: "76-81" }, hip: { in: "40-42", cm: "101-106" }, length: { in: "41.0", cm: "104" } },
  { size: "XL", bust: { in: "40-43", cm: "101-109" }, waist: { in: "32-35", cm: "81-89" }, hip: { in: "42-45", cm: "106-114" }, length: { in: "41.7", cm: "106" } },
  { size: "XXL", bust: { in: "43-46", cm: "109-117" }, waist: { in: "35-38", cm: "89-96" }, hip: { in: "45-48", cm: "114-122" }, length: { in: "42.5", cm: "108" } },
];

export function SizeGuideModal({ visible, onClose }: Props) {
  const [unit, setUnit] = useState<Unit>("cm");

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Size Guide"
      subtitle="Body measurements & fit guidance"
      maxHeightPct="84%"
    >
      <View style={styles.content}>
        <View style={styles.unitSwitcher}>
          <Pressable
            onPress={() => {
              triggerHaptic("selection");
              setUnit("cm");
            }}
            style={[styles.unitTab, unit === "cm" && styles.unitTabActive]}
          >
            <Text
              style={[
                styles.unitLabel,
                unit === "cm" && styles.unitLabelActive,
              ]}
            >
              Centimeters (cm)
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              triggerHaptic("selection");
              setUnit("in");
            }}
            style={[styles.unitTab, unit === "in" && styles.unitTabActive]}
          >
            <Text
              style={[
                styles.unitLabel,
                unit === "in" && styles.unitLabelActive,
              ]}
            >
              Inches (in)
            </Text>
          </Pressable>
        </View>

        <View style={styles.tableContainer}>
          <View style={styles.tableHeader}>
            <Text style={[styles.th, styles.colSize]}>Size</Text>
            <Text style={styles.th}>Bust</Text>
            <Text style={styles.th}>Waist</Text>
            <Text style={styles.th}>Hip</Text>
            <Text style={styles.th}>Length</Text>
          </View>

          {SIZE_CHART.map((row, index) => (
            <View
              key={row.size}
              style={[
                styles.tableRow,
                index % 2 === 1 && styles.tableRowAlt,
              ]}
            >
              <Text style={[styles.td, styles.colSize, styles.tdBold]}>
                {row.size}
              </Text>
              <Text style={styles.td}>{row.bust[unit]}</Text>
              <Text style={styles.td}>{row.waist[unit]}</Text>
              <Text style={styles.td}>{row.hip[unit]}</Text>
              <Text style={styles.td}>{row.length[unit]}</Text>
            </View>
          ))}
        </View>

        <View style={styles.fitBox}>
          <View style={styles.fitHeader}>
            <Info size={16} color={colors.warning} />
            <Text style={styles.fitTitle}>Nilescart Fit Recommendation</Text>
          </View>
          <Text style={styles.fitText}>
            • Regular fit: Fits true to size. If you prefer a relaxed or oversized drape, we recommend ordering one size up.
          </Text>
          <Text style={styles.fitText}>
            • Stretch: Medium stretch fabric tailored to adapt to individual body silhouettes.
          </Text>
        </View>

        <View style={styles.measureBox}>
          <Text style={styles.measureTitle}>How to measure</Text>
          <Text style={styles.measureStep}>
            <Text style={styles.measureStepBold}>1. Bust: </Text>
            Measure across the fullest part of your chest with arms relaxed.
          </Text>
          <Text style={styles.measureStep}>
            <Text style={styles.measureStepBold}>2. Waist: </Text>
            Measure around your natural waistline, keeping the tape comfortably loose.
          </Text>
          <Text style={styles.measureStep}>
            <Text style={styles.measureStepBold}>3. Hips: </Text>
            Measure around the fullest part of your hips and seat.
          </Text>
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
  },
  unitSwitcher: {
    flexDirection: "row",
    backgroundColor: colors.surfaceWarm,
    padding: 4,
    borderRadius: radius.xl,
  },
  unitTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: radius.lg,
  },
  unitTabActive: {
    backgroundColor: colors.brandWhite,
    ...shadows.xs,
  },
  unitLabel: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.size.xs,
    color: colors.brandGray,
  },
  unitLabelActive: {
    fontFamily: typography.fontFamily.bold,
    color: colors.foreground,
  },
  tableContainer: {
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceWarm,
    overflow: "hidden",
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: colors.brandInk,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  th: {
    flex: 1,
    fontFamily: typography.fontFamily.bold,
    fontSize: 11.5,
    color: colors.brandYellow,
    textAlign: "center",
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: "center",
  },
  tableRowAlt: {
    backgroundColor: "rgba(255, 255, 255, 0.55)",
  },
  td: {
    flex: 1,
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    color: colors.foreground,
    textAlign: "center",
  },
  colSize: {
    flex: 0.8,
  },
  tdBold: {
    fontFamily: typography.fontFamily.bold,
  },
  fitBox: {
    backgroundColor: colors.warningLight,
    padding: 14,
    borderRadius: radius.xl,
    gap: 6,
  },
  fitHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 2,
  },
  fitTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.xs,
    color: colors.warning,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  fitText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    color: colors.foreground,
    lineHeight: 18,
  },
  measureBox: {
    gap: 6,
    paddingTop: 2,
  },
  measureTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.sm,
    color: colors.foreground,
    marginBottom: 2,
  },
  measureStep: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    color: colors.brandGray,
    lineHeight: 18,
  },
  measureStepBold: {
    fontFamily: typography.fontFamily.bold,
    color: colors.foreground,
  },
});
