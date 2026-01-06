import { Router, Request, Response } from 'express';
import { Alert } from '../models';

const router = Router();

/**
 * GET /api/alerts
 * Get all alerts for a user
 */
router.get('/', async (req: Request, res: Response) => {
    try {
        const userId = req.headers['x-user-id'] as string || 'default-user';

        const alerts = await Alert.find({ userId })
            .populate('productId', 'name imageUrl store currentPrice')
            .sort({ createdAt: -1 })
            .limit(50)
            .lean();

        // Transform to match frontend Alert type
        const transformedAlerts = alerts.map(alert => ({
            id: alert._id,
            productId: alert.productId?._id || alert.productId,
            type: alert.type,
            title: alert.title,
            message: alert.message,
            previousPrice: alert.previousPrice,
            newPrice: alert.newPrice,
            timestamp: alert.createdAt.toISOString(),
            isRead: alert.isRead,
            product: alert.productId,
        }));

        res.json({
            success: true,
            data: transformedAlerts,
            count: transformedAlerts.length,
        });
    } catch (error) {
        console.error('Error fetching alerts:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch alerts',
        });
    }
});

/**
 * PUT /api/alerts/:id/read
 * Mark an alert as read
 */
router.put('/:id/read', async (req: Request, res: Response) => {
    try {
        const userId = req.headers['x-user-id'] as string || 'default-user';

        const alert = await Alert.findOneAndUpdate(
            { _id: req.params.id, userId },
            { isRead: true },
            { new: true }
        );

        if (!alert) {
            return res.status(404).json({
                success: false,
                error: 'Alert not found',
            });
        }

        res.json({
            success: true,
            data: alert,
        });
    } catch (error) {
        console.error('Error marking alert as read:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to mark alert as read',
        });
    }
});

/**
 * PUT /api/alerts/read-all
 * Mark all alerts as read
 */
router.put('/read-all', async (req: Request, res: Response) => {
    try {
        const userId = req.headers['x-user-id'] as string || 'default-user';

        await Alert.updateMany(
            { userId, isRead: false },
            { isRead: true }
        );

        res.json({
            success: true,
            message: 'All alerts marked as read',
        });
    } catch (error) {
        console.error('Error marking all alerts as read:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to mark alerts as read',
        });
    }
});

/**
 * DELETE /api/alerts/:id
 * Delete an alert
 */
router.delete('/:id', async (req: Request, res: Response) => {
    try {
        const userId = req.headers['x-user-id'] as string || 'default-user';

        const alert = await Alert.findOneAndDelete({
            _id: req.params.id,
            userId,
        });

        if (!alert) {
            return res.status(404).json({
                success: false,
                error: 'Alert not found',
            });
        }

        res.json({
            success: true,
            message: 'Alert deleted',
        });
    } catch (error) {
        console.error('Error deleting alert:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete alert',
        });
    }
});

export default router;
