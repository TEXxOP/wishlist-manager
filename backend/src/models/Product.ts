import mongoose, { Document, Schema } from 'mongoose';

export interface IPricePoint {
    date: string;
    price: number;
}

export interface IProduct extends Document {
    userId: string;
    name: string;
    imageUrl: string;
    store: 'amazon' | 'flipkart' | 'myntra' | 'nykaa' | 'savana';
    url: string;
    currentPrice: number;
    originalPrice?: number;
    lowestPrice: number;
    highestPrice: number;
    priceHistory: IPricePoint[];
    targetPrice?: number;
    category?: string;
    addedAt: Date;
    retryAfter?: Date;
    lastChecked: Date;
}

const PricePointSchema = new Schema<IPricePoint>({
    date: { type: String, required: true },
    price: { type: Number, required: true },
});

const ProductSchema = new Schema<IProduct>({
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    imageUrl: { type: String, required: true },
    store: {
        type: String,
        enum: ['amazon', 'flipkart', 'myntra', 'nykaa', 'savana'],
        required: true
    },
    url: { type: String, required: true },
    currentPrice: { type: Number, required: true },
    originalPrice: { type: Number },
    lowestPrice: { type: Number, required: true },
    highestPrice: { type: Number, required: true },
    priceHistory: [PricePointSchema],
    targetPrice: { type: Number },
    category: { type: String },
    addedAt: { type: Date, default: Date.now },
    retryAfter: Date,
    lastChecked: { type: Date, default: Date.now, index: true },
});

// Create indexes for efficient queries
ProductSchema.index({ userId: 1, addedAt: -1 });
ProductSchema.index({ store: 1 });

export const Product = mongoose.model<IProduct>('Product', ProductSchema);
