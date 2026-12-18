// Store types
export type Store = 'amazon' | 'flipkart' | 'myntra' | 'nykaa' | 'savana';

export interface PricePoint {
    date: string; // ISO date string
    price: number;
}

export interface Product {
    id: string;
    name: string;
    imageUrl: string;
    store: Store;
    url: string;
    currentPrice: number;
    originalPrice?: number;
    lowestPrice: number;
    highestPrice: number;
    priceHistory: PricePoint[];
    currency: string;
    targetPrice?: number; // User's desired price alert threshold
    lastChecked: string; // ISO date string
    addedAt: string; // ISO date string
    category?: string;
}

export interface Alert {
    id: string;
    productId: string;
    type: 'price_drop' | 'target_reached' | 'back_in_stock' | 'deal';
    title: string;
    message: string;
    previousPrice?: number;
    newPrice?: number;
    timestamp: string;
    isRead: boolean;
    product?: Product;
}

export interface UserSettings {
    notifications: {
        priceDrop: boolean;
        targetReached: boolean;
        dailyDigest: boolean;
        dealAlerts: boolean;
    };
    defaultTargetPercentage: number; // e.g., 10 means alert when 10% below current
    trackingInterval: 'hourly' | 'daily' | 'twice_daily';
    currency: string;
}

export type Recommendation = 'buy_now' | 'wait' | 'good_deal' | 'neutral';

export interface PriceAnalysis {
    recommendation: Recommendation;
    confidence: number; // 0-100
    reasons: string[];
    predictedDrop?: {
        likelihood: number;
        estimatedPrice?: number;
        estimatedDate?: string;
    };
    historicalLow: number;
    averagePrice: number;
    pricePercentile: number; // Current price percentile in history
}

// Navigation types
export type RootStackParamList = {
    Onboarding: undefined;
    Login: undefined;
    Signup: undefined;
    Main: { screen: keyof MainTabParamList } | undefined;
    ProductDetail: { productId: string };
    AddProduct: { sharedUrl?: string; sharedTitle?: string; shareError?: string } | undefined;
    PrivacyPolicy: undefined;
};

export type MainTabParamList = {
    Home: undefined;
    Explore: undefined;
    Alerts: undefined;
    Settings: undefined;
};
