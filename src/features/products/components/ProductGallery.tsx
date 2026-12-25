import { useEffect, useRef, useState } from "react";
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Maximize2,
  Sparkles,
  Tag,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react-native";
import { AppImage } from "@/components/ui/AppImage";
import { Badge } from "@/components/ui/Badge";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { SPRING_SNAPPY, triggerHaptic } from "@/utils/haptics";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";

type Props = {
  images: string[];
  title?: string;
  discountPercent?: number;
  isOnSale?: boolean;
  isTrending?: boolean;
  isNewArrival?: boolean;
};

type ZoomableSlideProps = {
  uri: string;
  width: number;
  height: number;
  isZoomed: boolean;
  onToggleZoom: () => void;
};

function ZoomableLightboxSlide({
  uri,
  width,
  height,
  isZoomed,
  onToggleZoom,
}: ZoomableSlideProps) {
  const scale = useSharedValue(1);
  const lastTapRef = useRef(0);

  useEffect(() => {
    scale.value = withSpring(isZoomed ? 2 : 1, SPRING_SNAPPY);
  }, [isZoomed, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      triggerHaptic("selection");
      onToggleZoom();
    }
    lastTapRef.current = now;
  };

  if (Platform.OS === "ios") {
    return (
      <ScrollView
        style={{ width, height: height * 0.72 }}
        contentContainerStyle={[
          styles.lightboxSlideContent,
          { width, height: height * 0.72 },
        ]}
        maximumZoomScale={3}
        minimumZoomScale={1}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        centerContent
      >
        <Pressable onPress={handlePress} style={[styles.lightboxPressable, { width }]}>
          <Animated.View
            style={[
              styles.lightboxImageWrap,
              { width, height: height * 0.68 },
              animStyle,
            ]}
          >
            <AppImage
              uri={uri}
              contentFit="contain"
              style={{ width, height: height * 0.68, backgroundColor: "transparent" }}
            />
          </Animated.View>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <Pressable
      onPress={handlePress}
      style={[styles.lightboxSlide, { width, height: height * 0.7 }]}
    >
      <Animated.View
        style={[
          styles.lightboxImageWrap,
          { width, height: height * 0.68 },
          animStyle,
        ]}
      >
        <AppImage
          uri={uri}
          contentFit="contain"
          style={{ width, height: height * 0.68, backgroundColor: "transparent" }}
        />
      </Animated.View>
    </Pressable>
  );
}

export function ProductGallery({
  images,
  title,
  discountPercent = 0,
  isOnSale = false,
  isTrending = false,
  isNewArrival = false,
}: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const heroHeight = Math.min(Math.round(width * 1.25), Math.round(height * 0.58));

  const [activeIndex, setActiveIndex] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [fullscreenIndex, setFullscreenIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const mainListRef = useRef<FlatList<string>>(null);
  const lightboxListRef = useRef<FlatList<string>>(null);

  const imageListKey = images.join("|");

  // Reset gallery index cleanly when color selection swaps variant media
  useEffect(() => {
    setActiveIndex(0);
    setIsZoomed(false);
    mainListRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [imageListKey]);

  const scrollMainTo = (index: number) => {
    const safeIdx = Math.max(0, Math.min(images.length - 1, index));
    triggerHaptic("selection");
    setActiveIndex(safeIdx);
    mainListRef.current?.scrollToIndex({ index: safeIdx, animated: true });
  };

  const openFullscreen = (index: number) => {
    const safeIdx = Math.max(0, Math.min(images.length - 1, index));
    triggerHaptic("light");
    setFullscreenIndex(safeIdx);
    setIsZoomed(false);
    setFullscreenOpen(true);
  };

  const scrollLightboxTo = (index: number, animated = true) => {
    if (!images.length) return;
    const safeIdx = Math.max(0, Math.min(images.length - 1, index));
    triggerHaptic("selection");
    setFullscreenIndex(safeIdx);
    setIsZoomed(false);
    lightboxListRef.current?.scrollToIndex({ index: safeIdx, animated });
  };

  useEffect(() => {
    if (!fullscreenOpen || !images.length) return;
    const timer = setTimeout(() => {
      lightboxListRef.current?.scrollToIndex({
        index: Math.max(0, Math.min(images.length - 1, fullscreenIndex)),
        animated: false,
      });
    }, 30);
    return () => clearTimeout(timer);
  }, [fullscreenIndex, fullscreenOpen, images.length]);

  const showSaleBadge = isOnSale || discountPercent > 0;

  if (!images.length) {
    return (
      <View style={[styles.emptyHero, { width, height: heroHeight }]}>
        <Text style={styles.emptyText}>No product image available</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <View style={[styles.heroContainer, { width, height: heroHeight }]}>
        <FlatList
          ref={mainListRef}
          data={images}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item, idx) => `${idx}-${item}`}
          getItemLayout={(_, index) => ({
            length: width,
            offset: width * index,
            index,
          })}
          onMomentumScrollEnd={(e) => {
            if (width <= 0) return;
            const nextIdx = Math.round(e.nativeEvent.contentOffset.x / width);
            setActiveIndex(Math.max(0, Math.min(images.length - 1, nextIdx)));
          }}
          renderItem={({ item, index }) => (
            <Pressable
              onPress={() => openFullscreen(index)}
              style={({ pressed }) => [
                { width, height: heroHeight },
                pressed && { opacity: 0.96 },
              ]}
              accessibilityRole="imagebutton"
              accessibilityLabel={`${title || "Product"} image ${index + 1} of ${images.length}. Tap to zoom.`}
            >
              <AppImage
                uri={item}
                alt={title}
                contentFit="contain"
                priority={index === 0 ? "high" : "normal"}
                style={styles.heroImage}
              />
            </Pressable>
          )}
        />

        <GradientSurface
          colors={gradients.scrimDark}
          direction="vertical"
          style={styles.bottomScrim}
        />

        {(showSaleBadge || isTrending || isNewArrival) ? (
          <View
            style={[
              styles.topBadges,
              { top: 58 },
            ]}
            pointerEvents="none"
          >
            {showSaleBadge ? (
              <Badge
                label={discountPercent > 0 ? `-${discountPercent}% OFF` : "Sale"}
                variant="sale"
                rounded="full"
                icon={<Tag size={10} color={colors.white} strokeWidth={2.5} />}
              />
            ) : null}
            {isTrending ? (
              <Badge
                label="Trending"
                variant="trending"
                rounded="full"
                icon={<Flame size={10} color={colors.brandYellow} strokeWidth={2.5} />}
              />
            ) : null}
            {isNewArrival ? (
              <Badge
                label="New"
                variant="new"
                rounded="full"
                icon={<Sparkles size={10} color={colors.brandInk} strokeWidth={2.3} />}
              />
            ) : null}
          </View>
        ) : null}

        <Pressable
          onPress={() => openFullscreen(activeIndex)}
          style={styles.counterBadge}
          accessibilityRole="button"
          accessibilityLabel="Open fullscreen gallery"
        >
          <Maximize2 size={11} color={colors.white} strokeWidth={2.2} />
          <Text style={styles.counterText}>
            {activeIndex + 1} / {images.length}
          </Text>
        </Pressable>

        {images.length > 1 ? (
          <View style={styles.dotsRow} pointerEvents="none">
            {images.map((_, idx) => (
              <View
                key={idx}
                style={[styles.dot, idx === activeIndex && styles.dotActive]}
              />
            ))}
          </View>
        ) : null}
      </View>

      {images.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.thumbRail}
        >
          {images.map((uri, idx) => {
            const active = idx === activeIndex;
            return (
              <Pressable
                key={`thumb-${idx}-${uri}`}
                onPress={() => scrollMainTo(idx)}
                style={[styles.thumbItem, active && styles.thumbItemActive]}
                accessibilityRole="button"
                accessibilityLabel={`Select product angle ${idx + 1}`}
              >
                <AppImage uri={uri} style={styles.thumbImage} />
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <Modal
        visible={fullscreenOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setFullscreenOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalTopBar,
              { paddingTop: Math.max(insets.top, 16) + 8 },
            ]}
          >
            <View style={styles.modalCounterPill}>
              <Text style={styles.modalCounter}>
                {fullscreenIndex + 1} / {images.length}
              </Text>
              <Text style={styles.modalHint}>
                {Platform.OS === "ios"
                  ? "· Pinch or double-tap"
                  : "· Double-tap to zoom"}
              </Text>
            </View>

            <View style={styles.modalTopActions}>
              <Pressable
                hitSlop={10}
                onPress={() => {
                  triggerHaptic("selection");
                  setIsZoomed((z) => !z);
                }}
                style={styles.modalActionBtn}
                accessibilityRole="button"
                accessibilityLabel={isZoomed ? "Zoom out" : "Zoom in"}
              >
                {isZoomed ? (
                  <ZoomOut size={18} color={colors.white} />
                ) : (
                  <ZoomIn size={18} color={colors.white} />
                )}
              </Pressable>
              <Pressable
                hitSlop={12}
                onPress={() => setFullscreenOpen(false)}
                style={styles.closeModalBtn}
                accessibilityRole="button"
                accessibilityLabel="Close fullscreen gallery"
              >
                <X size={22} color={colors.white} />
              </Pressable>
            </View>
          </View>

          <View style={styles.lightboxCenter}>
            <FlatList
              ref={lightboxListRef}
              data={images}
              horizontal
              pagingEnabled
              scrollEnabled={!isZoomed}
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item, idx) => `fs-${idx}-${item}`}
              getItemLayout={(_, index) => ({
                length: width,
                offset: width * index,
                index,
              })}
              onMomentumScrollEnd={(e) => {
                if (width <= 0) return;
                const nextIdx = Math.round(e.nativeEvent.contentOffset.x / width);
                setFullscreenIndex(Math.max(0, Math.min(images.length - 1, nextIdx)));
                setIsZoomed(false);
              }}
              renderItem={({ item }) => (
                <ZoomableLightboxSlide
                  uri={item}
                  width={width}
                  height={height}
                  isZoomed={isZoomed}
                  onToggleZoom={() => setIsZoomed((z) => !z)}
                />
              )}
            />

            {images.length > 1 && fullscreenIndex > 0 ? (
              <Pressable
                onPress={() => scrollLightboxTo(fullscreenIndex - 1)}
                style={[styles.lightboxArrow, styles.lightboxArrowLeft]}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Previous image"
              >
                <ChevronLeft size={22} color={colors.white} />
              </Pressable>
            ) : null}

            {images.length > 1 && fullscreenIndex < images.length - 1 ? (
              <Pressable
                onPress={() => scrollLightboxTo(fullscreenIndex + 1)}
                style={[styles.lightboxArrow, styles.lightboxArrowRight]}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Next image"
              >
                <ChevronRight size={22} color={colors.white} />
              </Pressable>
            ) : null}
          </View>

          <View
            style={[
              styles.modalBottomBar,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            {title ? (
              <Text style={styles.modalTitle} numberOfLines={1}>
                {title}
              </Text>
            ) : null}
            {images.length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.lightboxThumbRail}
              >
                {images.map((uri, idx) => {
                  const active = idx === fullscreenIndex;
                  return (
                    <Pressable
                      key={`fs-thumb-${idx}-${uri}`}
                      onPress={() => scrollLightboxTo(idx)}
                      style={[
                        styles.lightboxThumb,
                        active && styles.lightboxThumbActive,
                      ]}
                    >
                      <AppImage uri={uri} style={styles.thumbImage} />
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.background,
  },
  heroContainer: {
    backgroundColor: colors.surfaceWarm,
    position: "relative",
    overflow: "hidden",
  },
  heroImage: {
    width: "100%",
    height: "100%",
    backgroundColor: colors.surfaceWarm,
  },
  bottomScrim: {
    top: "84%",
  },
  emptyHero: {
    backgroundColor: colors.imagePlaceholder,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  topBadges: {
    position: "absolute",
    left: 14,
    gap: 6,
    alignItems: "flex-start",
  },
  counterBadge: {
    position: "absolute",
    bottom: 14,
    right: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(17, 17, 17, 0.62)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  counterText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10.5,
    color: colors.white,
    fontVariant: ["tabular-nums"],
  },
  dotsRow: {
    position: "absolute",
    bottom: 16,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.45)",
  },
  dotActive: {
    width: 20,
    backgroundColor: colors.brandYellow,
  },
  thumbRail: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    gap: spacing.sm,
  },
  thumbItem: {
    width: 52,
    height: 64,
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: colors.imagePlaceholder,
    opacity: 0.72,
    ...shadows.xs,
  },
  thumbItemActive: {
    opacity: 1,
    borderWidth: 2,
    borderColor: colors.black,
  },
  thumbImage: {
    width: "100%",
    height: "100%",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "#0A0A0A",
    justifyContent: "space-between",
  },
  modalTopBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  modalCounterPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.12)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  modalCounter: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13,
    color: colors.white,
  },
  modalHint: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11,
    color: "rgba(255,255,255,0.7)",
  },
  modalTopActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  modalActionBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  closeModalBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  lightboxCenter: {
    flex: 1,
    justifyContent: "center",
    position: "relative",
  },
  lightboxSlide: {
    justifyContent: "center",
    alignItems: "center",
  },
  lightboxSlideContent: {
    justifyContent: "center",
    alignItems: "center",
  },
  lightboxPressable: {
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  lightboxImageWrap: {
    justifyContent: "center",
    alignItems: "center",
  },
  lightboxArrow: {
    position: "absolute",
    top: "50%",
    marginTop: -20,
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  lightboxArrowLeft: {
    left: 12,
  },
  lightboxArrowRight: {
    right: 12,
  },
  modalBottomBar: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 10,
  },
  modalTitle: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 13,
    color: "rgba(255,255,255,0.85)",
    textAlign: "center",
  },
  lightboxThumbRail: {
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 8,
  },
  lightboxThumb: {
    width: 48,
    height: 58,
    borderRadius: radius.md,
    overflow: "hidden",
    opacity: 0.65,
  },
  lightboxThumbActive: {
    borderWidth: 2,
    borderColor: colors.brandYellow,
    opacity: 1,
  },
});
