# DevRadar - Real-Time CI/CD Monitoring Suite

<div align="center">

![DevRadar Logo](https://img.shields.io/badge/DevRadar-CI%2FCD%20Monitoring-blue?style=for-the-badge)

**Production-Quality Real-Time CI/CD Observability Platform**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![Django](https://img.shields.io/badge/Django-4.2+-darkgreen.svg)](https://www.djangoproject.com/)
[![React](https://img.shields.io/badge/React-18+-blue.svg)](https://reactjs.org/)

*Think Datadog + GitHub Actions + Buildkite Wall*

</div>

---

## 🎯 Overview

**DevRadar** is a real-time CI/CD observability platform that:

- 📡 Listens to CI/CD events from **GitHub** & **GitLab**
- 🔴 Streams build & deployment progress **live**
- 🔍 Detects **flaky tests** automatically
- 🛡️ Audits builds for **security vulnerabilities**
- 📊 Displays a real-time **"Build Wall"** dashboard
- 📚 Hosts extensible **documentation** and **plugins**

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     CI/CD Providers                          │
│              GitHub Actions  │  GitLab CI                    │
└──────────────────┬───────────────────────────────────────────┘
                   │ Webhooks
         ┌─────────▼──────────┐
         │  Node.js Service   │ ◄─── Event Ingestion
         │  (event-service)   │      WebSocket Streaming
         └─────────┬──────────┘
                   │
         ┌─────────▼──────────┐
         │      Redis         │ ◄─── Event Buffering
         └─────────┬──────────┘
                   │
         ┌─────────▼──────────┐
         │  Django Service    │ ◄─── Intelligence Engine
         │  (audit-service)   │      Flaky Test Detection
         │                    │      Security Scanning
         └─────────┬──────────┘
                   │
         ┌─────────▼──────────┐
         │    PostgreSQL      │ ◄─── Data Persistence
         └────────────────────┘
                   
         Real-time  │  REST API
                   │
         ┌─────────▼──────────┐
         │   React Dashboard  │ ◄─── Build Wall UI
         │   (dashboard)      │
         └────────────────────┘
                   
         ┌────────────────────┐
         │   Next.js Docs     │ ◄─── Documentation
         │   (docs)           │
         └────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites

- **Docker** & **Docker Compose** (recommended)
- **Node.js** 18+ (if running locally)
- **Python** 3.11+ (if running locally)
- **PostgreSQL** 14+ (if running locally)
- **Redis** 7+ (if running locally)

### Installation

#### Option 1: Docker Compose (Recommended)

```bash
# Clone the repository
git clone <repository-url>
cd Dev-Radar

# Copy environment variables
cp .env.example .env

# Edit .env and add your webhook secrets
# GITHUB_WEBHOOK_SECRET=your_github_secret
# GITLAB_WEBHOOK_SECRET=your_gitlab_secret

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f
```

**Services will be available at:**
- 🖥️ **Dashboard**: http://localhost:3002
- 📚 **Documentation**: http://localhost:3001
- 🔌 **Event Service API**: http://localhost:3000
- 🔧 **Audit Service API**: http://localhost:8000

#### Option 2: Local Development

See individual service READMEs for detailed setup:
- [Event Service Setup](services/event-service/README.md)
- [Audit Service Setup](services/audit-service/README.md)
- [Dashboard Setup](services/dashboard/README.md)
- [Documentation Setup](services/docs/README.md)

---

## 📦 Services

### 1. Event Service (Node.js)
**Purpose**: Webhook ingestion and real-time streaming

- Express REST API
- WebSocket server (Socket.IO)
- Redis pub/sub
- GitHub & GitLab webhook handlers
- Event normalization

**Tech**: Node.js, Express, Socket.IO, Redis

### 2. Audit Service (Django)
**Purpose**: Build intelligence and analysis

- REST API for builds, jobs, tests
- Flaky test detection algorithm
- Security vulnerability scanning
- Build reliability scoring
- Background job processing

**Tech**: Django, PostgreSQL, Celery, Bandit, Safety

### 3. Dashboard (React)
**Purpose**: Real-time monitoring UI

- Live build wall
- WebSocket real-time updates
- Multi-cloud indicators
- Drill-down navigation
- Flaky test & security alerts

**Tech**: React, TypeScript, Tailwind CSS, Socket.IO

### 4. Documentation (Next.js)
**Purpose**: Platform documentation

- Getting started guides
- CI provider setup
- API reference
- Plugin SDK
- SEO optimized

**Tech**: Next.js, MDX, Tailwind CSS

---

## 🔐 Configuration

### Webhook Setup

#### GitHub

1. Go to your repository → **Settings** → **Webhooks** → **Add webhook**
2. **Payload URL**: `https://your-domain.com/webhooks/github`
3. **Content type**: `application/json`
4. **Secret**: Your `GITHUB_WEBHOOK_SECRET` from `.env`
5. **Events**: Select:
   - ✅ Pushes
   - ✅ Workflow runs
   - ✅ Check runs
6. Click **Add webhook**

#### GitLab

1. Go to your project → **Settings** → **Webhooks**
2. **URL**: `https://your-domain.com/webhooks/gitlab`
3. **Secret Token**: Your `GITLAB_WEBHOOK_SECRET` from `.env`
4. **Trigger**: Select:
   - ✅ Push events
   - ✅ Pipeline events
   - ✅ Job events
5. Click **Add webhook**

### Environment Variables

Key variables in `.env`:

```bash
# Event Service
PORT=3000
REDIS_URL=redis://redis:6379
GITHUB_WEBHOOK_SECRET=<your-secret>
GITLAB_WEBHOOK_SECRET=<your-secret>
DJANGO_API_URL=http://audit-service:8000

# Audit Service
SECRET_KEY=<django-secret-key>
DATABASE_URL=postgresql://devradar:devradar@postgres:5432/devradar
CELERY_BROKER_URL=redis://redis:6379
```

---

## 🧪 Testing

### Run All Tests

```bash
# Event Service
cd services/event-service
npm test

# Audit Service
cd services/audit-service
python manage.py test

# Dashboard
cd services/dashboard
npm test
```

### Manual Testing

1. **Trigger a test build** in your GitHub/GitLab repo
2. **Check Event Service logs** for webhook receipt
3. **Open Dashboard** at http://localhost:3002
4. **Verify build appears** in real-time on the wall

---

## 📊 Features

### Real-Time Build Wall
- Live updates via WebSocket
- Color-coded status (queued, running, failed, success)
- Multi-repo aggregation
- Cloud provider badges (AWS, Azure)

### Flaky Test Detection

The system automatically identifies flaky tests using:
- Historical test execution data
- Statistical failure pattern analysis
- Intermittent failure detection
- Confidence scoring

**Algorithm**:
1. Track test runs across builds
2. Calculate failure rate
3. Identify intermittent failures (passes after retries)
4. Score based on frequency and consistency
5. Flag tests with score > threshold

### Security Scanning

Automated vulnerability detection using:
- **Bandit**: Python code security analysis
- **Safety**: Dependency vulnerability checking
- **Flake8**: Code quality & security linting

Results displayed with severity levels (Critical, High, Medium, Low)

### Build Reliability Scoring

Each build gets a reliability score based on:
- Success rate over time
- Duration trends
- Flaky test count
- Security vulnerability count

---

## 🔧 Development

### Project Structure

```
Dev-Radar/
├── services/
│   ├── event-service/     # Node.js webhook & streaming
│   ├── audit-service/     # Django intelligence engine
│   ├── dashboard/         # React UI
│   └── docs/              # Next.js documentation
├── docker-compose.yml     # Local development
├── docker-compose.prod.yml # Production config
├── .env.example
└── README.md
```

### Adding New CI Providers

1. Create adapter in `event-service/src/adapters/`
2. Add webhook handler in `event-service/src/webhooks/`
3. Update normalization logic
4. Add provider documentation

---

## 🚢 Deployment

### Supported Platforms

- ✅ **AWS** (ECS, RDS, ElastiCache)
- ✅ **Azure** (Container Instances, PostgreSQL, Redis)
- ✅ **Render**
- ✅ **Railway**
- ✅ **Self-hosted** (Docker Swarm, Kubernetes)

### Production Checklist

- [ ] Set `DEBUG=False` in Django
- [ ] Use production database (PostgreSQL)
- [ ] Configure Redis persistence
- [ ] Set up SSL/TLS certificates
- [ ] Configure CDN for static assets
- [ ] Set up monitoring (Prometheus, Grafana)
- [ ] Configure log aggregation
- [ ] Set up automated backups
- [ ] Configure auto-scaling
- [ ] Enable rate limiting

### Kubernetes Deployment

See [deployment/kubernetes/README.md](deployment/kubernetes/README.md) for Helm charts and manifests.

---

## 📈 Scalability

### Current Capacity
- **0-1,000 builds/day**: Single instance sufficient
- **1,000-10,000 builds/day**: Horizontal scaling (3+ instances)
- **10,000+ builds/day**: Kubernetes, database sharding, Kafka

### Scaling Components

| Component | Strategy |
|-----------|----------|
| Event Service | Horizontal (stateless) |
| Audit Service | Horizontal (stateless) |
| Dashboard | CDN + horizontal |
| Redis | Cluster mode |
| PostgreSQL | Primary + replicas |
| Celery | Worker pool scaling |

---

## 🛡️ Security

- ✅ HMAC webhook verification
- ✅ Token-based API authentication
- ✅ Role-based access control (Admin/Viewer)
- ✅ Rate limiting
- ✅ SQL injection prevention
- ✅ XSS protection
- ✅ Secrets in environment variables
- ✅ HTTPS enforcement

---

## 🗺️ Roadmap

### Phase 1 (Current) ✅
- Core event ingestion
- Real-time dashboard
- Flaky test detection
- Security scanning
- Multi-provider support

### Phase 2 (Next 3-6 months)
- [ ] Kubernetes deployment
- [ ] OpenTelemetry integration
- [ ] Prometheus metrics
- [ ] More CI providers (CircleCI, Jenkins)
- [ ] Slack/Discord notifications
- [ ] Custom alerting rules

### Phase 3 (6-12 months)
- [ ] ML-powered build time prediction
- [ ] Auto-remediation suggestions
- [ ] Cost analytics
- [ ] Compliance reporting
- [ ] SSO integration

---

## 🤝 Contributing

Contributions are welcome! Please read our [Contributing Guidelines](CONTRIBUTING.md).

### Development Workflow

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- Inspired by Datadog, Buildkite, and GitHub Actions
- Built with industry best practices
- Interview-ready, production-quality code

---

## 📞 Support

- **Documentation**: http://localhost:3001 (when running)
- **Issues**: [GitHub Issues](https://github.com/your-repo/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-repo/discussions)

---

<div align="center">

**Built with ❤️ by Senior Platform Engineers**

</div>
