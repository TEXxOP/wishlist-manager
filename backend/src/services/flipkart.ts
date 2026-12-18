import axios from 'axios';
import { canonicalProductUrl, detectStore } from './retailers';
import type { ScrapedProduct } from './scraper';

const endpoint = 'https://affiliate-api.flipkart.net/affiliate/1.0/product.json';

export function flipkartPid(input: string): string | undefined {
    if (detectStore(input) !== 'flipkart') return;
    const url = new URL(input);
    const pid = url.searchParams.get('pid') || url.searchParams.get('PID');
    if (pid && /^[a-z0-9]{8,32}$/i.test(pid)) return pid.toUpperCase();
}

// A dl.flipkart.com/s/... share normally sends the PID in a redirect.
// Stop as soon as we have the product identifier. Never forward API credentials
// to a share destination, or fetch a redirect outside the retailer.
export async function resolveFlipkartShare(input: string): Promise<string> {
    let url = canonicalProductUrl(input);
    if (!url || detectStore(url) !== 'flipkart') throw new Error('Invalid Flipkart share');
    const { hostname, pathname } = new URL(url);
    if (!/^\/s\//i.test(pathname) && !/^fkrt\.(it|cc)$/i.test(hostname)) return url;
    for (let step = 0; step < 4 && !flipkartPid(url); step++) {
        const response = await axios.get(url, {
            maxRedirects: 0, timeout: 4500, responseType: 'stream',
            validateStatus: () => true,
        });
        response.data.destroy();
        if (response.status >= 400) throw new Error('Flipkart share is unavailable');
        if (response.status < 300 || !response.headers.location) break;
        const next = canonicalProductUrl(new URL(response.headers.location, url).href);
        if (!next || detectStore(next) !== 'flipkart') throw new Error('Invalid Flipkart redirect');
        url = next;
    }
    return url;
}

type Price = { amount?: number; currency?: string };
interface ProductInfo {
    productId?: string;
    title?: string;
    imageUrls?: Record<string, string>;
    inStock?: boolean;
    maximumRetailPrice?: Price;
    flipkartSellingPrice?: Price;
    flipkartSpecialPrice?: Price;
}

function rupees(value?: Price) {
    if (value?.currency === 'INR' && typeof value.amount === 'number' &&
        Number.isFinite(value.amount) && value.amount > 0) return value.amount;
}

export class FlipkartLookupError extends Error {}

export async function lookupFlipkart(input: string): Promise<(ScrapedProduct & { canonicalUrl: string }) | undefined> {
    const id = process.env.FLIPKART_AFFILIATE_ID?.trim();
    const token = process.env.FLIPKART_AFFILIATE_TOKEN?.trim();
    if (!id || !token) return;

    let product: ProductInfo | undefined;
    let canonicalUrl: string;
    let pid: string | undefined;
    try {
        canonicalUrl = await resolveFlipkartShare(input);
        pid = flipkartPid(canonicalUrl);
        if (!pid) return; // Some full web links have only an item slug.
        const response = await axios.get<{ productBaseInfoV1?: ProductInfo }>(endpoint, {
            params: { id: pid },
            headers: { 'Fk-Affiliate-Id': id, 'Fk-Affiliate-Token': token },
            maxRedirects: 0, timeout: 8000, maxContentLength: 1024 * 1024,
        });
        product = response.data.productBaseInfoV1;
    } catch {
        // Axios errors may contain the private API headers.
        throw new FlipkartLookupError('Flipkart could not confirm the price. Please try again later.');
    }

    if (!product || product.productId?.toUpperCase() !== pid || product.inStock === false) {
        throw new FlipkartLookupError('This Flipkart variant is currently unavailable.');
    }
    const selling = rupees(product.flipkartSellingPrice);
    const special = rupees(product.flipkartSpecialPrice);
    const currentPrice = selling && special ? Math.min(selling, special) : selling ?? special;
    const original = rupees(product.maximumRetailPrice);
    const images = product.imageUrls ?? {};
    const image = [images['400x400'], images['800x800'], ...Object.values(images)]
        .find(src => typeof src === 'string' && /^https?:\/\/(?:[a-z0-9-]+\.)*(?:flixcart|fkcdn|flipkart)\.com\//i.test(src));
    if (!product.title?.trim() || !image || !currentPrice) {
        throw new FlipkartLookupError('Flipkart did not return a confirmed product price and image.');
    }
    return {
        store: 'flipkart', name: product.title.trim(), currentPrice,
        originalPrice: original && original > currentPrice ? original : undefined,
        imageUrl: image.replace(/^http:/i, 'https:'), canonicalUrl,
    };
}
