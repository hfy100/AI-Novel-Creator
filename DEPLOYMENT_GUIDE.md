# AI Novel Creator - Production Deployment Guide

## Table of Contents
- [Architecture Overview](#architecture-overview)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Environment Configuration](#environment-configuration)
- [Security Best Practices](#security-best-practices)
- [Monitoring & Logging](#monitoring--logging)
- [CI/CD Pipeline](#cicd-pipeline)
- [Troubleshooting](#troubleshooting)

---

## Architecture Overview

### Services
```
┌─────────────────────────────────────────────────────────────────┐
│                      Client Browser                             │
│                      http://localhost:3000                        │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Frontend (Nginx)                            │
│                      Port: 3000                                  │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                  Backend (FastAPI + Uvicorn)                    │
│                      Port: 8000                                  │
└──────────────────────────────┬──────────────────────────────────┘
                               │
       ┌───────────────────────┼───────────────────────┐
       ▼                       ▼                       ▼
┌───────────────┐    ┌───────────────┐    ┌───────────────┐
│  Prometheus   │    │    Grafana    │    │  SQLite DB    │
│  Port: 9090   │    │  Port: 3001   │    │  (Volume)     │
└───────────────┘    └───────────────┘    └───────────────┘
```

---

## Prerequisites

### System Requirements
- **Docker**: 20.10+
- **Docker Compose**: 2.0+
- **CPU**: 2 cores minimum, 4 cores recommended
- **Memory**: 4GB minimum, 8GB recommended
- **Disk Space**: 20GB minimum

### Required Ports
- `3000`: Frontend (Nginx)
- `8000`: Backend API
- `3001`: Grafana (Monitoring)
- `9090`: Prometheus (Monitoring - internal only recommended)

---

## Quick Start

### Step 1: Clone and Configure
```bash
git clone <repository-url>
cd ai-novel-creator

# Copy and configure environment
cp .env.example .env
# Edit .env with your actual API keys and configuration
```

### Step 2: Start the Application
```bash
# Development mode (with build)
docker compose -f docker-compose.yml up -d --build

# Production mode
docker compose -f docker-compose.yml up -d
```

### Step 3: Verify Deployment
```bash
# Check container status
docker compose ps

# View logs
docker compose logs -f

# Test health endpoints
curl http://localhost:8000/health
curl http://localhost:3000
```

### Step 4: Access Services
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs
- **Grafana**: http://localhost:3001 (admin/changeme-in-production)
- **Prometheus**: http://localhost:9090

---

## Environment Configuration

### Required Variables
```bash
# API Configuration
MINIMAX_API_KEY=your_actual_api_key_here
MINIMAX_API_BASE=https://api.minimaxi.com/v1
MINIMAX_MODEL=MiniMax-M2.7

# Security Configuration
API_AUTH_ENABLED=true
API_KEYS=your-production-api-key-here
DEBUG=false
```

### Production Security Checklist
- [ ] Change default API keys in `API_KEYS`
- [ ] Change Grafana admin password
- [ ] Disable Prometheus external access in production
- [ ] Use HTTPS with valid certificates
- [ ] Configure firewall rules
- [ ] Set up regular backups
- [ ] Use Docker secrets instead of env vars for sensitive data

---

## Security Best Practices

### Docker Security
1. **Don't run as root**: Current Dockerfiles use non-root users
2. **Use multi-stage builds**: Reduces image size and attack surface
3. **Limit container capabilities**: Configure in docker-compose.yml
4. **Read-only file systems** (where applicable):
   ```yaml
   read_only: true
   tmpfs:
     - /tmp:rw,noexec,nosuid
   ```

### Secrets Management
For production, use Docker Secrets instead of environment variables:
```yaml
version: '3.8'
services:
  backend:
    secrets:
      - minimax_api_key
secrets:
  minimax_api_key:
    file: ./secrets/minimax_api_key.txt
```

### Network Security
```yaml
networks:
  novel-network:
    driver: bridge
    internal: true  # Set to true in production for internal network
```

---

## Monitoring & Logging

### Prometheus Metrics
Prometheus is configured to scrape backend metrics. Access the dashboard at:
http://localhost:9090

Key metrics to monitor:
- Request rate
- Error rate
- Response time
- Memory usage
- Disk space

### Grafana Dashboards
1. Access Grafana at http://localhost:3001
2. Log in with admin credentials from .env
3. Add Prometheus data source (URL: `http://prometheus:9090`)
4. Import or create dashboards

### Log Management
Logs are configured with JSON file driver:
```yaml
logging:
  driver: "json-file"
  options:
    max-size: "10m"
    max-file: "3"
```

View logs:
```bash
# All services
docker compose logs -f

# Specific service
docker compose logs -f backend
docker compose logs -f frontend
```

---

## CI/CD Pipeline

### GitHub Actions Workflow
The pipeline is configured in `.github/workflows/ci.yml`:

1. **Test Backend**: Runs pytest, flake8, mypy
2. **Test Frontend**: Builds frontend, runs linting
3. **Build & Push**: Builds Docker images
4. **Health Check**: Verifies containers are healthy

### Triggering the Pipeline
- Push to `main` or `develop` branches
- Create Pull Request to `main` or `develop`

---

## Health Checks

### Backend Health Check
```python
# Tests database connectivity and basic functionality
HEALTHCHECK --interval=30s --timeout=30s --start-period=40s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health').read()"
```

### Frontend Health Check
```bash
# Tests basic Nginx response
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
    CMD curl -f http://localhost/
```

### Docker Compose Health Check Configuration
```yaml
healthcheck:
  test: ["CMD", "/app/healthcheck.sh"]
  interval: 30s
  timeout: 30s
  retries: 3
  start_period: 40s
```

---

## Backup Strategy

### Database Backup
```bash
# Create backup
docker exec novel-creator-backend tar -czf /tmp/backup-$(date +%Y%m%d).tar.gz /app/data
docker cp novel-creator-backend:/tmp/backup-$(date +%Y%m%d).tar.gz ./backups/

# Restore backup
docker cp ./backups/backup-20240101.tar.gz novel-creator-backend:/tmp/
docker exec novel-creator-backend tar -xzf /tmp/backup-20240101.tar.gz -C /app/data
```

### Docker Volume Backup
```bash
docker run --rm -v novel-creator_backend_data:/data -v $(pwd)/backup:/backup alpine tar czf /backup/volume-backup.tar.gz -C /data .
```

---

## Scaling Considerations

### Horizontal Scaling
```yaml
deploy:
  replicas: 3
  resources:
    limits:
      cpus: '0.5'
      memory: 512M
  restart_policy:
    condition: on-failure
```

### Database Migration
For production, consider migrating from SQLite to PostgreSQL:
```yaml
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: novel_user
      POSTGRES_PASSWORD: secure_password
      POSTGRES_DB: novel_creator
    volumes:
      - postgres_data:/var/lib/postgresql/data
```

---

## Troubleshooting

### Common Issues

#### Container fails to start
```bash
# Check logs
docker compose logs backend
docker compose logs frontend

# Check resource usage
docker stats

# Restart services
docker compose down
docker compose up -d
```

#### High memory usage
1. Check logs for memory leaks
2. Review `deploy.resources.limits` configuration
3. Consider adding swap space
4. Implement LRU caching improvements

#### API rate limiting
Current configuration: 60 requests/minute. Adjust in `docker-compose.yml`:
```yaml
environment:
  RATE_LIMIT_REQUESTS: 100
  RATE_LIMIT_WINDOW: 60
```

---

## Maintenance Tasks

### Regular Maintenance Checklist
- [ ] Update Docker images weekly
- [ ] Rotate API keys monthly
- [ ] Review logs weekly
- [ ] Test backup restore monthly
- [ ] Monitor resource usage daily
- [ ] Apply security patches as needed

### Updating the Application
```bash
# Pull latest changes
git pull origin main

# Rebuild and restart
docker compose down
docker compose build --no-cache
docker compose up -d

# Verify health
docker compose ps
```

---

## Support & Documentation

- **API Documentation**: http://localhost:8000/docs
- **User Guide**: [USER_GUIDE.md](./USER_GUIDE.md)
- **Developer Guide**: [README.md](./README.md)
- **Issue Tracker**: GitHub Issues
- **Code Repository**: GitHub

---

## License
MIT License - See [LICENSE](./LICENSE) for details.
