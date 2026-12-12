import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from '../types';
import { alertsApi, isNetworkError } from '../services/api';
import { mockAlerts } from '../data/mockAlerts';

interface AlertsState {
    alerts: Alert[];
    isLoading: boolean;
    hasSeededDemo: boolean;
    error: string | null;
    filter: 'all' | 'price_drop' | 'target_reached' | 'deal';

    // Actions
    fetchAlerts: () => Promise<void>;
    markAsRead: (id: string) => Promise<void>;
    markAllAsRead: () => Promise<void>;
    deleteAlert: (id: string) => Promise<void>;
    setFilter: (filter: 'all' | 'price_drop' | 'target_reached' | 'deal') => void;
    addAlert: (alert: Alert) => void;
}

export const useAlertsStore = create<AlertsState>()(
    persist(
        (set, get) => ({
            alerts: [],
            isLoading: false,
            hasSeededDemo: false,
            error: null,
            filter: 'all',

            fetchAlerts: async () => {
                set({ isLoading: true, error: null });
                try {
                    const alerts = await alertsApi.getAll();
                    set({ alerts, isLoading: false, error: null });
                } catch (error: any) {
                    if (isNetworkError(error)) {
                        const { alerts, hasSeededDemo } = get();
                        set({
                            alerts: alerts.length > 0 ? alerts : hasSeededDemo ? [] : mockAlerts,
                            hasSeededDemo: true,
                            isLoading: false,
                            error: null,
                        });
                        return;
                    }
                    set({ error: error.message, isLoading: false });
                }
            },

            markAsRead: async (id) => {
                set((state) => ({
                    alerts: state.alerts.map((a) =>
                        a.id === id ? { ...a, isRead: true } : a
                    ),
                }));
                try {
                    await alertsApi.markAsRead(id);
                } catch (error) {
                    if (!isNetworkError(error)) {
                        console.error('Failed to mark alert as read:', error);
                    }
                }
            },

            markAllAsRead: async () => {
                set((state) => ({
                    alerts: state.alerts.map((a) => ({ ...a, isRead: true })),
                }));
                try {
                    await alertsApi.markAllAsRead();
                } catch (error) {
                    if (!isNetworkError(error)) {
                        console.error('Failed to mark all alerts as read:', error);
                    }
                }
            },

            deleteAlert: async (id) => {
                set((state) => ({
                    alerts: state.alerts.filter((a) => a.id !== id),
                }));
                try {
                    await alertsApi.delete(id);
                } catch (error) {
                    if (!isNetworkError(error)) {
                        console.error('Failed to delete alert:', error);
                    }
                }
            },

            setFilter: (filter) => {
                set({ filter });
            },

            addAlert: (alert) => {
                set((state) => ({
                    alerts: [alert, ...state.alerts],
                }));
            },
        }),
        {
            name: 'alerts-storage',
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (state) => ({
                alerts: state.alerts,
                hasSeededDemo: state.hasSeededDemo,
            }),
        }
    )
);

// Selectors
export const useUnreadCount = () =>
    useAlertsStore((state) => state.alerts.filter((a) => !a.isRead).length);

export const useFilteredAlerts = () =>
    useAlertsStore((state) => {
        if (state.filter === 'all') return state.alerts;
        return state.alerts.filter((a) => a.type === state.filter);
    });
