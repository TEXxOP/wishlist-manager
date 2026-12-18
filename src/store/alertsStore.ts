import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from '../types';
import { alertsApi } from '../services/api';

interface AlertsState {
    owner: string | null;
    alerts: Alert[];
    isLoading: boolean;
    error: string | null;
    filter: 'all' | 'price_drop' | 'target_reached' | 'deal';
    fetchAlerts: () => Promise<void>;
    markAsRead: (id: string) => Promise<void>;
    markAllAsRead: () => Promise<void>;
    deleteAlert: (id: string) => Promise<void>;
    setFilter: (filter: AlertsState['filter']) => void;
}

let revision = 0;
export const useAlertsStore = create<AlertsState>()(persist((set, get) => {
    const mutate = async (request: Promise<void>, change: (alerts: Alert[]) => Alert[]) => {
        const owner = get().owner;
        try {
            await request;
            if (get().owner !== owner) return;
            revision++;
            set({ alerts: change(get().alerts), isLoading: false, error: null });
        } catch (error: any) {
            if (get().owner === owner) set({ error: error.message });
        }
    };
    return {
        owner: null,
        alerts: [],
        isLoading: false,
        error: null,
        filter: 'all',
        fetchAlerts: async () => {
            const owner = get().owner;
            const request = ++revision;
            set({ isLoading: true, error: null });
            try {
                const alerts = await alertsApi.getAll();
                if (owner === get().owner && request === revision) set({ alerts, isLoading: false });
            } catch (error: any) {
                if (owner === get().owner && request === revision) set({ error: error.message, isLoading: false });
            }
        },
        markAsRead: id => mutate(alertsApi.markAsRead(id),
            list => list.map(a => a.id === id ? { ...a, isRead: true } : a)),
        markAllAsRead: () => mutate(alertsApi.markAllAsRead(),
            list => list.map(a => ({ ...a, isRead: true }))),
        deleteAlert: id => mutate(alertsApi.delete(id), list => list.filter(a => a.id !== id)),
        setFilter: filter => set({ filter }),
    };
}, {
    name: 'alerts-storage',
    skipHydration: true,
    storage: createJSONStorage(() => AsyncStorage),
    partialize: ({ owner, alerts }) => ({ owner, alerts }),
}));

export const useUnreadCount = () =>
    useAlertsStore(state => state.alerts.filter(a => !a.isRead).length);

export const useFilteredAlerts = () =>
    useAlertsStore(useShallow(state => state.filter === 'all'
        ? state.alerts
        : state.alerts.filter(a => a.type === state.filter)));
