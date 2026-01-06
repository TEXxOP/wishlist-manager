import { create } from 'zustand';
import { Product } from '../types';
import { productsApi } from '../services/api';

interface ProductsState {
    products: Product[];
    isLoading: boolean;
    error: string | null;
    selectedProductId: string | null;

    // Actions
    fetchProducts: () => Promise<void>;
    addProduct: (url: string, targetPrice?: number) => Promise<Product>;
    removeProduct: (id: string) => Promise<void>;
    updateProduct: (id: string, updates: { targetPrice?: number }) => Promise<void>;
    refreshProduct: (id: string) => Promise<void>;
    selectProduct: (id: string | null) => void;
    clearError: () => void;
}

export const useProductsStore = create<ProductsState>((set, get) => ({
    products: [],
    isLoading: false,
    error: null,
    selectedProductId: null,

    fetchProducts: async () => {
        set({ isLoading: true, error: null });
        try {
            const products = await productsApi.getAll();
            // Map MongoDB _id to id for compatibility
            const mappedProducts = products.map((p: any) => ({
                ...p,
                id: p._id || p.id,
            }));
            set({ products: mappedProducts, isLoading: false });
        } catch (error: any) {
            set({
                error: error.message || 'Failed to fetch products',
                isLoading: false
            });
        }
    },

    addProduct: async (url: string, targetPrice?: number) => {
        set({ isLoading: true, error: null });
        try {
            const product = await productsApi.add(url, targetPrice);
            const mappedProduct = { ...product, id: (product as any)._id || product.id };
            set((state) => ({
                products: [mappedProduct, ...state.products],
                isLoading: false,
            }));
            return mappedProduct;
        } catch (error: any) {
            set({
                error: error.message || 'Failed to add product',
                isLoading: false
            });
            throw error;
        }
    },

    removeProduct: async (id: string) => {
        try {
            await productsApi.delete(id);
            set((state) => ({
                products: state.products.filter((p) => p.id !== id && (p as any)._id !== id),
            }));
        } catch (error: any) {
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
}));

// Selectors
export const useProduct = (id: string) =>
    useProductsStore((state) =>
        state.products.find((p) => p.id === id || (p as any)._id === id)
    );

export const useProductCount = () =>
    useProductsStore((state) => state.products.length);
