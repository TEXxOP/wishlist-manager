import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Product } from '../types';

const API_URL_STORAGE_KEY = '@pricetracker/api_base_url';

// Default backend URL: uses EXPO_PUBLIC_API_URL when built with an env var,
// or defaults to the live Render deployment so users never need to configure it.
export const DEFAULT_API_BASE_URL =
    process.env.EXPO_PUBLIC_API_URL || 'https://pricetracker-api-ixjy.onrender.com';

// Default user ID (when guest / unauthenticated)
const DEFAULT_USER_ID = 'default-user';

let currentBaseUrl = DEFAULT_API_BASE_URL;
let initPromise: Promise<string> | null = null;

const api = axios.create({
    baseURL: currentBaseUrl,
    timeout: 35000,
    headers: {
        'Content-Type': 'application/json',
        'X-User-Id': DEFAULT_USER_ID,
    },
});

export const normalizeApiUrl = (rawUrl: string): string => {
    const trimmed = rawUrl.trim().replace(/\/+$/, '');
    if (!trimmed) return DEFAULT_API_BASE_URL;
    if (!/^https?:\/\//i.test(trimmed)) {
        return `http://${trimmed}`;
    }
    return trimmed;
};

export const initApiBaseUrl = async (): Promise<string> => {
    if (!initPromise) {
        initPromise = (async () => {
            try {
                const saved = await AsyncStorage.getItem(API_URL_STORAGE_KEY);
                if (saved && !/^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.)/i.test(saved)) {
                    currentBaseUrl = normalizeApiUrl(saved);
                    api.defaults.baseURL = currentBaseUrl;
                }
            } catch {
                // Keep default URL if storage read fails
            }
            return currentBaseUrl;
        })();
    }
    return initPromise;
};

export const getApiBaseUrl = (): string => currentBaseUrl;

export const setApiBaseUrl = async (url: string): Promise<string> => {
    const normalized = normalizeApiUrl(url);
    currentBaseUrl = normalized;
    api.defaults.baseURL = normalized;
    initPromise = Promise.resolve(normalized);
    await AsyncStorage.setItem(API_URL_STORAGE_KEY, normalized);
    return normalized;
};

export const resetApiBaseUrl = async (): Promise<string> => {
    currentBaseUrl = DEFAULT_API_BASE_URL;
    api.defaults.baseURL = DEFAULT_API_BASE_URL;
    initPromise = Promise.resolve(DEFAULT_API_BASE_URL);
    await AsyncStorage.removeItem(API_URL_STORAGE_KEY);
    return DEFAULT_API_BASE_URL;
};

export const isNetworkError = (error: unknown): boolean => {
    if (!axios.isAxiosError(error)) {
        const msg = (error as any)?.message?.toLowerCase?.() || '';
        return msg.includes('network error') || msg.includes('timeout') || msg.includes('econnrefused');
    }
    return (
        !error.response ||
        error.code === 'ERR_NETWORK' ||
        error.code === 'ECONNABORTED' ||
        error.code === 'ECONNREFUSED'
    );
};

export const checkBackendHealth = async (url?: string): Promise<boolean> => {
    const targetUrl = url ? normalizeApiUrl(url) : await initApiBaseUrl();
    const response = await axios.get(`${targetUrl}/health`, { timeout: 25000 });
    return response.data?.status === 'ok';
};

// Response interceptor for error handling
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (!isNetworkError(error)) {
            console.error('API Error:', error.response?.data || error.message);
        }
        throw error;
    }
);

export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}

/**
 * Products API
 */
export const productsApi = {
    /**
     * Get all products in user's wishlist
     */
    getAll: async (): Promise<Product[]> => {
        await initApiBaseUrl();
        const response = await api.get<ApiResponse<Product[]>>('/api/products');
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to fetch products');
        }
        return response.data.data || [];
    },

    /**
     * Get a single product by ID
     */
    getById: async (id: string): Promise<Product> => {
        await initApiBaseUrl();
        const response = await api.get<ApiResponse<Product>>(`/api/products/${id}`);
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to fetch product');
        }
        return response.data.data!;
    },

    /**
     * Preview a product (scrape without saving)
     */
    preview: async (url: string): Promise<{
        name: string;
        imageUrl: string;
        currentPrice: number;
        originalPrice?: number;
        store: 'amazon' | 'flipkart' | 'myntra';
        url: string;
    }> => {
        await initApiBaseUrl();
        const response = await api.post<ApiResponse<{
            name: string;
            imageUrl: string;
            currentPrice: number;
            originalPrice?: number;
            store: 'amazon' | 'flipkart' | 'myntra';
            url: string;
        }>>('/api/products/preview', { url });
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to preview product');
        }
        return response.data.data!;
    },

    /**
     * Add a new product (scrapes the URL)
     */
    add: async (url: string, targetPrice?: number): Promise<Product> => {
        await initApiBaseUrl();
        const response = await api.post<ApiResponse<Product>>('/api/products', {
            url,
            targetPrice,
        });
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to add product');
        }
        return response.data.data!;
    },

    /**
     * Update a product (e.g., target price)
     */
    update: async (id: string, updates: { targetPrice?: number }): Promise<Product> => {
        await initApiBaseUrl();
        const response = await api.put<ApiResponse<Product>>(`/api/products/${id}`, updates);
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to update product');
        }
        return response.data.data!;
    },

    /**
     * Remove a product from wishlist
     */
    delete: async (id: string): Promise<void> => {
        await initApiBaseUrl();
        const response = await api.delete<ApiResponse<null>>(`/api/products/${id}`);
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to delete product');
        }
    },

    /**
     * Refresh a product's price
     */
    refresh: async (id: string): Promise<{ product: Product; priceChanged: boolean }> => {
        await initApiBaseUrl();
        const response = await api.post<ApiResponse<Product> & { priceChanged: boolean }>(
            `/api/products/${id}/refresh`
        );
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to refresh product');
        }
        return {
            product: response.data.data!,
            priceChanged: response.data.priceChanged,
        };
    },
};

/**
 * Notifications API
 */
export const notificationsApi = {
    /**
     * Register device for push notifications
     */
    registerDevice: async (pushToken: string, platform: 'ios' | 'android'): Promise<void> => {
        await initApiBaseUrl();
        const response = await api.post<ApiResponse<null>>('/api/notifications/register', {
            pushToken,
            platform,
        });
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to register device');
        }
    },
};

/**
 * Alerts API
 */
export const alertsApi = {
    /**
     * Get all alerts for user
     */
    getAll: async (): Promise<any[]> => {
        await initApiBaseUrl();
        const response = await api.get<ApiResponse<any[]>>('/api/alerts');
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to fetch alerts');
        }
        return response.data.data || [];
    },

    /**
     * Mark an alert as read
     */
    markAsRead: async (id: string): Promise<void> => {
        await initApiBaseUrl();
        const response = await api.put<ApiResponse<null>>(`/api/alerts/${id}/read`);
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to mark alert as read');
        }
    },

    /**
     * Mark all alerts as read
     */
    markAllAsRead: async (): Promise<void> => {
        await initApiBaseUrl();
        const response = await api.put<ApiResponse<null>>('/api/alerts/read-all');
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to mark alerts as read');
        }
    },

    /**
     * Delete an alert
     */
    delete: async (id: string): Promise<void> => {
        await initApiBaseUrl();
        const response = await api.delete<ApiResponse<null>>(`/api/alerts/${id}`);
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to delete alert');
        }
    },
};

/**
 * Auth API
 */
export interface AuthUser {
    id: string;
    email: string;
    name: string;
}

export interface AuthResponse {
    user: AuthUser;
    token: string;
}

export const authApi = {
    /**
     * Register a new user
     */
    register: async (email: string, password: string, name: string): Promise<AuthResponse> => {
        await initApiBaseUrl();
        const response = await api.post<ApiResponse<AuthResponse>>('/api/auth/register', {
            email,
            password,
            name,
        });
        if (!response.data.success) {
            throw new Error(response.data.error || 'Registration failed');
        }
        return response.data.data!;
    },

    /**
     * Login user
     */
    login: async (email: string, password: string): Promise<AuthResponse> => {
        await initApiBaseUrl();
        const response = await api.post<ApiResponse<AuthResponse>>('/api/auth/login', {
            email,
            password,
        });
        if (!response.data.success) {
            throw new Error(response.data.error || 'Login failed');
        }
        return response.data.data!;
    },

    /**
     * Get current user
     */
    getMe: async (token: string): Promise<AuthUser> => {
        await initApiBaseUrl();
        const response = await api.get<ApiResponse<AuthUser>>('/api/auth/me', {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to get user');
        }
        return response.data.data!;
    },
};

/**
 * Set auth token for all requests
 */
export const setAuthToken = (token: string | null) => {
    if (token) {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
        delete api.defaults.headers.common['Authorization'];
    }
};

export const setAuthUserId = (userId: string | null) => {
    api.defaults.headers.common['X-User-Id'] = userId || DEFAULT_USER_ID;
};

export default api;
