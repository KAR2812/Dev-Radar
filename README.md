# DevRadar - CI/CD Monitoring Platform

A real-time monitoring system for continuous integration and deployment pipelines. Aggregates build data from GitHub Actions and GitLab CI, detects flaky tests, and provides live status updates through a centralized dashboard.

## What It Does

DevRadar listens to webhook events from your CI/CD providers and processes them in real-time. When a build runs, test fails, or deployment completes, you see it immediately on the build wall dashboard. The system also analyzes historical data to identify unreliable tests and scan builds for security issues.

This is useful for teams that want a single view across multiple repositories and CI providers, especially when builds are distributed across different platforms.

## System Architecture

The platform consists of four independent services:

**Event Service (Node.js)** - Receives webhooks from GitHub and GitLab, normalizes the data format, and streams events to connected clients via WebSocket. Uses Redis for pub/sub messaging.

**Audit Service (Django)** - Stores build history in PostgreSQL and runs analysis jobs. Implements the flaky test detection algorithm and security scanning using Bandit and Safety. Provides REST API for historical queries.

**Dashboard (React)** - Real-time build wall interface. Connects to the event service via WebSocket for live updates and queries the audit service for historical data and analytics.

**Documentation Site (Next.js)** - Setup guides, API reference, and integration instructions. Can be deployed separately or alongside the monitoring services.

Supporting infrastructure includes PostgreSQL for persistence, Redis for event streaming and job queuing, and Celery for background task processing.

## Getting Started

The quickest way to run everything locally is with Docker Compose:

```bash
git clone <repository-url>
cd Dev-Radar

# Set up environment configuration
cp .env.example .env

# Add your webhook secrets to .env
# GITHUB_WEBHOOK_SECRET=your_secret_here
# GITLAB_WEBHOOK_SECRET=your_secret_here

# Start all services
docker-compose up -d

# Check that everything is running
docker-compose ps
```

Once started, you can access:
- Dashboard at http://localhost:3002
- Documentation at http://localhost:3001
- Event service API at http://localhost:3000
- Audit service API at http://localhost:8000

For manual setup without Docker, see the README files in each service directory.

## Configuring Webhooks

### GitHub Setup

1. Navigate to your repository settings
2. Go to Webhooks and click "Add webhook"
3. Set the payload URL to `https://your-domain.com/webhooks/github`
4. Choose `application/json` as the content type
5. Enter your webhook secret (matches `GITHUB_WEBHOOK_SECRET` in `.env`)
6. Select individual events: Pushes, Workflow runs, Check runs
7. Save the webhook

### GitLab Setup

1. Open your project settings
2. Navigate to Webhooks
3. Enter URL: `https://your-domain.com/webhooks/gitlab`
4. Add your secret token (matches `GITLAB_WEBHOOK_SECRET` in `.env`)
5. Enable triggers: Push events, Pipeline events, Job events
6. Add webhook

The event service will start receiving and processing events immediately after webhook configuration.

## Service Breakdown

### Event Service

Handles all incoming CI/CD events and distributes them to interested parties. Built with Express and Socket.IO.

Key responsibilities:
- Verify webhook signatures to ensure requests are legitimate
- Normalize event data from different providers into a common format
- Publish events to Redis for other services to consume
- Stream events to dashboard clients over WebSocket
- Forward processed events to the audit service for storage

### Audit Service

Provides the intelligence layer on top of raw event data. Built with Django and PostgreSQL.

Key responsibilities:
- Store complete build history with jobs and test results
- Run flaky test detection on test execution patterns
- Scan code and dependencies for security vulnerabilities
- Calculate build reliability scores based on historical performance
- Expose REST API for dashboard queries

The flaky test detection works by tracking individual test execution across builds. Tests that fail intermittently or pass after retry attempts get flagged with a confidence score. Higher scores indicate more consistent flaky behavior.

Security scanning uses static analysis tools to check Python code (Bandit) and dependencies (Safety) for known vulnerabilities. Results are categorized by severity and surfaced in the dashboard.

### Dashboard

Real-time build monitoring interface built with React and TypeScript.

Features:
- Live build wall showing all active and recent builds
- Color-coded status indicators (queued, running, success, failed)
- Multi-repository aggregation in a single view
- Click-through to detailed build information
- Flaky test and security alert badges
- Cloud provider indicators for builds running on AWS/Azure

The dashboard maintains a persistent WebSocket connection to the event service for instant updates without polling.

### Documentation

Static site built with Next.js that covers setup, integration, and API usage.

Includes:
- Quick start guides for different deployment scenarios
- Detailed webhook configuration steps
- REST API documentation
- Plugin development SDK
- Troubleshooting guides

## Environment Configuration

The `.env` file controls behavior across all services. Key variables:

```bash
# Event Service
PORT=3000
REDIS_URL=redis://redis:6379
GITHUB_WEBHOOK_SECRET=generate_random_secret
GITLAB_WEBHOOK_SECRET=generate_random_secret
DJANGO_API_URL=http://audit-service:8000

# Audit Service
SECRET_KEY=django_secret_key
DATABASE_URL=postgresql://user:pass@postgres:5432/devradar
CELERY_BROKER_URL=redis://redis:6379
DEBUG=False

# Dashboard
VITE_EVENT_SERVICE_URL=http://localhost:3000
VITE_AUDIT_SERVICE_URL=http://localhost:8000
```

Generate webhook secrets using `openssl rand -hex 32` or similar. Never commit real secrets to version control.

## Running Tests

Each service has its own test suite:

```bash
# Event service tests
cd services/event-service
npm test

# Audit service tests
cd services/audit-service
python manage.py test

# Dashboard tests
cd services/dashboard
npm test
```

For integration testing, trigger a real build in a connected repository and verify it appears in the dashboard within a few seconds.

## Deployment Considerations

For production use, you'll want to:

- Use managed PostgreSQL (AWS RDS, Azure Database, etc.) instead of the Docker container
- Use managed Redis (AWS ElastiCache, Redis Cloud) for better reliability
- Set up SSL termination at a load balancer or reverse proxy
- Configure auto-scaling for the event and audit services
- Enable Redis persistence to avoid data loss on restart
- Set up log aggregation (CloudWatch, Stackdriver, ELK)
- Configure monitoring and alerting (Prometheus, Grafana)
- Use a CDN for the dashboard static assets
- Enable rate limiting on webhook endpoints
- Set up automated database backups

The services are stateless and can scale horizontally. For high volume (10k+ builds/day), consider using Kafka instead of Redis for event streaming and implementing database sharding.

## Project Structure

```
Dev-Radar/
├── services/
│   ├── event-service/          # Node.js webhook handler
│   │   ├── src/adapters/       # CI provider adapters
│   │   ├── src/webhooks/       # Webhook handlers
│   │   └── src/websocket/      # Socket.IO server
│   │
│   ├── audit-service/          # Django analytics engine
│   │   ├── apps/builds/        # Build data models
│   │   ├── apps/analysis/      # Flaky test detection
│   │   └── apps/security/      # Vulnerability scanning
│   │
│   ├── dashboard/              # React UI
│   │   ├── src/components/     # UI components
│   │   └── src/hooks/          # WebSocket hooks
│   │
│   └── docs/                   # Next.js documentation
│       └── src/app/            # MDX documentation pages
│
├── docker-compose.yml
└── .env.example
```

## Extending to New CI Providers

To add support for additional CI platforms (CircleCI, Jenkins, etc.):

1. Create a new adapter in `event-service/src/adapters/` that implements the provider interface
2. Add webhook verification logic for the provider's signature scheme
3. Map the provider's event format to the normalized event schema
4. Add routing in `event-service/src/webhooks/` for the new webhook endpoint
5. Update documentation with setup instructions

The normalized event format ensures the rest of the system doesn't need changes when adding providers.

## Performance Characteristics

Current system can handle:
- Up to 1,000 builds per day on a single instance
- 1,000-10,000 builds per day with 3-5 horizontally scaled instances
- 10,000+ builds per day requires Kubernetes and database optimization

WebSocket connections are lightweight - the event service can handle thousands of concurrent dashboard connections on modest hardware.

Database queries are optimized with indexes on frequently queried fields (build status, repository ID, timestamps). For very large installations, consider read replicas for the audit service.

## Security Features

- HMAC signature verification on all webhooks prevents spoofed events
- API authentication using tokens for service-to-service communication
- Role-based access control for dashboard users (admin vs viewer)
- Rate limiting on webhook endpoints prevents abuse
- SQL injection protection via Django ORM
- XSS protection in React components
- Secrets stored in environment variables, never in code
- HTTPS-only mode in production

## Known Limitations

- GitHub and GitLab only (no CircleCI, Jenkins, etc. yet)
- Python-only security scanning (Bandit, Safety don't support other languages)
- Single database instance (no built-in sharding)
- WebSocket only (no SSE or long-polling fallback)
- Limited build artifact storage

These are on the roadmap for future releases.

## Technology Stack

- **Event Service**: Node.js 18, Express, Socket.IO, Redis
- **Audit Service**: Python 3.11, Django 4.2, PostgreSQL 14, Celery
- **Dashboard**: React 18, TypeScript, Tailwind CSS, Vite
- **Documentation**: Next.js 14, MDX
- **Infrastructure**: Docker, Docker Compose, Nginx

## Troubleshooting

**Webhooks not arriving**: Check that your webhook URL is publicly accessible and that the secret matches between the CI provider and your `.env` file. Look at the event service logs for signature verification failures.

**Dashboard shows no builds**: Verify the WebSocket connection is established (check browser console). Make sure the event service URL is correct in the dashboard environment config.

**Database connection errors**: Ensure PostgreSQL is running and the `DATABASE_URL` is correct. Run migrations with `docker-compose exec audit-service python manage.py migrate`.

**Redis connection failures**: Test Redis with `docker-compose exec redis redis-cli ping`. Should return "PONG". Check that `REDIS_URL` matches in all service configs.

## License

MIT License - see LICENSE file for details.

## Additional Resources

- [Event Service Documentation](services/event-service/README.md)
- [Audit Service Documentation](services/audit-service/README.md)
- [Dashboard Documentation](services/dashboard/README.md)
- [API Reference](services/docs/README.md)
