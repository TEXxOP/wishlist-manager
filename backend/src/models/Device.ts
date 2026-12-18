import mongoose, { Document, Schema } from 'mongoose';
import type { Preferences } from '../services/priceAlerts';

export interface IDevice extends Document {
    preferences: Preferences;
    userId: string;
    pushToken: string;
    platform: 'ios' | 'android';
    createdAt: Date;
    updatedAt: Date;
}

const DeviceSchema = new Schema<IDevice>({
    preferences: {
        priceDrop: { type: Boolean, default: true },
        targetReached: { type: Boolean, default: true },
        dealAlerts: { type: Boolean, default: true },
        dailyDigest: { type: Boolean, default: false },
    },
    userId: { type: String, required: true, index: true },
    pushToken: { type: String, required: true, unique: true },
    platform: { type: String, enum: ['ios', 'android'], required: true },
}, {
    timestamps: true,
});

export const Device = mongoose.model<IDevice>('Device', DeviceSchema);
