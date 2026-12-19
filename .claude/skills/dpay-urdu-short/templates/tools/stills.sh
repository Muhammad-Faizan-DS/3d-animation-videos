#!/bin/bash
# Half-size test stills + contact sheet.  usage: stills.sh <Composition> <abs_out_sheet.png> f1 f2 ...
SK=$(cd "$(dirname "$0")/.." && pwd); ROOT=$(cd "$SK/../../../.." && pwd); cd "$ROOT/video"
B=${CHROME:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
comp=$1; out=$2; shift 2; D=$(mktemp -d); files=()
for f in "$@"; do npx remotion still src/index.ts $comp $D/$f.png --frame=$f --browser-executable $B --gl swangle --scale 0.5 --props='{"post":{"audio":false}}' --log=error --timeout 240000 >/dev/null 2>&1 || echo FAIL $f; files+=($D/$f.png); done
python3 "$SK/tools/sheet.py" "$out" "${files[@]}"
echo "$out"
