import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { TokenResponse, User } from "../types";
import { api } from "../api/client";

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  fetchUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,

      login: async (username: string, password: string) => {
        const data = await api.post<TokenResponse>("/auth/login", {
          username,
          password,
        });
        set({
          accessToken: data.access_token,
          refreshToken: data.refresh_token,
        });
        // Fetch user profile after login
        const user = await api.get<User>("/auth/me");
        set({ user });
      },

      logout: () => {
        set({ accessToken: null, refreshToken: null, user: null });
      },

      fetchUser: async () => {
        const token = get().accessToken;
        if (!token) return;
        try {
          const user = await api.get<User>("/auth/me");
          set({ user });
        } catch {
          set({ accessToken: null, refreshToken: null, user: null });
        }
      },
    }),
    {
      name: "auth-storage",
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
      }),
    },
  ),
);
