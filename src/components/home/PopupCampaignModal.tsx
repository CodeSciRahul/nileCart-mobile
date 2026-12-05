import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { X } from "lucide-react-native";
import { ResponsiveBannerImage } from "@/components/home/ResponsiveBannerImage";
import { resolveStorefrontRoute } from "@/utils/deepLink";
import { colors, radius, shadows, spacing, typography } from "@/theme";
import type { HomePopup } from "@/types/models";

type Props = {
  popup?: HomePopup | null;
  visible: boolean;
  onDismiss: () => void;
};

/**
 * Backend-driven promotional popup dialog shown when home.popup is active.
 */
export function PopupCampaignModal({ popup, visible, onDismiss }: Props) {
  if (!popup || !visible) return null;

  const campaign = popup.data?.campaign;
  const mobileImage = campaign?.mobileImage ?? popup.mobileImage;
  const desktopImage = campaign?.image ?? popup.image;
  const hasImageCandidate = Boolean(mobileImage || desktopImage);
  const title = campaign?.title || popup.title || "Special Campaign";
  const subtitle = campaign?.description || campaign?.subtitle || popup.subtitle;
  const ctaText = campaign?.ctaText || popup.ctaText || "Shop Now";
  const href = campaign?.ctaLink || popup.ctaLink || "/shop/all";

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close promotion"
            hitSlop={10}
            onPress={onDismiss}
            style={styles.closeBtn}
          >
            <X size={18} color={colors.foreground} strokeWidth={2.2} />
          </Pressable>

          {hasImageCandidate ? (
            <ResponsiveBannerImage
              mobileImage={mobileImage}
              image={desktopImage}
              preferMobile
              alt={title}
              imageStyle={styles.bannerImage}
              transition={200}
              recyclingKeyPrefix={`popup-${popup._id || popup.key || "campaign"}`}
              renderFallback={() => null}
            />
          ) : null}

          <View style={styles.content}>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={ctaText}
              onPress={() => {
                onDismiss();
                router.push(resolveStorefrontRoute(href) as Href);
              }}
              style={({ pressed }) => [styles.ctaBtn, pressed && styles.pressed]}
            >
              <Text style={styles.ctaText}>{ctaText}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlayScrim,
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    overflow: "hidden",
    ...shadows.lg,
  },
  closeBtn: {
    position: "absolute",
    top: spacing.sm + 2,
    right: spacing.sm + 2,
    zIndex: 10,
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.whiteOverlay,
    alignItems: "center",
    justifyContent: "center",
  },
  bannerImage: {
    width: "100%",
    aspectRatio: 16 / 10,
    backgroundColor: colors.imagePlaceholder,
  },
  content: {
    padding: spacing.xl,
    alignItems: "center",
  },
  title: {
    fontFamily: typography.fontFamily.black,
    fontSize: 18,
    lineHeight: 24,
    textTransform: "uppercase",
    color: colors.black,
    textAlign: "center",
  },
  subtitle: {
    marginTop: spacing.xs + 2,
    fontFamily: typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
    textAlign: "center",
  },
  ctaBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.black,
    borderRadius: radius.full,
    paddingHorizontal: spacing["2xl"],
    paddingVertical: 11,
  },
  ctaText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: colors.white,
  },
  pressed: {
    opacity: 0.85,
  },
});

