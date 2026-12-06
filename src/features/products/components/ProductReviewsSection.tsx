import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import {
  CheckCircle2,
  Edit3,
  MessageSquarePlus,
  Star,
  Trash2,
} from "lucide-react-native";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { Skeleton } from "@/components/ui/Skeleton";
import { queryKeys } from "@/constants/queryKeys";
import {
  createReview,
  deleteReview,
  getProductReviews,
  getReviewEligibility,
  updateReview,
  type Review,
} from "@/services/reviewService";
import { useAuthStore } from "@/store/authStore";
import { useUiStore } from "@/store/uiStore";
import { triggerHaptic } from "@/utils/haptics";
import { colors, gradients, radius, shadows, spacing, typography } from "@/theme";

type Props = {
  productId: string;
  ratingAverage?: number;
  reviewCount?: number;
};

export function ProductReviewsSection({
  productId,
  ratingAverage = 0,
  reviewCount = 0,
}: Props) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const showToast = useUiStore((s) => s.showToast);
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [accumulatedReviews, setAccumulatedReviews] = useState<Review[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [editingReview, setEditingReview] = useState<Review | null>(null);

  const reviewsQuery = useQuery({
    queryKey: [...queryKeys.reviews.byProduct(productId), page],
    queryFn: () => getProductReviews(productId, { page, limit: 10 }),
    enabled: Boolean(productId),
  });

  useEffect(() => {
    setPage(1);
    setAccumulatedReviews([]);
  }, [productId]);

  useEffect(() => {
    const incoming = reviewsQuery.data?.reviews || [];
    if (page === 1) {
      setAccumulatedReviews(incoming);
    } else if (incoming.length) {
      setAccumulatedReviews((prev) => {
        const seen = new Set(prev.map((r) => r._id));
        const merged = [...prev];
        incoming.forEach((r) => {
          if (!seen.has(r._id)) {
            seen.add(r._id);
            merged.push(r);
          }
        });
        return merged;
      });
    }
  }, [reviewsQuery.data?.reviews, page]);

  const eligibilityQuery = useQuery({
    queryKey: queryKeys.reviews.eligibility(productId),
    queryFn: () => getReviewEligibility(productId),
    enabled: isAuthenticated && Boolean(productId),
  });

  const invalidateReviewCaches = () => {
    setPage(1);
    void queryClient.invalidateQueries({
      queryKey: queryKeys.reviews.byProduct(productId),
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.reviews.eligibility(productId),
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.products.all,
    });
  };

  const createMutation = useMutation({
    mutationFn: (payload: {
      productId: string;
      rating: number;
      title?: string;
      comment?: string;
      orderId?: string;
    }) => createReview(payload),
    onSuccess: () => {
      invalidateReviewCaches();
      setModalVisible(false);
      showToast("Review submitted! Thank you for sharing.", "success");
    },
    onError: (err: unknown) => {
      showToast(
        err instanceof Error ? err.message : "Could not submit review",
        "error"
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: string;
      body: { rating: number; title?: string; comment?: string };
    }) => updateReview(id, body),
    onSuccess: () => {
      invalidateReviewCaches();
      setModalVisible(false);
      setEditingReview(null);
      showToast("Review updated", "success");
    },
    onError: (err: unknown) => {
      showToast(
        err instanceof Error ? err.message : "Could not update review",
        "error"
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteReview(id),
    onSuccess: () => {
      invalidateReviewCaches();
      showToast("Review deleted", "success");
    },
    onError: (err: unknown) => {
      showToast(
        err instanceof Error ? err.message : "Could not delete review",
        "error"
      );
    },
  });

  const pagination = reviewsQuery.data?.pagination;
  const totalReviews =
    pagination?.total || reviewCount || accumulatedReviews.length;
  const totalPages = pagination?.pages || 1;
  const hasMore = page < totalPages;
  const displayAvg = ratingAverage > 0 ? ratingAverage : 0;

  const eligibility = eligibilityQuery.data;
  const hasExistingReview = Boolean(eligibility?.existingReview);
  const canReview = eligibility?.hasPurchased;

  const distribution = [5, 4, 3, 2, 1].map((stars) => {
    if (!accumulatedReviews.length) {
      return { stars, pct: 0, count: 0 };
    }
    const count = accumulatedReviews.filter(
      (r) => Math.round(r.rating) === stars
    ).length;
    return {
      stars,
      count,
      pct: Math.round((count / accumulatedReviews.length) * 100),
    };
  });

  const handleOpenReviewForm = (existing?: Review | null) => {
    triggerHaptic("selection");
    if (!isAuthenticated) {
      router.push("/auth");
      return;
    }

    if (existing) {
      setEditingReview(existing);
      setRating(existing.rating || 5);
      setTitle(existing.title || "");
      setComment(existing.comment || "");
    } else {
      setEditingReview(null);
      setRating(5);
      setTitle("");
      setComment("");
    }
    setModalVisible(true);
  };

  const handleConfirmDelete = (reviewId: string) => {
    triggerHaptic("warning");
    Alert.alert(
      "Delete Review",
      "Are you sure you want to delete your review?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteMutation.mutate(reviewId),
        },
      ]
    );
  };

  const handleSubmit = () => {
    if (!comment.trim()) {
      showToast("Please write a short review comment", "error");
      return;
    }

    triggerHaptic("light");
    if (editingReview) {
      updateMutation.mutate({
        id: editingReview._id,
        body: {
          rating,
          title: title.trim() || undefined,
          comment: comment.trim(),
        },
      });
    } else {
      createMutation.mutate({
        productId,
        rating,
        title: title.trim() || undefined,
        comment: comment.trim(),
        orderId: eligibility?.orderId,
      });
    }
  };

  const isMutating =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Customer Reviews</Text>

        {isAuthenticated ? (
          hasExistingReview && eligibility?.existingReview ? (
            <Pressable
              onPress={() => handleOpenReviewForm(eligibility.existingReview)}
              style={({ pressed }) => [styles.writeBtn, pressed && styles.pressed]}
            >
              <Edit3 size={13} color={colors.foreground} />
              <Text style={styles.writeBtnText}>Edit Review</Text>
            </Pressable>
          ) : canReview ? (
            <Pressable
              onPress={() => handleOpenReviewForm()}
              style={({ pressed }) => [styles.writeBtn, pressed && styles.pressed]}
            >
              <MessageSquarePlus size={13} color={colors.foreground} />
              <Text style={styles.writeBtnText}>Write Review</Text>
            </Pressable>
          ) : null
        ) : (
          <Pressable
            onPress={() => {
              triggerHaptic("selection");
              router.push("/auth");
            }}
            style={({ pressed }) => [styles.writeBtn, pressed && styles.pressed]}
          >
            <Text style={styles.writeBtnText}>Sign in to Review</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.avgBox}>
          <Text style={styles.avgNum}>
            {displayAvg > 0 ? displayAvg.toFixed(1) : "New"}
          </Text>
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                size={12}
                color={colors.brandAmber}
                fill={
                  displayAvg > 0 && i <= Math.round(displayAvg)
                    ? colors.brandAmber
                    : "transparent"
                }
              />
            ))}
          </View>
          <Text style={styles.totalText}>
            {totalReviews === 0
              ? "No ratings yet"
              : `${totalReviews} verified ${totalReviews === 1 ? "rating" : "ratings"}`}
          </Text>
        </View>

        <View style={styles.barsBox}>
          {distribution.map((bar) => (
            <View key={bar.stars} style={styles.barRow}>
              <Text style={styles.barStar}>{bar.stars}★</Text>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    { width: `${bar.pct}%` as `${number}%` },
                  ]}
                >
                  {bar.pct > 0 ? (
                    <GradientSurface
                      colors={gradients.amberCta}
                      direction="horizontal"
                      borderRadius={3}
                    />
                  ) : null}
                </View>
              </View>
              <Text style={styles.barCount}>{bar.count}</Text>
            </View>
          ))}
        </View>
      </View>

      {reviewsQuery.isLoading && page === 1 ? (
        <View style={styles.skeletonList}>
          <Skeleton height={86} borderRadius={radius.xl} />
          <Skeleton height={86} borderRadius={radius.xl} />
        </View>
      ) : accumulatedReviews.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>No customer reviews yet</Text>
          <Text style={styles.emptySub}>
            Verified buyers can share feedback once an order is delivered.
          </Text>
        </View>
      ) : (
        <View style={styles.reviewsList}>
          {accumulatedReviews.map((review) => {
            const isOwnReview =
              Boolean(eligibility?.existingReview?._id) &&
              eligibility?.existingReview?._id === review._id;

            return (
              <View key={review._id} style={styles.reviewCard}>
                <View style={styles.reviewTop}>
                  <View style={styles.ratingTag}>
                    <Text style={styles.ratingTagText}>
                      {review.rating} ★
                    </Text>
                  </View>
                  <Text style={styles.reviewerName} numberOfLines={1}>
                    {review.user?.name || "Verified Customer"}
                  </Text>
                  {review.isVerifiedPurchase !== false ? (
                    <View style={styles.verifiedBadge}>
                      <CheckCircle2 size={11} color={colors.success} />
                      <Text style={styles.verifiedText}>Verified</Text>
                    </View>
                  ) : null}

                  {isOwnReview ? (
                    <View style={styles.ownActions}>
                      <Pressable
                        onPress={() => handleOpenReviewForm(review)}
                        hitSlop={8}
                        accessibilityLabel="Edit my review"
                      >
                        <Edit3 size={14} color={colors.textSecondary} />
                      </Pressable>
                      <Pressable
                        onPress={() => handleConfirmDelete(review._id)}
                        disabled={deleteMutation.isPending}
                        hitSlop={8}
                        accessibilityLabel="Delete my review"
                      >
                        <Trash2 size={14} color={colors.error} />
                      </Pressable>
                    </View>
                  ) : null}
                </View>

                {review.title ? (
                  <Text style={styles.reviewTitle}>{review.title}</Text>
                ) : null}
                {review.comment ? (
                  <Text style={styles.reviewComment}>{review.comment}</Text>
                ) : null}

                {review.createdAt ? (
                  <Text style={styles.reviewDate}>
                    {new Date(review.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </Text>
                ) : null}
              </View>
            );
          })}

          {hasMore ? (
            <Pressable
              onPress={() => {
                triggerHaptic("selection");
                setPage((p) => p + 1);
              }}
              disabled={reviewsQuery.isFetching}
              style={({ pressed }) => [styles.loadMoreBtn, pressed && styles.pressed]}
            >
              {reviewsQuery.isFetching ? (
                <ActivityIndicator size="small" color={colors.foreground} />
              ) : (
                <Text style={styles.loadMoreText}>
                  Load More Reviews ({accumulatedReviews.length} of{" "}
                  {totalReviews})
                </Text>
              )}
            </Pressable>
          ) : null}
        </View>
      )}

      <BottomSheet
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={editingReview ? "Edit Your Review" : "Write a Review"}
        subtitle="Share quality, sizing, and fit feedback"
        maxHeightPct="82%"
        footer={
          <Button
            title={editingReview ? "Update Review" : "Submit Review"}
            loading={isMutating}
            onPress={handleSubmit}
          />
        }
      >
        <View style={styles.sheetForm}>
          <Text style={styles.fieldLabel}>Overall Rating</Text>
          <View style={styles.starSelector}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Pressable
                key={i}
                onPress={() => {
                  triggerHaptic("selection");
                  setRating(i);
                }}
                hitSlop={6}
              >
                <Star
                  size={30}
                  color={colors.brandAmber}
                  fill={i <= rating ? colors.brandAmber : "transparent"}
                />
              </Pressable>
            ))}
          </View>

          <Text style={styles.fieldLabel}>Headline (optional)</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g., Great fabric & fit"
            placeholderTextColor={colors.textSecondary}
            style={styles.textInput}
          />

          <Text style={styles.fieldLabel}>Your Review</Text>
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Share details on quality, sizing, and comfort..."
            placeholderTextColor={colors.textSecondary}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            style={[styles.textInput, { minHeight: 100 }]}
          />
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.md,
    borderRadius: radius["2xl"],
    backgroundColor: colors.card,
    padding: spacing.lg,
    ...shadows.card,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 16,
    color: colors.foreground,
  },
  writeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceWarm,
  },
  writeBtnText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12,
    color: colors.foreground,
  },
  summaryCard: {
    flexDirection: "row",
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.xl,
    padding: 14,
    marginBottom: 12,
    gap: 14,
    alignItems: "center",
  },
  avgBox: {
    alignItems: "center",
    justifyContent: "center",
    paddingRight: 14,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: colors.border,
    minWidth: 92,
  },
  avgNum: {
    fontFamily: typography.fontFamily.black,
    fontSize: 26,
    color: colors.foreground,
  },
  starsRow: {
    flexDirection: "row",
    gap: 2,
    marginVertical: 4,
  },
  totalText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: "center",
  },
  barsBox: {
    flex: 1,
    gap: 5,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  barStar: {
    width: 24,
    fontFamily: typography.fontFamily.semibold,
    fontSize: 11,
    color: colors.textSecondary,
  },
  barTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.white,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    backgroundColor: colors.brandAmber,
    borderRadius: 3,
    overflow: "hidden",
  },
  barCount: {
    width: 20,
    textAlign: "right",
    fontFamily: typography.fontFamily.medium,
    fontSize: 11,
    color: colors.textSecondary,
  },
  skeletonList: {
    gap: 10,
  },
  emptyBox: {
    paddingVertical: 18,
    alignItems: "center",
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.xl,
    paddingHorizontal: 14,
  },
  emptyTitle: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 14,
    color: colors.foreground,
  },
  emptySub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
    textAlign: "center",
  },
  reviewsList: {
    gap: 10,
  },
  reviewCard: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.xl,
    padding: 13,
    gap: 6,
  },
  reviewTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  ratingTag: {
    backgroundColor: colors.success,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  ratingTagText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 10.5,
    color: colors.white,
  },
  reviewerName: {
    flex: 1,
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13,
    color: colors.foreground,
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  verifiedText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 11,
    color: colors.success,
  },
  ownActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginLeft: 4,
  },
  reviewTitle: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 13.5,
    color: colors.foreground,
  },
  reviewComment: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  reviewDate: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  loadMoreBtn: {
    marginTop: 4,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 11,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceWarm,
  },
  loadMoreText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 12.5,
    color: colors.foreground,
  },
  pressed: {
    opacity: 0.8,
  },
  sheetForm: {
    gap: 10,
  },
  fieldLabel: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 12.5,
    color: colors.foreground,
    marginTop: 2,
  },
  starSelector: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 4,
  },
  textInput: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.xl,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: typography.fontFamily.regular,
    fontSize: 13.5,
    color: colors.foreground,
  },
});
