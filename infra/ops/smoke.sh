#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/common.sh"
readurl(){ curl -fsS --max-time 20 --retry 2 "https://$1"; }
for host in "$STORE_HOST" "$ADMIN_HOST"; do
  readurl "$host/healthz" >/dev/null
  readurl "$host/ar" | grep 'dir="rtl"' >/dev/null
  readurl "$host/en" | grep 'dir="ltr"' >/dev/null
done
readurl "$API_HOST/v1/health" | jq -e '.mongo and .redis and .queue' >/dev/null
[[ $(curl -sS --max-time 15 -o /dev/null -w '%{http_code}' "https://$API_HOST/v1/admin/page") == 401 ]]
if [[ ${1:-} != provision ]]; then
 readurl "$API_HOST/v1/page" | jq -e '.demo == false and (.content.sections|length>0)' >/dev/null
 readurl "$API_HOST/v1/products" | jq -e '.total>0 and all(.items[]; .demo==false)' >/dev/null
fi
echo 'HTTP checks passed'
