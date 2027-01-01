#!/usr/bin/env bash
set -euo pipefail
url="${1:-https://glutify.vercel.app/api/health}"
# The response body stays out of logs even when an upstream error occurs.
body="$(curl --fail --silent --show-error --connect-timeout 5 --max-time 15 --retry 1 --retry-max-time 30 "$url")"
if ! printf '%s' "$body" | jq -e '. == {"status":"ok"}' >/dev/null; then
  echo "Glutify health response invalid" >&2
  exit 1
fi
echo "Glutify liveness OK"
