#!/usr/bin/env bash
# ARMS Deployment Script
# Usage: ./scripts/deploy.sh [vercel|docker|railway]

set -euo pipefail

COLOR_GREEN='\033[0;32m'
COLOR_YELLOW='\033[1;33m'
COLOR_RED='\033[0;31m'
COLOR_BLUE='\033[0;34m'
COLOR_NC='\033[0m'

log() { echo -e "${COLOR_GREEN}[DEPLOY]${COLOR_NC} $*"; }
warn() { echo -e "${COLOR_YELLOW}[WARN]${COLOR_NC} $*"; }
error() { echo -e "${COLOR_RED}[ERROR]${COLOR_NC} $*"; }
info() { echo -e "${COLOR_BLUE}[INFO]${COLOR_NC} $*"; }

check_cmd() {
  if ! command -v "$1" &> /dev/null; then
    error "$1 is not installed. Please install it first."
    exit 1
  fi
}

deploy_vercel() {
  log "Deploying to Vercel..."
  check_cmd vercel
  
  # Check if linked
  if [ ! -f .vercel/project.json ]; then
    log "Linking project to Vercel..."
    vercel link
  fi
  
  log "Deploying to production..."
  vercel --prod
  
  log "Deployment complete! Run 'vercel ls' to see deployments."
}

deploy_docker() {
  log "Deploying with Docker Compose..."
  check_cmd docker
  check_cmd docker-compose
  
  if [ ! -f .env.production ]; then
    error ".env.production not found. Copy .env.production.example and fill in values."
    exit 1
  fi
  
  log "Building and starting containers..."
  docker-compose -f docker-compose.prod.yml --env-file .env.production up -d --build
  
  log "Running database migrations..."
  docker-compose -f docker-compose.prod.yml --env-file .env.production run --rm migrate
  
  log "Deployment complete! App running at http://localhost:3000"
  info "Check logs: docker-compose -f docker-compose.prod.yml logs -f"
}

deploy_railway() {
  log "Deploying to Railway..."
  check_cmd railway
  
  if [ ! -f .railway/config.json ]; then
    log "Initializing Railway project..."
    railway init
  fi
  
  log "Deploying..."
  railway up
  
  log "Deployment complete! Run 'railway open' to view."
}

setup_neon() {
  log "Setting up Neon database..."
  check_cmd psql
  
  if [ -z "${DATABASE_URL:-}" ]; then
    error "DATABASE_URL not set. Create a Neon project at https://neon.tech and copy the connection string."
    exit 1
  fi
  
  log "Running migrations on Neon..."
  npx prisma migrate deploy
  
  log "Seeding database..."
  npm run db:seed
  
  log "Database setup complete!"
}

generate_secrets() {
  log "Generating secure secrets..."
  
  AUTH_SECRET=$(openssl rand -base64 32)
  POSTGRES_PASSWORD=$(openssl rand -base64 24 | tr -d '/+=' | cut -c1-20)
  
  cat > .env.production <<EOF
# Generated on $(date)
DATABASE_URL="${DATABASE_URL}"
AUTH_SECRET="${AUTH_SECRET}"
NEXT_PUBLIC_APP_URL="${NEXT_PUBLIC_APP_URL}"

# OAuth (fill in your values)
GITHUB_ID=""
GITHUB_SECRET=""
GOOGLE_ID=""
GOOGLE_SECRET=""

# Integrations (fill in your values)
JIRA_BASE_URL=""
JIRA_EMAIL=""
JIRA_API_TOKEN=""
ZOHO_CLIENT_ID=""
ZOHO_CLIENT_SECRET=""
ZOHO_REFRESH_TOKEN=""
ZOHO_ORG_ID=""
FIGMA_ACCESS_TOKEN=""

# Email (fill in your values)
SMTP_HOST=""
SMTP_PORT="587"
SMTP_USER=""
SMTP_PASSWORD=""
EMAIL_FROM=""

# Feature flags
NEXT_PUBLIC_ENABLE_JIRA_SYNC="true"
NEXT_PUBLIC_ENABLE_ZOHO_SYNC="true"
NEXT_PUBLIC_ENABLE_FIGMA="true"

# Docker Compose
POSTGRES_USER="postgres"
POSTGRES_PASSWORD="${POSTGRES_PASSWORD}"
POSTGRES_DB="arms"
EOF
  
  log "Created .env.production with generated secrets:"
  info "  AUTH_SECRET: ${AUTH_SECRET}"
  info "  POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}"
  warn "Save these values! Add them to your hosting platform's environment variables."
}

main() {
  case "${1:-help}" in
    vercel)
      deploy_vercel
      ;;
    docker)
      deploy_docker
      ;;
    railway)
      deploy_railway
      ;;
    neon)
      setup_neon
      ;;
    secrets)
      generate_secrets
      ;;
    all)
      generate_secrets
      setup_neon
      deploy_vercel
      ;;
    help|*)
      cat <<EOF
ARMS Deployment Script

Usage: ./scripts/deploy.sh [command]

Commands:
  vercel      Deploy to Vercel (requires 'vercel' CLI)
  docker      Deploy with Docker Compose (requires .env.production)
  railway     Deploy to Railway (requires 'railway' CLI)
  neon        Run migrations & seed on Neon database
  secrets     Generate .env.production with secure secrets
  all         Generate secrets, setup Neon, deploy to Vercel
  help        Show this help

Prerequisites:
  - Vercel: npm i -g vercel && vercel login
  - Railway: npm i -g @railway/cli && railway login
  - Docker: docker & docker-compose installed
  - Neon: Create project at https://neon.tech

Environment:
  DATABASE_URL       Neon/PostgreSQL connection string
  NEXT_PUBLIC_APP_URL  Your production URL (e.g., https://arms.example.com)
EOF
      ;;
  esac
}

main "$@"