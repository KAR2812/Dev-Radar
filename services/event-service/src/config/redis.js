/**
 * Redis Client Configuration
 * Manages Redis connection for event buffering and pub/sub
 */

import { createClient } from 'redis';
import config from './environment.js';
import logger from '../utils/logger.js';

class RedisClient {
    constructor() {
        this.client = null;
        this.subscriber = null;
        this.publisher = null;
    }

    async connect() {
        try {
            // Main client for general operations
            this.client = createClient({
                url: config.redisUrl,
            });

            // Publisher for pub/sub
            this.publisher = this.client.duplicate();

            // Subscriber for pub/sub
            this.subscriber = this.client.duplicate();

            this.client.on('error', (err) => logger.error('Redis Client Error', err));
            this.client.on('connect', () => logger.info('Redis Client Connected'));

            this.publisher.on('error', (err) => logger.error('Redis Publisher Error', err));
            this.subscriber.on('error', (err) => logger.error('Redis Subscriber Error', err));

            await this.client.connect();
            await this.publisher.connect();
            await this.subscriber.connect();

            logger.info('All Redis clients connected successfully');
        } catch (error) {
            logger.error('Failed to connect to Redis:', error);
            throw error;
        }
    }

    /**
     * Publish event to a channel
     */
    async publish(channel, message) {
        try {
            const data = typeof message === 'string' ? message : JSON.stringify(message);
            await this.publisher.publish(channel, data);
            logger.debug(`Published to channel ${channel}`);
        } catch (error) {
            logger.error(`Failed to publish to ${channel}:`, error);
            throw error;
        }
    }

    /**
     * Subscribe to a channel
     */
    async subscribe(channel, callback) {
        try {
            await this.subscriber.subscribe(channel, (message) => {
                try {
                    const data = JSON.parse(message);
                    callback(data);
                } catch (error) {
                    logger.error('Failed to parse message:', error);
                    callback(message);
                }
            });
            logger.info(`Subscribed to channel: ${channel}`);
        } catch (error) {
            logger.error(`Failed to subscribe to ${channel}:`, error);
            throw error;
        }
    }

    /**
     * Get value from Redis
     */
    async get(key) {
        try {
            return await this.client.get(key);
        } catch (error) {
            logger.error(`Failed to get key ${key}:`, error);
            throw error;
        }
    }

    /**
     * Set value in Redis
     */
    async set(key, value, expirySeconds = null) {
        try {
            const data = typeof value === 'string' ? value : JSON.stringify(value);
            if (expirySeconds) {
                await this.client.setEx(key, expirySeconds, data);
            } else {
                await this.client.set(key, data);
            }
        } catch (error) {
            logger.error(`Failed to set key ${key}:`, error);
            throw error;
        }
    }

    /**
     * Push to list (for queue operations)
     */
    async pushToList(key, value) {
        try {
            const data = typeof value === 'string' ? value : JSON.stringify(value);
            await this.client.rPush(key, data);
        } catch (error) {
            logger.error(`Failed to push to list ${key}:`, error);
            throw error;
        }
    }

    /**
     * Get list length
     */
    async getListLength(key) {
        try {
            return await this.client.lLen(key);
        } catch (error) {
            logger.error(`Failed to get list length for ${key}:`, error);
            throw error;
        }
    }

    /**
     * Disconnect all clients
     */
    async disconnect() {
        try {
            await this.client.quit();
            await this.publisher.quit();
            await this.subscriber.quit();
            logger.info('All Redis clients disconnected');
        } catch (error) {
            logger.error('Error disconnecting Redis clients:', error);
        }
    }
}

// Export singleton instance
const redisClient = new RedisClient();
export default redisClient;
