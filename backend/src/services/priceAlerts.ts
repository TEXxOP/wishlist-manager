export function priceEvent(oldPrice: number, price: number, target?: number) {
    if (!Number.isFinite(price) || price <= 0) throw new Error('No valid price found. Please try again later.');
    if (price >= oldPrice) return null;
    if (target != null) {
        return oldPrice > target && price <= target ? 'target_reached' : null;
    }
    return price <= oldPrice * 0.8 ? 'deal' : 'price_drop';
}

export type PriceEvent = NonNullable<ReturnType<typeof priceEvent>>;
export interface Preferences {
    priceDrop: boolean;
    targetReached: boolean;
    dealAlerts: boolean;
    dailyDigest: boolean;
}

export function wantsEvent(settings: Preferences, type: PriceEvent) {
    if (type === 'target_reached') return settings.targetReached;
    return settings.priceDrop || (type === 'deal' && settings.dealAlerts);
}
