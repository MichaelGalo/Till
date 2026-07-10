#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PID_FILE="$SCRIPT_DIR/.dev.pids"
API_DIR="$SCRIPT_DIR/api"
WEB_DIR="$SCRIPT_DIR/web"
COMPOSE_FILE="$SCRIPT_DIR/docker-compose.yml"
LOG_DIR="$SCRIPT_DIR/.dev-logs"

# Run a command in a brand-new session with no controlling terminal, so closing
# the terminal can't SIGHUP it. nohup alone isn't enough: Node (next-server)
# reinstalls its own SIGHUP handler and dies anyway. Prefer the real `setsid`
# (Linux); fall back to a Perl POSIX::setsid shim (macOS has no setsid binary).
detach() {
  if command -v setsid >/dev/null 2>&1; then
    exec setsid "$@"
  else
    exec perl -MPOSIX -e 'POSIX::setsid() or die "setsid: $!"; exec @ARGV or die "exec: $!"' -- "$@"
  fi
}

start() {
  if [ -f "$PID_FILE" ]; then
    read -r API_PID WEB_PID < "$PID_FILE"
    if kill -0 "$API_PID" 2>/dev/null || kill -0 "$WEB_PID" 2>/dev/null; then
      echo "Already running — run './dev.sh stop' first."
      exit 1
    fi
    echo "▶ Found stale PID file (processes not running) — cleaning up."
    rm -f "$PID_FILE"
  fi

  mkdir -p "$LOG_DIR"

  echo "▶ Starting Postgres..."
  docker compose -f "$COMPOSE_FILE" up db -d

  echo "▶ Waiting for Postgres to be healthy..."
  until docker compose -f "$COMPOSE_FILE" exec -T db \
      pg_isready -U fd_user -d financial_dashboard &>/dev/null; do
    sleep 1
  done

  echo "▶ Running migrations..."
  (cd "$API_DIR" && .venv/bin/alembic upgrade head)

  # Launch detached (new session, no controlling terminal) so the servers
  # survive the terminal closing. Without this, closing the terminal SIGHUPs
  # the process group and kills uvicorn/next, while the Docker Postgres
  # container (a separate daemon) keeps running — which looks exactly like
  # "Postgres starts but the API/web don't."
  echo "▶ Starting API..."
  (cd "$API_DIR" && exec >"$LOG_DIR/api.log" 2>&1; \
      detach .venv/bin/uvicorn app.main:app --reload --port 8000) &
  API_PID=$!
  disown "$API_PID" 2>/dev/null || true

  echo "▶ Starting web..."
  (cd "$WEB_DIR" && exec >"$LOG_DIR/web.log" 2>&1; \
      detach npm run dev) &
  WEB_PID=$!
  disown "$WEB_PID" 2>/dev/null || true

  echo "$API_PID $WEB_PID" > "$PID_FILE"

  echo "▶ Checking ports came up..."
  sleep 2
  API_OK=false; WEB_OK=false
  lsof -ti:8000 &>/dev/null && API_OK=true
  lsof -ti:3000 &>/dev/null && WEB_OK=true

  echo ""
  if $API_OK && $WEB_OK; then
    echo "✓ Dev stack running"
  else
    echo "✗ Dev stack failed to start — check logs"
    $API_OK || echo "  API is not listening on :8000 — see $LOG_DIR/api.log"
    $WEB_OK || echo "  Web is not listening on :3000 — see $LOG_DIR/web.log"
  fi
  echo "  Web → http://localhost:3000"
  echo "  API → http://localhost:8000"
  echo "  Logs → .dev-logs/"
  echo ""
  echo "Stop with: ./dev.sh stop"
}

stop() {
  echo "▶ Stopping dev stack..."

  if [ -f "$PID_FILE" ]; then
    read -r API_PID WEB_PID < "$PID_FILE"
    # uvicorn --reload forks its own reloader/worker outside this process's
    # tree, and npm forks next's server — neither dies with the wrapper PID,
    # so port-based cleanup below is the real mechanism; this is best-effort.
    kill "$API_PID" 2>/dev/null || true
    pkill -P "$WEB_PID" 2>/dev/null || true
    kill "$WEB_PID" 2>/dev/null || true
    rm -f "$PID_FILE"
  fi

  # Always clean up by port — the actual server processes (uvicorn's
  # reloader/worker, next's node server) live outside the tracked PIDs.
  if lsof -ti:8000 &>/dev/null; then
    lsof -ti:8000 | xargs kill -9 2>/dev/null || true
    echo "  API stopped"
  else
    echo "  API already gone"
  fi
  if lsof -ti:3000 &>/dev/null; then
    lsof -ti:3000 | xargs kill -9 2>/dev/null || true
    echo "  Web stopped"
  else
    echo "  Web already gone"
  fi

  docker compose -f "$COMPOSE_FILE" stop db
  echo "  Postgres stopped"
  echo "✓ Done"
}

status() {
  if [ -f "$PID_FILE" ]; then
    read -r API_PID WEB_PID < "$PID_FILE"
    echo "Running (API pid=$API_PID, Web pid=$WEB_PID)"
  else
    echo "Stopped"
  fi
}

case "${1:-}" in
  start)  start  ;;
  stop)   stop   ;;
  status) status ;;
  *)
    echo "Usage: ./dev.sh [start|stop|status]"
    exit 1
    ;;
esac
