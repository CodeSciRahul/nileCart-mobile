import { useId } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

export type GradientDirection = "horizontal" | "vertical" | "diagonal";

type Props = {
  colors: readonly string[];
  direction?: GradientDirection;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
};

const COORDS: Record<
  GradientDirection,
  { x1: string; y1: string; x2: string; y2: string }
> = {
  horizontal: { x1: "0%", y1: "50%", x2: "100%", y2: "50%" },
  vertical: { x1: "50%", y1: "0%", x2: "50%", y2: "100%" },
  diagonal: { x1: "0%", y1: "0%", x2: "100%", y2: "100%" },
};

const RGBA_RE =
  /^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([0-9]*\.?[0-9]+)\s*\)$/i;

function parseStopColor(stopColor: string): { color: string; opacity: number } {
  const match = RGBA_RE.exec(stopColor.trim());
  if (!match) {
    return { color: stopColor, opacity: 1 };
  }
  const [, r, g, b, a] = match;
  const opacity = Math.min(Math.max(Number(a), 0), 1);
  return { color: `rgb(${r}, ${g}, ${b})`, opacity };
}

/**
 * Hardware-accelerated SVG linear gradient backdrop powered by react-native-svg.
 * Safe for both iOS & Android without requiring extra native linear-gradient linking.
 */
export function GradientSurface({
  colors,
  direction = "diagonal",
  borderRadius = 0,
  style,
}: Props) {
  const rawId = useId();
  const gradientId = `grad-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const coords = COORDS[direction];
  const stopCount = Math.max(colors.length - 1, 1);

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        borderRadius > 0 && { borderRadius, overflow: "hidden" },
        style,
      ]}
    >
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient
            id={gradientId}
            x1={coords.x1}
            y1={coords.y1}
            x2={coords.x2}
            y2={coords.y2}
          >
            {colors.map((stopColor, index) => {
              const parsed = parseStopColor(stopColor);
              return (
                <Stop
                  key={`${gradientId}-${index}`}
                  offset={`${Math.round((index / stopCount) * 100)}%`}
                  stopColor={parsed.color}
                  stopOpacity={parsed.opacity}
                />
              );
            })}
          </LinearGradient>
        </Defs>
        <Rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          rx={borderRadius}
          ry={borderRadius}
          fill={`url(#${gradientId})`}
        />
      </Svg>
    </View>
  );
}

