import { Product, Alert, IProduct } from '../models';
import { scrapeProduct } from './scraper';
import { sendPushNotification } from './notifications';
import { priceEvent } from './priceAlerts';

export async function refreshPrice(item: IProduct) {
    const { currentPrice: price, canonicalUrl } = await scrapeProduct(item.url);
    const oldPrice = item.currentPrice;
    const type = priceEvent(oldPrice, price, item.targetPrice);
    const now = new Date();
    const date = now.toISOString().slice(0, 10);
    const history = item.priceHistory.slice(-364);
    if (history[history.length - 1]?.date === date) history.pop();
    history.push({ date, price });

    // Only one concurrent check can publish a change for this observation.
    const product = await Product.findOneAndUpdate(
        { _id: item._id, userId: item.userId, lastChecked: item.lastChecked, targetPrice: item.targetPrice ?? null },
        { $set: { url: canonicalUrl, lastChecked: now, currentPrice: price, priceHistory: history },
          $min: { lowestPrice: price }, $max: { highestPrice: price } },
        { new: true }
    );
    if (!product) throw new Error('Item changed during refresh. Please reload.');
    if (type) {
        const title = type === 'target_reached' ? 'Target price reached' :
            type === 'deal' ? 'Big price drop' : 'Price dropped';
        const message = product.name.slice(0, 60) + ' is now ₹' + price.toLocaleString('en-IN') +
            ' (down ₹' + (oldPrice - price).toLocaleString('en-IN') + ').';
        const alert = await Alert.create({
            userId: product.userId, productId: product._id, type, title, message,
            previousPrice: oldPrice, newPrice: price,
        });
        await sendPushNotification(product.userId, {
            title, body: message, type, productId: product.id, alertId: alert.id,
        });
    }
    return { product, oldPrice, priceChanged: price !== oldPrice };
}

const hour = 60 * 60 * 1000;

export async function checkDueProducts() {
    const now = Date.now();
    // A failed retailer must not starve the rest of the queue. Lease a small
    // batch before scraping and retry failures after the next hourly interval.
    for (let i = 0; i < 25; i++) {
        const product = await Product.findOneAndUpdate({
            lastChecked: { $lte: new Date(now - hour) },
            $or: [{ retryAfter: null }, { retryAfter: { $lte: new Date(now) } }],
        }, { $set: { retryAfter: new Date(now + hour) } }, { sort: { lastChecked: 1 } });
        if (!product) break;
        try {
            await refreshPrice(product);
        } catch (error: any) {
            console.warn('Price check failed', product.id, error.message);
        }
    }
}

export function startPriceChecks() {
    let active = false;
    const run = async () => {
        if (active) return;
        active = true;
        try {
            await checkDueProducts();
        } catch (error) {
            console.error('Scheduled price check failed', error);
        } finally {
            active = false;
        }
    };
    void run();
    const timer = setInterval(run, 60_000);
    return () => clearInterval(timer);
}
