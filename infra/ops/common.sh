#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
config=${YE_ENV:-/etc/youssef/production.env}
[[ -f $config && $(stat -c %a "$config") = 600 ]] || { echo 'Require protected 0600 environment'; exit 1; }
# This file must be trusted, operator-owned and valid shell assignments.
set -a
source "$config"
set +a
[[ $COMPOSE_PROJECT_NAME =~ ^ye-(staging|production)$ && $RELEASE =~ ^[a-f0-9]{40}$ ]]
for key in "$MONGO_ROOT_PASSWORD" "$DB_PASSWORD" "$REDIS_PASSWORD" "$MFA_KEY"; do
  [[ $key =~ ^[a-fA-F0-9]{64}$ ]] || exit 1
done
for host in "$STORE_HOST" "$API_HOST" "$ADMIN_HOST"; do
  [[ $host =~ ^[a-z0-9.-]+$ && $host != *example.com && $host != *..* ]] || exit 1
done
[[ $STORE_HOST != "$API_HOST" && $STORE_HOST != "$ADMIN_HOST" && $ADMIN_HOST != "$API_HOST" ]]
[[ -f $API_SECRETS && $(stat -c %a "$API_SECRETS") = 600 ]]
dc(){ docker compose --env-file "$config" -f docker-compose.production.yml "$@"; }
dc config -q
