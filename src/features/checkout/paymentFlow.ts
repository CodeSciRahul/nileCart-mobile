import * as Linking from "expo-linking";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";
import {
  initializeCheckout,
  retryCheckout,
  verifyPayment,
  type CheckoutInitResponse,
  type PaymentVerifyResponse,
} from "@/services/checkoutService";

WebBrowser.maybeCompleteAuthSession();

const PENDING_TX_KEY = "nilecart_pending_tx";
const PENDING_TX_TTL_MS = 30 * 60 * 1000;

let activePaymentMutex = false;

export type PendingPaymentTransaction = {
  txRef: string;
  orderId?: string;
  orderNumber?: string;
  createdAt: number;
};

export function getMobilePaymentRedirectUrl() {
  const fromEnv = process.env.EXPO_PUBLIC_PAYMENT_REDIRECT_URL?.trim();
  if (fromEnv) return fromEnv;
  return Linking.createURL("/checkout/payment/callback");
}

function parseCallbackUrl(url: string | null | undefined) {
  if (!url) return null;
  try {
    const parsed = Linking.parse(url);
    const q = parsed.queryParams || {};
    const txRef = String(q.tx_ref || q.txRef || "");
    if (!txRef) return null;
    return {
      txRef,
      transactionId: q.transaction_id
        ? String(q.transaction_id)
        : q.transactionId
          ? String(q.transactionId)
          : null,
      status: q.status ? String(q.status) : null,
    };
  } catch {
    return null;
  }
}

export async function savePendingPaymentTransaction(
  record: Omit<PendingPaymentTransaction, "createdAt">
): Promise<void> {
  try {
    await SecureStore.setItemAsync(
      PENDING_TX_KEY,
      JSON.stringify({ ...record, createdAt: Date.now() })
    );
  } catch {
    // Non-fatal on environments without SecureStore persistence
  }
}

export async function getPendingPaymentTransaction(): Promise<PendingPaymentTransaction | null> {
  try {
    const raw = await SecureStore.getItemAsync(PENDING_TX_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingPaymentTransaction;
    if (!parsed?.txRef) {
      await clearPendingPaymentTransaction();
      return null;
    }
    if (Date.now() - (parsed.createdAt || 0) > PENDING_TX_TTL_MS) {
      await clearPendingPaymentTransaction();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function clearPendingPaymentTransaction(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(PENDING_TX_KEY);
  } catch {
    // ignore
  }
}

export function isTerminalPaymentResponse(
  res?: PaymentVerifyResponse | null
): boolean {
  return Boolean(
    res && (res.paid || res.alreadyPaid || res.failed || res.cancelled)
  );
}

async function verifyAfterBrowserDismissal(
  txRef: string
): Promise<PaymentVerifyResponse | null> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const verify = await verifyPayment({ txRef });
      if (isTerminalPaymentResponse(verify)) {
        await clearPendingPaymentTransaction();
      }
      return verify;
    } catch {
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }
  }
  return null;
}

/**
 * Opens Flutterwave hosted checkout, tracks pending txRef across app backgrounding,
 * and always verifies authoritatively against the backend server.
 */
export async function startOnlinePayment(addressId: string): Promise<{
  init: CheckoutInitResponse;
  verify: PaymentVerifyResponse | null;
  dismissedWithoutCallback: boolean;
}> {
  if (activePaymentMutex) {
    throw new Error("A payment session is already in progress.");
  }

  activePaymentMutex = true;
  try {
    const init = await initializeCheckout({
      addressId,
      platform: "mobile",
    });

    if (!init.checkoutUrl || !init.txRef) {
      throw new Error("Could not start online payment. Please try again.");
    }

    await savePendingPaymentTransaction({
      txRef: init.txRef,
      orderId: init.order?._id,
      orderNumber: init.order?.orderNumber,
    });

    const redirectUrl = getMobilePaymentRedirectUrl();
    const result = await WebBrowser.openAuthSessionAsync(
      init.checkoutUrl,
      redirectUrl
    );

    const fromRedirect =
      result.type === "success" ? parseCallbackUrl(result.url) : null;

    const txRef = fromRedirect?.txRef || init.txRef;

    // Browser closed without redirect URL: verify without force-cancelling
    if (!fromRedirect) {
      const verify = await verifyAfterBrowserDismissal(txRef);
      return {
        init,
        verify,
        dismissedWithoutCallback: result.type !== "success",
      };
    }

    const normalizedStatus =
      fromRedirect.status === "cancelled" || fromRedirect.status === "canceled"
        ? "cancelled"
        : undefined;

    const verify = await verifyPayment({
      txRef,
      transactionId: fromRedirect.transactionId,
      status: normalizedStatus,
    });

    if (isTerminalPaymentResponse(verify)) {
      await clearPendingPaymentTransaction();
    }

    return {
      init,
      verify,
      dismissedWithoutCallback: false,
    };
  } finally {
    activePaymentMutex = false;
  }
}

export async function retryOnlinePayment(orderId: string) {
  if (activePaymentMutex) {
    throw new Error("A payment session is already in progress.");
  }

  activePaymentMutex = true;
  try {
    const init = await retryCheckout(orderId, "mobile");
    if (!init.checkoutUrl || !init.txRef) {
      throw new Error("Could not retry payment.");
    }

    await savePendingPaymentTransaction({
      txRef: init.txRef,
      orderId: init.order?._id || orderId,
      orderNumber: init.order?.orderNumber,
    });

    const redirectUrl = getMobilePaymentRedirectUrl();
    const result = await WebBrowser.openAuthSessionAsync(
      init.checkoutUrl,
      redirectUrl
    );
    const fromRedirect =
      result.type === "success" ? parseCallbackUrl(result.url) : null;
    const txRef = fromRedirect?.txRef || init.txRef;

    if (!fromRedirect) {
      const verify = await verifyAfterBrowserDismissal(txRef);
      return { init, verify };
    }

    const normalizedStatus =
      fromRedirect.status === "cancelled" || fromRedirect.status === "canceled"
        ? "cancelled"
        : undefined;

    const verify = await verifyPayment({
      txRef,
      transactionId: fromRedirect.transactionId,
      status: normalizedStatus,
    });

    if (isTerminalPaymentResponse(verify)) {
      await clearPendingPaymentTransaction();
    }

    return { init, verify };
  } finally {
    activePaymentMutex = false;
  }
}

export { parseCallbackUrl, verifyPayment };
