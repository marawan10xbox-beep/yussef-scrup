#!/usr/bin/env bash
# Always restore into a new, network-isolated container. No live target option.
set -euo pipefail
umask 077
archive=$(realpath "$1")
identity=$(realpath "$2")
[[ $archive == *.archive.age && -s $identity ]]
sha256sum -c "$archive.sha256"
drill=ye-restore-$(date -u +%Y%m%d%H%M%S)-$$
docker run -d --name "$drill" --network none --label purpose=ye-restore mongo:8.0 --bind_ip 127.0.0.1 >/dev/null
echo "Isolated container $drill"
for i in {1..40}; do
 if docker exec "$drill" mongosh --quiet --eval 'db.adminCommand({ping:1})' >/dev/null 2>&1; then break; fi
 sleep 2
done
age -d -i "$identity" "$archive" | docker exec -i "$drill" mongorestore --quiet --archive --gzip --oplogReplay --stopOnError
docker exec "$drill" mongosh --quiet --eval 'const s=db.getSiblingDB("youssef"); if(!s.getCollectionNames().includes("orders") || !s.pages.findOne({_id:"home"}))quit(1); for(const c of ["orders","inventory","pages","payments","receipts","files"])if(!s.runCommand({validate:c}).valid)quit(2)'
echo "Verify privately, then remove only this drill with docker rm -fv $drill"
