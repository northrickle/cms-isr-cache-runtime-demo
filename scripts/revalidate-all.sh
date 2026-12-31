#!/usr/bin/env bash
set +x
set -euo pipefail

readonly origin_pattern='^https://[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?)+/?$'
if [[ ! ${BASE_URL:-} =~ $origin_pattern ]]; then
  printf 'Usage: BASE_URL=https://example.com %s\n' "$0" >&2
  exit 2
fi

readonly endpoint="${BASE_URL%/}/api/cache/revalidate-all"
printf 'Target: %s\nThis operation invalidates the entire application cache.\n' "$endpoint"
read -r -p 'Continue? [y/N]: ' answer </dev/tty
[[ $answer == [yY] ]] || exit 1

# Keep the token out of the command line, environment and curl configuration files.
unset token
trap 'unset token' EXIT
read -rs -p 'Admin token: ' token </dev/tty
printf '\n'
if [[ ! $token =~ ^[0-9a-f]{64}$ ]]; then
  printf 'Invalid token format.\n' >&2
  exit 2
fi

if ! status=$(printf 'Authorization: Bearer %s\n' "$token" |
  curl -q --proto '=https' --silent --request POST --header @- \
    --connect-timeout 10 --max-time 30 --output /dev/null --write-out '%{http_code}' "$endpoint"); then
  printf 'Request failed. Check connectivity and TLS.\n' >&2
  exit 1
fi

if [[ $status != 200 ]]; then
  printf 'Cache invalidation failed (HTTP %s).\n' "$status" >&2
  exit 1
fi
printf 'Cache invalidation completed successfully.\n'
