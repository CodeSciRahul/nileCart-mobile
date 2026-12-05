import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { colors, spacing, typography } from "@/theme";

const LETTERS = "nilescart".split("");

type Props = {
  text?: string;
};

/**
 * Native equivalent of nileCart-next-web's NilescartLoader.jsx.
 */
export function NilescartLoader({ text = "Loading contemporary pieces..." }: Props) {
  const waveAnims = useRef(LETTERS.map(() => new Animated.Value(0))).current;
  const barAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const letterLoops = waveAnims.map((anim, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 70),
          Animated.timing(anim, {
            toValue: 1,
            duration: 380,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 500,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.delay(Math.max(0, (LETTERS.length - index) * 55)),
        ])
      )
    );

    const barLoop = Animated.loop(
      Animated.timing(barAnim, {
        toValue: 1,
        duration: 1200,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      })
    );

    letterLoops.forEach((l) => l.start());
    barLoop.start();

    return () => {
      letterLoops.forEach((l) => l.stop());
      barLoop.stop();
    };
  }, [waveAnims, barAnim]);

  const barTranslate = barAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-56, 128],
  });

  return (
    <View style={styles.container} accessibilityRole="progressbar">
      <View style={styles.wordRow}>
        {LETTERS.map((char, index) => {
          const translateY = waveAnims[index]!.interpolate({
            inputRange: [0, 1],
            outputRange: [0, -6],
          });
          return (
            <Animated.Text
              key={`${char}-${index}`}
              style={[styles.letter, { transform: [{ translateY }] }]}
            >
              {char}
            </Animated.Text>
          );
        })}
      </View>

      <View style={styles.track}>
        <Animated.View
          style={[styles.bar, { transform: [{ translateX: barTranslate }] }]}
        />
      </View>

      {text ? <Text style={styles.subtitle}>{text}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing["2xl"],
    paddingHorizontal: spacing.lg,
  },
  wordRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 1,
  },
  letter: {
    fontFamily: typography.fontFamily.black,
    fontSize: 26,
    color: colors.foreground,
    textTransform: "lowercase",
    letterSpacing: -0.6,
  },
  track: {
    marginTop: spacing.md,
    width: 124,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    overflow: "hidden",
  },
  bar: {
    width: 56,
    height: "100%",
    borderRadius: 2,
    backgroundColor: colors.black,
  },
  subtitle: {
    marginTop: spacing.sm + 2,
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    letterSpacing: 2,
    textTransform: "uppercase",
    color: colors.brandStone,
    textAlign: "center",
  },
});

