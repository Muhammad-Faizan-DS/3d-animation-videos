#!/bin/bash
# Render test stills at half size and paste them into a contact sheet.
# usage: tools/stills.sh <Composition> <out_sheet.png (absolute)> f1 f2 ...   e.g. tools/stills.sh DmShort /tmp/s.png 60 180 300
ROOT=$(cd "$(dirname "$0")/.." && pwd); cd "$ROOT/video"
B=${CHROME:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
comp=$1; out=$2; shift 2; D=$(mktemp -d); files=()
for f in "$@"; do npx remotion still src/index.ts $comp $D/$f.png --frame=$f --browser-executable $B --gl swangle --scale 0.5 --props='{"post":{"audio":false}}' --log=error --timeout 240000 >/dev/null 2>&1 || echo FAIL $f; files+=($D/$f.png); done
python3 "$ROOT/tools/sheet.py" "$out" "${files[@]}"
