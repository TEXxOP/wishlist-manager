import axios from 'axios';
import { Alert, Product, Store, UserSettings } from '../types';

export const DEFAULT_API_BASE_URL =
    process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '') || 'https://pricetracker-api-ixjy.onrender.com';

const api = axios.create({
    baseURL: DEFAULT_API_BASE_URL,
    // Allow the Render service time to start after an idle period.
    timeout: 95000,
});

export const checkBackendHealth = async () => (await api.get('/health')).data.status === 'ok';

export function setSession(userId: string | null, token: string | null) {
    const headers = api.defaults.headers.common;
    if (userId) headers['X-User-Id'] = userId;
    else delete headers['X-User-Id'];
    if (token) headers.Authorization = 'Bearer ' + token;
    else delete headers.Authorization;
}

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

api.interceptors.response.use(response => response, error => {
    if (isNetworkError(error)) {
        error.message = 'Could not connect. Check your internet connection and try again.';
    } else if (typeof error.response?.data?.error === 'string') {
        error.message = error.response.data.error;
    }
    return Promise.reject(error);
});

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
        store: Store;
        url: string;
        canonicalUrl?: string;
    }> => {
        const response = await api.post<ApiResponse<{
            name: string;
            imageUrl: string;
            currentPrice: number;
            originalPrice?: number;
            store: Store;
            url: string;
            canonicalUrl?: string;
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
        const response = await api.delete<ApiResponse<null>>(`/api/products/${id}`);
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to delete product');
        }
    },

    /**
     * Refresh a product's price
     */
    refresh: async (id: string): Promise<{ product: Product; priceChanged: boolean }> => {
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
    registerDevice: async (pushToken: string, platform: 'ios' | 'android',
        preferences: UserSettings['notifications']): Promise<boolean> => {
        const response = await api.post('/api/notifications/register', { pushToken, platform, preferences });
        return response.data.success && response.data.pushEnabled === true;
    },
    unregisterDevice: async (pushToken: string): Promise<void> => {
        await api.post('/api/notifications/unregister', { pushToken }, { timeout: 8000 });
    },
};

/**
 * Alerts API
 */
export const alertsApi = {
    /**
     * Get all alerts for user
     */
    getAll: async (): Promise<Alert[]> => {
        const response = await api.get<ApiResponse<Alert[]>>('/api/alerts');
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to fetch alerts');
        }
        return response.data.data || [];
    },

    /**
     * Mark an alert as read
     */
    markAsRead: async (id: string): Promise<void> => {
        const response = await api.put<ApiResponse<null>>(`/api/alerts/${id}/read`);
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to mark alert as read');
        }
    },

    /**
     * Mark all alerts as read
     */
    markAllAsRead: async (): Promise<void> => {
        const response = await api.put<ApiResponse<null>>('/api/alerts/read-all');
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to mark alerts as read');
        }
    },

    /**
     * Delete an alert
     */
    delete: async (id: string): Promise<void> => {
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
        const response = await api.get<ApiResponse<AuthUser>>('/api/auth/me', {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.data.success) {
            throw new Error(response.data.error || 'Failed to get user');
        }
        return response.data.data!;
    },
};

export default api;
