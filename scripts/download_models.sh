#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
sha=5806e77cd80f8b59890b7e101eabd078d9fb84e6937f9e85e4ecb61988df416f
file=models/ViT-B-16.pt
if [[ ! -f "$file" ]]; then
  tmp=$(mktemp models/.clip.XXXXXX)
  trap 'rm -f "$tmp"' EXIT
  curl --fail --location --retry 3 "https://openaipublic.azureedge.net/clip/models/$sha/ViT-B-16.pt" -o "$tmp"
  echo "$sha  $tmp" | shasum -a 256 -c -
  mv "$tmp" "$file"
fi
echo "$sha  $file" | shasum -a 256 -c -
