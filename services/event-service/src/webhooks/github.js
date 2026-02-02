/**
 * GitHub Webhook Handler
 * Receives and processes GitHub webhooks
 */

import express from 'express';
import { verifyGitHubSignature } from './verifier.js';
import { normalizeGitHubEvent } from '../adapters/github-adapter.js';
import redisClient from '../config/redis.js';
import config from '../config/environment.js';
import logger from '../utils/logger.js';
import { retryWithBackoff } from '../utils/retry.js';
import axios from 'axios';

const router = express.Router();

/**
 * GitHub webhook endpoint
 */
router.post('/github', express.raw({ type: 'application/json' }), async (req, res) => {
    try {
        const signature = req.headers['x-hub-signature-256'];
        const eventType = req.headers['x-github-event'];
        const deliveryId = req.headers['x-github-delivery'];

        logger.info(`Received GitHub webhook: ${eventType}`, { deliveryId });

        // Verify signature
        const isValid = verifyGitHubSignature(
            req.body,
            signature,
            config.githubWebhookSecret
        );

        if (!isValid) {
            logger.warn('Invalid GitHub webhook signature', { deliveryId });
            return res.status(401).json({ error: 'Invalid signature' });
        }

        // Parse payload
        const payload = JSON.parse(req.body.toString());

        // Normalize event
        const normalizedEvent = normalizeGitHubEvent(eventType, payload);

        if (!normalizedEvent) {
            logger.info(`Ignoring GitHub event type: ${eventType}`);
            return res.status(200).json({ message: 'Event ignored' });
        }

        // Add metadata
        normalizedEvent.metadata = {
            deliveryId,
            receivedAt: new Date().toISOString(),
            rawEventType: eventType,
        };

        // Process event asynchronously
        processEvent(normalizedEvent).catch(error => {
            logger.error('Error processing GitHub event:', error);
        });

        // Respond immediately to GitHub
        res.status(200).json({ message: 'Webhook received' });

    } catch (error) {
        logger.error('Error handling GitHub webhook:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Process normalized event
 */
async function processEvent(event) {
    try {
        // 1. Store in Redis for buffering
        await redisClient.pushToList('events:queue', event);
        logger.debug('Event stored in Redis queue');

        // 2. Publish to Redis pub/sub for real-time streaming
        await redisClient.publish('events:stream', event);
        logger.debug('Event published to Redis stream');

        // 3. Forward to Django API with retry
        await retryWithBackoff(
            async () => {
                const response = await axios.post(
                    `${config.djangoApiUrl}/api/events/ingest/`,
                    event,
                    {
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        timeout: 5000,
                    }
                );
                return response.data;
            },
            3, // max retries
            1000, // initial delay
            'Django API forward'
        );

        logger.info(`GitHub event processed successfully: ${event.eventType}`, {
            repository: event.repository?.fullName,
            buildId: event.build?.id,
        });

    } catch (error) {
        logger.error('Failed to process GitHub event:', error);
        // Don't throw - we've already responded to GitHub
    }
}

export default router;
