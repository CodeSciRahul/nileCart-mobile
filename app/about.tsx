import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Button } from "@/components/ui/Button";
import { colors, radius, spacing, textStyles, typography } from "@/theme";

export default function AboutRoute() {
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
      <View style={styles.heroCard}>
        <Text style={styles.brandWord}>nilescart</Text>
        <Text style={styles.heroHeadline}>Fashion, edited for everyday</Text>
        <Text style={styles.heroSub}>
          We build a storefront that feels like a lookbook — clear, bold, and
          easy to shop.
        </Text>
      </View>

      <View style={styles.storyCard}>
        <Text style={styles.kicker}>Our Approach</Text>
        <Text style={styles.storyHeading}>Less noise. More wardrobe.</Text>
        <Text style={styles.storyParagraph}>
          Nilescart is built for people who want fashion without clutter — strong
          imagery, honest categories, and a seamless path from inspiration to
          bag.
        </Text>
        <Text style={styles.storyParagraph}>
          From men and women to footwear, beauty, and essentials, every
          department is a doorway into curated products powered by our live
          storefront catalog.
        </Text>
      </View>

      <View style={styles.actions}>
        <Button
          title="Browse collections"
          onPress={() => router.push("/collections")}
        />
        <Button
          title="Explore lookbook"
          variant="secondary"
          onPress={() => router.push("/lookbook" as never)}
        />
        <Button
          title="Get help & support"
          variant="outline"
          onPress={() => router.push("/help" as never)}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
  heroCard: {
    backgroundColor: colors.brandInk,
    borderRadius: radius.xl,
    padding: spacing["2xl"],
    gap: spacing.sm,
  },
  brandWord: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 34,
    color: colors.white,
    letterSpacing: -0.8,
  },
  heroHeadline: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 18,
    color: colors.white,
  },
  heroSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 13.5,
    color: "rgba(255,255,255,0.78)",
    lineHeight: 20,
  },
  storyCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.sm + 2,
  },
  kicker: {
    ...textStyles.eyebrow,
    color: colors.brandAmber,
    letterSpacing: 2,
  },
  storyHeading: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 22,
    color: colors.foreground,
  },
  storyParagraph: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 14,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  actions: {
    gap: spacing.sm,
  },
});

