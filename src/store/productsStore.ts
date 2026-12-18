import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { sameItem } from '../utils/productLink';
import { Product } from '../types';
import { productsApi, isNetworkError } from '../services/api';

interface ProductsState {
    owner: string | null;
    products: Product[];
    drafts: { owner: string; url: string; title?: string }[];
    saveDraft: (url: string, title?: string) => void;
    removeDraft: (url: string) => void;
    isLoading: boolean;
    isOfflineMode: boolean;
    error: string | null;
    fetchProducts: () => Promise<void>;
    addProduct: (url: string, targetPrice?: number) => Promise<Product>;
    removeProduct: (id: string) => Promise<void>;
    updateProduct: (id: string, updates: { targetPrice?: number }) => Promise<void>;
    refreshProduct: (id: string) => Promise<void>;
    clearError: () => void;
}

const normalize = (p: Product & { _id?: string }) => ({ ...p, id: p._id || p.id });
let revision = 0;

export const useProductsStore = create<ProductsState>()(persist((set, get) => {
    const save = (owner: string | null, product: Product) => {
        const item = normalize(product);
        if (owner === get().owner) {
            revision++;
            set(({ products }) => ({
                drafts: get().drafts.filter(d => d.owner !== owner || !sameItem(d.url, item.url)),
                products: products.some(p => p.id === item.id)
                    ? products.map(p => p.id === item.id ? item : p)
                    : [item, ...products],
                isLoading: false, isOfflineMode: false, error: null,
            }));
        }
        return item;
    };
    return {
        owner: null,
        products: [],
        drafts: [],
        saveDraft: (url, title) => {
            const { owner, drafts } = get();
            if (owner && !drafts.some(d => d.owner === owner && sameItem(d.url, url))) {
                set({ drafts: [...drafts, { owner, url, ...(title ? { title } : {}) }] });
            }
        },
        removeDraft: url => set(({ drafts, owner }) => ({
            drafts: drafts.filter(d => d.owner !== owner || d.url !== url),
        })),
        isLoading: false,
        isOfflineMode: false,
        error: null,

        fetchProducts: async () => {
            const owner = get().owner;
            const request = ++revision;
            set({ isLoading: true, error: null });
            try {
                const products = await productsApi.getAll();
                if (owner === get().owner && request === revision) {
                    set(({ drafts }) => ({
                        products: products.map(normalize), isLoading: false, isOfflineMode: false,
                        drafts: drafts.filter(d => d.owner !== owner || !products.some(p => sameItem(p.url, d.url))),
                    }));
                }
            } catch (error: any) {
                if (owner === get().owner && request === revision) {
                    set({ error: error.message, isLoading: false, isOfflineMode: isNetworkError(error) });
                }
            }
        },
        addProduct: async (url, targetPrice) => {
            if (get().products.some(p => sameItem(p.url, url))) throw new Error('Already in your wishlist.');
            return save(get().owner, await productsApi.add(url, targetPrice));
        },
        removeProduct: async id => {
            const owner = get().owner;
            await productsApi.delete(id);
            if (owner !== get().owner) return;
            revision++;
            set(({ products }) => ({ products: products.filter(p => p.id !== id), isLoading: false }));
        },
        updateProduct: async (id, updates) => {
            save(get().owner, await productsApi.update(id, updates));
        },
        refreshProduct: async id => {
            const owner = get().owner;
            const { product } = await productsApi.refresh(id);
            if (get().products.some(p => p.id === id)) save(owner, product);
        },
        clearError: () => set({ error: null }),
    };
}, {
    name: 'products-storage',
    skipHydration: true,
    storage: createJSONStorage(() => AsyncStorage),
    partialize: ({ owner, products, drafts }) => ({ owner, products, drafts }),
}));

export const useProduct = (id: string) => useProductsStore(state => state.products.find(p => p.id === id));
export const useProductCount = () => useProductsStore(state => state.products.length);
