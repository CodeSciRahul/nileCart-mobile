import type { CartItem } from "@/types/models";

/**
 * Computes total MRP, total selling price, and MRP discount savings
 * across bag line items, matching web lib/cartPricing.js.
 */
export function getMrpSavings(items: CartItem[] = []) {
  let totalMrp = 0;
  let totalPrice = 0;

  items.forEach((item) => {
    const variant =
      item?.variant ||
      item?.product?.variants?.find((v) => v?.sku === item?.variantSku);
    if (!variant) return;

    const qty = Number(item.quantity) || 1;
    const price = Number(variant.price ?? item.product?.price) || 0;
    const mrp = Number(variant.mrp ?? item.product?.mrp ?? price) || price;

    totalMrp += mrp * qty;
    totalPrice += price * qty;
  });

  return {
    totalMrp,
    totalPrice,
    mrpDiscount: Math.max(0, totalMrp - totalPrice),
  };
}

