// React Native's URL implementation varies by platform. Validate the authority
// before using a link and keep product identity, including Flipkart PID and LID.
const retailer = /^(?:[a-z0-9-]+\.)*(?:amazon\.(?:in|com)|amzn\.(?:in|to)|a\.co|flipkart\.(?:com|in)|fkrt\.(?:it|cc)|myntra\.com|myntr\.it|nykaa\.com|nykaafashion\.com|nyk0\.page\.link|savana\.com)$/i;
const flipkart = /^https?:\/\/(?:[a-z0-9-]+\.)*(?:flipkart\.(?:com|in)|fkrt\.(?:it|cc))\//i;

export const isFlipkartLink = (url: string) => flipkart.test(url);

export const isMyntraLink = (url: string) =>
    /^https?:\/\/(?:[a-z0-9-]+\.)*(?:myntra\.com|myntr\.it)\//i.test(url);

export function shareStore(url: string) {
    if (isMyntraLink(url)) return 'myntra';
    if (isFlipkartLink(url)) return 'flipkart';
}

export const shareStoreNames = { myntra: 'Myntra', flipkart: 'Flipkart' } as const;

function myntraIdentity(url: string) {
    const [path, query] = url.split('#')[0].split('?');
    const id = path.match(/^https?:\/\/(?:[a-z0-9-]+\.)*myntra\.com\/(?:(?:.*\/)?(\d+)\/buy|(\d+))\/?$/i);
    if (!id) return;
    const variant = query?.split('&').filter(k => /^(?:size|skuid|color|colour|sellerid)=/i.test(k))
        .map(k => k.toLowerCase()).sort().join('&');
    return (id[1] || id[2]) + '?' + (variant || '');
}

function cleanShareUrl(url: string) {
    let [path, query] = url.split('#')[0].split(/\?(.+)/);
    if (isMyntraLink(url) && /\/\d+\/buy\/?$/i.test(path)) {
        path = path.replace(/^(https?:\/\/[^/]+)\/mailers\//i, '$1/').replace(/\/$/, '');
    }
    const keep = query?.split('&').filter(part => part &&
        !/^(?:utm_[^=]+|affid|affExtParam[12]|_refId|_appId|cmpid|otracker\d*|share_?id|share_?source|social_share|app_?share|fbclid|gclid|ref|fm|iid|ppt|ppn|ssid|srno)=/i.test(part));
    return path.replace(/^http:/i, 'https:') + (keep?.length ? '?' + keep.join('&') : '');
}

export function extractProductLink(input: string): string | undefined {
    const text = input.replace(/&amp;/gi, '&').replace(/[\u200b-\u200f\ufeff]/g, ' ');
    // Match captions, bare links and URLs wrapped in punctuation. Never extract
    // a partial domain from inside a larger, unrelated URL.
    const tokens = text.split(/[\s<>"'“”‘’]+/);
    for (const token of tokens) {
        const raw = token.replace(/^[^/:?#]+:(?=https?:\/\/)/i, '').replace(/^[([*{]+/, '').replace(/[.,;!?:)\]}…।*\uFE0F\u{1F300}-\u{1FAFF}]+$/u, '');
        if (!raw || raw.includes('\\') || raw.length > 4096) continue;
        const url = /^https?:\/\//i.test(raw) ? raw : 'https://' + raw;
        if (!retailer.test(url.split(/[/?#]/)[2])) continue;
        if (shareStore(url)) {
            if (/^https?:\/\/[^/]+\/(?:search|cart|account|login)?(?:[?#]|$)/i.test(url)) continue;
            return cleanShareUrl(url);
        }
        if (/^https?:\/\/[^/]+\/[^/?#]/i.test(url)) return url;
    }
}

export function sameItem(a: string, b: string): boolean {
    if (a === b) return true;
    if (isMyntraLink(a) && isMyntraLink(b)) {
        const id = myntraIdentity(a);
        return !!id && id === myntraIdentity(b);
    }
    if (!isFlipkartLink(a) || !isFlipkartLink(b)) return false;
    const pid = (url: string) => url.match(/[?&]pid=([a-z0-9]{8,32})(?:&|#|$)/i)?.[1].toUpperCase();
    const id = pid(a);
    return !!id && id === pid(b);
}

export function readProductShare(share: {
    text?: string | null;
    webUrl?: string | null;
    meta?: { title?: string } | null;
}) {
    const fields = [share.text, share.webUrl, share.meta?.title];
    const url = fields.reduce<string | undefined>((link, field) =>
        link || (field ? extractProductLink(field) : undefined), undefined);
    if (!url) return { shareError: 'Open a product in the shopping app and tap Share again.' };
    if (isMyntraLink(url)) {
        const caption = share.text?.match(/(?:check out|take a look at)\s+(?:this\s+)?(.+?)\s+on myntra\b/i)?.[1];
        const slug = url.split('?')[0].match(/\/([^/]+)\/\d+\/buy$/i)?.[1];
        const title = [caption, share.meta?.title, slug?.replace(/[-+_]+/g, ' ')]
            .map(s => s?.replace(/(?:https?:\/\/|(?:www\.)?myntra\.com\/|myntr\.it\/)\S+/gi, '')
                .replace(/^(?:buy|check out)\s+/i, '').replace(/\s+(?:on|\|)\s+myntra\s*$/i, '').trim())
            .find(s => s && s.length >= 3 && !/^(?:www\.|m\.)?myntra(?:\.com)?$/i.test(s));
        const size = url.match(/[?&]size=([a-z0-9.-]{1,12})(?:&|$)/i)?.[1];
        const name = title ? title.charAt(0).toUpperCase() + title.slice(1, 160) : 'Myntra item';
        return { sharedUrl: url, sharedTitle: size ? name + ' · ' + size : name };
    }
    if (!isFlipkartLink(url)) return { sharedUrl: url };

    const caption = share.text?.match(/(?:take a look at|check out)\s+(?:this\s+)?(.+?)\s+on flipkart\b/i)?.[1];
    const title = [caption, share.meta?.title]
        .map(s => s?.replace(/(?:https?:\/\/|(?:[a-z0-9-]+\.)*(?:flipkart\.(?:com|in)|fkrt\.(?:it|cc))\/)\S+/gi, '')
            .replace(/^(?:take a look at|check out)\s+(?:this\s+)?/i, '')
            .replace(/\s+(?:on|\|)\s+flipkart\s*$/i, '').trim())
        .find(s => s && s.length >= 3 && !/^flipkart\b\s*$/i.test(s));
    return { sharedUrl: url, sharedTitle: title?.slice(0, 160) || 'Flipkart item' };
}
