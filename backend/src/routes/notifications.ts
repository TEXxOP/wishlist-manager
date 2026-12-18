import { Router } from 'express';
import { Expo } from 'expo-server-sdk';
import { Device } from '../models';

const router = Router();

router.post('/register', async (req, res) => {
    const { pushToken, platform, preferences } = req.body;
    if (!Expo.isExpoPushToken(pushToken) || !['ios', 'android'].includes(platform) ||
        !['priceDrop', 'targetReached', 'dealAlerts', 'dailyDigest'].every(k => typeof preferences?.[k] === 'boolean')) {
        return res.status(400).json({ success: false, error: 'Invalid notification settings.' });
    }
    try {
        await Device.findOneAndUpdate({ pushToken },
            { $set: { userId: res.locals.userId, platform, preferences } },
            { upsert: true, runValidators: true });
        res.json({ success: true, pushEnabled: true });
    } catch {
        res.status(500).json({ success: false, error: 'Could not register notifications.' });
    }
});

router.post('/unregister', async (req, res) => {
    const { pushToken } = req.body;
    if (!Expo.isExpoPushToken(pushToken)) return res.status(400).json({ success: false });
    try {
        await Device.deleteOne({ userId: res.locals.userId, pushToken });
        res.json({ success: true });
    } catch {
        res.status(500).json({ success: false, error: 'Could not unregister notifications.' });
    }
});

export default router;
