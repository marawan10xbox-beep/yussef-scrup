#!/usr/bin/env bash
# Disposable hosted CI runner only. All credentials and certificates are temporary.
set -euo pipefail
[[ ${GITHUB_ACTIONS:-} == true && ${RUNNER_ENVIRONMENT:-} == github-hosted ]]
umask 077
work=$(mktemp -d)
export YE_ENV="$work/config"
touch "$work/api.env"
mkdir -p "$work/tls/live/store.example.test" "$work/backups"
age-keygen -o "$work/identity" 2>/dev/null
{
 echo "RELEASE=$GITHUB_SHA"
 echo "COMPOSE_PROJECT_NAME=ye-staging"
 echo "API_SECRETS=$work/api.env"
 echo "TLS_DIR=$work/tls"
 echo "STORE_HOST=store.example.test"
 echo "ADMIN_HOST=admin.example.test"
 echo "API_HOST=api.example.test"
 echo "BACKUP_DIR=$work/backups"
 echo "AGE_RECIPIENT=$(age-keygen -y "$work/identity")"
 for var in MONGO_ROOT_PASSWORD DB_PASSWORD REDIS_PASSWORD MFA_KEY; do echo "$var=$(openssl rand -hex 32)"; done
} > "$YE_ENV"
source infra/ops/common.sh
cert=$TLS_DIR/live/$STORE_HOST
openssl req -x509 -nodes -newkey rsa:2048 -days 1 -subj /CN=$STORE_HOST \
 -addext "subjectAltName=DNS:$STORE_HOST,DNS:$API_HOST,DNS:$ADMIN_HOST" \
 -keyout "$cert/privkey.pem" -out "$cert/fullchain.pem" 2>/dev/null
dc up --build -d --wait --wait-timeout 300
dc exec -T edge nginx -t
for host in "$STORE_HOST" "$ADMIN_HOST" "$API_HOST"; do
 route=healthz
 if [[ $host = "$API_HOST" ]];then route=v1/health;fi
 curl --fail --silent --show-error --resolve "$host:443:127.0.0.1" --cacert "$cert/fullchain.pem" "https://$host/$route" >/dev/null
done
dc exec -T api node -e "fetch('http://api:4000/docs').then(r=>process.exit(r.status===404?0:1))"
export ADMIN_EMAIL=operator@example.test
ADMIN_PASSWORD=$(openssl rand -hex 24)
export ADMIN_PASSWORD
dc exec -T -e ADMIN_EMAIL -e ADMIN_PASSWORD api node dist/cli.cjs bootstrap
unset ADMIN_EMAIL ADMIN_PASSWORD
bash infra/ops/backup.sh
bash infra/ops/restore.sh "$BACKUP_DIR"/*.archive.age "$work/identity"
dc down
