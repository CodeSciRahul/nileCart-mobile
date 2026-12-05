import { apiClient } from "@/api/client";
import { setStoredToken } from "@/api/tokenStorage";
import type { AuthLookupResponse, AuthResponse, User } from "@/types/models";

export const lookupAuthMethods = (email: string) =>
  apiClient.post("/auth/lookup", {
    email,
    role: "customer",
  }) as Promise<AuthLookupResponse>;

export const loginWithPassword = async ({
  email,
  password,
}: {
  email: string;
  password: string;
}) => {
  const data = (await apiClient.post("/auth/login", {
    email,
    password,
  })) as AuthResponse;

  if (data.token) {
    await setStoredToken(data.token);
  }

  return data;
};

export const sendOtp = (email: string) =>
  apiClient.post("/auth/send-otp", { email }) as Promise<{
    success?: boolean;
    message?: string;
    email?: string;
    expiresIn?: number;
  }>;

export const verifyOtp = async ({
  email,
  otp,
}: {
  email: string;
  otp: string;
}) => {
  const data = (await apiClient.post("/auth/verify-otp", {
    email,
    otp,
  })) as AuthResponse;

  if (data.token) {
    await setStoredToken(data.token);
  }

  return data;
};

export const sendForgotPasswordOtp = (email: string) =>
  apiClient.post("/auth/forgot-password/send-otp", {
    email,
    role: "customer",
  }) as Promise<{
    success?: boolean;
    message?: string;
    email?: string;
    expiresIn?: number;
  }>;

export const verifyForgotPasswordOtp = ({
  email,
  otp,
}: {
  email: string;
  otp: string;
}) =>
  apiClient.post("/auth/forgot-password/verify-otp", {
    email,
    otp,
  }) as Promise<{
    success?: boolean;
    resetToken: string;
    message?: string;
  }>;

export const resetPassword = ({
  resetToken,
  email,
  otp,
  newPassword,
  confirmPassword,
}: {
  resetToken?: string;
  email?: string;
  otp?: string;
  newPassword: string;
  confirmPassword: string;
}) =>
  apiClient.post("/auth/forgot-password/reset", {
    resetToken,
    email,
    otp,
    newPassword,
    confirmPassword,
  }) as Promise<{ success?: boolean; message?: string }>;

export const setPassword = ({
  password,
  confirmPassword,
}: {
  password: string;
  confirmPassword: string;
}) =>
  apiClient.post("/auth/set-password", {
    password,
    confirmPassword,
  }) as Promise<{ success?: boolean; message?: string; hasPassword?: boolean }>;

export const changePassword = ({
  currentPassword,
  newPassword,
  confirmPassword,
}: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) =>
  apiClient.post("/auth/change-password", {
    currentPassword,
    newPassword,
    confirmPassword,
  }) as Promise<{ success?: boolean; message?: string; hasPassword?: boolean }>;

export const fetchProfile = () =>
  apiClient.get("/users/me") as Promise<{ success?: boolean; user: User }>;

export const updateUserProfile = (profile: Partial<User>) =>
  apiClient.put("/users/me", profile) as Promise<{
    success?: boolean;
    user: User;
  }>;

export const deleteAccount = () =>
  apiClient.delete("/users/me") as Promise<{ success?: boolean }>;

export const logoutFromBackend = () =>
  apiClient.post("/auth/logout") as Promise<{ success?: boolean }>;
