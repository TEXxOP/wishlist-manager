import { Alert, Product } from '../types';
import { mockProducts } from './mockProducts';

export const mockAlerts: Alert[] = [
    {
        id: 'a1',
        productId: '1',
        type: 'price_drop',
        title: 'Price Dropped!',
        message: 'Sony WH-1000XM5 dropped by ₹3,000',
        previousPrice: 29990,
        newPrice: 26990,
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
        isRead: false,
        product: mockProducts.find(p => p.id === '1'),
    },
    {
        id: 'a2',
        productId: '6',
        type: 'target_reached',
        title: 'Target Price Alert!',
        message: 'Levi\'s Jeans is now below your target price',
        previousPrice: 2499,
        newPrice: 1799,
        timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(), // 5 hours ago
        isRead: false,
        product: mockProducts.find(p => p.id === '6'),
    },
    {
        id: 'a3',
        productId: '8',
        type: 'deal',
        title: 'Flash Sale!',
        message: 'boAt Airdopes 141 is 75% off',
        previousPrice: 4490,
        newPrice: 1099,
        timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
        isRead: true,
        product: mockProducts.find(p => p.id === '8'),
    },
    {
        id: 'a4',
        productId: '4',
        type: 'price_drop',
        title: 'Price Dropped!',
        message: 'Samsung Galaxy Watch 6 Classic dropped by ₹4,000',
        previousPrice: 39999,
        newPrice: 35999,
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
        isRead: true,
        product: mockProducts.find(p => p.id === '4'),
    },
    {
        id: 'a5',
        productId: '2',
        type: 'price_drop',
        title: 'Price Dropped!',
        message: 'iPhone 15 Pro dropped by ₹8,000',
        previousPrice: 142900,
        newPrice: 134900,
        timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
        isRead: true,
        product: mockProducts.find(p => p.id === '2'),
    },
];

export const getAlertById = (id: string): Alert | undefined => {
    return mockAlerts.find(a => a.id === id);
};

export const getUnreadAlertsCount = (): number => {
    return mockAlerts.filter(a => !a.isRead).length;
};
