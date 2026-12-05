import { useEffect } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { X } from "lucide-react-native";
import { SPRING_SNAPPY, triggerHaptic } from "@/utils/haptics";
import { colors, radius, shadows, spacing, typography } from "@/theme";

type Props = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  showCloseButton?: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
};

/**
 * Elevated native alert/confirmation dialog with spring scale transition.
 */
export function AppDialog({
  visible,
  onClose,
  title,
  description,
  showCloseButton = true,
  children,
  footer,
  contentStyle,
}: Props) {
  const scale = useSharedValue(0.94);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      scale.value = 0.94;
      opacity.value = 0;
      scale.value = withSpring(1, SPRING_SNAPPY);
      opacity.value = withTiming(1, { duration: 150 });
      triggerHaptic("selection");
    }
  }, [opacity, scale, visible]);

  const cardAnimStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityLabel="Close dialog"
          accessibilityRole="button"
          onPress={onClose}
          style={styles.backdrop}
        />

        <Animated.View
          style={[styles.card, contentStyle, cardAnimStyle]}
          accessibilityViewIsModal
        >
          {(title || showCloseButton) && (
            <View style={styles.header}>
              <View style={styles.headerCopy}>
                {title ? <Text style={styles.title}>{title}</Text> : null}
                {description ? (
                  <Text style={styles.description}>{description}</Text>
                ) : null}
              </View>
              {showCloseButton ? (
                <Pressable
                  accessibilityLabel="Close"
                  accessibilityRole="button"
                  hitSlop={10}
                  onPress={onClose}
                  style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
                >
                  <X size={17} color={colors.foreground} strokeWidth={2.2} />
                </Pressable>
              ) : null}
            </View>
          )}

          <View style={styles.body}>{children}</View>

          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(17, 17, 17, 0.52)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: colors.popover,
    borderRadius: radius["2xl"],
    overflow: "hidden",
    ...shadows.floating,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
  },
  headerCopy: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.lg,
    color: colors.popoverForeground,
    letterSpacing: -0.25,
  },
  description: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: colors.mutedForeground,
    lineHeight: 20,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceWarm,
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.94 }],
  },
  body: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },
});
