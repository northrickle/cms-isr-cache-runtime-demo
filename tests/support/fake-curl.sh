#!/usr/bin/env bash
set -eu
[[ $1 == -q && $* != *aaaa* && $* == *"--header @-"* ]]
[[ $* == *"https://example.com/api/cache/revalidate-all" ]]
read -r header
[[ $header == "Authorization: Bearer $(printf 'a%.0s' {1..64})" ]]
echo requested >> "$LOG"
printf '%s' "$STATUS"
exit "$NETWORK"
