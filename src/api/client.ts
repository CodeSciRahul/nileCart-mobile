import axios, { type AxiosError } from "axios";
import { getStoredToken, setStoredToken } from "@/api/tokenStorage";
import type { ApiErrorShape } from "@/types/models";

const trimSlash = (value: string) => value.replace(/\/$/, "");

export const getApiBaseUrl = () => {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  return trimSlash(fromEnv || "http://localhost:5000/api");
};

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

/**
 * Registers a callback invoked when an authenticated request fails with 401 (expired/invalid JWT)
 * or account deactivation.
 */
export function registerUnauthorizedHandler(handler: UnauthorizedHandler) {
  unauthorizedHandler = handler;
}

const AUTH_CREDENTIAL_PATHS = [
  "/auth/login",
  "/auth/lookup",
  "/auth/send-otp",
  "/auth/verify-otp",
  "/auth/change-password",
  "/auth/forgot-password/",
];

function isCredentialSubmissionUrl(url?: string): boolean {
  if (!url) return false;
  return AUTH_CREDENTIAL_PATHS.some((prefix) => url.includes(prefix));
}

export class ApiError extends Error implements ApiErrorShape {
  status?: number;
  data?: unknown;

  constructor(message: string, status?: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

apiClient.interceptors.request.use(async (config) => {
  const token = await getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response.data,
  async (error: AxiosError<{ message?: string }>) => {
    const data = error.response?.data ?? {};
    const status = error.response?.status;
    const requestUrl = error.config?.url;
    const isAuthAttempt = isCredentialSubmissionUrl(requestUrl);

    let message = data.message;

    if (!message) {
      if (!status && error.message === "Network Error") {
        message = "Unable to connect. Check your internet connection.";
      } else if (status === 401) {
        message = isAuthAttempt
          ? "Invalid credentials. Please try again."
          : "Session expired. Please sign in again.";
      } else if (status === 403) {
        message = "You don't have permission to perform this action.";
      } else if (status === 404) {
        message = "Resource not found.";
      } else if (status && status >= 500) {
        message = "Server error. Please try again later.";
      } else {
        message = `Request failed (${status || "network"})`;
      }
    }

    const accountDeactivated =
      status === 403 &&
      typeof data.message === "string" &&
      data.message.toLowerCase().includes("deactivated");

    if ((status === 401 && !isAuthAttempt) || accountDeactivated) {
      await setStoredToken(null);
      unauthorizedHandler?.();
    }

    return Promise.reject(new ApiError(message, status, data));
  }
);
