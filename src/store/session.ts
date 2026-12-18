import { extractProductLink } from '../utils/productLink';
import { setSession } from '../services/api';
import { useAuthStore } from './authStore';
import { useSettingsStore } from './settingsStore';
import { useProductsStore } from './productsStore';
import { useAlertsStore } from './alertsStore';

export function currentOwner() {
    const { user, isGuest, guestId } = useAuthStore.getState();
    return user?.id ?? (isGuest ? guestId : null);
}

function applySession() {
    const owner = currentOwner();
    setSession(owner, useAuthStore.getState().token);
    if (useProductsStore.getState().owner !== owner) {
        useProductsStore.setState({ owner, products: [], error: null, isOfflineMode: false, isLoading: false });
    }
    if (useAlertsStore.getState().owner !== owner) {
        useAlertsStore.setState({ owner, alerts: [], error: null, filter: 'all', isLoading: false });
    }
}

// Native background tasks and the React tree share the same startup barrier.
export const sessionReady = Promise.all([
    useAuthStore.persist.rehydrate(),
    useSettingsStore.persist.rehydrate(),
    useProductsStore.persist.rehydrate(),
    useAlertsStore.persist.rehydrate(),
]).then(() => {
    // Old releases mixed demo data and a shared guest list with local saves.
    // Recover only explicit local links, never synthetic prices or global guest data.
    const old = useProductsStore.getState();
    if (!old.owner && old.products.length) {
        const owner = currentOwner() || useAuthStore.getState().guestId;
        const urls = old.products.filter(p => p.id?.startsWith('local-'))
            .map(p => extractProductLink(p.url)).filter((url): url is string => !!url);
        useProductsStore.setState({
            products: [], drafts: [...new Set(urls)].map(url => ({ owner, url })),
        });
    }
    if (!useAlertsStore.getState().owner) useAlertsStore.setState({ alerts: [] });
    applySession();
    useAuthStore.subscribe(applySession);
});
