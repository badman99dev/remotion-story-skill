#!/usr/bin/env bash
# Static pre-flight for a Remotion 2.5D project. Exit 1 on any hard failure.
# Usage: preflight.sh <project-root>
set -uo pipefail
PROJ="${1:?usage: preflight.sh <project-root>}"
cd "$PROJ" || exit 1
fail=0
bad() { echo "❌ $1"; fail=1; }
ok()  { echo "✅ $1"; }

# 1) Determinism: banned APIs outside src/engine (comment lines ignored).
pat='useFrame|requestAnimationFrame|Date\.now|performance\.now|Math\.random'
hits=$(grep -rnE "$pat" src --include=*.ts --include=*.tsx 2>/dev/null \
  | grep -v '^src/engine/' | grep -vE ':[0-9]+:\s*(//|\*|/\*)' || true)
if [ -n "$hits" ]; then bad "non-deterministic API (Rule 1):"; echo "$hits"; else ok "no useFrame / rAF / Date.now / Math.random"; fi

# 2) Inline art inside scenes (should live in src/library).
if grep -rlE "<planeGeometry|<circleGeometry|<boxGeometry|<capsuleGeometry" src/scenes 2>/dev/null | grep -v _SceneTemplate | grep -q .; then
  echo "⚠️  raw geometry inside src/scenes — move art into src/library (Rule 5):"
  grep -rlE "<planeGeometry|<circleGeometry|<boxGeometry|<capsuleGeometry" src/scenes | grep -v _SceneTemplate
else ok "scenes contain no inline art geometry"; fi

# 3) Debug HUD default must be off in compositions.
if grep -nE "showDebugHud: *true|showPins: *true" src/Root.tsx 2>/dev/null | grep -v Test; then
  echo "⚠️  debug HUD/pins enabled in a non-test composition"; fi

# 4) Remotion package versions: all identical + exact (no ^ or ~).
node -e '
const p=require("./package.json");const d={...p.dependencies,...p.devDependencies};
const r=Object.entries(d).filter(([k])=>k==="remotion"||k.startsWith("@remotion/"));
const vs=new Set(r.map(([,v])=>v));
const loose=r.filter(([,v])=>/^[\^~]/.test(v));
if(vs.size>1){console.log("❌ remotion packages have different versions:",r.map(([k,v])=>k+"@"+v).join(", "));process.exit(1)}
if(loose.length){console.log("❌ pin remotion packages exactly (no ^/~):",loose.map(([k])=>k).join(", "));process.exit(1)}
console.log("✅ remotion packages pinned to one exact version:",[...vs][0]||"(none found)");
' || fail=1

# 5) Types.
if [ -x node_modules/.bin/tsc ]; then
  node_modules/.bin/tsc --noEmit -p . && ok "tsc clean" || bad "tsc errors"
else echo "⚠️  tsc not installed — skipped typecheck"; fi

[ $fail -eq 0 ] && echo "— preflight PASSED —" || echo "— preflight FAILED —"
exit $fail
