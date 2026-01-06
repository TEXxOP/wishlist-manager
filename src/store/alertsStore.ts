import { create } from 'zustand';
import { Alert } from '../types';
import { alertsApi } from '../services/api';

interface AlertsState {
    alerts: Alert[];
    isLoading: boolean;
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

export const useAlertsStore = create<AlertsState>((set, get) => ({
    alerts: [],
    isLoading: false,
    error: null,
    filter: 'all',

    fetchAlerts: async () => {
        set({ isLoading: true, error: null });
        try {
            const alerts = await alertsApi.getAll();
            set({ alerts, isLoading: false });
        } catch (error: any) {
            set({ error: error.message, isLoading: false });
        }
    },

    markAsRead: async (id) => {
        try {
            await alertsApi.markAsRead(id);
            set((state) => ({
                alerts: state.alerts.map((a) =>
                    a.id === id ? { ...a, isRead: true } : a
                ),
            }));
        } catch (error) {
            console.error('Failed to mark alert as read:', error);
        }
    },

    markAllAsRead: async () => {
        try {
            await alertsApi.markAllAsRead();
            set((state) => ({
                alerts: state.alerts.map((a) => ({ ...a, isRead: true })),
            }));
        } catch (error) {
            console.error('Failed to mark all alerts as read:', error);
        }
    },

    deleteAlert: async (id) => {
        try {
            await alertsApi.delete(id);
            set((state) => ({
                alerts: state.alerts.filter((a) => a.id !== id),
            }));
        } catch (error) {
            console.error('Failed to delete alert:', error);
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
}));

// Selectors
export const useUnreadCount = () =>
    useAlertsStore((state) => state.alerts.filter((a) => !a.isRead).length);

export const useFilteredAlerts = () =>
    useAlertsStore((state) => {
        if (state.filter === 'all') return state.alerts;
        return state.alerts.filter((a) => a.type === state.filter);
    });
