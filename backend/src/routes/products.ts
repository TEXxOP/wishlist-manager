import { Router, Request, Response } from 'express';
import { Product, IProduct, Alert } from '../models';
import { scrapeProduct, detectStore } from '../services';

const router = Router();

/**
 * GET /api/products
 * Get all products for a user
 */
router.get('/', async (req: Request, res: Response) => {
    try {
        const userId = req.headers['x-user-id'] as string || 'default-user';

        const products = await Product.find({ userId })
            .sort({ addedAt: -1 })
            .lean();

        res.json({
            success: true,
            data: products,
            count: products.length,
        });
    } catch (error) {
        console.error('Error fetching products:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch products',
        });
    }
});

/**
 * GET /api/products/:id
 * Get a single product by ID
 */
router.get('/:id', async (req: Request, res: Response) => {
    try {
        const product = await Product.findById(req.params.id).lean();

        if (!product) {
            return res.status(404).json({
                success: false,
                error: 'Product not found',
            });
        }

        res.json({
            success: true,
            data: product,
        });
    } catch (error) {
        console.error('Error fetching product:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch product',
        });
    }
});

/**
 * POST /api/products/preview
 * Preview a product (scrape without saving) - for AddProductScreen
 */
router.post('/preview', async (req: Request, res: Response) => {
    try {
        const { url } = req.body;

        if (!url) {
            return res.status(400).json({
                success: false,
                error: 'Product URL is required',
            });
        }

        // Check if store is supported
        const store = detectStore(url);
        if (!store) {
            return res.status(400).json({
                success: false,
                error: 'Unsupported store. We support Amazon, Flipkart, Myntra, Nykaa, and Savana.',
            });
        }

        // Scrape product details (without saving)
        const scraped = await scrapeProduct(url);

        if (!scraped.currentPrice || scraped.currentPrice <= 0) {
            return res.status(400).json({
                success: false,
                error: 'Could not extract price from URL. Please check the URL and try again.',
            });
        }

        res.json({
            success: true,
            data: {
                name: scraped.name,
                imageUrl: scraped.imageUrl,
                currentPrice: scraped.currentPrice,
                originalPrice: scraped.originalPrice,
                store: scraped.store,
                url,
            },
        });
    } catch (error: any) {
        console.error('Error previewing product:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to fetch product details',
        });
    }
});

/**
 * POST /api/products
 * Add a new product (scrapes the URL)
 */
router.post('/', async (req: Request, res: Response) => {
    try {
        const { url, targetPrice } = req.body;
        const userId = req.headers['x-user-id'] as string || 'default-user';

        if (!url) {
            return res.status(400).json({
                success: false,
                error: 'Product URL is required',
            });
        }

        // Check if store is supported
        const store = detectStore(url);
        if (!store) {
            return res.status(400).json({
                success: false,
                error: 'Unsupported store. We support Amazon, Flipkart, Myntra, Nykaa, and Savana.',
            });
        }

        // Scrape product details
        const scraped = await scrapeProduct(url);

        if (!scraped.currentPrice || scraped.currentPrice <= 0) {
            return res.status(400).json({
                success: false,
                error: 'Could not extract price from URL. Please check the URL and try again.',
            });
        }

        // Create product
        const today = new Date().toISOString().split('T')[0];
        const product = new Product({
            userId,
            name: scraped.name,
            imageUrl: scraped.imageUrl,
            store: scraped.store,
            url,
            currentPrice: scraped.currentPrice,
            originalPrice: scraped.originalPrice,
            lowestPrice: scraped.currentPrice,
            highestPrice: scraped.currentPrice,
            priceHistory: [{ date: today, price: scraped.currentPrice }],
            targetPrice: targetPrice || undefined,
            addedAt: new Date(),
            lastChecked: new Date(),
        });

        await product.save();

        res.status(201).json({
            success: true,
            data: product,
            message: 'Product added to wishlist',
        });
    } catch (error: any) {
        console.error('Error adding product:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to add product',
        });
    }
});

/**
 * PUT /api/products/:id
 * Update a product (e.g., target price)
 */
router.put('/:id', async (req: Request, res: Response) => {
    try {
        const { targetPrice } = req.body;
        const userId = req.headers['x-user-id'] as string || 'default-user';

        const product = await Product.findOneAndUpdate(
            { _id: req.params.id, userId },
            { targetPrice },
            { new: true }
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                error: 'Product not found',
            });
        }

        res.json({
            success: true,
            data: product,
            message: 'Product updated',
        });
    } catch (error) {
        console.error('Error updating product:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update product',
        });
    }
});

/**
 * DELETE /api/products/:id
 * Remove a product from wishlist
 */
router.delete('/:id', async (req: Request, res: Response) => {
    try {
        const userId = req.headers['x-user-id'] as string || 'default-user';

        const product = await Product.findOneAndDelete({
            _id: req.params.id,
            userId,
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                error: 'Product not found',
            });
        }

        res.json({
            success: true,
            message: 'Product removed from wishlist',
        });
    } catch (error) {
        console.error('Error deleting product:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete product',
        });
    }
});

/**
 * POST /api/products/:id/refresh
 * Refresh product price (re-scrape)
 */
router.post('/:id/refresh', async (req: Request, res: Response) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                error: 'Product not found',
            });
        }

        // Re-scrape the product
        const scraped = await scrapeProduct(product.url);
        const today = new Date().toISOString().split('T')[0];
        const oldPrice = product.currentPrice;

        // Update product
        product.currentPrice = scraped.currentPrice;
        product.lastChecked = new Date();

        // Update price history (avoid duplicates for same day)
        const lastEntry = product.priceHistory[product.priceHistory.length - 1];
        if (lastEntry?.date !== today) {
            product.priceHistory.push({ date: today, price: scraped.currentPrice });
        } else {
            lastEntry.price = scraped.currentPrice;
        }

        // Update lowest/highest
        if (scraped.currentPrice < product.lowestPrice) {
            product.lowestPrice = scraped.currentPrice;
        }
        if (scraped.currentPrice > product.highestPrice) {
            product.highestPrice = scraped.currentPrice;
        }

        await product.save();

        // Create alert if price dropped
        const priceDropped = scraped.currentPrice < oldPrice;
        const targetReached = product.targetPrice && scraped.currentPrice <= product.targetPrice;

        if (priceDropped || targetReached) {
            const priceDiff = oldPrice - scraped.currentPrice;
            const percentDrop = Math.round((priceDiff / oldPrice) * 100);

            const alertType = targetReached ? 'target_reached' : 'price_drop';
            const alertTitle = targetReached ? '🎯 Target Price Reached!' : '🎉 Price Dropped!';
            const alertMessage = targetReached
                ? `${product.name.substring(0, 40)}... is now ₹${scraped.currentPrice.toLocaleString('en-IN')} - below your target!`
                : `${product.name.substring(0, 40)}... dropped by ₹${priceDiff.toLocaleString('en-IN')} (${percentDrop}% off)`;

            await Alert.create({
                userId: product.userId,
                productId: product._id,
                type: alertType,
                title: alertTitle,
                message: alertMessage,
                previousPrice: oldPrice,
                newPrice: scraped.currentPrice,
            });

            console.log(`Alert created for ${product.name}: ${alertType}`);
        }

        res.json({
            success: true,
            data: product,
            priceChanged: oldPrice !== scraped.currentPrice,
            oldPrice,
            newPrice: scraped.currentPrice,
        });
    } catch (error: any) {
        console.error('Error refreshing product:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to refresh product',
        });
    }
});

export default router;
