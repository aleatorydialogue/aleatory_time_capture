#!/usr/bin/env bash
# Only the public player code lives with Pages. Scene files stream from the media host.
set -euo pipefail
cd "$(dirname "$0")/.."
base=https://forms.rememberingpresence.com/replay/balloons-v2
dest=public/replay/balloons
mkdir -p "$dest"
tmp=$(mktemp -d)
trap 'rm -f -- "$tmp"/{index.js,index.css,block-worker.js,LICENSE,THIRD_PARTY_NOTICES.md}; rmdir -- "$tmp"' EXIT
for file in index.js index.css block-worker.js LICENSE THIRD_PARTY_NOTICES.md; do
  digest=$(python3 -c 'import sys,json;print(json.load(open("worker/src/replay-files-v2.json"))[sys.argv[1]]["sha256"])' "$file")
  curl --proto '=https' -fsS --retry 3 --max-time 75 "$base/$file" -o "$tmp/$file"
  printf "%s  %s\n" "$digest" "$tmp/$file" | sha256sum --check --strict
  install -m 0644 "$tmp/$file" "$dest/$file"
done
install -m 0644 public/brand/v1/compact.svg "$dest/compact.svg"
