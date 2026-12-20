# Soundtrack for VIDEO_ID. Copied by new_video.sh; EDIT the CUES / SECTIONS / BEDS below for this video only.
# Voice (gain only) + a synthesized score (scorelib palette; pick one NOT used by the previous video, see LEDGER.md)
# + synthesized SFX (sfxlib) + ambience beds. Masters to -14 LUFS, <= -1 dBTP, 48 kHz stereo 24-bit.
# usage: python3 sound.py ../voice/voice.wav ../../../../video/public/VIDEO_ID/audio.wav
# Times are FILM FRAMES (30 fps), the same numbers as T in video/src/videos/VIDEO_ID/story.ts.
import json
import os
import sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../../../../.claude/skills/dpay-urdu-short/templates/audio"))
from dsp import SR, ns, rng, read_wav, write_wav, integrated, true_peak  # noqa: E402
import sfxlib as X  # noqa: E402
from scorelib import score  # noqa: E402
from themes import theme

FPS = 30
F = lambda f: f / FPS  # noqa: E731
SUBS = json.load(open(os.path.join(HERE, "../voice/subs.json")))
TOTAL = int(SUBS.get("total_frames", round((SUBS["subs"][-1]["e"] + 4.5) * FPS)))  # keep in step with story.ts TOTAL
END_AT = TOTAL - 120                                   # end card frame (story.ts END_AT)
N = ns(TOTAL / FPS)

# ---------------------------------------------------------------- music (edit)
CHOICE = 0  # audition 0, 1, 2 with themes.py before choosing
PALETTE, KEY, BPM, SEED, MELODY = theme("VIDEO_ID", CHOICE)
SECTIONS = [                                            # (frame0, frame1, mode)
    (0, 90, "hook"),
    (90, END_AT - 300, "groove"),
    (END_AT - 300, END_AT - 290, "stop"),               # a comedic stop before the turn
    (END_AT - 290, END_AT, "lift"),                     # the DPay turn
    (END_AT, TOTAL, "end"),
]

# ---------------------------------------------------------------- ambience (edit: match THIS video's sets)
BEDS = [(0, TOTAL - 60, "room")]                        # (frame0, frame1, kind)
KINDS = {"room": X.room_amb, "street": X.street_amb, "night": X.night_amb, "bazaar": X.bazaar_amb}

# ---------------------------------------------------------------- sfx (edit): (frame, fn-name, gain, pan[, kwargs])
# every hard cut gets a whoosh; every sticker slam gets a stab / vine_boom; every phone state change gets a blip/ping.
CUES = [
    (2, "vine_boom", 0.5, 0),
    (88, "whoosh", 0.4, 0),
    (END_AT - 300, "record_scratch", 0.6, 0),
    (END_AT - 120, "ping", 0.7, 0),
    (END_AT - 60, "chime", 0.6, 0),
    (END_AT + 4, "chime", 0.4, 0, {"notes": (86, 90, 93, 98), "gap": 0.05}),
]


def sfx():
    out = np.zeros((2, N))
    r = rng(31)
    for c in CUES:
        f, name, g, p = c[:4]
        kw = c[4] if len(c) > 4 else {}
        X.place(out, X.pan(getattr(X, name)(r=r, **kw), p), F(f), g)
    return out


def main():
    vpath, opath = sys.argv[1], sys.argv[2]
    v, sr = read_wav(vpath)
    assert sr == SR, sr
    vv = v[0] if v.shape[0] == 1 else v.mean(0)
    music = score(PALETTE, N, [(F(a), F(b), m) for a, b, m in SECTIONS], SEED, KEY, BPM, MELODY)
    amb = X.beds(N, [(F(a), F(b), k) for a, b, k in BEDS], KINDS)
    mix, stems = X.master(vv, music, sfx(), amb)
    print(f"mix {integrated(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, {mix.shape[1] / SR:.2f} s")
    os.makedirs(os.path.dirname(os.path.abspath(opath)), exist_ok=True)
    write_wav(opath, mix, 24)
    for name, x in stems.items():
        write_wav(os.path.join(HERE, f"stem_{name}.wav"), x, 24)


if __name__ == "__main__":
    main()
