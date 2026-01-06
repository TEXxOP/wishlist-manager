/**
 * Format price with currency symbol
 */
export const formatPrice = (price: number, currency: string = '₹'): string => {
    return `${currency}${price.toLocaleString('en-IN')}`;
};

/**
 * Format price change with sign
 */
export const formatPriceChange = (
    oldPrice: number,
    newPrice: number,
    currency: string = '₹'
): { text: string; isPositive: boolean } => {
    const diff = oldPrice - newPrice;
    const isPositive = diff > 0;
    return {
        text: `${isPositive ? '-' : '+'}${formatPrice(Math.abs(diff), currency)}`,
        isPositive,
    };
};

/**
 * Calculate discount percentage
 */
export const calculateDiscount = (originalPrice: number, currentPrice: number): number => {
    if (originalPrice <= 0) return 0;
    return Math.round(((originalPrice - currentPrice) / originalPrice) * 100);
};

/**
 * Format discount as string
 */
export const formatDiscount = (originalPrice: number, currentPrice: number): string => {
    const discount = calculateDiscount(originalPrice, currentPrice);
    return `${discount}% OFF`;
};

/**
 * Format relative time (e.g., "2 hours ago")
 */
export const formatRelativeTime = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

/**
 * Format date as readable string
 */
export const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
};

/**
 * Format large numbers compactly (e.g., 1.5L, 25K)
 */
export const formatCompactPrice = (price: number, currency: string = '₹'): string => {
    if (price >= 100000) {
        return `${currency}${(price / 100000).toFixed(1)}L`;
    }
    if (price >= 1000) {
        return `${currency}${(price / 1000).toFixed(1)}K`;
    }
    return formatPrice(price, currency);
};

/**
 * Truncate text with ellipsis
 */
export const truncateText = (text: string, maxLength: number): string => {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength - 3) + '...';
};
