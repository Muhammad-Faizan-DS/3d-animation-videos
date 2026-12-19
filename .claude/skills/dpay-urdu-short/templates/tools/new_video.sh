#!/bin/bash
# Scaffold a new DPay Urdu short from the engine template.
# usage: .claude/skills/dpay-urdu-short/templates/tools/new_video.sh <id> <CompName>     e.g.  eid EidShort
#  - video/src/videos/<id>/          engine + starter files (replace places.ts, set.ts, story.ts, cast.ts stage, speakers.ts, screens SHOP/VIDEO_SCREENS)
#  - video/public/<id>/              DPay lockup + mark (audio.wav goes here later)
#  - shorts/dpay/<id>/               script.txt, voice/, audio/ (voice MP3s gitignored)
#  - video/src/Root.tsx              composition registered
set -e
id=$1; comp=$2
[ -z "$id" ] || [ -z "$comp" ] && { echo "usage: new_video.sh <id> <CompName>"; exit 1; }
SK=$(cd "$(dirname "$0")/.." && pwd); ROOT=$(cd "$SK/../../../.." && pwd)
V=$ROOT/video/src/videos/$id
[ -e "$V" ] && { echo "exists: $V"; exit 1; }
mkdir -p "$V" "$ROOT/video/public/$id" "$ROOT/shorts/dpay/$id/voice" "$ROOT/shorts/dpay/$id/audio"
cp "$SK"/engine/* "$V"/
FR=$(echo "$id" | tr '[:lower:]-' '[:upper:]_')_FRAMES
sed -i "s/VideoShort/$comp/g; s/VIDEO_FRAMES/$FR/g; s#VIDEO_ID/#$id/#g" "$V/Short.tsx"
cp "$ROOT"/shorts/dpay/brand/dpay-lockup-en.png "$ROOT"/shorts/dpay/brand/dpay-mark.png "$ROOT/video/public/$id/"
cp "$SK/voice/script_template.txt" "$ROOT/shorts/dpay/$id/script.txt"
cp "$SK/voice/make_voice.py" "$ROOT/shorts/dpay/$id/make_voice.py"
sed "s/VIDEO_ID/$id/g" "$SK/audio/sound_template.py" > "$ROOT/shorts/dpay/$id/audio/sound.py"
grep -qxF "shorts/dpay/$id/voice/*.mp3" "$ROOT/.gitignore" || echo "shorts/dpay/$id/voice/*.mp3" >> "$ROOT/.gitignore"
R=$ROOT/video/src/Root.tsx
grep -q "videos/$id/Short" "$R" || python3 - "$R" "$id" "$comp" "$FR" <<'PY'
import sys
p, i, c, fr = sys.argv[1:]
s = open(p).read()
imp = f'import {{ {c}, {fr} }} from "./videos/{i}/Short";\n'
k = s.index('export const Root'); s = s[:k] + imp + s[k:]
line = f'    <Composition id="{c}" component={{{c}}} durationInFrames={{{fr}}} fps={{30}} width={{1080}} height={{1920}} />\n'
k = s.index('    <Composition id="Test"') if '<Composition id="Test"' in s else s.rindex('  </>')
s = s[:k] + line + s[k:]
open(p, 'w').write(s)
PY
echo "scaffolded $comp in $V"
echo "next: fill LEDGER.md row (VARIETY.md check), write shorts/dpay/$id/script.txt, build set.ts from scratch"
