# Music palettes for DPay Urdu shorts. Every video picks a DIFFERENT palette (or a new variant of one, with a new key, bpm
# and melody) than the last video in LEDGER.md. All synthesized here; no samples.
#
#   score(palette, N, sections, seed, key=62, bpm=None, melody=None) -> (2, N) stereo
#   sections: [(t0_s, t1_s, mode)], mode in:
#     "hook"  sparse, a riff that grabs the ear      "groove" full band under the story
#     "low"   bass + soft perc (deadpan, tension)    "stop"   silence (a comedic stop or a record scratch)
#     "warm"  pad + slow notes (the explainer)        "lift"   major, bright, full (the DPay turn)
#     "end"   final chord + chime (end card)
#   palettes: "desi" (tabla + rabab-like pluck), "lofi" (brush kit, vibes, warm pad), "chip" (8-bit square lead, pulse
#   bass, noise hats), "dhol" (bhangra dhol + brass stabs), "synth" (four-on-the-floor, saw arps, wide pad),
#   "qawwali" (hand claps, harmonium-like pad, call-and-answer pluck).
import numpy as np
from dsp import SR, TAU, ns, tt, dbg, rng, lp, hp, bp, fades, modal, pan, place, phase
from instruments import m2f, pluck, pad, glock, brass, vibes, snare, cymbal
from sfxlib import chime

MINOR = [0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17]     # dorian
MAJOR = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17]
BPM = {"desi": 96, "lofi": 82, "chip": 140, "dhol": 104, "synth": 112, "qawwali": 92}
MEL_A = [(4, 0, 0), (5, 0.5, 0), (4, 1, 0), (2, 1.5, 0.2), (3, 2.5, 0), (2, 3, 0), (0, 3.5, 0.4), (1, 5, 0), (2, 5.5, 0), (4, 6, 0.5)]


def _pm(buf, x, t, g=1.0, p=0.0):
    place(buf, pan(x, p) if np.ndim(x) == 1 else x, t, g)


# ---------------------------------------------------------------- voices
def tabla_na(r, vel=0.6):
    f = 520
    y = modal(0.5, [(f, 1.0, 0.16), (f * 2.0, 0.55, 0.09), (f * 3.0, 0.3, 0.05), (f * 4.0, 0.15, 0.03)], r)
    y += hp(r.standard_normal(len(y)), 2000) * np.exp(-np.arange(len(y)) / SR / 0.004) * 0.4
    return fades(y * vel * 0.3, 0.0003, 0.05)


def tabla_ge(r, vel=0.7):
    t = tt(0.6)
    f = 95 * (1 + 0.55 * np.exp(-t / 0.05)) * (1 + 0.12 * np.exp(-t / 0.25))
    return fades((np.sin(phase(f)) * np.exp(-t / 0.22) + 0.2 * np.sin(2 * phase(f)) * np.exp(-t / 0.08)) * vel * 0.45, 0.001, 0.05)


def hat(r, vel=0.4, dur=0.06):
    n = ns(dur)
    return hp(r.standard_normal(n), 7000) * np.exp(-np.arange(n) / SR / (dur / 4)) * vel * 0.3


def kick(r, vel=0.8, f0=55):
    t = tt(0.4)
    f = f0 * (1 + 2.5 * np.exp(-t / 0.025))
    return fades(np.sin(phase(f)) * np.exp(-t / 0.15) * vel * 0.8, 0.0005, 0.03)


def clap(r, vel=0.6):
    n = ns(0.25)
    e = np.zeros(n)
    for k, d in enumerate((0, 0.011, 0.022)):
        i = ns(d)
        e[i:] += np.exp(-np.arange(n - i) / SR / (0.006 if k < 2 else 0.06))
    return bp(r.standard_normal(n), 900, 4000, 2) * e * vel * 0.35


def dhol(r, vel=0.8, low=True):
    t = tt(0.5)
    if low:
        f = 80 * (1 + 0.6 * np.exp(-t / 0.04))
        y = np.sin(phase(f)) * np.exp(-t / 0.2) + 0.3 * bp(r.standard_normal(len(t)), 100, 400) * np.exp(-t / 0.03)
    else:
        y = modal(0.3, [(380, 1, 0.07), (760, 0.4, 0.04)], r)
        y = np.pad(y, (0, len(t) - len(y)))
        y += hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.01) * 0.5
    return fades(y * vel * 0.5, 0.0005, 0.04)


def square(f, dur, vel=0.5, duty=0.25, vib=0.0):
    t = tt(dur)
    ph = np.cumsum(f * (1 + vib * np.sin(TAU * 5.5 * t))) / SR
    y = ((np.mod(ph, 1.0) < duty).astype(float) - duty)
    return fades(lp(y, 6000) * vel * 0.25, 0.003, min(0.05, dur / 3))


def saw(f, dur, vel=0.5, cut=2500):
    t = tt(dur)
    y = sum(((np.mod(f * (1 + d) * t, 1.0) * 2 - 1)) for d in (-0.004, 0, 0.005)) / 3
    return fades(lp(y, cut, 2) * vel * 0.3, 0.005, min(0.08, dur / 3))


def harmonium(freqs, dur, vel=0.5):
    t = tt(dur)
    y = sum(np.sign(np.sin(TAU * f * t)) * 0.5 + np.sin(TAU * f * 2 * t) * 0.3 for f in freqs) / len(freqs)
    y *= 1 + 0.08 * np.sin(TAU * 4.5 * t)
    return fades(lp(y, 1800, 2) * vel * 0.25, 0.15, 0.3)


# ---------------------------------------------------------------- score
def score(palette, N, sections, seed=21, key=62, bpm=None, melody=None):
    out = np.zeros((2, N))
    r = rng(seed)
    bpm = bpm or BPM[palette]
    B = 60 / bpm
    bar = 4 * B
    mel = melody or MEL_A

    def note(scale, deg, octv=0):
        return m2f(key + scale[deg % len(scale)] + 12 * (octv + deg // len(scale)))

    def loop(t0, t1, length, fn):
        k = 0
        while t0 + k * length < t1 - 0.05:
            fn(t0 + k * length, k)
            k += 1

    def lead(t0, t1, scale, vel, octv=0, voice=None):
        def ph(s, k):
            for deg, b, d in mel:
                tm = s + b * B
                if tm < t1 - 0.1:
                    f = note(scale, deg, octv)
                    if voice == "square":
                        y = square(f, B * (0.5 + d), vel, 0.25, 0.006)
                    elif voice == "vibes":
                        y = vibes(f, vel, r, 1.2 + d)
                    elif voice == "saw":
                        y = saw(f, B * (0.45 + d), vel, 3000)
                    else:
                        y = pluck(f, vel * (0.9 + 0.2 * r.random()), r, 0.9 + d, 0.75, 0.12)
                    _pm(out, y, tm, 0.8, 0.25)
        loop(t0, t1, 2 * bar, ph)

    def bass(t0, t1, scale, vel, voice="pluck"):
        roots = [0, 0, 3, 4] if scale is MINOR else [0, 4, 5, 3]

        def br(s, k):
            f = note(scale, roots[k % 4], -2)
            for b in (0, 1.5, 2, 3):
                tm = s + b * B
                if tm < t1:
                    y = square(f, B * 0.45, vel, 0.5) if voice == "square" else saw(f, B * 0.8, vel, 600) if voice == "saw" else pluck(f, vel, r, 0.8, 0.35)
                    _pm(out, y, tm, 0.55, -0.1)
        loop(t0, t1, bar, br)

    def drums(t0, t1, vel):
        def bt(s, k):
            if palette == "desi":
                for sname, b in [("ge", 0), ("na", .5), ("ti", .75), ("na", 1), ("ge", 1.5), ("na", 2), ("ti", 2.5), ("na", 3), ("ti", 3.5)]:
                    y = tabla_ge(r, vel) if sname == "ge" else tabla_na(r, vel) if sname == "na" else hat(r, vel * 0.6, 0.1)
                    _pm(out, y, s + b * B + r.normal(0, 0.006), 1, -0.15 if sname == "ge" else 0.2)
            elif palette == "dhol":
                for b, low in [(0, True), (0.75, False), (1, False), (1.5, True), (2, True), (2.75, False), (3, False), (3.5, False)]:
                    _pm(out, dhol(r, vel * (0.85 + 0.3 * r.random()), low), s + b * B, 1, -0.1 if low else 0.15)
            elif palette == "qawwali":
                for b in (0, 1.5, 2, 3):
                    _pm(out, tabla_ge(r, vel * 0.8), s + b * B, 0.8, -0.1)
                for b in (1, 3):
                    for d in (0, 0.02, 0.035):
                        _pm(out, clap(r, vel * 0.7), s + b * B + d + r.normal(0, 0.004), 0.7, r.uniform(-0.6, 0.6))
            else:  # lofi / chip / synth kits
                kb = (0, 1, 2, 3) if palette == "synth" else (0, 2.5) if palette == "lofi" else (0, 2)
                for b in kb:
                    _pm(out, kick(r, vel), s + b * B, 1)
                for b in (1, 3):
                    y = snare(vel * 0.6, r, 0.3, 1.0, 0.6) if palette == "lofi" else clap(r, vel) if palette == "synth" else hat(r, vel, 0.12)
                    _pm(out, y, s + b * B + (0.02 if palette == "lofi" else 0), 0.7)
                for i in range(8):
                    _pm(out, hat(r, vel * (0.5 if i % 2 else 0.8)), s + i * B / 2 + (0.03 * (i % 2) if palette == "lofi" else 0), 0.5, 0.3)
        loop(t0, t1, bar, bt)

    lead_voice = {"chip": "square", "lofi": "vibes", "synth": "saw"}.get(palette)
    bass_voice = {"chip": "square", "synth": "saw"}.get(palette, "pluck")
    for t0, t1, mode in sections:
        if mode == "hook":
            lead(t0 + 0.1, t1, MINOR, 0.45, 0, lead_voice)
            drums(t0 + 2 * bar, t1, 0.45)
        elif mode == "groove":
            drums(t0, t1, 0.8)
            bass(t0, t1, MINOR, 0.55, bass_voice)
            lead(t0, t1, MINOR, 0.5, 0, lead_voice)
        elif mode == "low":
            bass(t0, t1 - 0.1, MINOR, 0.45, bass_voice)
            drums(t0, t1 - 0.1, 0.4)
        elif mode == "warm":
            chords = [[0, 4, 7], [-2, 3, 7], [-4, 0, 5], [-5, 0, 4]]
            for i in range(int((t1 - t0) / (2 * bar)) + 1):
                tm = t0 + i * 2 * bar
                if tm < t1 - 0.3:
                    fs = [m2f(key - 12 + c) for c in chords[i % 4]]
                    y = harmonium(fs, min(2 * bar, t1 - tm), 0.6) if palette in ("qawwali", "desi") else pad(fs, min(2 * bar, t1 - tm), 0.35, r, 0.5, 0.8, 900)
                    place(out, y if np.ndim(y) == 2 else pan(y, 0), tm, 0.25)
        elif mode == "lift":
            drums(t0, t1, 0.75)
            bass(t0, t1, MAJOR, 0.55, bass_voice)
            lead(t0, t1, MAJOR, 0.5, 0, lead_voice)
            for i in range(int((t1 - t0) / (2 * B))):
                _pm(out, glock(note(MAJOR, [7, 9, 8, 7][i % 4], 1), 0.3, r, 1.2), t0 + i * 2 * B, 0.25, 0.4)
            if palette == "dhol":
                for i in range(int((t1 - t0) / bar)):
                    _pm(out, brass(note(MAJOR, 4, 0), B * 0.4, 0.7, r, "stab"), t0 + i * bar + 1.5 * B, 0.3)
        elif mode == "end":
            fs = [m2f(key - 12 + c) for c in (0, 7, 12, 16, 19)]
            place(out, pad(fs, 2.0, 0.5, r, 0.05, 1.0, 1200), t0, 0.18)
            _pm(out, chime(tuple(key + 12 + c for c in (0, 4, 7, 12)), 0.06, 0.6, r), t0 + 0.05, 0.6)
            _pm(out, tabla_ge(r, 0.9) if palette in ("desi", "qawwali") else dhol(r, 0.9) if palette == "dhol" else kick(r, 0.9), t0, 1)
        # "stop": nothing
    return out
