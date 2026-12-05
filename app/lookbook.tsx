import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { ArrowRight } from "lucide-react-native";
import { colors, radius, spacing, textStyles, typography } from "@/theme";

const FRAMES: Array<{
  src: string;
  title: string;
  href: Href;
  label: string;
}> = [
  {
    src: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=80",
    title: "City light",
    href: "/shop/women",
    label: "Shop women",
  },
  {
    src: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1000&q=80",
    title: "Layered ease",
    href: "/shop/men",
    label: "Shop men",
  },
  {
    src: "https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?auto=format&fit=crop&w=1000&q=80",
    title: "Weekend line",
    href: "/collections",
    label: "All collections",
  },
  {
    src: "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1000&q=80",
    title: "Warm neutrals",
    href: "/shop/accessories",
    label: "Accessories",
  },
];

export default function LookbookRoute() {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing["2xl"] },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.hero}>
        <Text style={styles.heroBrand}>nilescart</Text>
        <Text style={styles.heroTitle}>
          Lookbook — soft light, strong silhouettes
        </Text>
        <Text style={styles.heroSub}>
          Seasonal campaign frames curated for live departments and edits.
        </Text>
        <Pressable
          onPress={() => router.push("/collections")}
          style={styles.heroBtn}
        >
          <Text style={styles.heroBtnText}>Shop the edit</Text>
          <ArrowRight size={14} color={colors.brandInk} />
        </Pressable>
      </View>

      <Text style={styles.kicker}>Frames</Text>
      <Text style={styles.heading}>One story per frame</Text>

      <View style={styles.framesList}>
        {FRAMES.map((frame) => (
          <Pressable
            key={frame.title}
            onPress={() => router.push(frame.href)}
            style={styles.frameCard}
          >
            <Image
              source={{ uri: frame.src }}
              style={styles.frameImg}
              contentFit="cover"
            />
            <View style={styles.frameOverlay}>
              <Text style={styles.frameTitle}>{frame.title}</Text>
              <Text style={styles.frameLabel}>{frame.label} →</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  hero: {
    backgroundColor: colors.brandInk,
    borderRadius: radius.xl,
    padding: spacing["2xl"],
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  heroBrand: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 32,
    color: colors.white,
    letterSpacing: -0.6,
  },
  heroTitle: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 17,
    color: colors.white,
  },
  heroSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 13,
    color: "rgba(255,255,255,0.75)",
    lineHeight: 19,
  },
  heroBtn: {
    marginTop: spacing.sm,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.brandAmber,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
  },
  heroBtnText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 13,
    color: colors.brandInk,
  },
  kicker: {
    ...textStyles.eyebrow,
    color: colors.brandAmber,
    letterSpacing: 2,
  },
  heading: {
    ...textStyles.sectionTitle,
    marginBottom: spacing.xs,
  },
  framesList: { gap: spacing.md },
  frameCard: {
    height: 300,
    borderRadius: radius.xl,
    overflow: "hidden",
    backgroundColor: colors.brandSand,
    position: "relative",
  },
  frameImg: {
    width: "100%",
    height: "100%",
  },
  frameOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.lg,
    backgroundColor: "rgba(17, 17, 17, 0.56)",
    gap: 2,
  },
  frameTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 20,
    color: colors.white,
  },
  frameLabel: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13,
    color: colors.brandYellow,
  },
});

