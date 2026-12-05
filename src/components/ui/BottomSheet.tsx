import { useEffect } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { X } from "lucide-react-native";
import { SPRING_GENTLE, triggerHaptic } from "@/utils/haptics";
import { colors, radius, shadows, spacing, typography } from "@/theme";

type Props = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  headerLeft?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  scrollable?: boolean;
  maxHeightPct?: `${number}%`;
  sheetStyle?: StyleProp<ViewStyle>;
};

/**
 * Native bottom sheet with swipe-down handle dismiss gesture, spring motion,
 * safe-area insets, and cross-platform keyboard avoidance.
 */
export function BottomSheet({
  visible,
  onClose,
  title,
  subtitle,
  headerLeft,
  children,
  footer,
  scrollable = true,
  maxHeightPct = "88%",
  sheetStyle,
}: Props) {
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      translateY.value = 28;
      translateY.value = withSpring(0, SPRING_GENTLE);
      triggerHaptic("selection");
    }
  }, [translateY, visible]);

  const handleClose = () => {
    triggerHaptic("light");
    onClose();
  };

  const panGesture = Gesture.Pan()
    .activeOffsetY(8)
    .onUpdate((event) => {
      if (event.translationY > 0) {
        translateY.value = event.translationY;
      }
    })
    .onEnd((event) => {
      if (event.translationY > 90 || event.velocityY > 650) {
        translateY.value = withTiming(400, { duration: 180 }, (finished) => {
          if (finished) {
            runOnJS(handleClose)();
          }
        });
      } else {
        translateY.value = withSpring(0, SPRING_GENTLE);
      }
    });

  const animatedSheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <GestureHandlerRootView style={styles.overlay}>
        <Pressable
          accessibilityLabel="Close bottom sheet"
          accessibilityRole="button"
          onPress={handleClose}
          style={styles.backdrop}
        />

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={[styles.keyboardWrap, { maxHeight: maxHeightPct }]}
        >
          <Animated.View
            style={[styles.sheet, sheetStyle, animatedSheetStyle]}
            accessibilityViewIsModal
          >
            <GestureDetector gesture={panGesture}>
              <View>
                <View style={styles.handleRow}>
                  <View style={styles.handle} />
                </View>

                {(title || subtitle) && (
                  <View style={styles.header}>
                    <View style={styles.headerLeftWrap}>
                      {headerLeft}
                      <View style={styles.headerText}>
                        {title ? <Text style={styles.title}>{title}</Text> : null}
                        {subtitle ? (
                          <Text style={styles.subtitle}>{subtitle}</Text>
                        ) : null}
                      </View>
                    </View>
                    <Pressable
                      accessibilityLabel="Close"
                      accessibilityRole="button"
                      hitSlop={10}
                      onPress={handleClose}
                      style={({ pressed }) => [
                        styles.closeBtn,
                        pressed && styles.pressed,
                      ]}
                    >
                      <X size={17} color={colors.foreground} strokeWidth={2.2} />
                    </Pressable>
                  </View>
                )}
              </View>
            </GestureDetector>

            {scrollable ? (
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={[
                  styles.scrollContent,
                  !footer && { paddingBottom: Math.max(insets.bottom, spacing.lg) },
                ]}
              >
                {children}
              </ScrollView>
            ) : (
              <View
                style={[
                  styles.staticContent,
                  !footer && { paddingBottom: Math.max(insets.bottom, spacing.lg) },
                ]}
              >
                {children}
              </View>
            )}

            {footer ? (
              <View
                style={[
                  styles.footer,
                  { paddingBottom: Math.max(insets.bottom, spacing.md) },
                ]}
              >
                {footer}
              </View>
            ) : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(17, 17, 17, 0.52)",
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  keyboardWrap: {
    width: "100%",
  },
  sheet: {
    backgroundColor: colors.brandWhite,
    borderTopLeftRadius: radius["3xl"],
    borderTopRightRadius: radius["3xl"],
    overflow: "hidden",
    maxHeight: "100%",
    ...shadows.floating,
  },
  handleRow: {
    alignItems: "center",
    paddingTop: spacing.sm + 4,
    paddingBottom: spacing.xs + 2,
  },
  handle: {
    width: 42,
    height: 4.5,
    borderRadius: radius.full,
    backgroundColor: colors.brandSand,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSoft,
  },
  headerLeftWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.lg,
    color: colors.foreground,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.mutedForeground,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.94 }],
  },
  scrollContent: {
    padding: spacing.lg,
  },
  staticContent: {
    padding: spacing.lg,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderSoft,
    backgroundColor: colors.brandWhite,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
});
