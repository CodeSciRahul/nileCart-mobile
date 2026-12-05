import type { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { addCartItem } from "@/services/cartService";
import { toggleWishlist } from "@/services/wishlistService";
import { useUiStore } from "@/store/uiStore";

const INTENT_TTL_MS = 15 * 60 * 1000;

export type PendingAuthIntent =
  | {
      actionId: "ADD_TO_CART" | "BUY_NOW";
      payload: { productId: string; variantSku: string; quantity?: number };
      createdAt?: number;
    }
  | {
      actionId: "WISHLIST";
      payload: { productId: string };
      createdAt?: number;
    };

let pendingIntent: PendingAuthIntent | null = null;
let resumingInFlight = false;

export function savePendingAuthIntent(intent: PendingAuthIntent): void {
  pendingIntent = {
    ...intent,
    createdAt: Date.now(),
  };
}

export function peekPendingAuthIntent(): PendingAuthIntent | null {
  if (!pendingIntent) return null;
  if (
    pendingIntent.createdAt &&
    Date.now() - pendingIntent.createdAt > INTENT_TTL_MS
  ) {
    pendingIntent = null;
    return null;
  }
  return pendingIntent;
}

export function consumePendingAuthIntent(): PendingAuthIntent | null {
  const intent = peekPendingAuthIntent();
  pendingIntent = null;
  return intent;
}

export function clearPendingAuthIntent(): void {
  pendingIntent = null;
}

/**
 * Resumes any pre-login shopping action (e.g. Add to Bag or Wishlist toggle)
 * captured before routing an unauthenticated user to `/auth`.
 */
export async function resumePendingAuthIntent(
  queryClient: QueryClient
): Promise<PendingAuthIntent | null> {
  if (resumingInFlight) return null;

  const intent = consumePendingAuthIntent();
  if (!intent) return null;

  resumingInFlight = true;
  const showToast = useUiStore.getState().showToast;

  try {
    if (intent.actionId === "ADD_TO_CART" || intent.actionId === "BUY_NOW") {
      const { productId, variantSku, quantity = 1 } = intent.payload;
      if (productId && variantSku) {
        await addCartItem(productId, variantSku, quantity);
        await queryClient.invalidateQueries({ queryKey: queryKeys.cart });
        showToast("Item added to bag", "success");
      }
      return intent;
    }

    if (intent.actionId === "WISHLIST") {
      const { productId } = intent.payload;
      if (productId) {
        const res = await toggleWishlist(productId);
        await queryClient.invalidateQueries({ queryKey: queryKeys.wishlist });
        showToast(
          res?.inWishlist === false ? "Removed from wishlist" : "Added to wishlist",
          "success"
        );
      }
      return intent;
    }

    return intent;
  } catch (err) {
    showToast(
      err instanceof Error
        ? err.message
        : "Could not complete your action. Please try again.",
      "error"
    );
    return intent;
  } finally {
    resumingInFlight = false;
  }
}
