import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi, setAuthToken, setAuthUserId, isNetworkError, AuthUser } from '../services/api';

interface AuthState {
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
                    setAuthToken(token);
                    setAuthUserId(user.id);
                    set({ user, token, isLoading: false, isGuest: false });
                    return true;
                } catch (error: any) {
                    const message = isNetworkError(error)
                        ? 'Server unreachable. Continue as Guest or set your server URL in Settings.'
                        : error.message;
                    set({ error: message, isLoading: false });
                    return false;
                }
            },

            register: async (email, password, name) => {
                set({ isLoading: true, error: null });
                try {
                    const { user, token } = await authApi.register(email, password, name);
                    setAuthToken(token);
                    setAuthUserId(user.id);
                    set({ user, token, isLoading: false, isGuest: false });
                    return true;
                } catch (error: any) {
                    const message = isNetworkError(error)
                        ? 'Server unreachable. Continue as Guest or set your server URL in Settings.'
                        : error.message;
                    set({ error: message, isLoading: false });
                    return false;
                }
            },

            logout: () => {
                setAuthToken(null);
                setAuthUserId(null);
                set({ user: null, token: null, isGuest: false });
            },

            continueAsGuest: () => {
                setAuthUserId(null);
                set({ isGuest: true, user: null, token: null });
            },

            clearError: () => {
                set({ error: null });
            },

            checkAuth: async () => {
                const { token, user: storedUser } = get();
                if (!token) {
                    setAuthUserId(storedUser?.id || null);
                    return;
                }

                try {
                    const user = await authApi.getMe(token);
                    setAuthToken(token);
                    setAuthUserId(user.id);
                    set({ user });
                } catch {
                    // Token expired or invalid
                    set({ user: null, token: null });
                    setAuthToken(null);
                    setAuthUserId(null);
                }
            },

            completeOnboarding: () => {
                set({ hasCompletedOnboarding: true });
            },
        }),
        {
            name: 'auth-storage',
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (state) => ({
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
