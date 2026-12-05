import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Banknote, RotateCcw, Sparkles, Truck } from "lucide-react-native";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";

const PERKS = [
  {
    id: "shipping",
    icon: Truck,
    title: "Free Shipping",
    subtitle: "On qualifying orders",
  },
  {
    id: "cod",
    icon: Banknote,
    title: "Cash on Delivery",
    subtitle: "Pay at your doorstep",
  },
  {
    id: "returns",
    icon: RotateCcw,
    title: "Easy 7-Day Returns",
    subtitle: "Hassle-free doorstep pickup",
  },
  {
    id: "styles",
    icon: Sparkles,
    title: "100K+ Trendy Styles",
    subtitle: "Fresh fast-fashion drops",
  },
] as const;

/**
 * Elevated 2x2 trust perks grid tailored for mobile shopping cards.
 */
function HomePerksStripComponent() {
  return (
    <View style={styles.section}>
      <View style={styles.grid}>
        {PERKS.map((perk) => {
          const Icon = perk.icon;
          return (
            <View key={perk.id} style={styles.card}>
              <View style={styles.iconCircle}>
                <GradientSurface
                  colors={gradients.amberSoftWash}
                  direction="diagonal"
                  borderRadius={radius.full}
                />
                <Icon size={17} color={colors.brandInk} strokeWidth={2} />
              </View>
              <View style={styles.copy}>
                <Text style={styles.title} numberOfLines={1}>
                  {perk.title}
                </Text>
                <Text style={styles.subtitle} numberOfLines={2}>
                  {perk.subtitle}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export const HomePerksStrip = memo(HomePerksStripComponent);

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm + 2,
  },
  card: {
    flexBasis: "47%",
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing.md,
    ...shadows.card,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 11.5,
    color: colors.foreground,
  },
  subtitle: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 10.5,
    color: colors.brandStone,
    marginTop: 1,
  },
});
