/**
 * Express Server Configuration
 * Sets up middleware and routes
 */

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import config from './config/environment.js';
import logger from './utils/logger.js';
import githubWebhook from './webhooks/github.js';
import gitlabWebhook from './webhooks/gitlab.js';

const app = express();

// ==========================================
// MIDDLEWARE
// ==========================================

// Security headers
app.use(helmet());

// CORS
app.use(cors({
    origin: config.corsOrigin,
    credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: config.rateLimitWindowMs,
    max: config.rateLimitMax,
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
});

app.use('/webhooks', limiter);

// ==========================================
// ROUTES
// ==========================================

// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: process.memoryUsage(),
    });
});

// Metrics endpoint
app.get('/metrics', async (req, res) => {
    try {
        const redisClient = (await import('./config/redis.js')).default;

        const queueLength = await redisClient.getListLength('events:queue');

        res.json({
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            memory: process.memoryUsage(),
            redis: {
                queueLength,
            },
        });
    } catch (error) {
        logger.error('Error getting metrics:', error);
        res.status(500).json({ error: 'Failed to get metrics' });
    }
});

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        service: 'DevRadar Event Service',
        version: '1.0.0',
        description: 'CI/CD Webhook Ingestion & Real-time Streaming',
        endpoints: {
            health: '/health',
            metrics: '/metrics',
            webhooks: {
                github: '/webhooks/github',
                gitlab: '/webhooks/gitlab',
            },
        },
    });
});

// Webhook routes
app.use('/webhooks', githubWebhook);
app.use('/webhooks', gitlabWebhook);

// ==========================================
// ERROR HANDLING
// ==========================================

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Not Found',
        path: req.path,
    });
});

// Global error handler
app.use((err, req, res, next) => {
    logger.error('Unhandled error:', err);

    res.status(err.status || 500).json({
        error: err.message || 'Internal Server Error',
        ...(config.nodeEnv === 'development' && { stack: err.stack }),
    });
});

export default app;
