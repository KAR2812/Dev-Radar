# DevRadar Event Service

**Node.js service for CI/CD webhook ingestion and real-time event streaming**

## 🎯 Purpose

The Event Service is the entry point for all CI/CD events in DevRadar. It:
- Receives webhooks from GitHub and GitLab
- Verifies webhook signatures for security
- Normalizes events from different providers into a unified format
- Buffers events in Redis
- Streams events in real-time via WebSocket
- Forwards events to Django Audit Service

## 🏗️ Architecture

```
GitHub/GitLab Webhooks
          ↓
    [Signature Verification]
          ↓
    [Event Normalization]
          ↓
    [Redis Buffer] → [WebSocket Stream] → Dashboard
          ↓
    [Django API Forward]
```

## ⚙️ Tech Stack

- **Node.js** 18+
- **Express** - REST API framework
- **Socket.IO** - WebSocket server
- **Redis** - Event buffering and pub/sub
- **Winston** - Structured logging
- **Axios** - HTTP client

## 📁 Project Structure

```
src/
├── config/
│   ├── environment.js      # Environment configuration
│   └── redis.js            # Redis client
├── webhooks/
│   ├── github.js           # GitHub webhook handler
│   ├── gitlab.js           # GitLab webhook handler
│   └── verifier.js         # Signature verification
├── adapters/
│   ├── github-adapter.js   # Normalize GitHub events
│   └── gitlab-adapter.js   # Normalize GitLab events
├── stream/
│   └── socket-server.js    # WebSocket server
├── utils/
│   ├── logger.js           # Winston logger
│   └── retry.js            # Retry logic
├── server.js               # Express app
└── index.js                # Entry point
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- Redis server
- GitHub/GitLab webhook secrets

### Installation

```bash
# Navigate to event service
cd services/event-service

# Install dependencies
npm install

# Copy environment file
cp ../../.env.example .env

# Edit .env and set your secrets
nano .env
```

### Configuration

Required environment variables in `.env`:

```bash
PORT=3000
REDIS_URL=redis://localhost:6379
GITHUB_WEBHOOK_SECRET=your_github_secret
GITLAB_WEBHOOK_SECRET=your_gitlab_secret
DJANGO_API_URL=http://localhost:8000
LOG_LEVEL=info
NODE_ENV=development
CORS_ORIGIN=http://localhost:3002
```

### Running

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start

# Run tests
npm test

# Lint code
npm run lint
```

## 📡 API Endpoints

### Health Check
```
GET /health
```
Returns service health status.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2026-02-02T12:00:00.000Z",
  "uptime": 12345,
  "memory": { ... }
}
```

### Metrics
```
GET /metrics
```
Returns service metrics including Redis queue length.

### GitHub Webhook
```
POST /webhooks/github
```
Receives GitHub webhooks.

**Headers:**
- `X-Hub-Signature-256`: HMAC signature
- `X-GitHub-Event`: Event type
- `X-GitHub-Delivery`: Delivery ID

**Supported Events:**
- `push`
- `workflow_run`
- `workflow_job`
- `check_run`

### GitLab Webhook
```
POST /webhooks/gitlab
```
Receives GitLab webhooks.

**Headers:**
- `X-Gitlab-Token`: Secret token
- `X-Gitlab-Event`: Event type

**Supported Events:**
- `Push Hook`
- `Pipeline Hook`
- `Job Hook`
- `Merge Request Hook`

## 🔌 WebSocket Events

### Client → Server

**Connect**
```javascript
const socket = io('http://localhost:3000');
```

**Subscribe to repositories**
```javascript
socket.emit('subscribe', {
  repositories: ['owner/repo1', 'owner/repo2'],
  filters: { status: ['running', 'failed'] }
});
```

**Unsubscribe**
```javascript
socket.emit('unsubscribe', {
  repositories: ['owner/repo1']
});
```

**Ping**
```javascript
socket.emit('ping');
```

### Server → Client

**Connected**
```javascript
socket.on('connected', (data) => {
  console.log('Connected:', data.message);
});
```

**Event received**
```javascript
socket.on('event', (event) => {
  console.log('New event:', event);
});
```

**Repository-specific event**
```javascript
socket.on('event:repo', (event) => {
  console.log('Repo event:', event);
});
```

**Stats**
```javascript
socket.on('stats', (stats) => {
  console.log('Server stats:', stats);
});
```

**Pong**
```javascript
socket.on('pong', (data) => {
  console.log('Pong:', data.timestamp);
});
```

## 📊 Unified Event Schema

All events are normalized to this format:

```typescript
{
  provider: 'github' | 'gitlab',
  eventType: 'push' | 'build' | 'job' | 'check' | 'merge_request',
  timestamp: string,
  repository: {
    id: number,
    name: string,
    fullName: string,
    url: string,
    owner: string
  },
  build?: {
    id: number,
    number: number,
    name: string,
    status: 'queued' | 'running' | 'completed',
    conclusion: 'success' | 'failed' | 'cancelled' | 'skipped',
    url: string,
    startedAt: string,
    ...
  },
  job?: {
    id: number,
    runId: number,
    name: string,
    status: 'queued' | 'running' | 'completed',
    ...
  },
  commit: {
    sha: string,
    message: string,
    author: string,
    url: string
  },
  metadata: {
    receivedAt: string,
    rawEventType: string
  }
}
```

## 🔐 Security

### Webhook Verification

**GitHub**: HMAC-SHA256 signature verification
```javascript
X-Hub-Signature-256: sha256=<signature>
```

**GitLab**: Token-based verification
```javascript
X-Gitlab-Token: <secret-token>
```

All verification uses constant-time comparison to prevent timing attacks.

### Rate Limiting

- 100 requests per minute per IP
- Applies to webhook endpoints

### Security Headers

Using Helmet.js for security headers:
- X-Content-Type-Options
- X-Frame-Options
- Strict-Transport-Security
- etc.

## 🐳 Docker

### Build
```bash
docker build -t devradar-event-service .
```

### Run
```bash
docker run -p 3000:3000 \
  -e REDIS_URL=redis://redis:6379 \
  -e GITHUB_WEBHOOK_SECRET=secret \
  devradar-event-service
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm test -- --coverage
```

## 📝 Logging

Structured logging with Winston:
- Console output (colorized)
- `logs/combined.log` - All logs
- `logs/error.log` - Errors only

Log levels: error, warn, info, debug

## 🔄 Event Flow

1. **Webhook received** → Signature verified
2. **Event normalized** → Provider-specific → Unified schema
3. **Event stored** → Redis queue for buffering
4. **Event published** → Redis pub/sub for streaming
5. **Event forwarded** → Django API (with retry)
6. **Event broadcasted** → WebSocket to dashboard

## ⚡ Performance

- Immediate webhook response (< 50ms)
- Async event processing
- Retry with exponential backoff
- WebSocket connection pooling
- Redis pub/sub for scalability

## 🐛 Troubleshooting

### Redis connection failed
Check `REDIS_URL` and ensure Redis is running:
```bash
redis-cli ping
# Should return: PONG
```

### Webhook signature invalid
Verify secrets match in GitHub/GitLab settings and `.env`:
```bash
echo $GITHUB_WEBHOOK_SECRET
```

### Events not streaming
Check WebSocket connection and CORS settings:
```bash
curl http://localhost:3000/health
```

## 📚 Related Documentation

- [Main README](../../README.md)
- [Audit Service](../audit-service/README.md)
- [Dashboard](../dashboard/README.md)

## 🤝 Contributing

See main [Contributing Guidelines](../../CONTRIBUTING.md)

## 📄 License

MIT License - See [LICENSE](../../LICENSE)
