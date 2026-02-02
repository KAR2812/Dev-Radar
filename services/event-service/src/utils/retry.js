/**
 * Retry Utility
 * Provides exponential backoff retry logic for failed operations
 */

import logger from './logger.js';

/**
 * Retry a function with exponential backoff
 * @param {Function} fn - Function to retry
 * @param {Number} maxRetries - Maximum number of retries
 * @param {Number} initialDelay - Initial delay in ms
 * @param {String} operationName - Name of operation for logging
 */
export async function retryWithBackoff(
    fn,
    maxRetries = 3,
    initialDelay = 1000,
    operationName = 'operation'
) {
    let lastError;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error;

            if (attempt < maxRetries) {
                const delay = initialDelay * Math.pow(2, attempt);
                logger.warn(
                    `${operationName} failed (attempt ${attempt + 1}/${maxRetries + 1}). ` +
                    `Retrying in ${delay}ms...`,
                    { error: error.message }
                );
                await sleep(delay);
            }
        }
    }

    logger.error(
        `${operationName} failed after ${maxRetries + 1} attempts`,
        { error: lastError }
    );
    throw lastError;
}

/**
 * Sleep for specified milliseconds
 */
export function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry with custom strategy
 */
export async function retryWithCustomStrategy(fn, strategy) {
    const {
        maxRetries = 3,
        initialDelay = 1000,
        maxDelay = 30000,
        backoffFactor = 2,
        shouldRetry = () => true,
        onRetry = () => { },
    } = strategy;

    let lastError;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error;

            if (attempt < maxRetries && shouldRetry(error, attempt)) {
                const delay = Math.min(
                    initialDelay * Math.pow(backoffFactor, attempt),
                    maxDelay
                );

                onRetry(error, attempt, delay);
                await sleep(delay);
            } else {
                break;
            }
        }
    }

    throw lastError;
}

export default {
    retryWithBackoff,
    retryWithCustomStrategy,
    sleep,
};
