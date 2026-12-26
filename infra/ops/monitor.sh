#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/common.sh"
bash infra/ops/smoke.sh
openssl x509 -in "$TLS_DIR/live/$STORE_HOST/fullchain.pem" -noout -checkend 1209600
[[ $(df -P /var/lib/docker | awk 'NR==2{print int($5)}') -lt 85 ]]
[[ -n $(find "$BACKUP_DIR" -type f -name "$COMPOSE_PROJECT_NAME-*.archive.age" -mmin -1560 -print -quit) ]]
