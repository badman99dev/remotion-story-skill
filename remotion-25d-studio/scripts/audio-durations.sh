#!/usr/bin/env bash
# Print {"id": seconds} JSON for every audio file in a folder (needs ffprobe).
# Usage: audio-durations.sh public/audio > src/data/durations.json
set -euo pipefail
DIR="${1:?audio folder}"
command -v ffprobe >/dev/null || { echo "❌ ffprobe not found (install ffmpeg)"; exit 1; }
first=1; printf '{'
for f in "$DIR"/*.{mp3,wav,m4a,ogg}; do
  [ -e "$f" ] || continue
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  id=$(basename "${f%.*}")
  [ $first -eq 1 ] || printf ','; first=0
  printf '\n  "%s": %s' "$id" "$d"
done
printf '\n}\n'
