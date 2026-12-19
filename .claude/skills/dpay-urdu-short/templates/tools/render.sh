#!/bin/bash
# Full render (about 2 h for 70 s on the cloud box; run in the background).  usage: render.sh <Composition> <out.mp4>
SK=$(cd "$(dirname "$0")/.." && pwd); ROOT=$(cd "$SK/../../../.." && pwd); cd "$ROOT/video"
B=${CHROME:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
npx remotion render src/index.ts "$1" "$2" --browser-executable $B --gl swangle --concurrency 3 --crf 18 --audio-codec aac --audio-bitrate 256k --timeout 300000 --log=error
