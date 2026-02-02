# DevRadar - DEPLOYMENT GUIDE

## 🚀 Production Deployment

This guide covers deploying DevRadar to production environments.

## Prerequisites

- Docker & Docker Compose
- Cloud provider account (AWS/Azure/GCP)
- Domain name (optional but recommended)
- SSL certificate (Let's Encrypt recommended)

## Environment Variables

Create production `.env`:

```bash
# Database
DATABASE_URL=postgresql://user:password@host:5432/devradar
DB_HOST=your-postgres-host
DB_PORT=5432
DB_NAME=devradar
DB_USER=devradar_user
DB_PASSWORD=strong_password_here

# Redis
REDIS_URL=redis://your-redis-host:6379/0

# Secrets
GITHUB_WEBHOOK_SECRET=your_github_secret
GITLAB_WEBHOOK_TOKEN=your_gitlab_token
DJANGO_SECRET_KEY=random_50_char_string
API_TOKEN=your_api_token

# URLs
EVENT_SERVICE_URL=https://events.your-domain.com
AUDIT_SERVICE_URL=https://api.your-domain.com
DASHBOARD_URL=https://dashboard.your-domain.com
DOCS_URL=https://docs.your-domain.com

# Ports
EVENT_SERVICE_PORT=3000
AUDIT_SERVICE_PORT=8000
DASHBOARD_PORT=3002
DOCS_PORT=3001

# Security
ALLOWED_HOSTS=api.your-domain.com
CORS_ALLOWED_ORIGINS=https://dashboard.your-domain.com
```

## Docker Compose Production

Update `docker-compose.yml` for production:

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: ${DB_NAME}
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: always

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data
    restart: always

  event-service:
    build: ./services/event-service
    environment:
      - NODE_ENV=production
    env_file: .env
    restart: always
    depends_on:
      - redis

  audit-service:
    build: ./services/audit-service
    command: gunicorn --bind 0.0.0.0:8000 --workers 4 audit_service.wsgi:application
    env_file: .env
    restart: always
    depends_on:
      - postgres
      - redis

  celery-worker:
    build: ./services/audit-service
    command: celery -A audit_service worker -l info
    env_file: .env
    restart: always
    depends_on:
      - postgres
      - redis

  celery-beat:
    build: ./services/audit-service
    command: celery -A audit_service beat -l info
    env_file: .env
    restart: always
    depends_on:
      - redis

  dashboard:
    build: ./services/dashboard
    env_file: .env
    restart: always

  docs:
    build: ./services/docs
    restart: always

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    depends_on:
      - event-service
      - audit-service
      - dashboard
      - docs
    restart: always

volumes:
  postgres_data:
  redis_data:
```

## Nginx Configuration

Create `nginx.conf`:

```nginx
events {
    worker_connections 1024;
}

http {
    upstream event_service {
        server event-service:3000;
    }

    upstream audit_service {
        server audit-service:8000;
    }

    upstream dashboard {
        server dashboard:3002;
    }

    upstream docs {
        server docs:3001;
    }

    # Dashboard
    server {
        listen 80;
        server_name dashboard.your-domain.com;

        location / {
            proxy_pass http://dashboard;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
        }
    }

    # API
    server {
        listen 80;
        server_name api.your-domain.com;

        location / {
            proxy_pass http://audit_service;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
        }
    }

    # Events / WebSocket
    server {
        listen 80;
        server_name events.your-domain.com;

        location / {
            proxy_pass http://event_service;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection "upgrade";
            proxy_set_header Host $host;
        }
    }

    # Docs
    server {
        listen 80;
        server_name docs.your-domain.com;

        location / {
            proxy_pass http://docs;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
        }
    }
}
```

## SSL with Let's Encrypt

```bash
# Install certbot
apt-get install certbot python3-certbot-nginx

# Get certificate
certbot --nginx -d dashboard.your-domain.com -d api.your-domain.com

# Auto-renewal
certbot renew --dry-run
```

## Database Migration

```bash
# Run migrations
docker-compose exec audit-service python manage.py migrate

# Create superuser
docker-compose exec audit-service python manage.py createsuperuser
```

## Monitoring

### Health Checks

```bash
# Event Service
curl https://events.your-domain.com/health

# Audit Service
curl https://api.your-domain.com/api/events/health/
```

### Logs

```bash
# View all logs
docker-compose logs -f

# Specific service
docker-compose logs -f audit-service
docker-compose logs -f celery-worker
```

## Scaling

### Horizontal Scaling

```yaml
# In docker-compose.yml
event-service:
  replicas: 3
  
audit-service:
  replicas: 3

celery-worker:
  replicas: 5
```

### Load Balancer

Use cloud provider load balancer (ALB/NLB on AWS, Load Balancer on Azure)

## Backup

### Database Backup

```bash
# Backup
docker-compose exec postgres pg_dump -U devradar_user devradar > backup.sql

# Restore
docker-compose exec -T postgres psql -U devradar_user devradar < backup.sql
```

### Redis Backup

```bash
# Backup
docker-compose exec redis redis-cli SAVE
docker-compose exec redis cat /data/dump.rdb > redis_backup.rdb
```

## Security Checklist

- [ ] Use strong passwords
- [ ] Enable SSL/TLS
- [ ] Configure firewall rules
- [ ] Restrict database access
- [ ] Use environment variables for secrets
- [ ] Enable CORS properly
- [ ] Set up rate limiting
- [ ] Monitor logs for suspicious activity

## Cost Estimation

### AWS (per month)
- EC2 t3.medium (2 instances): ~$60
- RDS PostgreSQL db.t3.small: ~$25
- ElastiCache Redis: ~$15
- ALB: ~$20
- Total: ~$120/month

### Azure (per month)
- Container Apps: ~$50
- Database for PostgreSQL: ~$30
- Redis Cache: ~$15
- Total: ~$95/month

### Railway/Render (per month)
- Web services (4x$7): ~$28
- PostgreSQL: ~$10
- Redis: ~$10
- Total: ~$48/month

## Troubleshooting

### Service won't start
- Check logs: `docker-compose logs service-name`
- Verify environment variables
- Check database connection

### WebSocket not connecting
- Verify proxy configuration for WebSocket upgrade
- Check CORS settings
- Ensure Event Service is running

### High memory usage
- Reduce Celery worker concurrency
- Optimize database queries
- Scale horizontally
