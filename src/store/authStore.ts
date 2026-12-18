import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import { authApi, AuthUser } from '../services/api';

interface AuthState {
    guestId: string;
    user: AuthUser | null;
    token: string | null;
    isLoading: boolean;
    error: string | null;
    isGuest: boolean;
    hasCompletedOnboarding: boolean;

    // Actions
    login: (email: string, password: string) => Promise<boolean>;
    register: (email: string, password: string, name: string) => Promise<boolean>;
    logout: () => void;
    continueAsGuest: () => void;
    clearError: () => void;
    checkAuth: () => Promise<void>;
    completeOnboarding: () => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            guestId: 'guest-' + randomUUID(),
            user: null,
            token: null,
            isLoading: false,
            error: null,
            isGuest: false,
            hasCompletedOnboarding: false,

            login: async (email, password) => {
                set({ isLoading: true, error: null });
                try {
                    const { user, token } = await authApi.login(email, password);
                    set({ user, token, isLoading: false, isGuest: false });
                    return true;
                } catch (error: any) {
                    const message = error.message;
                    set({ error: message, isLoading: false });
                    return false;
                }
            },

            register: async (email, password, name) => {
                set({ isLoading: true, error: null });
                try {
                    const { user, token } = await authApi.register(email, password, name);
                    set({ user, token, isLoading: false, isGuest: false });
                    return true;
                } catch (error: any) {
                    const message = error.message;
                    set({ error: message, isLoading: false });
                    return false;
                }
            },

            logout: () => {
                set({ user: null, token: null, isGuest: false, error: null });
            },

            continueAsGuest: () => {
                set({ isGuest: true, user: null, token: null, error: null });
            },

            clearError: () => {
                set({ error: null });
            },

            checkAuth: async () => {
                const { token, logout } = get();
                if (!token) return;
                try {
                    const user = await authApi.getMe(token);
                    if (get().token === token) set({ user });
                } catch (error: any) {
                    if (get().token === token && [401, 404].includes(error.response?.status)) logout();
                }
            },

            completeOnboarding: () => {
                set({ hasCompletedOnboarding: true });
            },
        }),
        {
            name: 'auth-storage',
            skipHydration: true,
            version: 1,
            migrate: saved => ({ ...(saved as AuthState), guestId: 'guest-' + randomUUID() }),
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (state) => ({
                guestId: state.guestId,
                user: state.user,
                token: state.token,
                isGuest: state.isGuest,
                hasCompletedOnboarding: state.hasCompletedOnboarding,
            }),
        }
    )
);

// Selector for checking if user is authenticated or guest
export const useIsAuthenticated = () =>
    useAuthStore((state) => !!state.user || state.isGuest);

// Selector for checking onboarding status
export const useHasCompletedOnboarding = () =>
    useAuthStore((state) => state.hasCompletedOnboarding);
