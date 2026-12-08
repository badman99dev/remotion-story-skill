#!/usr/bin/env bash
# Render PNG stills at given frames so you can LOOK at the result before a full render.
# Usage: stills.sh <project-root> <CompositionId> <frame> [frame ...]
set -euo pipefail
PROJ="${1:?project root}"; COMP="${2:?composition id}"; shift 2
[ $# -gt 0 ] || { echo "give at least one frame, e.g. 0 45 90"; exit 1; }
cd "$PROJ"; mkdir -p out/stills
for f in "$@"; do
  npx remotion still src/index.ts "$COMP" "out/stills/${COMP}_f${f}.png" --frame="$f"
done
echo "✅ stills in $PROJ/out/stills — open them with the image viewer and check against references/preflight.md"
