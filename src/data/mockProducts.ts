import { Product, PricePoint, Store } from '../types';

// Generate price history for the last N days
const generatePriceHistory = (
    basePrice: number,
    days: number,
    volatility: number = 0.1
): PricePoint[] => {
    const history: PricePoint[] = [];
    const now = new Date();

    for (let i = days; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);

        // Add some randomness to simulate price changes
        const variation = (Math.random() - 0.5) * 2 * volatility * basePrice;
        const price = Math.round((basePrice + variation) * 100) / 100;

        history.push({
            date: date.toISOString().split('T')[0],
            price: Math.max(price, basePrice * 0.7), // Don't go below 70% of base
        });
    }

    return history;
};

// Calculate lowest and highest from history
const getMinMax = (history: PricePoint[]) => {
    const prices = history.map(p => p.price);
    return {
        lowestPrice: Math.min(...prices),
        highestPrice: Math.max(...prices),
    };
};

export const mockProducts: Product[] = [
    {
        id: '1',
        name: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
        imageUrl: 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=400&h=400&fit=crop',
        store: 'amazon',
        url: 'https://amazon.in/dp/B09XS7JWHH',
        currentPrice: 26990,
        originalPrice: 34990,
        ...(() => {
            const history = generatePriceHistory(29990, 90, 0.08);
            history[history.length - 1].price = 26990; // Set current price
            return { priceHistory: history, ...getMinMax(history) };
        })(),
        currency: '₹',
        targetPrice: 25000,
        lastChecked: new Date().toISOString(),
        addedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        category: 'Electronics',
    },
    {
        id: '2',
        name: 'Apple iPhone 15 Pro (256GB) - Natural Titanium',
        imageUrl: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400&h=400&fit=crop',
        store: 'flipkart',
        url: 'https://flipkart.com/iphone-15-pro',
        currentPrice: 134900,
        originalPrice: 149900,
        ...(() => {
            const history = generatePriceHistory(142000, 90, 0.05);
            history[history.length - 1].price = 134900;
            return { priceHistory: history, ...getMinMax(history) };
        })(),
        currency: '₹',
        targetPrice: 130000,
        lastChecked: new Date().toISOString(),
        addedAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
        category: 'Mobiles',
    },
    {
        id: '3',
        name: 'Nike Air Jordan 1 Retro High OG - Chicago',
        imageUrl: 'https://images.unsplash.com/photo-1600269452121-4f2416e55c28?w=400&h=400&fit=crop',
        store: 'myntra',
        url: 'https://myntra.com/nike-jordan-1',
        currentPrice: 16995,
        originalPrice: 18995,
        ...(() => {
            const history = generatePriceHistory(17500, 90, 0.12);
            history[history.length - 1].price = 16995;
            return { priceHistory: history, ...getMinMax(history) };
        })(),
        currency: '₹',
        targetPrice: 15000,
        lastChecked: new Date().toISOString(),
        addedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
        category: 'Footwear',
    },
    {
        id: '4',
        name: 'Samsung Galaxy Watch 6 Classic (47mm) - Black',
        imageUrl: 'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=400&h=400&fit=crop',
        store: 'amazon',
        url: 'https://amazon.in/dp/B0C7KQWXYZ',
        currentPrice: 35999,
        originalPrice: 43999,
        ...(() => {
            const history = generatePriceHistory(39000, 90, 0.1);
            history[history.length - 1].price = 35999;
            return { priceHistory: history, ...getMinMax(history) };
        })(),
        currency: '₹',
        targetPrice: 32000,
        lastChecked: new Date().toISOString(),
        addedAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
        category: 'Electronics',
    },
    {
        id: '5',
        name: 'Dyson V15 Detect Absolute Cordless Vacuum Cleaner',
        imageUrl: 'https://images.unsplash.com/photo-1558317374-067fb5f30001?w=400&h=400&fit=crop',
        store: 'flipkart',
        url: 'https://flipkart.com/dyson-v15',
        currentPrice: 62900,
        originalPrice: 69900,
        ...(() => {
            const history = generatePriceHistory(66000, 90, 0.06);
            history[history.length - 1].price = 62900;
            return { priceHistory: history, ...getMinMax(history) };
        })(),
        currency: '₹',
        lastChecked: new Date().toISOString(),
        addedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
        category: 'Home & Kitchen',
    },
    {
        id: '6',
        name: 'Levi\'s Men Slim Fit Stretchable Jeans - Dark Blue',
        imageUrl: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=400&h=400&fit=crop',
        store: 'myntra',
        url: 'https://myntra.com/levis-jeans',
        currentPrice: 1799,
        originalPrice: 3999,
        ...(() => {
            const history = generatePriceHistory(2800, 90, 0.15);
            history[history.length - 1].price = 1799;
            return { priceHistory: history, ...getMinMax(history) };
        })(),
        currency: '₹',
        targetPrice: 1500,
        lastChecked: new Date().toISOString(),
        addedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        category: 'Fashion',
    },
    {
        id: '7',
        name: 'MacBook Air M3 (15-inch) - Midnight',
        imageUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400&h=400&fit=crop',
        store: 'amazon',
        url: 'https://amazon.in/dp/B0CX23GFMM',
        currentPrice: 149900,
        originalPrice: 169900,
        ...(() => {
            const history = generatePriceHistory(159000, 90, 0.04);
            history[history.length - 1].price = 149900;
            return { priceHistory: history, ...getMinMax(history) };
        })(),
        currency: '₹',
        targetPrice: 140000,
        lastChecked: new Date().toISOString(),
        addedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        category: 'Laptops',
    },
    {
        id: '8',
        name: 'boAt Airdopes 141 Bluetooth Truly Wireless Earbuds',
        imageUrl: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=400&h=400&fit=crop',
        store: 'flipkart',
        url: 'https://flipkart.com/boat-airdopes-141',
        currentPrice: 1099,
        originalPrice: 4490,
        ...(() => {
            const history = generatePriceHistory(1500, 90, 0.2);
            history[history.length - 1].price = 1099;
            return { priceHistory: history, ...getMinMax(history) };
        })(),
        currency: '₹',
        lastChecked: new Date().toISOString(),
        addedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        category: 'Electronics',
    },
    {
        id: '9',
        name: 'Charlotte Tilbury Pillow Talk Matte Revolution Lipstick',
        imageUrl: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=400&h=400&fit=crop',
        store: 'nykaa',
        url: 'https://www.nykaa.com/charlotte-tilbury-matte-revolution/p/974680',
        currentPrice: 3150,
        originalPrice: 3650,
        ...(() => {
            const history = generatePriceHistory(3450, 90, 0.08);
            history[history.length - 1].price = 3150;
            return { priceHistory: history, ...getMinMax(history) };
        })(),
        currency: '₹',
        targetPrice: 2950,
        lastChecked: new Date().toISOString(),
        addedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
        category: 'Beauty',
    },
    {
        id: '10',
        name: 'Savana Ruched Satin Midi Dress - Midnight Blue',
        imageUrl: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=400&h=400&fit=crop',
        store: 'savana',
        url: 'https://www.savana.com/products/ruched-satin-midi-dress',
        currentPrice: 1890,
        originalPrice: 2490,
        ...(() => {
            const history = generatePriceHistory(2250, 90, 0.12);
            history[history.length - 1].price = 1890;
            return { priceHistory: history, ...getMinMax(history) };
        })(),
        currency: '₹',
        targetPrice: 1650,
        lastChecked: new Date().toISOString(),
        addedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        category: 'Fashion',
    },
];

export const getProductById = (id: string): Product | undefined => {
    return mockProducts.find(p => p.id === id);
};

export const getStoreDisplayName = (store: Store): string => {
    const names: Record<Store, string> = {
        amazon: 'Amazon',
        flipkart: 'Flipkart',
        myntra: 'Myntra',
        nykaa: 'Nykaa',
        savana: 'Savana',
    };
    return names[store];
};
