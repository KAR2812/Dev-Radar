/**
 * WebSocket Server for Real-Time Event Streaming
 * Streams CI/CD events to connected dashboard clients
 */

import { Server } from 'socket.io';
import redisClient from '../config/redis.js';
import config from '../config/environment.js';
import logger from '../utils/logger.js';

class SocketServer {
    constructor() {
        this.io = null;
        this.connectedClients = new Set();
    }

    /**
     * Initialize Socket.IO server
     */
    initialize(httpServer) {
        this.io = new Server(httpServer, {
            cors: {
                origin: config.corsOrigin,
                methods: ['GET', 'POST'],
                credentials: true,
            },
            transports: ['websocket', 'polling'],
        });

        this.setupEventHandlers();
        this.subscribeToRedis();

        logger.info('WebSocket server initialized');
    }

    /**
     * Setup Socket.IO event handlers
     */
    setupEventHandlers() {
        this.io.on('connection', (socket) => {
            this.connectedClients.add(socket.id);
            logger.info(`Client connected: ${socket.id} (Total: ${this.connectedClients.size})`);

            // Send welcome message
            socket.emit('connected', {
                message: 'Connected to DevRadar Event Stream',
                timestamp: new Date().toISOString(),
            });

            // Handle client subscriptions
            socket.on('subscribe', (data) => {
                const { repositories, filters } = data || {};

                logger.info(`Client ${socket.id} subscribed`, { repositories, filters });

                // Store subscription preferences
                socket.data.repositories = repositories;
                socket.data.filters = filters;

                // Join rooms based on repositories
                if (repositories && Array.isArray(repositories)) {
                    repositories.forEach(repo => {
                        socket.join(`repo:${repo}`);
                    });
                }
            });

            // Handle unsubscribe
            socket.on('unsubscribe', (data) => {
                const { repositories } = data || {};

                if (repositories && Array.isArray(repositories)) {
                    repositories.forEach(repo => {
                        socket.leave(`repo:${repo}`);
                    });
                }
            });

            // Handle disconnect
            socket.on('disconnect', (reason) => {
                this.connectedClients.delete(socket.id);
                logger.info(`Client disconnected: ${socket.id} (Reason: ${reason}, Total: ${this.connectedClients.size})`);
            });

            // Handle errors
            socket.on('error', (error) => {
                logger.error(`Socket error for client ${socket.id}:`, error);
            });

            // Ping/pong for connection health
            socket.on('ping', () => {
                socket.emit('pong', { timestamp: new Date().toISOString() });
            });
        });
    }

    /**
     * Subscribe to Redis events and broadcast to clients
     */
    async subscribeToRedis() {
        try {
            await redisClient.subscribe('events:stream', (event) => {
                this.broadcastEvent(event);
            });

            logger.info('Subscribed to Redis event stream');
        } catch (error) {
            logger.error('Failed to subscribe to Redis:', error);
        }
    }

    /**
     * Broadcast event to connected clients
     */
    broadcastEvent(event) {
        if (!this.io) {
            logger.warn('Cannot broadcast - Socket.IO not initialized');
            return;
        }

        try {
            // Broadcast to all connected clients
            this.io.emit('event', event);

            // Also broadcast to specific repository room
            if (event.repository?.fullName) {
                this.io.to(`repo:${event.repository.fullName}`).emit('event:repo', event);
            }

            logger.debug(`Event broadcasted: ${event.eventType}`, {
                clients: this.connectedClients.size,
                repository: event.repository?.fullName,
            });

        } catch (error) {
            logger.error('Error broadcasting event:', error);
        }
    }

    /**
     * Get server statistics
     */
    getStats() {
        return {
            connectedClients: this.connectedClients.size,
            rooms: this.io ? Array.from(this.io.sockets.adapter.rooms.keys()) : [],
        };
    }

    /**
     * Broadcast server stats periodically
     */
    startStatsInterval() {
        setInterval(() => {
            if (this.io && this.connectedClients.size > 0) {
                const stats = this.getStats();
                this.io.emit('stats', stats);
            }
        }, 30000); // Every 30 seconds
    }
}

// Export singleton instance
const socketServer = new SocketServer();
export default socketServer;
