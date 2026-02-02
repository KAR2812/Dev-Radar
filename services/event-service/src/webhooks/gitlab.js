/**
 * GitLab Webhook Handler
 * Receives and processes GitLab webhooks
 */

import express from 'express';
import { verifyGitLabSignature } from './verifier.js';
import { normalizeGitLabEvent } from '../adapters/gitlab-adapter.js';
import redisClient from '../config/redis.js';
import config from '../config/environment.js';
import logger from '../utils/logger.js';
import { retryWithBackoff } from '../utils/retry.js';
import axios from 'axios';

const router = express.Router();

/**
 * GitLab webhook endpoint
 */
router.post('/gitlab', express.json(), async (req, res) => {
    try {
        const token = req.headers['x-gitlab-token'];
        const eventType = req.headers['x-gitlab-event'];

        logger.info(`Received GitLab webhook: ${eventType}`);

        // Verify token
        const isValid = verifyGitLabSignature(
            token,
            config.gitlabWebhookSecret
        );

        if (!isValid) {
            logger.warn('Invalid GitLab webhook token');
            return res.status(401).json({ error: 'Invalid token' });
        }

        // Normalize event
        const normalizedEvent = normalizeGitLabEvent(eventType, req.body);

        if (!normalizedEvent) {
            logger.info(`Ignoring GitLab event type: ${eventType}`);
            return res.status(200).json({ message: 'Event ignored' });
        }

        // Add metadata
        normalizedEvent.metadata = {
            receivedAt: new Date().toISOString(),
            rawEventType: eventType,
        };

        // Process event asynchronously
        processEvent(normalizedEvent).catch(error => {
            logger.error('Error processing GitLab event:', error);
        });

        // Respond immediately to GitLab
        res.status(200).json({ message: 'Webhook received' });

    } catch (error) {
        logger.error('Error handling GitLab webhook:', error);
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

        logger.info(`GitLab event processed successfully: ${event.eventType}`, {
            repository: event.repository?.fullName,
            buildId: event.build?.id,
        });

    } catch (error) {
        logger.error('Failed to process GitLab event:', error);
        // Don't throw - we've already responded to GitLab
    }
}

export default router;
