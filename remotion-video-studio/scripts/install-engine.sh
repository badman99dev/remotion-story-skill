#!/usr/bin/env bash
# Copy the skill's engine into a Remotion project: <project>/src/engine
# Usage: install-engine.sh <project-root> [--templates]
set -euo pipefail
PROJ="${1:?usage: install-engine.sh <project-root> [--templates]}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
[ -f "$PROJ/package.json" ] || { echo "❌ $PROJ has no package.json — run this inside a Remotion project"; exit 1; }

mkdir -p "$PROJ/src/engine"
cp -R "$HERE/assets/engine/." "$PROJ/src/engine/"
echo "✅ engine -> $PROJ/src/engine  (skill-owned: don't edit; fix bugs in the skill instead)"

if [ "${2:-}" = "--templates" ]; then
  mkdir -p "$PROJ/src/scenes" "$PROJ/src/library/characters" "$PROJ/src/library/backgrounds" "$PROJ/src/library/props"
  [ -f "$PROJ/src/Root.tsx" ] && echo "⚠️  src/Root.tsx exists — template NOT copied (see assets/templates/Root.template.tsx)" \
    || cp "$HERE/assets/templates/Root.template.tsx" "$PROJ/src/Root.tsx"
  cp -n "$HERE/assets/templates/Scene.template.tsx" "$PROJ/src/scenes/_SceneTemplate.tsx" || true
  echo "✅ templates copied (Scene template -> src/scenes/_SceneTemplate.tsx)"
fi

# deps the engine needs
need=(remotion @remotion/three three @react-three/fiber matter-js)
for d in "${need[@]}"; do
  grep -q "\"$d\"" "$PROJ/package.json" || echo "⚠️  missing dependency: $d (see references/project-setup.md)"
done
