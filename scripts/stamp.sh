#!/usr/bin/env bash
# Stamp a build id into the files the in-app updater compares.
# Usage: scripts/stamp.sh <dir> <build-id> [notes]
set -euo pipefail
DIR="$1"; BUILD="$2"; NOTES="${3:-}"
VERSION=$(sed -n "s/.*APP_VERSION = '\([^']*\)'.*/\1/p" "$DIR/js/version.js")
DATE=$(date -u +%Y-%m-%dT%H:%M:%SZ)
sed -i "s/__BUILD__/$BUILD/g" "$DIR/sw.js" "$DIR/js/version.js"
python3 - "$DIR/version.json" "$VERSION" "$BUILD" "$DATE" "$NOTES" <<'PY'
import json, sys
path, version, build, date, notes = sys.argv[1:]
json.dump({"version": version, "build": build, "date": date, "notes": notes}, open(path, "w"), indent=2)
PY
echo "Stamped $DIR as $VERSION build $BUILD"
