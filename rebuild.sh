#!/usr/bin/env bash
set -euo pipefail

# =============================================================
# GRC Manager — Development Rebuild Script
# =============================================================
# Usage:
#   ./rebuild.sh                 rebuild everything (with cache)
#   ./rebuild.sh backend         rebuild only backend
#   ./rebuild.sh frontend        rebuild only frontend
#   ./rebuild.sh --no-cache      rebuild everything without cache
#   ./rebuild.sh backend --no-cache
# =============================================================

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

TARGET="all"
NO_CACHE=""

# Parse arguments
for arg in "$@"; do
    case "$arg" in
        --no-cache) NO_CACHE="--no-cache" ;;
        all|backend|frontend) TARGET="$arg" ;;
        *)
            echo "Unknown argument: $arg"
            echo "Usage: $0 [all|backend|frontend] [--no-cache]"
            exit 1
            ;;
    esac
done

echo "==> Stopping containers..."
docker compose down

if [[ "$TARGET" == "all" || "$TARGET" == "frontend" ]]; then
    echo "==> Removing frontend node_modules volume..."
    VOLUME=$(docker volume ls -q --filter "name=frontend_node_modules" 2>/dev/null | head -1)
    if [[ -n "$VOLUME" ]]; then
        docker volume rm "$VOLUME"
        echo "    Removed: $VOLUME"
    else
        echo "    No existing volume found (clean state)"
    fi
fi

if [[ "$TARGET" == "all" ]]; then
    echo "==> Rebuilding all images${NO_CACHE:+ (no cache)}..."
    docker compose build $NO_CACHE
elif [[ "$TARGET" == "backend" ]]; then
    echo "==> Rebuilding backend image${NO_CACHE:+ (no cache)}..."
    docker compose build $NO_CACHE backend
elif [[ "$TARGET" == "frontend" ]]; then
    echo "==> Rebuilding frontend image${NO_CACHE:+ (no cache)}..."
    docker compose build $NO_CACHE frontend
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
