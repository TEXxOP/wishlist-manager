import type { IProduct } from '../models';

export class RetailerError extends Error {}

const domains: Record<IProduct['store'], string[]> = {
    amazon: ['amazon.in', 'amazon.com', 'amzn.in', 'amzn.to', 'a.co'],
    flipkart: ['flipkart.com', 'flipkart.in', 'fkrt.it', 'fkrt.cc'],
    myntra: ['myntra.com', 'myntr.it'],
    nykaa: ['nykaa.com', 'nykaafashion.com', 'nyk0.page.link'],
    savana: ['savana.com'],
};

export function detectStore(input: string): IProduct['store'] | null {
    if (typeof input !== 'string' || input.length > 4096 || !/^https?:\/\/[a-z0-9.-]+(?:[/?#]|$)/i.test(input)) return null;
    try {
        const { hostname } = new URL(input);
        for (const store of Object.keys(domains) as IProduct['store'][]) {
            if (domains[store].some(domain => hostname === domain || hostname.endsWith('.' + domain))) return store;
        }
    } catch { /* Invalid retailer link */ }
    return null;
}

const tracking = /^(?:utm_.*|af_.*|fbclid|gclid|msclkid|srsltid|igshid|mc_cid|mc_eid|ref_?|referrer|share_?id|share_?source|social_share|channelId|plpRedirect|lv|ub_cl|affid|affExtParam[12]|cmpid|otracker\d*|_refId|_appId|fm|iid|ppt|ppn|ssid|srno|sprefix|crid|dib|dib_tag|keywords|qid|sr|linkCode|linkId|tag|ascsubtag|psc|th|pd_rd_.*|pf_rd_.*|is_retargeting|app_?share|source|campaign|medium|root|ptype|sku_source|se|param|BU)$/i;

export function canonicalProductUrl(input: string): string | undefined {
    const store = detectStore(input);
    if (!store || input.includes('\\')) return;
    const url = new URL(input);
    url.protocol = 'https:';
    url.hash = '';

    if (store === 'amazon') {
        const asin = url.pathname.match(/\/(?:dp|gp\/(?:product|aw\/d)|exec\/obidos\/ASIN)\/([a-z0-9]{10})(?:\/|$)/i);
        if (asin) url.pathname = '/dp/' + asin[1].toUpperCase();
    }
    if (store === 'myntra' && /\/\d+\/buy\/?$/i.test(url.pathname)) {
        url.pathname = url.pathname.replace(/^\/mailers\//i, '/').replace(/\/$/, '');
    }
    if (store === 'savana') {
        // The /dc and /db sharing pages only contain a JS handoff to /details.
        const item = url.pathname.match(/\/details\/(?:[^/]+-)?(\d+)\/?$/i);
        if (item) {
            url.hostname = 'www.savana.com';
            url.pathname = '/details/' + item[1];
        }
    }

    // Preserve retailer-specific identity fields such as pid, lid, skuId, vid,
    // size and skcPGs. Unknown keys can identify a particular variant too.
    for (const key of [...url.searchParams.keys()]) {
        if (tracking.test(key)) url.searchParams.delete(key);
    }
    if (url.pathname === '/' && !url.search) return;
    if (/^\/(?:search|s|login|cart|account|help|signin)\/?$/i.test(url.pathname)) return;
    return url.toString();
}

export function extractProductUrl(input: unknown): string | undefined {
    if (typeof input !== 'string' || input.length > 16384) return;
    const text = input.replace(/&amp;/gi, '&').replace(/[\u200b-\u200f\ufeff]/g, ' ');
    const links = text.match(/https?:\/\/[^\s<>"'“”‘’]+|(?<![^\s(\[<])(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s<>"'“”‘’]+/gi) || [];
    for (const link of links) {
        const candidate = link.replace(/[\p{Extended_Pictographic}\uFE0F.,;!?:)\]}…।*]+$/gu, '');
        const cleaned = canonicalProductUrl(/^https?:/i.test(candidate) ? candidate : 'https://' + candidate);
        if (cleaned) return cleaned;
    }
}

export function retailerRequest(url: string) {
    const store = detectStore(url);
    if (!store) throw new Error('Invalid retailer link');
    return {
        timeout: 15000,
        maxContentLength: 12 * 1024 * 1024,
        maxRedirects: 5,
        beforeRedirect(options: Record<string, string>) {
            if (detectStore(options.href) !== store) throw new Error('Unexpected retailer redirect');
        },
    };
}
