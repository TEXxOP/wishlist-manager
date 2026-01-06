import mongoose, { Document, Schema } from 'mongoose';

export interface IDevice extends Document {
    userId: string;
    pushToken: string;
    platform: 'ios' | 'android';
    createdAt: Date;
    updatedAt: Date;
}

const DeviceSchema = new Schema<IDevice>({
    userId: { type: String, required: true, index: true },
    pushToken: { type: String, required: true, unique: true },
    platform: { type: String, enum: ['ios', 'android'], required: true },
}, {
    timestamps: true,
});

export const Device = mongoose.model<IDevice>('Device', DeviceSchema);
