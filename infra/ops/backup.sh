#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/common.sh"
[[ -d $BACKUP_DIR && $AGE_RECIPIENT == age1* ]]
exec 8>"$BACKUP_DIR/$COMPOSE_PROJECT_NAME.lock"
flock -n 8
target="$BACKUP_DIR/$COMPOSE_PROJECT_NAME-$(date -u +%Y%m%dT%H%M%SZ).archive.age"
[[ ! -e $target ]]
# Full replica-set backup including the oplog. Password stays inside the container.
dc exec -T mongo bash -ec 'umask 077; cfg=$(mktemp); trap "rm -f $cfg" EXIT; printf "password: %s\\n" "$MONGO_INITDB_ROOT_PASSWORD" > "$cfg"; mongodump --quiet --config="$cfg" --username=operator --authenticationDatabase=admin --oplog --archive --gzip' |
 age -r "$AGE_RECIPIENT" -o "$target.partial"
test -s "$target.partial"
mv "$target.partial" "$target"
sha256sum "$target" > "$target.sha256"
echo 'Encrypted backup complete'
