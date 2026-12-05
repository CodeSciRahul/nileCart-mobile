import { Pressable, StyleSheet, Text, View } from "react-native";
import { Sparkles, X } from "lucide-react-native";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { colors, gradients, spacing, typography } from "@/theme";

type Props = {
  message?: string | null;
  dismissible?: boolean;
  onDismiss?: () => void;
};

/**
 * Top announcement ribbon matching backend announcement banner with warm obsidian gradient.
 */
export function HomeAnnouncementBar({
  message,
  dismissible = false,
  onDismiss,
}: Props) {
  const displayMessage = message?.trim() || "EASY RETURNS / FREE PICK UP";

  return (
    <View style={styles.bar}>
      <GradientSurface colors={gradients.obsidianPromo} direction="horizontal" />
      <View style={styles.centerRow}>
        <Sparkles size={11} color={colors.brandYellow} strokeWidth={2.2} />
        <Text style={styles.text} numberOfLines={1}>
          {displayMessage}
        </Text>
      </View>
      {dismissible && onDismiss ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss announcement"
          hitSlop={10}
          onPress={onDismiss}
          style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
        >
          <X size={13} color={colors.white} strokeWidth={2.2} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.brandInk,
    minHeight: 30,
    paddingHorizontal: spacing["3xl"],
    paddingVertical: 6,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
  },
  centerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  text: {
    fontFamily: typography.fontFamily.extrabold,
    fontSize: 10.5,
    letterSpacing: 1.25,
    textTransform: "uppercase",
    color: colors.brandYellow,
    textAlign: "center",
  },
  closeBtn: {
    position: "absolute",
    right: spacing.sm,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    paddingHorizontal: spacing.xs,
  },
  pressed: {
    opacity: 0.7,
  },
});
