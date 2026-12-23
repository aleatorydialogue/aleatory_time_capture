#!/usr/bin/env bash
# GitHub Pages hosts these approved derivatives alongside the player.
# Never put captures or binary scene payloads in source control.
set -euo pipefail
cd "$(dirname "$0")/.."
release=https://github.com/aleatorydialogue/aleatory_time_capture/releases/download/balloon-living-room-v1
dest=public/splat-viewer/balloon-v1
tmp=$(mktemp -d)
trap 'rm -f -- "$tmp"/{flight.fsp.gz,room.ply,preview.jpg,balloon-toss.mp4}; rmdir -- "$tmp"' EXIT
assets=(flight.fsp.gz room.ply preview.jpg balloon-toss.mp4)
for asset in "${assets[@]}"; do
  curl --proto '=https' -fsSL --retry 4 --max-time 180 "$release/$asset" -o "$tmp/$asset"
done
(
  cd "$tmp"
  sha256sum --check --strict <<'SHA'
7d939f30d28616dedc1198a4bd51f031b58fcb2a55c780a5c6af22e659229e1e  flight.fsp.gz
d80ec22d4bb290bd40e4d6f42f7574729b37c23f71918eecb74c16ca76aaee78  room.ply
390b08b538f4afa8b515b63147a3d7b31c0bf3ea91089d2730044a40b165f2be  preview.jpg
e65ad3bbc00b8c3ec5fefbef0e17b91ab33bb63cee646df2743b7c5fae01ef56  balloon-toss.mp4
SHA
)
mkdir -p "$dest"
for asset in "${assets[@]}"; do
  install -m 0644 "$tmp/$asset" "$dest/$asset"
done
