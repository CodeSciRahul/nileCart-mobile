import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Image } from "expo-image";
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
import { colors, radius, shadows, typography } from "@/theme";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const HERO_HEIGHT = Math.round(SCREEN_WIDTH * 1.18);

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
  isZoomed: boolean;
  onToggleZoom: () => void;
};

function ZoomableLightboxSlide({
  uri,
  isZoomed,
  onToggleZoom,
}: ZoomableSlideProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const lastTapRef = useRef(0);

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: isZoomed ? 2 : 1,
      useNativeDriver: true,
      tension: 120,
      friction: 14,
    }).start();
  }, [isZoomed, scaleAnim]);

  const handlePress = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      onToggleZoom();
    }
    lastTapRef.current = now;
  };

  if (Platform.OS === "ios") {
    return (
      <ScrollView
        style={{ width: SCREEN_WIDTH, height: SCREEN_HEIGHT * 0.72 }}
        contentContainerStyle={styles.lightboxSlideContent}
        maximumZoomScale={3}
        minimumZoomScale={1}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        centerContent
      >
        <Pressable onPress={handlePress} style={styles.lightboxPressable}>
          <Animated.View
            style={[
              styles.lightboxImageWrap,
              { transform: [{ scale: scaleAnim }] },
            ]}
          >
            <Image
              source={{ uri }}
              style={styles.fullscreenImage}
              contentFit="contain"
            />
          </Animated.View>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <Pressable onPress={handlePress} style={styles.lightboxSlide}>
      <Animated.View
        style={[
          styles.lightboxImageWrap,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        <Image
          source={{ uri }}
          style={styles.fullscreenImage}
          contentFit="contain"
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
  const insets = useSafeAreaInsets();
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
    setActiveIndex(safeIdx);
    mainListRef.current?.scrollToIndex({ index: safeIdx, animated: true });
  };

  const openFullscreen = (index: number) => {
    const safeIdx = Math.max(0, Math.min(images.length - 1, index));
    setFullscreenIndex(safeIdx);
    setIsZoomed(false);
    setFullscreenOpen(true);
  };

  const scrollLightboxTo = (index: number, animated = true) => {
    if (!images.length) return;
    const safeIdx = Math.max(0, Math.min(images.length - 1, index));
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
  }, [fullscreenOpen, images.length]);

  const showSaleBadge = isOnSale || discountPercent > 0;

  if (!images.length) {
    return (
      <View style={styles.emptyHero}>
        <Text style={styles.emptyText}>No product image available</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <View style={styles.heroContainer}>
        <FlatList
          ref={mainListRef}
          data={images}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item, idx) => `${idx}-${item}`}
          getItemLayout={(_, index) => ({
            length: SCREEN_WIDTH,
            offset: SCREEN_WIDTH * index,
            index,
          })}
          onMomentumScrollEnd={(e) => {
            const nextIdx = Math.round(
              e.nativeEvent.contentOffset.x / SCREEN_WIDTH
            );
            setActiveIndex(
              Math.max(0, Math.min(images.length - 1, nextIdx))
            );
          }}
          renderItem={({ item, index }) => (
            <Pressable
              onPress={() => openFullscreen(index)}
              style={({ pressed }) => [
                styles.slide,
                pressed && { opacity: 0.96 },
              ]}
              accessibilityRole="imagebutton"
              accessibilityLabel={`${title || "Product"} image ${index + 1} of ${images.length}. Tap to zoom.`}
            >
              <Image
                source={{ uri: item }}
                style={styles.heroImage}
                contentFit="cover"
                transition={220}
              />
            </Pressable>
          )}
        />

        {/* Website Top-Left Product Badges */}
        {(showSaleBadge || isTrending || isNewArrival) ? (
          <View
            style={[
              styles.topBadges,
              { top: Math.max(insets.top, 8) + 60 },
            ]}
            pointerEvents="none"
          >
            {showSaleBadge ? (
              <View style={[styles.badge, styles.saleBadge]}>
                <Tag size={10} color={colors.white} strokeWidth={2.5} />
                <Text style={styles.badgeTextWhite}>
                  {discountPercent > 0 ? `-${discountPercent}% OFF` : "Sale"}
                </Text>
              </View>
            ) : null}
            {isTrending ? (
              <View style={[styles.badge, styles.trendingBadge]}>
                <Flame size={10} color={colors.brandYellow} strokeWidth={2.5} />
                <Text style={styles.badgeTextWhite}>Trending</Text>
              </View>
            ) : null}
            {isNewArrival ? (
              <View style={[styles.badge, styles.newBadge]}>
                <Sparkles size={10} color={colors.brandInk} strokeWidth={2.3} />
                <Text style={styles.badgeTextDark}>New</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Bottom-Right Expand + Index Pill */}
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

        {/* Pagination Dots */}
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

      {/* Inline Thumbnail Rail (Website Parity) */}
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
                <Image
                  source={{ uri }}
                  style={styles.thumbImage}
                  contentFit="cover"
                />
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {/* Fullscreen Lightbox Modal */}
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
              <Text style={styles.modalHint}>· Double-tap to zoom</Text>
            </View>

            <View style={styles.modalTopActions}>
              <Pressable
                hitSlop={10}
                onPress={() => setIsZoomed((z) => !z)}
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
                length: SCREEN_WIDTH,
                offset: SCREEN_WIDTH * index,
                index,
              })}
              onMomentumScrollEnd={(e) => {
                const nextIdx = Math.round(
                  e.nativeEvent.contentOffset.x / SCREEN_WIDTH
                );
                setFullscreenIndex(
                  Math.max(0, Math.min(images.length - 1, nextIdx))
                );
                setIsZoomed(false);
              }}
              renderItem={({ item }) => (
                <ZoomableLightboxSlide
                  uri={item}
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

          {/* Lightbox Bottom Thumbnails */}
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
                      <Image
                        source={{ uri }}
                        style={styles.thumbImage}
                        contentFit="cover"
                      />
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
    backgroundColor: colors.card,
  },
  heroContainer: {
    width: SCREEN_WIDTH,
    height: HERO_HEIGHT,
    backgroundColor: colors.imagePlaceholder,
    position: "relative",
  },
  slide: {
    width: SCREEN_WIDTH,
    height: HERO_HEIGHT,
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  emptyHero: {
    width: SCREEN_WIDTH,
    height: HERO_HEIGHT,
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
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.full,
    ...shadows.sm,
  },
  saleBadge: {
    backgroundColor: colors.error,
  },
  trendingBadge: {
    backgroundColor: colors.black,
  },
  newBadge: {
    backgroundColor: colors.brandYellow,
  },
  badgeTextWhite: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    color: colors.white,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  badgeTextDark: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10,
    color: colors.brandInk,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  counterBadge: {
    position: "absolute",
    bottom: 16,
    right: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.overlayScrim,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  counterText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11,
    color: colors.white,
  },
  dotsRow: {
    position: "absolute",
    bottom: 18,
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
    backgroundColor: colors.whiteMuted,
  },
  dotActive: {
    width: 18,
    backgroundColor: colors.brandAmber,
  },
  thumbRail: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  thumbItem: {
    width: 56,
    height: 68,
    borderRadius: radius.md,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.imagePlaceholder,
  },
  thumbItemActive: {
    borderColor: colors.primary,
    borderWidth: 2,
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
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.7,
    justifyContent: "center",
    alignItems: "center",
  },
  lightboxSlideContent: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.7,
    justifyContent: "center",
    alignItems: "center",
  },
  lightboxPressable: {
    width: SCREEN_WIDTH,
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  lightboxImageWrap: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.68,
    justifyContent: "center",
    alignItems: "center",
  },
  fullscreenImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.68,
  },
  lightboxArrow: {
    position: "absolute",
    top: "50%",
    marginTop: -20,
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: "rgba(0,0,0,0.55)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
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
    borderRadius: radius.sm,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.22)",
    opacity: 0.65,
  },
  lightboxThumbActive: {
    borderColor: colors.brandYellow,
    opacity: 1,
  },
});
