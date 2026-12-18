import AsyncStorage from '@react-native-async-storage/async-storage';
import * as BackgroundTask from 'expo-background-task';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { useAlertsStore } from '../store/alertsStore';
import { useProductsStore } from '../store/productsStore';
import { currentOwner, sessionReady } from '../store/session';
import { useSettingsStore } from '../store/settingsStore';
import { Alert, UserSettings } from '../types';
import { notificationsApi } from './api';

const channelId = 'price-alerts';
const taskName = 'wishlist-price-check';
const pushKey = 'wishlist-device-token';
type Status = 'checking' | 'blocked' | 'local' | 'push' | 'off' | 'unavailable';
export const useDeliveryStatus = create<{ status: Status }>(() => ({ status: 'checking' }));

function enabled(type: unknown, prefs: UserSettings['notifications']) {
    switch (type) {
        case 'target_reached': return prefs.targetReached;
        case 'deal': return prefs.priceDrop || prefs.dealAlerts;
        case 'price_drop': return prefs.priceDrop;
        case 'digest': return prefs.dailyDigest;
        default: return false;
    }
}

Notifications.setNotificationHandler({
    handleNotification: async notification => {
        const show = !!currentOwner() && enabled(notification.request.content.data?.type,
            useSettingsStore.getState().settings.notifications);
        return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false };
    },
});

async function prepareChannel() {
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(channelId, {
            name: 'Wishlist price alerts', sound: 'default',
            importance: Notifications.AndroidImportance.HIGH,
        });
    }
}

export async function unregisterDevice() {
    const token = await AsyncStorage.getItem(pushKey);
    if (token) {
        await notificationsApi.unregisterDevice(token);
        await AsyncStorage.removeItem(pushKey);
    }
}

// Serialize preference updates so a slow registration cannot undo the latest switch.
let pending = Promise.resolve();
export function configureNotifications(ask = false, devicePushToken?: Notifications.DevicePushToken) {
    const owner = currentOwner();
    pending = pending.then(async () => {
        if (!owner || owner !== currentOwner()) return;
        const setStatus = (status: Status) => {
            if (owner === currentOwner()) useDeliveryStatus.setState({ status });
        };
        const prefs = useSettingsStore.getState().settings.notifications;
        await prepareChannel();
        let permission = await Notifications.getPermissionsAsync();
        const any = Object.values(prefs).some(Boolean);
        if (any && ask && !permission.granted && permission.canAskAgain) {
            permission = await Notifications.requestPermissionsAsync();
        }
        if (owner !== currentOwner()) return;
        if (!any || !permission.granted) {
            await AsyncStorage.removeItem('alerts-since:' + owner);
            setStatus(any ? 'blocked' : 'off');
            await unregisterDevice().catch(() => {});
            return;
        }

        const key = 'alerts-since:' + owner;
        if (!await AsyncStorage.getItem(key)) await AsyncStorage.setItem(key, new Date().toISOString());
        if (await BackgroundTask.getStatusAsync().catch(() => null) === BackgroundTask.BackgroundTaskStatus.Available
            && !await TaskManager.isTaskRegisteredAsync(taskName).catch(() => true)) {
            await BackgroundTask.registerTaskAsync(taskName, { minimumInterval: 60 }).catch(() => {});
        }

        try {
            const platform = Platform.OS;
            if (platform !== 'ios' && platform !== 'android') return setStatus('unavailable');
            const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
            const { data } = await Notifications.getExpoPushTokenAsync({ projectId, devicePushToken });
            if (owner !== currentOwner()) return;
            const previous = await AsyncStorage.getItem(pushKey);
            if (previous && previous !== data) await unregisterDevice();
            if (owner !== currentOwner()) return;
            await AsyncStorage.setItem(pushKey, data);
            if (owner !== currentOwner()) return;
            const remote = await notificationsApi.registerDevice(data, platform, prefs);
            setStatus(remote ? 'push' : 'local');
        } catch {
            // A build without Firebase or an older API can still deliver local alerts.
            setStatus('local');
        }
    }).catch(() => useDeliveryStatus.setState({ status: 'unavailable' }));
    return pending;
}

async function notify(title: string, body: string, data: Record<string, string>) {
    await Notifications.scheduleNotificationAsync({
        content: { title, body, sound: 'default', data },
        trigger: Platform.OS === 'android' ? { channelId } : null,
    });
}

async function deliverLocal(owner: string, alerts: Alert[], remote: boolean) {
    const prefs = useSettingsStore.getState().settings.notifications;
    const key = 'alerts-since:' + owner;
    const since = await AsyncStorage.getItem(key);
    if (!since || owner !== currentOwner()) return;
    const fresh = alerts.filter(a => a.timestamp > since);
    for (const alert of fresh.reverse()) {
        if (owner !== currentOwner()) return;
        if (!remote && !alert.isRead && enabled(alert.type, prefs)) {
            await notify(alert.title, alert.message, {
                type: alert.type, alertId: alert.id, productId: alert.productId || '',
            });
        }
        await AsyncStorage.setItem(key, alert.timestamp);
    }

    if (prefs.dailyDigest) {
        const today = new Date();
        const digestKey = 'digest:' + owner;
        const day = today.toDateString();
        if (today.getHours() < 18 || await AsyncStorage.getItem(digestKey) === day) return;
        const count = alerts.filter(a => new Date(a.timestamp).toDateString() === day).length;
        if (count && currentOwner() === owner) {
            await notify('Wishlist digest', count + (count === 1 ? ' price alert today.' : ' price alerts today.'), { type: 'digest' });
            await AsyncStorage.setItem(digestKey, day);
        }
    }
}

let delivery = Promise.resolve();
export async function syncAlerts() {
    const owner = currentOwner();
    if (!owner) return;
    await useAlertsStore.getState().fetchAlerts();
    delivery = delivery.then(async () => {
        const { status } = useDeliveryStatus.getState();
        const { alerts, error } = useAlertsStore.getState();
        if (owner === currentOwner() && !error && (status === 'push' || status === 'local')) {
            await deliverLocal(owner, alerts, status === 'push');
        }
    }).catch(() => useDeliveryStatus.setState({ status: 'unavailable' }));
    return delivery;
}

TaskManager.defineTask(taskName, async () => {
    try {
        await sessionReady;
        const owner = currentOwner();
        if (!owner || !Object.values(useSettingsStore.getState().settings.notifications).some(Boolean)) {
            return BackgroundTask.BackgroundTaskResult.Success;
        }
        await configureNotifications();
        if (currentOwner() !== owner || useDeliveryStatus.getState().status === 'blocked') return BackgroundTask.BackgroundTaskResult.Success;
        await useProductsStore.getState().fetchProducts();
        const { products, error, refreshProduct } = useProductsStore.getState();
        if (error) return BackgroundTask.BackgroundTaskResult.Failed;
        // Also works while the deployed API is still on the manual-refresh version.
        const due = products.filter(p => Date.now() - Date.parse(p.lastChecked) >= 3600000)
            .sort((a, b) => Date.parse(a.lastChecked) - Date.parse(b.lastChecked)).slice(0, 3);
        if (currentOwner() !== owner) return BackgroundTask.BackgroundTaskResult.Success;
        await Promise.allSettled(due.map(p => refreshProduct(p.id)));
        await syncAlerts();
        return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
        return BackgroundTask.BackgroundTaskResult.Failed;
    }
});
