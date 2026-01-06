import axios from 'axios';
import * as cheerio from 'cheerio';

export interface ScrapedProduct {
    name: string;
    imageUrl: string;
    currentPrice: number;
    originalPrice?: number;
    store: 'amazon' | 'flipkart' | 'myntra';
}

// User agent to simulate browser request
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

/**
 * Detect store from URL
 */
export const detectStore = (url: string): 'amazon' | 'flipkart' | 'myntra' | null => {
    const lowerUrl = url.toLowerCase();
    // Amazon: amazon.in, amazon.com, amzn.in, amzn.to, a.co
    if (lowerUrl.includes('amazon') || lowerUrl.includes('amzn') || lowerUrl.includes('a.co/')) return 'amazon';
    // Flipkart: flipkart.com, fkrt.it
    if (lowerUrl.includes('flipkart') || lowerUrl.includes('fkrt.it')) return 'flipkart';
    if (lowerUrl.includes('myntra.com')) return 'myntra';
    return null;
};

/**
 * Random delay to avoid rate limiting
 */
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Scrape product from Amazon with retry logic
 */
const scrapeAmazon = async (url: string, retries = 2): Promise<ScrapedProduct> => {
    try {
        // Add a small random delay to avoid appearing automated
        await delay(Math.random() * 1000 + 500);

        const { data } = await axios.get(url, {
            headers: {
                'User-Agent': USER_AGENT,
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
                'Accept-Language': 'en-IN,en-GB;q=0.9,en-US;q=0.8,en;q=0.7',
                'Accept-Encoding': 'gzip, deflate, br',
                'Connection': 'keep-alive',
                'Cache-Control': 'max-age=0',
                'Sec-Ch-Ua': '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
                'Sec-Ch-Ua-Mobile': '?0',
                'Sec-Ch-Ua-Platform': '"Windows"',
                'Sec-Fetch-Dest': 'document',
                'Sec-Fetch-Mode': 'navigate',
                'Sec-Fetch-Site': 'none',
                'Sec-Fetch-User': '?1',
                'Upgrade-Insecure-Requests': '1',
            },
            timeout: 15000,
            maxRedirects: 5,
        });

        const $ = cheerio.load(data);

        // Extract product name
        const name = $('#productTitle').text().trim() ||
            $('h1.a-size-large').text().trim() ||
            $('span#productTitle').text().trim() ||
            'Unknown Product';

        // Extract price - Amazon has multiple price formats
        let currentPrice = 0;
        const priceSelectors = [
            '.a-price-whole',
            '#priceblock_ourprice',
            '#priceblock_dealprice',
            '.a-price .a-offscreen',
            '#corePrice_feature_div .a-price-whole',
            '.priceToPay .a-price-whole',
            '#apex_offerDisplay_desktop .a-price-whole',
        ];

        for (const selector of priceSelectors) {
            const priceText = $(selector).first().text().replace(/[₹,\s.]/g, '');
            const parsed = parseFloat(priceText);
            if (!isNaN(parsed) && parsed > 0) {
                currentPrice = parsed;
                break;
            }
        }

        // Extract original price (MRP)
        let originalPrice: number | undefined;
        const mrpSelectors = [
            '.a-price.a-text-price .a-offscreen',
            '.basisPrice .a-price .a-offscreen',
            '#listPrice .a-offscreen',
        ];
        for (const selector of mrpSelectors) {
            const mrpText = $(selector).first().text().replace(/[₹,\s.]/g, '');
            const parsedMrp = parseFloat(mrpText);
            if (!isNaN(parsedMrp) && parsedMrp > currentPrice) {
                originalPrice = parsedMrp;
                break;
            }
        }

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
    } catch (error: any) {
        console.error('Amazon scraping error:', error.message || error);

        // Retry on 503/500 errors
        if (retries > 0 && error.response?.status >= 500) {
            console.log(`Retrying Amazon scrape... (${retries} attempts left)`);
            await delay(2000 + Math.random() * 1000);
            return scrapeAmazon(url, retries - 1);
        }

        throw new Error('Failed to scrape Amazon product. Amazon may be blocking requests - please try again in a few moments.');
    }
};

/**
 * Scrape product from Flipkart
 */
const scrapeFlipkart = async (url: string): Promise<ScrapedProduct> => {
    try {
        const { data } = await axios.get(url, {
            headers: {
                'User-Agent': USER_AGENT,
                'Accept-Language': 'en-IN,en;q=0.9',
            },
        });

        const $ = cheerio.load(data);

        // Extract product name
        const name = $('span.VU-ZEz').text().trim() ||
            $('h1.yhB1nd span').text().trim() ||
            $('h1._9E25nV').text().trim() ||
            'Unknown Product';

        // Extract price
        let currentPrice = 0;
        const priceText = $('div.Nx9bqj.CxhGGd').text().replace(/[₹,\s]/g, '') ||
            $('div._30jeq3._16Jk6d').text().replace(/[₹,\s]/g, '');
        currentPrice = parseFloat(priceText) || 0;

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
    } catch (error) {
        console.error('Flipkart scraping error:', error);
        throw new Error('Failed to scrape Flipkart product');
    }
};

/**
 * Scrape product from Myntra
 */
const scrapeMyntra = async (url: string): Promise<ScrapedProduct> => {
    try {
        await delay(Math.random() * 500 + 300);

        const { data } = await axios.get(url, {
            headers: {
                'User-Agent': USER_AGENT,
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
                'Accept-Language': 'en-IN,en;q=0.9',
                'Accept-Encoding': 'gzip, deflate, br',
                'Connection': 'keep-alive',
                'Cache-Control': 'max-age=0',
            },
            timeout: 15000,
        });

        const $ = cheerio.load(data);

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

        // Clean up name
        name = name || 'Unknown Product';

        return {
            name,
            imageUrl: imageUrl || 'https://via.placeholder.com/400',
            currentPrice,
            originalPrice,
            store: 'myntra',
        };
    } catch (error: any) {
        console.error('Myntra scraping error:', error.message || error);
        throw new Error('Failed to scrape Myntra product. Please try again.');
    }
};

/**
 * Main scraping function - routes to appropriate scraper
 */
export const scrapeProduct = async (url: string): Promise<ScrapedProduct> => {
    const store = detectStore(url);

    if (!store) {
        throw new Error('Unsupported store. We support Amazon, Flipkart, and Myntra.');
    }

    switch (store) {
        case 'amazon':
            return scrapeAmazon(url);
        case 'flipkart':
            return scrapeFlipkart(url);
        case 'myntra':
            return scrapeMyntra(url);
        default:
            throw new Error('Unknown store');
    }
};
