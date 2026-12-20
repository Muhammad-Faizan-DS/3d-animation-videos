"""Repeatable eight-beat themes. Run with an episode ID and output directory to audition."""
from hashlib import sha256
from pathlib import Path
import random

from scorelib import BPM, score
from dsp import SR, write_wav


def theme(episode, choice=0):
    seed = int.from_bytes(sha256(episode.encode()).digest()[:4], "big")
    r = random.Random(seed)
    palettes = r.sample(list(BPM), 3)
    keys = r.sample(range(57, 67), 3)
    offsets = r.sample(range(-8, 9), 3)
    rhythms = [(0, 1, 1.5, 3), (0, .5, 1.5, 2, 3.5), (0, .75, 2, 2.5, 3)]
    r.shuffle(rhythms)
    palette = palettes[choice]
    r.seed(seed + choice)
    # A question and a related answer resolving to the tonic.
    beats = rhythms[choice]
    notes = r.sample(range(7), len(beats))
    answer = notes[:2] + r.sample(range(1, 7), len(beats) - 3) + [0]
    melody = [(degree, bar * 4 + beat, .25 if beat == beats[-1] else 0)
              for bar, phrase in enumerate((notes, answer))
              for degree, beat in zip(phrase, beats)]
    return palette, keys[choice], BPM[palette] + offsets[choice], seed + choice, melody


if __name__ == "__main__":
    import sys
    episode, folder = sys.argv[1:]
    Path(folder).mkdir(parents=True, exist_ok=True)
    for i in range(3):
        palette, key, bpm, seed, melody = theme(episode, i)
        print(i, palette, key, bpm, melody)
        audio = score(palette, 12 * SR, [(0, 4, "hook"), (4, 12, "groove")],
                      seed, key, bpm, melody)
        write_wav(str(Path(folder) / f"theme-{i}.wav"), audio / max(abs(audio).max(), .01) * .8)
