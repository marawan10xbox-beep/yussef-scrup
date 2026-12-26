#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/common.sh"
mode=${1:-release}
[[ $mode =~ ^(provision|release|rollback)$ ]]
exec 9>"/var/lock/$COMPOSE_PROJECT_NAME.deploy"
flock -n 9
[[ $(git rev-parse HEAD) == "$RELEASE" && -z $(git status --porcelain) ]]
[[ -s $TLS_DIR/live/$STORE_HOST/fullchain.pem && -s $TLS_DIR/live/$STORE_HOST/privkey.pem ]]
if [[ $mode = provision ]]; then
 [[ -z $(dc ps -aq) && -z $(docker volume ls -q --filter "label=com.docker.compose.project=$COMPOSE_PROJECT_NAME") ]]
 [[ $INDEX_STORE == false ]]
 for p in 80 443; do [[ -z $(ss -H -ltn "sport = :$p") ]]; done
else
 bash infra/ops/backup.sh
fi
for app in api storefront admin; do
 image="$COMPOSE_PROJECT_NAME-$app:$RELEASE"
 if ! docker image inspect "$image" >/dev/null 2>&1; then
  [[ $mode != rollback ]]
  dc build "$app"
 fi
done
dc up -d --no-build --wait --wait-timeout 300
dc exec -T edge nginx -t
dc exec -T edge nginx -s reload
bash infra/ops/smoke.sh "$mode"
echo "Checked $RELEASE"
