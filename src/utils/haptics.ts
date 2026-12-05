import { Platform } from "react-native";

export type HapticStyle =
  | "selection"
  | "light"
  | "medium"
  | "success"
  | "warning"
  | "error";

/**
 * Shared Reanimated spring presets for cohesive native tactile motion.
 */
export const SPRING_SNAPPY = {
  damping: 18,
  stiffness: 340,
  mass: 0.7,
} as const;

export const SPRING_GENTLE = {
  damping: 22,
  stiffness: 220,
  mass: 0.85,
} as const;

export const SPRING_POP = {
  damping: 11,
  stiffness: 420,
  mass: 0.65,
} as const;

type OptionalExpoHaptics = {
  selectionAsync?: () => Promise<void>;
  impactAsync?: (style: string) => Promise<void>;
  notificationAsync?: (type: string) => Promise<void>;
};

let cachedHaptics: OptionalExpoHaptics | null | undefined;

function getOptionalHaptics(): OptionalExpoHaptics | null {
  if (cachedHaptics !== undefined) return cachedHaptics;
  try {
    // Only invokes if native expo-haptics module is present in the binary.
    const { NativeModulesProxy } = require("expo-modules-core") as {
      NativeModulesProxy?: Record<string, OptionalExpoHaptics>;
    };
    const mod = NativeModulesProxy?.ExpoHaptics ?? null;
    cachedHaptics = mod;
    return mod;
  } catch {
    cachedHaptics = null;
    return null;
  }
}

/**
 * Best-effort native haptic trigger. Uses ExpoHaptics native module when
 * compiled into the binary and degrades silently when absent (never throws
 * Android VIBRATE SecurityException or blocks JS).
 */
export function triggerHaptic(style: HapticStyle = "light"): void {
  if (Platform.OS === "web") return;
  try {
    const haptics = getOptionalHaptics();
    if (!haptics) return;

    if (style === "selection") {
      void haptics.selectionAsync?.();
      return;
    }
    if (style === "success" || style === "warning" || style === "error") {
      void haptics.notificationAsync?.(style);
      return;
    }
    void haptics.impactAsync?.(style);
  } catch {
    /* Non-fatal when device haptics or module are unavailable */
  }
}

