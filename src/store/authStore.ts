import { create } from "zustand";
import { registerUnauthorizedHandler } from "@/api/client";
import { getStoredToken, setStoredToken } from "@/api/tokenStorage";
import {
  fetchProfile,
  logoutFromBackend,
} from "@/services/authService";
import { clearPendingAuthIntent } from "@/store/authIntentStore";
import { useUiStore } from "@/store/uiStore";
import type { User } from "@/types/models";

type AuthCacheHook = {
  clearUserCaches: () => void;
  refreshUserCaches: () => void;
};

let authCacheHook: AuthCacheHook | null = null;

/**
 * Connects React Query cache cleanup/invalidation without creating a circular
 * import between QueryClient setup and Zustand auth state.
 */
export function registerAuthCacheHook(hook: AuthCacheHook): void {
  authCacheHook = hook;
}

type AuthState = {
  user: User | null;
  loading: boolean;
  bootstrapped: boolean;
  isAuthenticated: boolean;
  setSession: (data: { token?: string; user?: User }) => Promise<void>;
  refreshProfile: () => Promise<User | null>;
  logout: () => Promise<void>;
  clearLocalSession: () => Promise<void>;
  bootstrap: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  loading: true,
  bootstrapped: false,
  isAuthenticated: false,

  setSession: async (data) => {
    if (data.token) {
      await setStoredToken(data.token);
    }
    if (data.user) {
      set({ user: data.user, isAuthenticated: true, loading: false, bootstrapped: true });
      authCacheHook?.refreshUserCaches();
    }
  },

  clearLocalSession: async () => {
    await setStoredToken(null);
    clearPendingAuthIntent();
    set({ user: null, isAuthenticated: false, loading: false, bootstrapped: true });
    authCacheHook?.clearUserCaches();
  },

  refreshProfile: async () => {
    const token = await getStoredToken();
    if (!token) {
      set({ user: null, isAuthenticated: false });
      return null;
    }

    try {
      const data = await fetchProfile();
      set({ user: data.user, isAuthenticated: !!data.user });
      return data.user;
    } catch {
      await setStoredToken(null);
      set({ user: null, isAuthenticated: false });
      authCacheHook?.clearUserCaches();
      return null;
    }
  },

  logout: async () => {
    try {
      await logoutFromBackend();
    } catch {
      /* cookie/session may already be cleared */
    }
    await get().clearLocalSession();
  },

  bootstrap: async () => {
    if (get().bootstrapped && !get().loading) return;
    set({ loading: true });
    const token = await getStoredToken();
    if (!token) {
      set({
        loading: false,
        bootstrapped: true,
        user: null,
        isAuthenticated: false,
      });
      return;
    }
    await get().refreshProfile();
    set({ loading: false, bootstrapped: true });
  },
}));

registerUnauthorizedHandler(() => {
  const { isAuthenticated, clearLocalSession } = useAuthStore.getState();
  void clearLocalSession();
  if (isAuthenticated) {
    useUiStore
      .getState()
      .showToast("Session expired. Please sign in again.", "error");
  }
});
