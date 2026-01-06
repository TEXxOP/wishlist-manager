import mongoose, { Document, Schema } from 'mongoose';

export interface IAlert extends Document {
    userId: string;
    productId: mongoose.Types.ObjectId;
    type: 'price_drop' | 'target_reached' | 'back_in_stock' | 'deal';
    title: string;
    message: string;
    previousPrice?: number;
    newPrice?: number;
    isRead: boolean;
    createdAt: Date;
}

const AlertSchema = new Schema<IAlert>({
    userId: { type: String, required: true, index: true },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    type: {
        type: String,
        enum: ['price_drop', 'target_reached', 'back_in_stock', 'deal'],
        required: true
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    previousPrice: { type: Number },
    newPrice: { type: Number },
    isRead: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
});

// Index for efficient queries
AlertSchema.index({ userId: 1, createdAt: -1 });
AlertSchema.index({ userId: 1, isRead: 1 });

export const Alert = mongoose.model<IAlert>('Alert', AlertSchema);
