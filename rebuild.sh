#!/usr/bin/env bash
set -euo pipefail

# GRC Manager — full Docker rebuild script
# Usage:
#   ./rebuild.sh          rebuild everything (backend + frontend)
#   ./rebuild.sh backend  rebuild only backend
#   ./rebuild.sh frontend rebuild only frontend

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

TARGET="${1:-all}"

echo "==> Stopping containers..."
docker compose down

if [[ "$TARGET" == "all" || "$TARGET" == "frontend" ]]; then
    echo "==> Removing frontend node_modules volume..."
    # Find and remove the named volume (prefix varies by directory name)
    VOLUME=$(docker volume ls -q --filter "name=frontend_node_modules" 2>/dev/null | head -1)
    if [[ -n "$VOLUME" ]]; then
        docker volume rm "$VOLUME"
        echo "    Removed: $VOLUME"
    else
        echo "    No existing volume found (clean state)"
    fi
fi

if [[ "$TARGET" == "all" ]]; then
    echo "==> Rebuilding all images (no cache)..."
    docker compose build --no-cache
elif [[ "$TARGET" == "backend" ]]; then
    echo "==> Rebuilding backend image (no cache)..."
    docker compose build --no-cache backend
elif [[ "$TARGET" == "frontend" ]]; then
    echo "==> Rebuilding frontend image (no cache)..."
    docker compose build --no-cache frontend
else
    echo "Unknown target: $TARGET"
    echo "Usage: $0 [all|backend|frontend]"
    exit 1
fi

echo "==> Starting containers..."
docker compose up -d

echo "==> Waiting for services..."
sleep 3

echo "==> Container status:"
docker compose ps

echo ""
echo "Done. Services available at:"
echo "  App (nginx):  http://localhost"
echo "  Backend API:  http://localhost:8000"
echo "  Frontend dev: http://localhost:3000"
echo "  API docs:     http://localhost:8000/docs"
