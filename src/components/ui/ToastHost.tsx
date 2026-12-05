import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { AlertCircle, CheckCircle2, X } from "lucide-react-native";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { SPRING_SNAPPY, triggerHaptic } from "@/utils/haptics";
import { useUiStore } from "@/store/uiStore";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";

export function ToastHost() {
  const toast = useUiStore((s) => s.toast);
  const clearToast = useUiStore((s) => s.clearToast);
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(-64);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (!toast) return;
    translateY.value = -48;
    opacity.value = 0;
    translateY.value = withSpring(0, SPRING_SNAPPY);
    opacity.value = withTiming(1, { duration: 180 });
    triggerHaptic(toast.type === "error" ? "error" : "success");

    const id = setTimeout(clearToast, 3000);
    return () => clearTimeout(id);
  }, [clearToast, opacity, toast, translateY]);

  const swipeUpGesture = Gesture.Pan()
    .activeOffsetY(-8)
    .onEnd((event) => {
      if (event.translationY < -20 || event.velocityY < -400) {
        translateY.value = withTiming(-80, { duration: 140 }, (finished) => {
          if (finished) {
            runOnJS(clearToast)();
          }
        });
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  if (!toast) return null;

  const isError = toast.type === "error";

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { top: insets.top + spacing.sm }]}
    >
      <GestureDetector gesture={swipeUpGesture}>
        <Animated.View style={[styles.animWrap, animatedStyle]}>
          <Pressable
            accessibilityRole="alert"
            onPress={clearToast}
            style={[
              styles.toast,
              isError ? styles.toastError : styles.toastSuccess,
            ]}
          >
            {!isError ? (
              <GradientSurface
                colors={gradients.obsidianPromo}
                direction="horizontal"
                borderRadius={radius["2xl"]}
              />
            ) : null}

            <View
              style={[
                styles.iconPill,
                isError ? styles.iconPillError : styles.iconPillSuccess,
              ]}
            >
              {isError ? (
                <AlertCircle size={16} color={colors.white} strokeWidth={2.3} />
              ) : (
                <CheckCircle2
                  size={16}
                  color={colors.brandYellow}
                  strokeWidth={2.3}
                />
              )}
            </View>

            <Text style={styles.text} numberOfLines={3}>
              {toast.message}
            </Text>

            <View style={styles.closeHint}>
              <X size={14} color="rgba(255, 255, 255, 0.7)" strokeWidth={2.2} />
            </View>
          </Pressable>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 100,
    alignItems: "center",
  },
  animWrap: {
    width: "100%",
    maxWidth: 460,
  },
  toast: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
    borderRadius: radius["2xl"],
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md,
    overflow: "hidden",
    ...shadows.floating,
  },
  toastSuccess: {
    backgroundColor: colors.brandInk,
  },
  toastError: {
    backgroundColor: colors.error,
  },
  iconPill: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  iconPillSuccess: {
    backgroundColor: "rgba(253, 216, 53, 0.16)",
  },
  iconPillError: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  text: {
    flex: 1,
    color: colors.white,
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13,
    lineHeight: 18,
  },
  closeHint: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
});
