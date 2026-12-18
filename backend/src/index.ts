import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { requireOwner } from './session';
import { startPriceChecks } from './services/tracking';
import { connectDB } from './config/database';
import { productRoutes, notificationRoutes, alertRoutes, authRoutes } from './routes';

// Load environment variables
dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3001;

// Trust Render's reverse proxy
app.set('trust proxy', 1);

// Middleware
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-User-Id'],
}));
app.use(express.json());

// Request logging
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
});

// Root route
app.get('/', (_req, res) => {
    res.json({
        name: 'PriceTracker API',
        status: 'ok',
        health: '/health',
    });
});

// Health check
app.get('/health', (_req, res) => {
    const dbConnected = mongoose.connection.readyState === 1;
    res.status(dbConnected ? 200 : 503).json({
        status: dbConnected ? 'ok' : 'degraded',
        revision: process.env.RENDER_GIT_COMMIT?.slice(0, 12) || 'local',
        db: dbConnected ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
    });
});

// API Routes
app.use('/api/products', requireOwner, productRoutes);
app.use('/api/notifications', requireOwner, notificationRoutes);
app.use('/api/alerts', requireOwner, alertRoutes);
app.use('/api/auth', authRoutes);

// 404 handler
app.use((_req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint not found',
    });
});

// Error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Server error:', err);
    res.status(500).json({
        success: false,
        error: 'Internal server error',
    });
});

// Start server
const startServer = async () => {
    try {
        await connectDB();

        const server = app.listen(PORT, '0.0.0.0', () => {
            console.log(`
🚀 Price Tracker Backend Server
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📡 Listening on: 0.0.0.0:${PORT}
📊 Health check: /health
🛒 Products API: /api/products
🔔 Alerts API:   /api/alerts
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      `);
        });

        const stopChecks = startPriceChecks();
        const shutdown = async (signal: string) => {
            console.log(`Received ${signal}, shutting down gracefully...`);
            stopChecks();
            server.close(async () => {
                await mongoose.connection.close();
                process.exit(0);
            });
        };

        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};

startServer();
