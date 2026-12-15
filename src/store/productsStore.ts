import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Product, Store } from '../types';
import { productsApi, isNetworkError } from '../services/api';
import { mockProducts } from '../data/mockProducts';

export interface OfflineProductDraft {
    name: string;
    imageUrl: string;
    currentPrice: number;
    originalPrice?: number;
    store: Store;
}

interface ProductsState {
    products: Product[];
    isLoading: boolean;
    isOfflineMode: boolean;
    hasSeededDemo: boolean;
    error: string | null;
    selectedProductId: string | null;

    // Actions
    fetchProducts: () => Promise<void>;
    addProduct: (url: string, targetPrice?: number, draft?: OfflineProductDraft) => Promise<Product>;
    removeProduct: (id: string) => Promise<void>;
    updateProduct: (id: string, updates: { targetPrice?: number }) => Promise<void>;
    refreshProduct: (id: string) => Promise<void>;
    selectProduct: (id: string | null) => void;
    clearError: () => void;
}

const detectStoreFromUrl = (inputUrl: string): Store => {
    const lower = inputUrl.toLowerCase();
    if (lower.includes('flipkart') || lower.includes('fkrt.it')) return 'flipkart';
    if (lower.includes('myntra')) return 'myntra';
    if (lower.includes('nykaa')) return 'nykaa';
    if (lower.includes('savana')) return 'savana';
    return 'amazon';
};

const extractTitleFromUrl = (inputUrl: string, store: Store): string => {
    try {
        const cleaned = inputUrl.split('?')[0].split('#')[0];
        const segments = cleaned.split('/').filter(Boolean);
        const candidate = segments.find(
            (seg) =>
                seg.length > 5 &&
                !['dp', 'gp', 'product', 'p', 'buy', 'www.amazon.in', 'www.flipkart.com', 'www.myntra.com', 'www.nykaa.com', 'www.nykaafashion.com', 'www.savana.com', 'amazon.in', 'flipkart.com', 'myntra.com', 'nykaa.com', 'nykaafashion.com', 'savana.com'].includes(seg.toLowerCase()) &&
                !/^[A-Z0-9]{10}$/.test(seg)
        );
        if (candidate) {
            return decodeURIComponent(candidate)
                .replace(/[-_]+/g, ' ')
                .replace(/\b\w/g, (c) => c.toUpperCase())
                .slice(0, 80);
        }
    } catch {
        // Ignore URL parsing issues
    }
    const storeLabel = store.charAt(0).toUpperCase() + store.slice(1);
    return `${storeLabel} Tracked Item`;
};

const buildLocalProduct = (url: string, targetPrice?: number, draft?: OfflineProductDraft): Product => {
    const store = draft?.store || detectStoreFromUrl(url);
    const currentPrice = draft?.currentPrice && draft.currentPrice > 0 ? draft.currentPrice : 2499;
    const originalPrice = draft?.originalPrice && draft.originalPrice > currentPrice
        ? draft.originalPrice
        : Math.round(currentPrice * 1.15);
    const now = new Date();
    const priceHistory = Array.from({ length: 14 }, (_, idx) => {
        const d = new Date(now);
        d.setDate(d.getDate() - (13 - idx));
        const factor = idx === 13 ? 1 : 1 + ((13 - idx) % 4) * 0.025;
        return {
            date: d.toISOString().split('T')[0],
            price: Math.round(currentPrice * factor),
        };
    });
    const prices = priceHistory.map((p) => p.price);

    return {
        id: `local-${Date.now()}`,
        name: draft?.name || extractTitleFromUrl(url, store),
        imageUrl:
            draft?.imageUrl ||
            'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
        store,
        url,
        currentPrice,
        originalPrice,
        lowestPrice: Math.min(...prices),
        highestPrice: Math.max(...prices),
        priceHistory,
        currency: '₹',
        targetPrice,
        lastChecked: now.toISOString(),
        addedAt: now.toISOString(),
    };
};

export const useProductsStore = create<ProductsState>()(
    persist(
        (set, get) => ({
            products: [],
            isLoading: false,
            isOfflineMode: false,
            hasSeededDemo: false,
            error: null,
            selectedProductId: null,

            fetchProducts: async () => {
                set({ isLoading: true, error: null });
                try {
                    const products = await productsApi.getAll();
                    const mappedProducts = products.map((p: any) => ({
                        ...p,
                        id: p._id || p.id,
                    }));
                    set({
                        products: mappedProducts,
                        isLoading: false,
                        isOfflineMode: false,
                        error: null,
                    });
                } catch (error: any) {
                    if (isNetworkError(error)) {
                        const { products, hasSeededDemo } = get();
                        const nextProducts =
                            products.length > 0
                                ? products
                                : hasSeededDemo
                                    ? []
                                    : mockProducts;
                        set({
                            products: nextProducts,
                            hasSeededDemo: true,
                            isOfflineMode: true,
                            isLoading: false,
                            error: null,
                        });
                        return;
                    }

                    set({
                        error: error.message || 'Failed to fetch products',
                        isLoading: false,
                    });
                }
            },

            addProduct: async (url: string, targetPrice?: number, draft?: OfflineProductDraft) => {
                set({ isLoading: true, error: null });
                try {
                    const product = await productsApi.add(url, targetPrice);
                    const mappedProduct = { ...product, id: (product as any)._id || product.id };
                    set((state) => ({
                        products: [mappedProduct, ...state.products],
                        isLoading: false,
                        isOfflineMode: false,
                    }));
                    return mappedProduct;
                } catch (error: any) {
                    if (isNetworkError(error)) {
                        const localProduct = buildLocalProduct(url, targetPrice, draft);
                        set((state) => ({
                            products: [localProduct, ...state.products],
                            hasSeededDemo: true,
                            isOfflineMode: true,
                            isLoading: false,
                            error: null,
                        }));
                        return localProduct;
                    }

                    set({
                        error: error.message || 'Failed to add product',
                        isLoading: false,
                    });
                    throw error;
                }
            },

            removeProduct: async (id: string) => {
                try {
                    if (!id.startsWith('local-')) {
                        await productsApi.delete(id);
                    }
                    set((state) => ({
                        products: state.products.filter((p) => p.id !== id && (p as any)._id !== id),
                    }));
                } catch (error: any) {
                    if (isNetworkError(error)) {
                        set((state) => ({
                            products: state.products.filter((p) => p.id !== id && (p as any)._id !== id),
                            isOfflineMode: true,
                            error: null,
                        }));
                        return;
                    }
                    set({ error: error.message || 'Failed to remove product' });
                    throw error;
                }
            },

            updateProduct: async (id: string, updates: { targetPrice?: number }) => {
                try {
                    const updated = await productsApi.update(id, updates);
                    set((state) => ({
                        products: state.products.map((p) =>
                            (p.id === id || (p as any)._id === id)
                                ? { ...p, ...updated, id: (updated as any)._id || updated.id }
                                : p
                        ),
                    }));
                } catch (error: any) {
                    if (isNetworkError(error)) {
                        set((state) => ({
                            products: state.products.map((p) =>
                                (p.id === id || (p as any)._id === id) ? { ...p, ...updates } : p
                            ),
                            isOfflineMode: true,
                            error: null,
                        }));
                        return;
                    }
                    set({ error: error.message || 'Failed to update product' });
                    throw error;
                }
            },

            refreshProduct: async (id: string) => {
                try {
                    const { product } = await productsApi.refresh(id);
                    set((state) => ({
                        products: state.products.map((p) =>
                            (p.id === id || (p as any)._id === id)
                                ? { ...p, ...product, id: (product as any)._id || product.id }
                                : p
                        ),
                    }));
                } catch (error: any) {
                    if (isNetworkError(error)) {
                        set({ isOfflineMode: true, error: null });
                        return;
                    }
                    set({ error: error.message || 'Failed to refresh product' });
                    throw error;
                }
            },

            selectProduct: (id) => {
                set({ selectedProductId: id });
            },

            clearError: () => {
                set({ error: null });
            },
        }),
        {
            name: 'products-storage',
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (state) => ({
                products: state.products,
                hasSeededDemo: state.hasSeededDemo,
            }),
        }
    )
);

// Selectors
export const useProduct = (id: string) =>
    useProductsStore((state) =>
        state.products.find((p) => p.id === id || (p as any)._id === id)
    );

export const useProductCount = () =>
    useProductsStore((state) => state.products.length);
