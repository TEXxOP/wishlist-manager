import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, persist } from 'zustand/middleware';
import { UserSettings } from '../types';

interface SettingsState {
    settings: UserSettings;

    // Actions
    updateNotificationSetting: (
        key: keyof UserSettings['notifications'],
        value: boolean
    ) => void;
    setDefaultTargetPercentage: (percentage: number) => void;
    setTrackingInterval: (interval: UserSettings['trackingInterval']) => void;
}

const defaultSettings: UserSettings = {
    notifications: {
        priceDrop: true,
        targetReached: true,
        dailyDigest: false,
        dealAlerts: true,
    },
    defaultTargetPercentage: 10,
    trackingInterval: 'daily',
    currency: '₹',
};

export const useSettingsStore = create<SettingsState>()(persist((set) => ({
    settings: defaultSettings,

    updateNotificationSetting: (key, value) => {
        set((state) => ({
            settings: {
                ...state.settings,
                notifications: {
                    ...state.settings.notifications,
                    [key]: value,
                },
            },
        }));
    },

    setDefaultTargetPercentage: (percentage) => {
        set((state) => ({
            settings: {
                ...state.settings,
                defaultTargetPercentage: percentage,
            },
        }));
    },

    setTrackingInterval: (interval) => {
        set((state) => ({
            settings: {
                ...state.settings,
                trackingInterval: interval,
            },
        }));
    },
}), {
    name: 'settings-storage',
    skipHydration: true,
    storage: createJSONStorage(() => AsyncStorage),
    partialize: ({ settings }) => ({ settings }),
}));
