const test = require('node:test');
const assert = require('node:assert/strict');
require('node:module').createRequire(require.resolve('../backend/package.json'))('tsx/cjs');

// Stub only the native boundary. Run the actual Zustand stores, Axios config,
// permission flow, background task, and alert deduplication.
const storage = new Map([
    ['auth-storage', JSON.stringify({ version: 0, state: { isGuest: true, hasCompletedOnboarding: true } })],
    ['products-storage', JSON.stringify({ version: 0, state: { products: [
        { id: 'local-123', url: 'https://www.nykaa.com/product/1', currentPrice: 2499 },
        { id: 'shared', url: 'https://www.amazon.in/dp/123' },
    ] } })],
    ['@pricetracker/api_base_url', 'https://old.example.org'],
]);
const events = [], delivered = [];
let allowed = true, runTask;
function native(name, implementation) {
    const filename = require.resolve(name);
    require.cache[filename] = { filename, loaded: true, exports: implementation };
}
native('@react-native-async-storage/async-storage', {
    getItem: async key => storage.get(key) ?? null,
    setItem: async (key, value) => storage.set(key, value),
    removeItem: async key => storage.delete(key),
});
native('expo-crypto', require('node:crypto'));
native('react-native', { Platform: { OS: 'android' } });
native('expo-constants', { easConfig: { projectId: 'test' } });
native('expo-background-task', {
    BackgroundTaskStatus: { Available: 2 }, BackgroundTaskResult: { Success: 1, Failed: 2 },
    getStatusAsync: async () => 2, registerTaskAsync: async () => events.push('task'),
});
native('expo-task-manager', {
    isTaskRegisteredAsync: async () => events.includes('task'),
    defineTask: (name, callback) => { runTask = callback; },
});
native('expo-notifications', {
    AndroidImportance: { HIGH: 4 },
    setNotificationHandler() {},
    setNotificationChannelAsync: async id => events.push(id),
    getPermissionsAsync: async () => ({ granted: false, canAskAgain: true }),
    requestPermissionsAsync: async () => { events.push('ask'); return { granted: allowed }; },
    getExpoPushTokenAsync: async () => { throw new Error('Firebase unavailable'); },
    scheduleNotificationAsync: async notification => delivered.push(notification),
});

const { sessionReady, currentOwner } = require('../src/store/session.ts');
const { useAuthStore } = require('../src/store/authStore.ts');
const { useSettingsStore } = require('../src/store/settingsStore.ts');
const { useProductsStore } = require('../src/store/productsStore.ts');
const { useAlertsStore } = require('../src/store/alertsStore.ts');
const { configureNotifications, syncAlerts, useDeliveryStatus } = require('../src/services/notifications.ts');
const { default: api, productsApi, alertsApi, notificationsApi, authApi } = require('../src/services/api.ts');
const notifications = require('expo-notifications');

test('old saved URLs are ignored, upgraded guest identity persists before the first request', async () => {
    await sessionReady;
    assert.equal(api.defaults.baseURL, process.env.EXPO_PUBLIC_API_URL || 'https://pricetracker-api-ixjy.onrender.com');
    assert.deepEqual(useProductsStore.getState().drafts, [{ owner: currentOwner(), url: 'https://www.nykaa.com/product/1' }]);
    assert.deepEqual(useProductsStore.getState().products, []);
    assert.match(currentOwner(), /^guest-/);
    assert.equal(JSON.parse(storage.get('auth-storage')).state.guestId, currentOwner());
    assert.equal(api.defaults.headers.common['X-User-Id'], currentOwner());
});

test('permission denied leaves the in-app inbox functional and suppresses delivery', async t => {
    allowed = false;
    await configureNotifications(true);
    assert.deepEqual(events.slice(0, 2), ['price-alerts', 'ask']);
    assert.equal(useDeliveryStatus.getState().status, 'blocked');
    t.mock.method(alertsApi, 'getAll', async () => [{ id: 'one', isRead: false }]);
    await syncAlerts();
    assert.equal(useAlertsStore.getState().alerts.length, 1);
    assert.equal(delivered.length, 0);
});

test('without Firebase, background sync refreshes stale items and delivers each new opted-in alert once', async t => {
    allowed = true;
    t.mock.method(notifications, 'getPermissionsAsync', async () => ({ granted: true }));
    await configureNotifications(true);
    assert.equal(useDeliveryStatus.getState().status, 'local');
    assert.ok(events.includes('task'));
    const item = { _id: 'item', lastChecked: '2020-01-01' };
    t.mock.method(productsApi, 'getAll', async () => [item]);
    const refresh = t.mock.method(productsApi, 'refresh', async () => ({ product: item }));
    const alert = { id: 'alert', productId: 'item', timestamp: new Date(Date.now() + 1000).toISOString(),
        title: 'Price dropped', message: 'Price changed', type: 'price_drop', isRead: false };
    t.mock.method(alertsApi, 'getAll', async () => [alert]);
    assert.equal(await runTask(), 1);
    assert.equal(refresh.mock.callCount(), 1);
    await syncAlerts();
    assert.equal(delivered.length, 1);
    assert.equal(delivered[0].content.data.productId, 'item');
    assert.equal(delivered[0].trigger.channelId, 'price-alerts');
    useSettingsStore.getState().updateNotificationSetting('priceDrop', false);
    alert.timestamp = new Date(Date.now() + 2000).toISOString();
    alert.id = 'muted';
    await syncAlerts();
    assert.equal(delivered.length, 1);
    assert.equal(JSON.parse(storage.get('settings-storage')).state.settings.notifications.priceDrop, false);
});

test('registered push avoids duplicate local alerts and includes preferences', async t => {
    t.mock.method(notifications, 'getPermissionsAsync', async () => ({ granted: true }));
    t.mock.method(notifications, 'getExpoPushTokenAsync', async () => ({ data: 'ExpoPushToken[test]' }));
    const register = t.mock.method(notificationsApi, 'registerDevice', async () => true);
    await configureNotifications();
    assert.equal(register.mock.calls[0].arguments[2].priceDrop, false);
    assert.equal(useDeliveryStatus.getState().status, 'push');
    t.mock.method(alertsApi, 'getAll', async () => [{ type: 'target_reached', timestamp: '2099-01-01' }]);
    await syncAlerts();
    assert.equal(delivered.length, 1);
});

test('saving a Flipkart share offline keeps one titled draft and creates no tracker', () => {
    const state = useProductsStore.getState();
    const url = 'https://www.flipkart.com/item/p/itme?pid=BLOHSUCUCZEZ68ZQ';
    state.saveDraft(url, 'Blue top');
    state.saveDraft(url + '&lid=LIST1', 'Blue top');
    const saved = useProductsStore.getState();
    assert.deepEqual(saved.drafts.filter(d => d.title), [{ owner: currentOwner(), url, title: 'Blue top' }]);
    assert.deepEqual(saved.products, state.products);
    state.removeDraft(url);
});

test('network failures preserve real items, never invent a save, and do not sign the user out', async t => {
    const fail = async () => { throw new Error('Network error'); };
    t.mock.method(productsApi, 'getAll', fail);
    t.mock.method(productsApi, 'add', fail);
    const store = useProductsStore.getState();
    await store.fetchProducts();
    assert.equal(useProductsStore.getState().products[0].id, 'item');
    await assert.rejects(store.addProduct('https://amazon.in/dp/test'));
    assert.equal(useProductsStore.getState().products.length, 1);
    t.mock.method(authApi, 'getMe', fail);
    useAuthStore.setState({ token: 'token', user: { id: 'person' }, isGuest: false });
    await useAuthStore.getState().checkAuth();
    assert.equal(currentOwner(), 'person');
    assert.equal(useProductsStore.getState().products.length, 0);
    assert.equal(useAlertsStore.getState().alerts.length, 0);
    assert.equal(api.defaults.headers.common.Authorization, 'Bearer token');
    useAuthStore.getState().logout();
    assert.equal(api.defaults.headers.common.Authorization, undefined);
    assert.equal(currentOwner(), null);
});
