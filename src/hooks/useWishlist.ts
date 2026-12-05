import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { getWishlist, toggleWishlist } from "@/services/wishlistService";
import { useAuthStore } from "@/store/authStore";
import { savePendingAuthIntent } from "@/store/authIntentStore";
import { useUiStore } from "@/store/uiStore";
import { ApiError } from "@/api/client";
import { router } from "expo-router";
import type { WishlistResponse } from "@/types/models";

export function useWishlistQuery() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const loading = useAuthStore((s) => s.loading);

  return useQuery({
    queryKey: queryKeys.wishlist,
    queryFn: getWishlist,
    enabled: isAuthenticated && !loading,
    staleTime: 60_000,
  });
}

/**
 * Per-product boolean selector so toggling a single wishlist item only
 * re-renders matching ProductCards instead of every card in lists/grids.
 */
export function useIsProductWishlisted(
  productId?: string,
  override?: boolean
): boolean {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const loading = useAuthStore((s) => s.loading);

  const selectWishlisted = useCallback(
    (data?: WishlistResponse) => {
      if (!productId || !data) return false;
      const items = data.items || [];
      const products = data.products || [];
      return (
        items.some(
          (item) => item.product?._id === productId || item._id === productId
        ) || products.some((p) => p._id === productId)
      );
    },
    [productId]
  );

  const query = useQuery({
    queryKey: queryKeys.wishlist,
    queryFn: getWishlist,
    enabled: isAuthenticated && !loading && typeof override !== "boolean",
    staleTime: 60_000,
    select: selectWishlisted,
  });

  return typeof override === "boolean" ? override : Boolean(query.data);
}

export function useToggleWishlist() {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const showToast = useUiStore((s) => s.showToast);

  return useMutation({
    mutationFn: async (productId: string) => {
      if (!isAuthenticated) {
        savePendingAuthIntent({
          actionId: "WISHLIST",
          payload: { productId },
        });
        showToast("Please sign in to save items to your wishlist");
        router.push("/auth");
        throw new ApiError("Please sign in to save items.", 401);
      }
      return toggleWishlist(productId);
    },
    onSuccess: (res) => {
      if (res && (Array.isArray(res.products) || Array.isArray(res.items))) {
        queryClient.setQueryData(queryKeys.wishlist, res);
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.wishlist });
      showToast(
        res?.inWishlist === false ? "Removed from wishlist" : "Added to wishlist",
        "success"
      );
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError && error.status === 401) return;
      const message =
        error instanceof Error ? error.message : "Could not update wishlist.";
      showToast(message, "error");
    },
  });
}
