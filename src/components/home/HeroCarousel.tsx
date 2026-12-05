import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { ArrowRight, ChevronLeft, ChevronRight, ImagePlus, Tag } from "lucide-react-native";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { ResponsiveBannerImage } from "@/components/home/ResponsiveBannerImage";
import { triggerHaptic } from "@/utils/haptics";
import {
  hasDistinctMobileImage,
  resolveResponsiveImageUrl,
} from "@/utils/format";
import { resolveStorefrontRoute } from "@/utils/deepLink";
import { useUiStore } from "@/store/uiStore";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";
import type { Banner, HomeSection } from "@/types/models";

const AUTOPLAY_MS = 6000;

type Props = {
  banners: Banner[];
  section?: HomeSection | null;
};

/**
 * Native mobile hero carousel card with mobileImage-first responsive fallback,
 * disk/memory image caching, swipe pagination, counter badge, and obsidian-gold member strip.
 */
function HeroCarouselComponent({ banners, section }: Props) {
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const showToast = useUiStore((s) => s.showToast);

  const isTablet = width >= 640;
  const horizontalInset = isTablet ? spacing.xl : spacing.md;
  const slideWidth = Math.max(width - horizontalInset * 2, 240);

  const validSlides = useMemo(
    () =>
      banners.filter(
        (b) =>
          Boolean(
            resolveResponsiveImageUrl({
              mobileImage: b.mobileImage,
              image: b.image,
              preferMobile: true,
            })
          ) ||
          Boolean(b.ctaLink) ||
          Boolean(b.ctaHref)
      ),
    [banners]
  );

  const slides: Banner[] = useMemo(
    () =>
      validSlides.length > 0
        ? validSlides
        : [
            {
              ctaLink: section?.ctaLink || "/shop/all",
              image: section?.image,
              mobileImage: section?.mobileImage,
              title: section?.title || "Nilescart Collection",
              subtitle: section?.subtitle,
              ctaText: section?.ctaText || "Shop Now",
            },
          ],
    [section, validSlides]
  );

  const slideCount = slides.length;
  const safeActive = activeIndex % Math.max(1, slideCount);
  const currentHasMobile = hasDistinctMobileImage({
    mobileImage: slides[safeActive]?.mobileImage,
    image: slides[safeActive]?.image,
  });

  // Respect mobile poster aspect ratio when a dedicated mobileImage exists, and preserve 16:9 framing for landscape website banner fallbacks.
  const heroHeight = isTablet
    ? currentHasMobile
      ? Math.min(Math.round(slideWidth * 0.68), 500)
      : Math.round((slideWidth * 768) / 1376)
    : currentHasMobile
      ? Math.min(Math.round(slideWidth * 1.15), 460)
      : Math.max(Math.round((slideWidth * 768) / 1376), 200);

  const goToSlide = useCallback(
    (nextIndex: number) => {
      if (slideCount <= 1 || slideWidth <= 0) return;
      const wrapped = ((nextIndex % slideCount) + slideCount) % slideCount;
      triggerHaptic("selection");
      setActiveIndex(wrapped);
      scrollRef.current?.scrollTo({ x: wrapped * slideWidth, animated: true });
    },
    [slideCount, slideWidth]
  );

  useEffect(() => {
    if (slideCount <= 1) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % slideCount;
        if (slideWidth > 0) {
          scrollRef.current?.scrollTo({ x: next * slideWidth, animated: true });
        }
        return next;
      });
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [slideCount, slideWidth]);

  if (section && section.isActive === false) return null;

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (slideWidth <= 0) return;
    const next = Math.round(e.nativeEvent.contentOffset.x / slideWidth);
    if (next >= 0 && next < slideCount && next !== activeIndex) {
      setActiveIndex(next);
    }
  };

  return (
    <View style={[styles.wrapper, { paddingHorizontal: horizontalInset }]}>
      <View style={[styles.carouselContainer, { height: heroHeight }]}>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          onMomentumScrollEnd={handleMomentumEnd}
          scrollEventThrottle={16}
        >
          {slides.map((banner, index) => {
            const rawHref =
              banner.ctaHref ||
              banner.ctaLink ||
              banner.link ||
              banner.href ||
              section?.ctaLink ||
              "/shop/all";

            return (
              <Pressable
                key={banner._id || String(index)}
                accessibilityRole="button"
                accessibilityLabel={banner.title || `Hero banner ${index + 1}`}
                onPress={() => {
                  triggerHaptic("light");
                  router.push(resolveStorefrontRoute(rawHref) as Href);
                }}
                style={{ width: slideWidth, height: heroHeight }}
              >
                <ResponsiveBannerImage
                  mobileImage={banner.mobileImage}
                  image={banner.image}
                  preferMobile
                  alt={banner.title || `Hero banner ${index + 1}`}
                  transition={220}
                  priority={index === 0 ? "high" : "low"}
                  recyclingKeyPrefix={`hero-${banner._id || index}`}
                  renderFallback={() => (
                    <View style={styles.placeholder}>
                      <GradientSurface
                        colors={gradients.obsidianPromo}
                        direction="diagonal"
                      />
                      <View style={styles.placeholderIcon}>
                        <ImagePlus size={24} color={colors.brandYellow} strokeWidth={1.7} />
                      </View>
                      <Text style={styles.placeholderTitle}>
                        {banner.title || "Hero Campaign Banner"}
                      </Text>
                      <Text style={styles.placeholderSub}>
                        Tap to explore {rawHref}
                      </Text>
                    </View>
                  )}
                >
                  <GradientSurface
                    colors={gradients.scrimDark}
                    direction="vertical"
                    style={styles.bottomScrim}
                  />
                </ResponsiveBannerImage>
              </Pressable>
            );
          })}
        </ScrollView>

        {slideCount > 1 ? (
          <>
            <View style={styles.counterBadge} pointerEvents="none">
              <Text style={styles.counterText}>
                {safeActive + 1} / {slideCount}
              </Text>
            </View>

            {isTablet ? (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous hero slide"
                  hitSlop={8}
                  onPress={() => goToSlide(safeActive - 1)}
                  style={({ pressed }) => [
                    styles.arrowBtn,
                    styles.arrowLeft,
                    pressed && styles.arrowPressed,
                  ]}
                >
                  <ChevronLeft size={18} color={colors.foreground} strokeWidth={2.2} />
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Next hero slide"
                  hitSlop={8}
                  onPress={() => goToSlide(safeActive + 1)}
                  style={({ pressed }) => [
                    styles.arrowBtn,
                    styles.arrowRight,
                    pressed && styles.arrowPressed,
                  ]}
                >
                  <ChevronRight size={18} color={colors.foreground} strokeWidth={2.2} />
                </Pressable>
              </>
            ) : null}

            <View style={styles.dotsRow}>
              {slides.map((_, idx) => (
                <Pressable
                  key={idx}
                  accessibilityRole="button"
                  accessibilityLabel={`Go to slide ${idx + 1}`}
                  hitSlop={8}
                  onPress={() => goToSlide(idx)}
                  style={[styles.dot, safeActive === idx && styles.dotActive]}
                />
              ))}
            </View>
          </>
        ) : null}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Day Sale Member Prices, Code NILES20"
        onPress={() => {
          triggerHaptic("light");
          showToast("Apply code NILES20 at checkout for member savings");
          router.push("/shop/all");
        }}
        style={({ pressed }) => [styles.memberStrip, pressed && styles.stripPressed]}
      >
        <GradientSurface
          colors={gradients.obsidianPromo}
          direction="horizontal"
          borderRadius={radius.xl}
        />
        <View style={styles.memberLeft}>
          <Tag size={13} color={colors.brandYellow} strokeWidth={2.2} />
          <Text style={styles.memberHighlight} numberOfLines={1}>
            MEMBER PRICES
          </Text>
        </View>
        <View style={styles.memberRight}>
          <View style={styles.memberCodePill}>
            <Text style={styles.memberCodeText}>CODE: NILES20</Text>
          </View>
          <ArrowRight size={13} color={colors.brandYellow} strokeWidth={2.2} />
        </View>
      </Pressable>
    </View>
  );
}

export const HeroCarousel = memo(HeroCarouselComponent);

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
    paddingTop: spacing.md,
    gap: spacing.sm + 2,
  },
  carouselContainer: {
    width: "100%",
    backgroundColor: colors.brandInk,
    borderRadius: radius["2xl"],
    overflow: "hidden",
    position: "relative",
    ...shadows.md,
  },
  bottomScrim: {
    top: "68%",
  },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.brandInk,
    paddingHorizontal: spacing.xl,
    gap: spacing.xs,
  },
  placeholderIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.xl,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  placeholderTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 13,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: colors.white,
    textAlign: "center",
  },
  placeholderSub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11,
    color: colors.disabledText,
    textAlign: "center",
  },
  counterBadge: {
    position: "absolute",
    top: spacing.md,
    right: spacing.md,
    backgroundColor: "rgba(17, 17, 17, 0.58)",
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
  },
  counterText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10.5,
    color: colors.white,
    letterSpacing: 0.4,
    fontVariant: ["tabular-nums"],
  },
  arrowBtn: {
    position: "absolute",
    top: "50%",
    marginTop: -18,
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.whiteOverlay,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.sm,
  },
  arrowLeft: {
    left: spacing.md,
  },
  arrowRight: {
    right: spacing.md,
  },
  arrowPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.95 }],
  },
  dotsRow: {
    position: "absolute",
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  dot: {
    width: 7,
    height: 6,
    borderRadius: radius.full,
    backgroundColor: "rgba(255, 255, 255, 0.48)",
  },
  dotActive: {
    width: 22,
    backgroundColor: colors.brandYellow,
  },
  memberStrip: {
    backgroundColor: colors.brandInk,
    borderRadius: radius.xl,
    paddingVertical: 11,
    paddingHorizontal: spacing.md + 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    overflow: "hidden",
    ...shadows.sm,
  },
  stripPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  memberLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    flex: 1,
    minWidth: 0,
  },
  memberRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
  },
  memberHighlight: {
    fontFamily: typography.fontFamily.extrabold,
    fontSize: 11.5,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: colors.brandYellow,
  },
  memberCodePill: {
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    borderRadius: radius.full,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  memberCodeText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: colors.white,
  },
});
