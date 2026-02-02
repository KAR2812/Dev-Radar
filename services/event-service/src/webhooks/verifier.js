/**
 * Webhook Signature Verifier
 * Verifies HMAC signatures for GitHub and GitLab webhooks
 */

import crypto from 'crypto';
import logger from '../utils/logger.js';

/**
 * Verify GitHub webhook signature
 * GitHub uses HMAC-SHA256 with X-Hub-Signature-256 header
 */
export function verifyGitHubSignature(payload, signature, secret) {
    if (!signature) {
        logger.warn('GitHub webhook signature missing');
        return false;
    }

    if (!secret) {
        logger.error('GitHub webhook secret not configured');
        return false;
    }

    try {
        const hmac = crypto.createHmac('sha256', secret);
        const digest = 'sha256=' + hmac.update(payload).digest('hex');

        // Constant-time comparison to prevent timing attacks
        const signatureBuffer = Buffer.from(signature);
        const digestBuffer = Buffer.from(digest);

        if (signatureBuffer.length !== digestBuffer.length) {
            return false;
        }

        return crypto.timingSafeEqual(signatureBuffer, digestBuffer);
    } catch (error) {
        logger.error('Error verifying GitHub signature:', error);
        return false;
    }
}

/**
 * Verify GitLab webhook signature
 * GitLab uses a secret token in X-Gitlab-Token header
 */
export function verifyGitLabSignature(token, secret) {
    if (!token) {
        logger.warn('GitLab webhook token missing');
        return false;
    }

    if (!secret) {
        logger.error('GitLab webhook secret not configured');
        return false;
    }

    try {
        // Constant-time comparison
        const tokenBuffer = Buffer.from(token);
        const secretBuffer = Buffer.from(secret);

        if (tokenBuffer.length !== secretBuffer.length) {
            return false;
        }

        return crypto.timingSafeEqual(tokenBuffer, secretBuffer);
    } catch (error) {
        logger.error('Error verifying GitLab signature:', error);
        return false;
    }
}

export default {
    verifyGitHubSignature,
    verifyGitLabSignature,
};
