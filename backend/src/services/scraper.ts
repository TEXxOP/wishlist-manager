import { canonicalProductUrl, detectStore, retailerRequest } from './retailers';
import axios from 'axios';
import * as cheerio from 'cheerio';

export interface ScrapedProduct {
    name: string;
    imageUrl: string;
    currentPrice: number;
    originalPrice?: number;
    store: 'amazon' | 'flipkart' | 'myntra' | 'nykaa' | 'savana';
}

// User agent to simulate browser request
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

export { detectStore } from './retailers';

function parseAmazon($: cheerio.CheerioAPI): ScrapedProduct {
    // Extract product name
    const name = $('#productTitle').text().trim() ||
        $('h1.a-size-large').text().trim() ||
        $('span#productTitle').text().trim() ||
        'Unknown Product';

    // Extract price - Amazon has multiple price formats
    let currentPrice = 0;
    const priceSelectors = [
        '.priceToPay .a-price-whole',
        '#corePrice_feature_div .a-price-whole',
        '#apex_offerDisplay_desktop .a-price-whole',
        '.a-price-whole',
        '#priceblock_ourprice',
        '#priceblock_dealprice',
        '.a-price .a-offscreen',
    ];

    // Patterns that indicate per-unit pricing (should be skipped)
    const perUnitPatterns = [
        /\//,           // Contains "/" like "₹272/100ml"
        /\bper\b/i,     // Contains "per"
        /\bml\b/i,      // Contains "ml"
        /\bgm?\b/i,     // Contains "g" or "gm"
        /\bkg\b/i,      // Contains "kg"
        /\bl\b/i,       // Contains "L" (litre)
        /\bunit\b/i,    // Contains "unit"
        /\beach\b/i,    // Contains "each"
        /\bcount\b/i,   // Contains "count"
        /\bpc\b/i,      // Contains "pc" (piece)
    ];

    for (const selector of priceSelectors) {
        const rawPriceText = $(selector).first().text().trim();

        // Skip if matches any per-unit pattern
        const isPerUnitPrice = perUnitPatterns.some(pattern => pattern.test(rawPriceText));
        if (isPerUnitPrice) continue;

        // Extract numeric value
        const priceText = rawPriceText.replace(/[₹,\s]/g, '');
        // Remove trailing dots but keep decimal point
        const cleanPrice = priceText.replace(/\.+$/, '');
        const parsed = parseFloat(cleanPrice);

        // Validate: must be reasonable (not a tiny decimal like 272.67 which might be per-unit)
        // Most product prices are > 50 and whole numbers
        if (!isNaN(parsed) && parsed > 0 && parsed >= 10) {
            currentPrice = Math.round(parsed); // Round to avoid decimal issues
            break;
        }
    }

    // Extract original price (MRP) - with strict validation and per-unit filtering
    let originalPrice: number | undefined;
    const mrpSelectors = [
        '.a-price.a-text-price .a-offscreen',
        '.basisPrice .a-price .a-offscreen',
        '#listPrice .a-offscreen',
        '.a-text-strike .a-offscreen',
    ];
    for (const selector of mrpSelectors) {
        const rawMrpText = $(selector).first().text().trim();
        // Skip empty text or per-unit prices
        if (!rawMrpText) continue;
        const isPerUnitMrp = perUnitPatterns.some(pattern => pattern.test(rawMrpText));
        if (isPerUnitMrp) continue;

        const mrpText = rawMrpText.replace(/[₹,\s]/g, '');
        const cleanMrp = mrpText.replace(/\.+$/, '');
        const parsedMrp = Math.round(parseFloat(cleanMrp));

        // Validate: MRP should be greater than current but not more than 3x (realistic discount)
        // Also check it's a reasonable number (> 10 to avoid parsing errors)
        if (!isNaN(parsedMrp) &&
            parsedMrp > currentPrice &&
            parsedMrp < currentPrice * 3 &&
            parsedMrp > 10) {
            originalPrice = parsedMrp;
            break;
        }
    }

    if (!currentPrice) return extractGenericProductData($, 'amazon', false);

    // Extract image
    const imageUrl = $('#landingImage').attr('src') ||
        $('#imgBlkFront').attr('src') ||
        $('.imgTagWrapper img').attr('src') ||
        $('img.a-dynamic-image').first().attr('src') ||
        'https://via.placeholder.com/400';

    return {
        name,
        imageUrl,
        currentPrice,
        originalPrice,
        store: 'amazon',
    };
}

function parseFlipkart($: cheerio.CheerioAPI): ScrapedProduct {
    // Extract product name
    let name = $('span.VU-ZEz').text().trim() ||
        $('h1.yhB1nd span').text().trim() ||
        $('h1._9E25nV').text().trim() ||
        'Unknown Product';

    // Extract price
    let currentPrice = 0;
    const priceText = $('div.Nx9bqj.CxhGGd').text().replace(/[₹,\s]/g, '') ||
        $('div._30jeq3._16Jk6d').text().replace(/[₹,\s]/g, '');
    currentPrice = parseFloat(priceText) || 0;

    if (!currentPrice) {
        const product = extractGenericProductData($, 'flipkart', false);
        product.name = $('h1').first().text().trim() || product.name;
        return product;
    }
    if (name === 'Unknown Product') name = $('h1').first().text().trim() || name;

    // Extract original price
    let originalPrice: number | undefined;
    const mrpText = $('div.yRaY8j.A6\\+E6v').text().replace(/[₹,\s]/g, '') ||
        $('div._3I9_wc._2p6lqe').text().replace(/[₹,\s]/g, '');
    const parsedMrp = parseFloat(mrpText);
    if (!isNaN(parsedMrp) && parsedMrp > currentPrice) {
        originalPrice = parsedMrp;
    }

    // Extract image
    const imageUrl = $('img._396cs4._2amPTt._3qGmMb').attr('src') ||
        $('img.DByuf4').attr('src') ||
        'https://via.placeholder.com/400';

    return {
        name,
        imageUrl,
        currentPrice,
        originalPrice,
        store: 'flipkart',
    };
}

function parseMyntra($: cheerio.CheerioAPI): ScrapedProduct {
    // Try to extract from meta tags (more reliable for JS-heavy sites)
    let name = $('meta[property="og:title"]').attr('content') ||
        $('title').text().split('|')[0].trim() ||
        '';

    // Extract from JSON-LD or embedded script data
    let currentPrice = 0;
    let originalPrice: number | undefined;
    let imageUrl = $('meta[property="og:image"]').attr('content') || '';

    // Look for pdpData or similar JSON in script tags
    const scripts = $('script').toArray();
    for (const script of scripts) {
        const content = $(script).html() || '';

        // Try to find pdpData (Myntra's product data object)
        if (content.includes('pdpData') || content.includes('__myx') || content.includes('"price"')) {
            // Try multiple patterns for price extraction

            // Pattern 1: pdpData style - "discountedPrice":1234
            const discountedPriceMatch = content.match(/["']discountedPrice["']\s*:\s*(\d+)/);
            if (discountedPriceMatch) {
                currentPrice = parseFloat(discountedPriceMatch[1]);
            }

            // Pattern 2: "price": 1234 or "price":1234
            if (currentPrice === 0) {
                const priceMatch = content.match(/["']price["']\s*:\s*(\d+)/);
                if (priceMatch) {
                    currentPrice = parseFloat(priceMatch[1]);
                }
            }

            // Pattern 3: salePrice
            if (currentPrice === 0) {
                const salePriceMatch = content.match(/["']salePrice["']\s*:\s*(\d+)/);
                if (salePriceMatch) {
                    currentPrice = parseFloat(salePriceMatch[1]);
                }
            }

            // Extract MRP
            const mrpMatch = content.match(/["']mrp["']\s*:\s*(\d+)/);
            if (mrpMatch) {
                const mrp = parseFloat(mrpMatch[1]);
                if (mrp > currentPrice) {
                    originalPrice = mrp;
                }
            }

            // Extract product name from JSON if not found in meta
            if (!name || name === 'Unknown Product') {
                const nameMatch = content.match(/["']productName["']\s*:\s*["']([^"']+)["']/);
                if (nameMatch) {
                    name = nameMatch[1];
                }
            }

            // Extract image from JSON
            if (!imageUrl) {
                const imageMatch = content.match(/["']searchImage["']\s*:\s*["']([^"']+)["']/);
                if (imageMatch) {
                    imageUrl = imageMatch[1];
                }
            }

            if (currentPrice > 0) break;
        }
    }

    // Fallback: try to extract price from visible text (if JS rendered some content)
    if (currentPrice === 0) {
        const priceText = $('.pdp-price strong').text() ||
            $('.pdp-discount-container .pdp-price').text() ||
            $('[class*="price"]').first().text();
        const priceMatch = priceText.match(/₹?\s*([\d,]+)/);
        if (priceMatch) {
            currentPrice = parseFloat(priceMatch[1].replace(/,/g, ''));
        }
    }

    if (!currentPrice) return extractGenericProductData($, 'myntra', false);
    // Clean up name
    name = name || 'Unknown Product';

    return {
        name,
        imageUrl: imageUrl || 'https://via.placeholder.com/400',
        currentPrice,
        originalPrice,
        store: 'myntra',
    };
}

/**
 * Shared helper for extracting JSON-LD / OpenGraph / embedded JSON product metadata
 */
const extractGenericProductData = (
    $: cheerio.CheerioAPI,
    store: ScrapedProduct['store'],
    scanScripts = true
): ScrapedProduct => {
    let name =
        $('meta[property="og:title"]').attr('content')?.trim() ||
        $('h1').first().text().trim() ||
        $('title').text().split('|')[0].trim() ||
        '';
    let imageUrl =
        $('meta[property="og:image"]').attr('content')?.trim() ||
        $('meta[name="twitter:image"]').attr('content')?.trim() ||
        '';
    let currentPrice = 0;
    let originalPrice: number | undefined;

    // 1. Try JSON-LD structured data
    $('script[type="application/ld+json"]').each((_, el) => {
        if (currentPrice > 0) return;
        const raw = $(el).html();
        if (!raw) return;
        try {
            const parsed = JSON.parse(raw);
            const items = Array.isArray(parsed) ? parsed : [parsed, ...(parsed['@graph'] || [])];
            for (const item of items) {
                if (!item || typeof item !== 'object') continue;
                const typeVal = String(item['@type'] || '').toLowerCase();
                if (!typeVal.includes('product')) continue;

                if (!name && item.name) name = String(item.name).trim();
                if (!imageUrl && item.image) {
                    imageUrl = Array.isArray(item.image) ? String(item.image[0]) : String(item.image);
                }

                const offers = Array.isArray(item.offers) ? item.offers[0] : item.offers;
                if (offers) {
                    const p = parseFloat(String(offers.price ?? offers.lowPrice ?? '0').replace(/[₹,\s]/g, ''));
                    if (!isNaN(p) && p > 0) currentPrice = Math.round(p);
                    const high = parseFloat(String(offers.highPrice ?? '0').replace(/[₹,\s]/g, ''));
                    if (!isNaN(high) && high > currentPrice) originalPrice = Math.round(high);
                }
            }
        } catch {
            // Ignore malformed JSON-LD blocks
        }
    });

    // 2. Try OpenGraph price meta
    if (currentPrice === 0) {
        const metaPrice =
            $('meta[property="product:price:amount"]').attr('content') ||
            $('meta[property="og:price:amount"]').attr('content') ||
            '';
        const parsedMeta = parseFloat(metaPrice.replace(/[₹,\s]/g, ''));
        if (!isNaN(parsedMeta) && parsedMeta > 0) {
            currentPrice = Math.round(parsedMeta);
        }
    }

    // 3. Scan embedded SSR/JSON scripts (__PRELOADED_STATE__, __NEXT_DATA__, etc.)
    if (scanScripts && (currentPrice === 0 || !name || !imageUrl)) {
        $('script').each((_, script) => {
            if (currentPrice > 0 && name && imageUrl) return;
            const content = $(script).html() || '';
            if (!content || content.length < 40) return;

            if (currentPrice === 0) {
                const pricePatterns = [
                    /["'](?:offerPrice|finalPrice|discountedPrice|salePrice|sellingPrice|sp|retailPrice)["']\s*:\s*["']?(\d+(?:\.\d+)?)["']?/i,
                    /["']price["']\s*:\s*["']?(\d+(?:\.\d+)?)["']?/i,
                ];
                for (const regex of pricePatterns) {
                    const m = content.match(regex);
                    if (m) {
                        const val = Math.round(parseFloat(m[1]));
                        if (!isNaN(val) && val >= 10) {
                            currentPrice = val;
                            break;
                        }
                    }
                }
            }

            if (!originalPrice && currentPrice > 0) {
                const mrpMatch = content.match(
                    /["'](?:mrp|originalPrice|marketPrice|strikePrice)["']\s*:\s*["']?(\d+(?:\.\d+)?)["']?/i
                );
                if (mrpMatch) {
                    const mrp = Math.round(parseFloat(mrpMatch[1]));
                    if (!isNaN(mrp) && mrp > currentPrice && mrp < currentPrice * 4) {
                        originalPrice = mrp;
                    }
                }
            }

            if (!name || name === 'Unknown Product') {
                const titleMatch = content.match(
                    /["'](?:productName|goodsName|title|name)["']\s*:\s*["']([^"']{4,120})["']/
                );
                if (titleMatch) name = titleMatch[1].trim();
            }

            if (!imageUrl) {
                const imgMatch = content.match(
                    /["'](?:imageUrl|mainImg|coverImage|searchImage|image)["']\s*:\s*["'](https?:\/\/[^"']+)["']/
                );
                if (imgMatch) imageUrl = imgMatch[1];
            }
        });
    }

    // 4. Visible DOM ₹ price fallback
    if (currentPrice === 0) {
        const bodyPriceText =
            $('[class*="price" i], [data-testid*="price" i]').first().text() || '';
        const m = bodyPriceText.match(/₹\s*([\d,]+)/);
        if (m) {
            const parsed = Math.round(parseFloat(m[1].replace(/,/g, '')));
            if (!isNaN(parsed) && parsed >= 10) currentPrice = parsed;
        }
    }

    return {
        name: name || 'Unknown Product',
        imageUrl: imageUrl || 'https://via.placeholder.com/400',
        currentPrice,
        originalPrice,
        store,
    };
};

function parseSavana($: cheerio.CheerioAPI, url: string): ScrapedProduct {
    const id = new URL(url).pathname.match(/\/details\/(\d+)/)?.[1];
    for (const script of $('script').toArray()) {
        const value = $(script).html()?.match(/window\.\$preData\s*=\s*(\{[^\n]*\})\s*;/)?.[1];
        if (!value) continue;

        // Read only the product record. Other modules contain coupon prices
        // and social network icons unrelated to the item being tracked.
        const state = JSON.parse(value);
        const key = Object.keys(state).find(k => /\/item\/v\d+\/detail$/.test(k));
        const item = key && state[key];
        if (!item || (id && String(item.goodsId) !== id)) break;
        const sale = Number(item.salesPrice);
        const promo = Number(item.promotePrice);
        const currentPrice = item.isPromotion && promo > 0 && promo < sale ? promo : sale;
        return {
            name: item.goodsName,
            currentPrice,
            originalPrice: sale > currentPrice ? sale : undefined,
            imageUrl: item.images?.[0]?.picThumb || item.images?.[0]?.originalPic,
            store: 'savana',
        };
    }
    return extractGenericProductData($, 'savana', false);
}

export class RetailerError extends Error {}

export async function scrapeProduct(input: string): Promise<ScrapedProduct & { canonicalUrl: string }> {
    const url = canonicalProductUrl(input);
    const store = url && detectStore(url);
    if (!url || !store) throw new RetailerError('Unsupported product link.');

    let response;
    try {
        response = await axios.get<string>(url, {
            ...retailerRequest(url),
            headers: {
                'User-Agent': USER_AGENT,
                Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'en-IN,en;q=0.9',
            },
        });
    } catch (error) {
        const status = axios.isAxiosError(error) && error.response?.status;
        if (status === 404 || status === 410) {
            throw new RetailerError('This link has expired or the product was removed. Share a fresh product link.');
        }
        if (status === 403 || status === 429) {
            throw new RetailerError('The store blocked this price check. Save the link for later or try again.');
        }
        throw new RetailerError('Could not reach the store. Try the full product link or try again later.');
    }

    const canonicalUrl = canonicalProductUrl(response.request?.res?.responseUrl ?? url);
    if (!canonicalUrl || detectStore(canonicalUrl) !== store || typeof response.data !== 'string') {
        throw new RetailerError('This link did not lead to a product page.');
    }
    const $ = cheerio.load(response.data);
    const product = {
        amazon: () => parseAmazon($),
        flipkart: () => parseFlipkart($),
        myntra: () => parseMyntra($),
        nykaa: () => extractGenericProductData($, 'nykaa'),
        savana: () => parseSavana($, canonicalUrl),
    }[store]();
    if (!Number.isFinite(product.currentPrice) || product.currentPrice <= 0) {
        throw new RetailerError('No valid price found. Check the product link or try again later.');
    }
    if (!product.name || product.name === 'Unknown Product' || !product.imageUrl) {
        throw new RetailerError('The store did not return product details. Try the full product link.');
    }
    return { ...product, canonicalUrl };
}
