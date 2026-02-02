/**
 * DevRadar Event Service
 * Entry point - starts HTTP server and WebSocket server
 */

import { createServer } from 'http';
import app from './server.js';
import socketServer from './stream/socket-server.js';
import redisClient from './config/redis.js';
import config from './config/environment.js';
import logger from './utils/logger.js';

// ==========================================
// STARTUP
// ==========================================

async function startServer() {
    try {
        logger.info('Starting DevRadar Event Service...');

        // Connect to Redis
        await redisClient.connect();
        logger.info('✓ Redis connected');

        // Create HTTP server
        const httpServer = createServer(app);

        // Initialize WebSocket server
        socketServer.initialize(httpServer);
        logger.info('✓ WebSocket server initialized');

        // Start stats broadcasting
        socketServer.startStatsInterval();

        // Start HTTP server
        httpServer.listen(config.port, config.host, () => {
            logger.info(`✓ Server listening on ${config.host}:${config.port}`);
            logger.info(`Environment: ${config.nodeEnv}`);
            logger.info('DevRadar Event Service is ready! 🚀');
        });

        // Graceful shutdown
        setupGracefulShutdown(httpServer);

    } catch (error) {
        logger.error('Failed to start server:', error);
        process.exit(1);
    }
}

// ==========================================
// GRACEFUL SHUTDOWN
// ==========================================

function setupGracefulShutdown(httpServer) {
    const shutdown = async (signal) => {
        logger.info(`Received ${signal}, starting graceful shutdown...`);

        // Stop accepting new connections
        httpServer.close(async () => {
            logger.info('HTTP server closed');

            try {
                // Disconnect Redis
                await redisClient.disconnect();
                logger.info('Redis disconnected');

                logger.info('Graceful shutdown complete');
                process.exit(0);
            } catch (error) {
                logger.error('Error during shutdown:', error);
                process.exit(1);
            }
        });

        // Force shutdown after 30 seconds
        setTimeout(() => {
            logger.error('Forced shutdown after timeout');
            process.exit(1);
        }, 30000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
}

// ==========================================
// UNCAUGHT EXCEPTION HANDLERS
// ==========================================

process.on('uncaughtException', (error) => {
    logger.error('Uncaught Exception:', error);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});

// ==========================================
// START
// ==========================================

startServer();
