import { Router, Request, Response } from 'express';
import { refreshPrice } from '../services/tracking';
import { Product, Alert } from '../models';
import { scrapeProduct, RetailerError } from '../services/scraper';
import { extractProductUrl } from '../services/retailers';

const router = Router();

/**
 * GET /api/products
 * Get all products for a user
 */
router.get('/', async (req: Request, res: Response) => {
    try {
        const userId = res.locals.userId;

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
        const product = await Product.findOne({ _id: req.params.id, userId: res.locals.userId }).lean();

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
        const url = extractProductUrl(req.body.url);

        if (!url) {
            return res.status(400).json({
                success: false,
                error: 'Share a product link from Amazon, Flipkart, Myntra, Nykaa or Savana.',
            });
        }

        // Scrape product details (without saving)
        const scraped = await scrapeProduct(url);

        res.json({
            success: true,
            data: {
                name: scraped.name,
                imageUrl: scraped.imageUrl,
                currentPrice: scraped.currentPrice,
                originalPrice: scraped.originalPrice,
                store: scraped.store,
                // APK 1.0.1 checks this field against the input before allowing a save.
                url: /^https?:\/\/\S+$/i.test(req.body.url) ? req.body.url : scraped.canonicalUrl,
                canonicalUrl: scraped.canonicalUrl,
            },
        });
    } catch (error: any) {
        if (error instanceof RetailerError) return res.status(422).json({ success: false, error: error.message });
        console.error('Error previewing product:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch product details',
        });
    }
});

/**
 * POST /api/products
 * Add a new product (scrapes the URL)
 */
router.post('/', async (req: Request, res: Response) => {
    try {
        const url = extractProductUrl(req.body.url);
        const { targetPrice } = req.body;
        const userId = res.locals.userId;

        if (!url) {
            return res.status(400).json({
                success: false,
                error: 'Share a product link from Amazon, Flipkart, Myntra, Nykaa or Savana.',
            });
        }

        if (targetPrice != null && (!Number.isFinite(targetPrice) || targetPrice <= 0)) {
            return res.status(400).json({ success: false, error: 'Invalid target price.' });
        }
        if (await Product.exists({ userId, url })) {
            return res.status(409).json({ success: false, error: 'Already in your wishlist.' });
        }

        // Scrape product details
        const scraped = await scrapeProduct(url);

        if (scraped.canonicalUrl !== url && await Product.exists({ userId, url: scraped.canonicalUrl })) {
            return res.status(409).json({ success: false, error: 'Already in your wishlist.' });
        }

        // Create product
        const today = new Date().toISOString().split('T')[0];
        const product = new Product({
            userId,
            name: scraped.name,
            imageUrl: scraped.imageUrl,
            store: scraped.store,
            url: scraped.canonicalUrl,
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
        if (error instanceof RetailerError) return res.status(422).json({ success: false, error: error.message });
        console.error('Error adding product:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to add product',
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
        const userId = res.locals.userId;

        if (targetPrice != null && (!Number.isFinite(targetPrice) || targetPrice <= 0)) {
            return res.status(400).json({ success: false, error: 'Invalid target price.' });
        }
        const product = await Product.findOneAndUpdate(
            { _id: req.params.id, userId },
            targetPrice == null ? { $unset: { targetPrice: 1 } } : { $set: { targetPrice } },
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
        const userId = res.locals.userId;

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

        await Alert.deleteMany({ userId, productId: product._id });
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
        const product = await Product.findOne({ _id: req.params.id, userId: res.locals.userId });

        if (!product) {
            return res.status(404).json({
                success: false,
                error: 'Product not found',
            });
        }

        const { product: updated, priceChanged, oldPrice } = await refreshPrice(product);
        res.json({ success: true, data: updated, priceChanged, oldPrice, newPrice: updated.currentPrice });
    } catch (error: any) {
        if (error instanceof RetailerError) return res.status(422).json({ success: false, error: error.message });
        console.error('Error refreshing product:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to refresh product',
        });
    }
});

export default router;
