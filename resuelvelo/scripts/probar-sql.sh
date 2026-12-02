#!/usr/bin/env bash
# Levanta un Postgres temporal (necesita PostgreSQL 15+ con PostGIS instalado),
# corre las migraciones + datos iniciales y prueba la seguridad (RLS).
# Uso: npm run test:sql
set -euo pipefail

PGBIN="${PGBIN:-$(pg_config --bindir 2>/dev/null || ls -d /usr/lib/postgresql/*/bin | tail -1)}"
PORT="${PORT:-54329}"
DIR="$(mktemp -d)"
COMO=()
if [ "$(id -u)" = "0" ]; then
  # Postgres no arranca como root.
  chown postgres "$DIR"
  COMO=(runuser -u postgres --)
fi

limpiar() {
  "${COMO[@]}" "$PGBIN/pg_ctl" -D "$DIR/data" stop -m fast >/dev/null 2>&1 || true
  rm -rf "$DIR"
}
trap limpiar EXIT

"${COMO[@]}" "$PGBIN/initdb" -D "$DIR/data" -U postgres --auth=trust >/dev/null
"${COMO[@]}" "$PGBIN/pg_ctl" -D "$DIR/data" -l "$DIR/postgres.log" -w \
  -o "-p $PORT -c listen_addresses=localhost -k $DIR" start >/dev/null

SQL_TEST_URL="postgresql://postgres@localhost:$PORT/postgres" npx vitest run test/sql "$@"
