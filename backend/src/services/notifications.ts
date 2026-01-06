import { Expo, ExpoPushMessage, ExpoPushTicket } from 'expo-server-sdk';
import { Device } from '../models';

// Create a new Expo SDK client
const expo = new Expo();

interface NotificationPayload {
    title: string;
    body: string;
    data?: Record<string, any>;
}

/**
 * Send push notification to a specific user
 */
export const sendPushNotification = async (
    userId: string,
    payload: NotificationPayload
): Promise<void> => {
    try {
        // Get all devices for this user
        const devices = await Device.find({ userId });

        if (devices.length === 0) {
            console.log(`No devices registered for user ${userId}`);
            return;
        }

        // Create messages for each device
        const messages: ExpoPushMessage[] = devices
            .filter(device => Expo.isExpoPushToken(device.pushToken))
            .map(device => ({
                to: device.pushToken,
                sound: 'default' as const,
                title: payload.title,
                body: payload.body,
                data: payload.data || {},
            }));

        if (messages.length === 0) {
            console.log('No valid push tokens found');
            return;
        }

        // Chunk messages (Expo recommends batches of 100)
        const chunks = expo.chunkPushNotifications(messages);

        for (const chunk of chunks) {
            try {
                const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
                console.log('Push notifications sent:', ticketChunk);

                // Handle any errors
                ticketChunk.forEach((ticket, idx) => {
                    if (ticket.status === 'error') {
                        console.error('Notification error:', ticket.message);

                        // Remove invalid tokens
                        if (ticket.details?.error === 'DeviceNotRegistered') {
                            Device.deleteOne({ pushToken: messages[idx].to });
                        }
                    }
                });
            } catch (error) {
                console.error('Error sending chunk:', error);
            }
        }
    } catch (error) {
        console.error('Push notification error:', error);
    }
};

/**
 * Send price drop notification
 */
export const sendPriceDropNotification = async (
    userId: string,
    productName: string,
    oldPrice: number,
    newPrice: number,
    productId: string
): Promise<void> => {
    const savings = oldPrice - newPrice;
    const percentDrop = Math.round((savings / oldPrice) * 100);

    await sendPushNotification(userId, {
        title: '🎉 Price Dropped!',
        body: `${productName.substring(0, 50)}... dropped by ₹${savings.toLocaleString('en-IN')} (${percentDrop}% off)`,
        data: { type: 'price_drop', productId },
    });
};

/**
 * Send target price reached notification
 */
export const sendTargetPriceNotification = async (
    userId: string,
    productName: string,
    currentPrice: number,
    targetPrice: number,
    productId: string
): Promise<void> => {
    await sendPushNotification(userId, {
        title: '🎯 Target Price Alert!',
        body: `${productName.substring(0, 50)}... is now ₹${currentPrice.toLocaleString('en-IN')} - below your target of ₹${targetPrice.toLocaleString('en-IN')}!`,
        data: { type: 'target_reached', productId },
    });
};

/**
 * Register a device for push notifications
 */
export const registerDevice = async (
    userId: string,
    pushToken: string,
    platform: 'ios' | 'android'
): Promise<void> => {
    if (!Expo.isExpoPushToken(pushToken)) {
        throw new Error('Invalid Expo push token');
    }

    // Upsert device (update if exists, create if not)
    await Device.findOneAndUpdate(
        { pushToken },
        { userId, pushToken, platform },
        { upsert: true, new: true }
    );

    console.log(`Device registered for user ${userId}`);
};
