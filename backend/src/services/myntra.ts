import type { CheerioAPI } from 'cheerio';
import { RetailerError } from './retailers';
import type { ScrapedProduct } from './scraper';

const styleId = (url: URL) => url.hostname.endsWith('.myntra.com') || url.hostname === 'myntra.com'
    ? url.pathname.match(/\/(\d+)\/buy\/?$/i)?.[1] ?? url.pathname.match(/^\/(\d+)\/?$/)?.[1]
    : undefined;

export function myntraStyleUrl(input: string) {
    const url = new URL(input);
    const id = styleId(url);
    if (id && /\/buy\/?$/i.test(url.pathname)) return 'https://www.myntra.com/' + id;
}

function amount(value: unknown) {
    if (typeof value !== 'string' && typeof value !== 'number') return;
    const text = String(value).trim();
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(text)) return;
    const price = Number(text.replace(/,/g, ''));
    if (Number.isFinite(price) && price > 0) return price;
}

interface Seller {
    sellerPartnerId?: number;
    discountedPrice?: number;
    availableCount?: number;
    mrp?: number;
}
interface Size {
    styleId?: number;
    skuId: number;
    label: string;
    available: boolean;
    sizeSellerData?: Seller[];
}
interface Details {
    id: number;
    name: string;
    price?: { discounted?: number; mrp?: number };
    mrp?: number;
    selectedSeller?: Seller;
    sizes?: Size[];
    buyButtonSellerOrder?: { skuId: number; sellerPartnerId: number }[];
    media?: { albums?: { images?: { src?: string }[] }[] };
}

const unavailable = 'This Myntra item or size is unavailable. Please check again later.';

// Read the product record itself. Prices inside relatedStyles, offers, or
// arbitrary scripts can refer to an entirely different product.
export function parseMyntra($: CheerioAPI, requested: string, destination: string, fallback?: string):
    (ScrapedProduct & { canonicalUrl: string }) | undefined {
    const original = new URL(requested);
    const url = new URL(destination);
    const id = styleId(original) ?? styleId(url);
    if (!id) return;
    if ((styleId(url) && styleId(url) !== id) || (fallback && styleId(new URL(fallback)) !== id)) {
        throw new RetailerError(unavailable);
    }
    if (!styleId(url)) return;
    for (const key of ['skuId', 'size']) {
        for (const source of [original, url]) {
            const variant = [...source.searchParams].find(([k]) => k.toLowerCase() === key.toLowerCase());
            if (!variant?.[1]) continue;
            url.searchParams.delete(variant[0]);
            url.searchParams.set(key, variant[1]);
            break;
        }
    }
    const sku = url.searchParams.get('skuId');
    const label = url.searchParams.get('size')?.trim().toLowerCase();
    let pdp: Details | undefined;
    let listed: { name?: string; image?: string; price?: number; soldOut: boolean } | undefined;
    for (const el of $('script:not([src])').toArray()) {
        const script = $(el).html()?.trim() ?? '';
        if (/^window\.__myx\s*=/.test(script)) {
            try {
                pdp = JSON.parse(script.replace(/^window\.__myx\s*=\s*/, '').replace(/;$/, '')).pdpData;
            } catch { /* A structured Product offer may still be available. */ }
        } else if ($(el).attr('type') === 'application/ld+json') {
            try {
                const data = JSON.parse(script);
                const records = Array.isArray(data) ? data : data['@graph'] ?? [data];
                for (const item of records) {
                    if (item?.['@type'] !== 'Product' || String(item.sku ?? item.mpn) !== id) continue;
                    const offer = Array.isArray(item.offers) ? item.offers[0] : item.offers;
                    if (offer?.priceCurrency !== 'INR') continue;
                    listed = {
                        name: item.name,
                        image: Array.isArray(item.image) ? item.image[0] : item.image,
                        price: amount(offer.price),
                        soldOut: /(?:OutOfStock|Discontinued|SoldOut)$/i.test(offer.availability),
                    };
                }
            } catch { /* Ignore unrelated or malformed structured data. */ }
        }
    }
    if (!pdp && !listed) return;
    if ((pdp && String(pdp.id) !== id) || listed?.soldOut) throw new RetailerError(unavailable);
    const sizes = Array.isArray(pdp?.sizes) ? pdp.sizes : [];
    const available = sizes.filter(s => s.available && (s.styleId == null || String(s.styleId) === id));
    if (Array.isArray(pdp?.sizes) && !available.length) throw new RetailerError(unavailable);

    let currentPrice = amount(pdp?.price?.discounted) ?? amount(pdp?.selectedSeller?.discountedPrice) ?? listed?.price;
    let mrp = amount(pdp?.price?.mrp ?? pdp?.mrp);
    let name = pdp?.name || listed?.name;
    if (sku || label) {
        const size = available.find(s => (!sku || String(s.skuId) === sku) &&
            (!label || s.label?.toLowerCase() === label));
        if (!size) throw new RetailerError(unavailable);
        const sellers = size.sizeSellerData?.filter(s => s.availableCount !== 0) ?? [];
        const preferred = pdp?.buyButtonSellerOrder?.find(s => s.skuId === size.skuId)?.sellerPartnerId;
        const seller = sellers.find(s => s.sellerPartnerId === preferred) ?? (sellers.length === 1 ? sellers[0] : undefined);
        currentPrice = amount(seller?.discountedPrice);
        mrp = amount(seller?.mrp) ?? mrp;
        if (name && size.label) name += ' · ' + size.label;
    }
    const image = listed?.image || $('meta[property="og:image"]').attr('content') ||
        pdp?.media?.albums?.[0]?.images?.[0]?.src;
    if (typeof name !== 'string' || !name.trim() || typeof image !== 'string' ||
        !/^https?:\/\/(?:[a-z0-9-]+\.)*(?:myntassets|myntra)\.com\//i.test(image) || !currentPrice) {
        throw new RetailerError('Myntra did not return a confirmed price and product image.');
    }
    return {
        store: 'myntra', name: name.trim().replace(/\s+/g, ' '), canonicalUrl: url.href,
        imageUrl: image.replace(/^http:/i, 'https:').replace('h_($height),q_($qualityPercentage),w_($width)/', ''),
        currentPrice, originalPrice: mrp && mrp > currentPrice ? mrp : undefined,
    };
}
