#!/usr/bin/env bash
set -euo pipefail
# The two Next servers need production mode. Nest only permits demo data in development.
NODE_ENV=development node apps/api/dist/cli.cjs docker-demo
NODE_ENV=development node apps/api/dist/main.cjs &
api=$!
(cd apps/storefront && exec env NODE_ENV=production node node_modules/next/dist/bin/next start -H 0.0.0.0 -p 3000) &
shop=$!
(cd apps/admin && exec env NODE_ENV=production node node_modules/next/dist/bin/next start -H 0.0.0.0 -p 3001) &
admin=$!
trap 'kill "$api" "$shop" "$admin" 2>/dev/null || true' EXIT
trap 'exit 0' INT TERM
wait -n
exit 1
