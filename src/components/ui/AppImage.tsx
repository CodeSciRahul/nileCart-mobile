import { useEffect, useState } from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Image, type ImageContentFit, type ImageProps } from "expo-image";
import { ImageOff } from "lucide-react-native";
import { colors, typography } from "@/theme";

type Props = Omit<ImageProps, "source" | "style"> & {
  uri?: string | null;
  alt?: string;
  contentFit?: ImageContentFit;
  fallbackTone?: "neutral" | "amber";
  fallbackLabel?: string;
  style?: StyleProp<ViewStyle>;
  imageStyle?: ImageProps["style"];
};

export function AppImage({
  uri,
  alt,
  contentFit = "cover",
  fallbackTone = "neutral",
  fallbackLabel,
  transition = 200,
  recyclingKey,
  priority = "normal",
  style,
  imageStyle,
  ...rest
}: Props) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [uri]);

  if (!uri || failed) {
    return (
      <View
        accessibilityLabel={alt}
        accessibilityRole={alt ? "image" : undefined}
        style={[
          styles.fallback,
          fallbackTone === "amber" && styles.fallbackAmber,
          style,
        ]}
      >
        <View style={styles.iconCircle}>
          <ImageOff size={18} color={colors.brandStone} strokeWidth={1.6} />
        </View>
        {fallbackLabel ? (
          <Text style={styles.fallbackText} numberOfLines={1}>
            {fallbackLabel}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <Image
        source={{ uri }}
        accessibilityLabel={alt}
        contentFit={contentFit}
        cachePolicy="memory-disk"
        transition={transition}
        recyclingKey={recyclingKey ?? uri}
        priority={priority}
        onError={() => setFailed(true)}
        style={[styles.image, imageStyle]}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    backgroundColor: colors.imagePlaceholder,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  fallback: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.imagePlaceholder,
    padding: 12,
    gap: 6,
  },
  fallbackAmber: {
    backgroundColor: colors.imageFallbackAmber,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.brandWhite,
    alignItems: "center",
    justifyContent: "center",
  },
  fallbackText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 10,
    color: colors.brandStone,
    textAlign: "center",
  },
});

