import { Router, Request, Response } from 'express';
import { registerDevice } from '../services';

const router = Router();

/**
 * POST /api/notifications/register
 * Register a device for push notifications
 */
router.post('/register', async (req: Request, res: Response) => {
    try {
        const { pushToken, platform } = req.body;
        const userId = req.headers['x-user-id'] as string || 'default-user';

        if (!pushToken) {
            return res.status(400).json({
                success: false,
                error: 'Push token is required',
            });
        }

        if (!platform || !['ios', 'android'].includes(platform)) {
            return res.status(400).json({
                success: false,
                error: 'Platform must be "ios" or "android"',
            });
        }

        await registerDevice(userId, pushToken, platform);

        res.json({
            success: true,
            message: 'Device registered for notifications',
        });
    } catch (error: any) {
        console.error('Error registering device:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to register device',
        });
    }
});

export default router;
