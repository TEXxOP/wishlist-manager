import { Expo, ExpoPushMessage } from 'expo-server-sdk';
import { Device } from '../models';
import { PriceEvent, wantsEvent } from './priceAlerts';

const expo = new Expo({ accessToken: process.env.EXPO_ACCESS_TOKEN });

interface Payload {
    title: string;
    body: string;
    type: PriceEvent;
    productId: string;
    alertId: string;
}

export async function sendPushNotification(userId: string, { title, body, ...data }: Payload) {
    try {
        const devices = await Device.find({ userId });
        const messages: ExpoPushMessage[] = devices
            .filter(d => Expo.isExpoPushToken(d.pushToken) && wantsEvent(d.preferences, data.type))
            .map(d => ({
                to: d.pushToken, sound: 'default', channelId: 'price-alerts',
                priority: 'high', title, body, data,
            }));
        for (const chunk of expo.chunkPushNotifications(messages)) {
            const tickets = await expo.sendPushNotificationsAsync(chunk);
            for (const [index, ticket] of tickets.entries()) {
                if (ticket.status !== 'error') continue;
                console.warn('Push failed', ticket.details?.error);
                if (ticket.details?.error === 'DeviceNotRegistered') {
                    await Device.deleteOne({ userId, pushToken: chunk[index].to });
                }
            }
        }
    } catch (error) {
        // The price and inbox alert were already saved.
        console.error('Push notification error', error);
    }
}
