/**
 * Environment Configuration
 * Loads and validates environment variables
 */

import dotenv from 'dotenv';

dotenv.config();

const requiredEnvVars = [
  'REDIS_URL',
  'GITHUB_WEBHOOK_SECRET',
  'GITLAB_WEBHOOK_SECRET',
];

// Validate required environment variables
requiredEnvVars.forEach((varName) => {
  if (!process.env[varName]) {
    console.warn(`Warning: ${varName} is not set in environment variables`);
  }
});

export const config = {
  // Server
  port: process.env.PORT || 3000,
  host: process.env.HOST || '0.0.0.0',
  nodeEnv: process.env.NODE_ENV || 'development',

  // Redis
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',

  // Webhook Secrets
  githubWebhookSecret: process.env.GITHUB_WEBHOOK_SECRET || '',
  gitlabWebhookSecret: process.env.GITLAB_WEBHOOK_SECRET || '',

  // Django API
  djangoApiUrl: process.env.DJANGO_API_URL || 'http://localhost:8000',

  // CORS
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3002',

  // Logging
  logLevel: process.env.LOG_LEVEL || 'info',

  // Rate Limiting
  rateLimitWindowMs: 60 * 1000, // 1 minute
  rateLimitMax: 100, // 100 requests per minute
};

export default config;
