import { useState, type ReactNode } from "react";
import { StyleSheet } from "react-native";
import { Image, type ImageContentFit, type ImageProps } from "expo-image";
import { getResponsiveImageCandidates } from "@/utils/format";

type Props = {
  mobileImage?: unknown;
  image?: unknown;
  preferMobile?: boolean;
  alt?: string;
  contentFit?: ImageContentFit;
  priority?: ImageProps["priority"];
  transition?: number;
  recyclingKeyPrefix: string;
  imageStyle?: ImageProps["style"];
  renderFallback: () => ReactNode;
  children?: ReactNode;
};

function CandidateImage({
  candidates,
  alt,
  contentFit,
  priority,
  transition,
  recyclingKeyPrefix,
  imageStyle,
  renderFallback,
  children,
}: {
  candidates: string[];
  alt?: string;
  contentFit: ImageContentFit;
  priority: ImageProps["priority"];
  transition: number;
  recyclingKeyPrefix: string;
  imageStyle?: ImageProps["style"];
  renderFallback: () => ReactNode;
  children?: ReactNode;
}) {
  const [candidateIndex, setCandidateIndex] = useState(0);
  const activeUri = candidates[candidateIndex];

  if (!activeUri) {
    return <>{renderFallback()}</>;
  }

  return (
    <>
      <Image
        source={{ uri: activeUri }}
        accessibilityLabel={alt}
        style={imageStyle ?? StyleSheet.absoluteFill}
        contentFit={contentFit}
        cachePolicy="memory-disk"
        transition={transition}
        priority={priority}
        recyclingKey={`${recyclingKeyPrefix}-${activeUri}`}
        onError={() => setCandidateIndex((prev) => prev + 1)}
      />
      {children}
    </>
  );
}

/**
 * Resolves mobile-specific image first, automatically falls back to website image
 * if the mobile asset fails to load, and renders the fallback placeholder if neither works.
 */
export function ResponsiveBannerImage({
  mobileImage,
  image,
  preferMobile = true,
  alt,
  contentFit = "cover",
  priority = "normal",
  transition = 200,
  recyclingKeyPrefix,
  imageStyle,
  renderFallback,
  children,
}: Props) {
  const candidates = getResponsiveImageCandidates({
    mobileImage,
    image,
    preferMobile,
  });

  if (candidates.length === 0) {
    return <>{renderFallback()}</>;
  }

  const candidatesKey = candidates.join("|");

  return (
    <CandidateImage
      key={candidatesKey}
      candidates={candidates}
      alt={alt}
      contentFit={contentFit}
      priority={priority}
      transition={transition}
      recyclingKeyPrefix={recyclingKeyPrefix}
      imageStyle={imageStyle}
      renderFallback={renderFallback}
    >
      {children}
    </CandidateImage>
  );
}
