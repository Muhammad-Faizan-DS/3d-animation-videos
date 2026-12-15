# Soundtrack for "Screenshot Bhej Diya": Urdu voice (gain only) + the series' light desi score (plucked rabab-like
# lead, synthesized tabla, warm pad, glock in the DPay section; ducked under speech) + synthesized SFX (message pings,
# hammer on leather, tape, ticks, bonk, stars, chimes) + street / room ambience. All own synthesis (numpy + scipy, DSP
# helpers from the cartoon-3d-short skill). Master to -14 LUFS, <= -1 dBTP, 48 kHz stereo. Cues are film frames.
# usage: python3 sound.py <voice.wav> <out.wav>
import os
import sys
import numpy as np
from scipy import ndimage, signal

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../../../../.claude/skills/cartoon-3d-short/templates/audio"))
from dsp import SR, TAU, ns, tt, dbg, rng, lp, hp, bp, fades, modal, pan, st, place, widen, make_ir, convolve_st, read_wav, write_wav, integrated, true_peak, colored, smooth_noise, phase  # noqa: E402
from instruments import m2f, pluck, pad, glock, brass, timpani  # noqa: E402

FPS = 30
# optional 3rd arg: timemap.json (make_voice_el.py). Every cue below is written in story frames (the animation's own
# timeline); the map moves it onto the recorded voice's timeline, the same way the film is driven.
TM = None
if len(sys.argv) > 3:
    import json
    TM = json.load(open(sys.argv[3]))
    _A = np.array(TM["anchors"], dtype=float)
DUR = (TM["total"] if TM else 2218) / FPS
N = ns(DUR)
F = (lambda f: float(np.interp(f, _A[:, 0], _A[:, 1])) / FPS) if TM else (lambda f: f / FPS)  # noqa: E731  story frame -> seconds
R = rng(7)


# ================================================================ sound effects
def env_ad(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / d)


def engine(dur, f0, f1, amp, r):
    """two-stroke courier bike: pulse train at the firing rate, through a muffler resonance + intake noise"""
    n = ns(dur)
    t = np.arange(n) / SR
    f = f0 + (f1 - f0) * np.clip(t / dur, 0, 1) + 3 * smooth_noise(n, r, 4.0)
    ph = np.cumsum(f) / SR
    pulse = (np.mod(ph, 1.0) < 0.18).astype(float) - 0.18
    y = lp(pulse, 900, 2) + 0.35 * lp(np.sign(np.sin(TAU * ph * 2)), 1400, 2)
    y = y + bp(r.standard_normal(n), 400, 2500, 1) * 0.12
    y = y * (1 + 0.15 * np.sin(TAU * 11 * t))
    return fades(y * amp, 0.05, 0.25)


def whoosh(dur=0.45, lo=300, hi=2500, r=R):
    n = ns(dur)
    t = np.arange(n) / SR
    x = r.standard_normal(n)
    k = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    y = np.zeros(n)
    for i, (a, b) in enumerate([(lo, lo * 3), (lo * 2, hi)]):
        y += bp(x, a, b, 2) * (0.6 if i else 1.0)
    return fades(y * k * 0.5, 0.005, 0.05)


def ping(r=R):
    """message notification: two quick sine-bell notes"""
    out = np.zeros(ns(0.6))
    for i, (f, a) in enumerate([(1318.5, 0.7), (1760.0, 0.6)]):
        y = modal(0.5, [(f, 1.0, 0.18), (f * 2.01, 0.25, 0.05), (f * 3.0, 0.08, 0.02)], r)
        out[ns(i * 0.09): ns(i * 0.09) + len(y)] += a * y
    return fades(out * 0.5, 0.001, 0.05)


def chime(notes=(76, 79, 83, 88), gap=0.07, vel=0.6, r=R):
    out = np.zeros(ns(gap * len(notes) + 2.0))
    for i, m in enumerate(notes):
        y = glock(m2f(m), vel, r, 1.8)
        out[ns(i * gap): ns(i * gap) + len(y)] += y
    return out * 0.6


def knock_metal(r=R):
    """knuckles on a painted steel gate: short inharmonic ring + a dull thump"""
    y = modal(0.5, [(212, 0.8, 0.09), (431, 0.6, 0.07), (887, 0.45, 0.05), (1390, 0.3, 0.035), (2210, 0.18, 0.02)], r)
    n = len(y)
    t = np.arange(n) / SR
    y += lp(r.standard_normal(n), 600) * np.exp(-t / 0.012) * 0.9
    return fades(y * 0.55, 0.0005, 0.05)


def thud(r=R, f=85, amp=1.0):
    """cardboard box landing"""
    n = ns(0.35)
    t = np.arange(n) / SR
    y = np.sin(TAU * f * t * (1 + 0.4 * np.exp(-t / 0.02))) * np.exp(-t / 0.06)
    y += lp(r.standard_normal(n), 900) * np.exp(-t / 0.03) * 0.7
    y += bp(r.standard_normal(n), 1500, 4000) * np.exp(-t / 0.01) * 0.25
    return fades(y * 0.6 * amp, 0.0005, 0.05)


def bonk(r=R):
    """cartoon head bonk: hollow wood-block with a falling pitch"""
    y = modal(0.45, [(620, 1.0, 0.09), (1240 * 1.07, 0.35, 0.04), (1900, 0.15, 0.02)], r, glide=0.35, glide_tau=0.03)
    return fades(y * 0.7, 0.0005, 0.05) + np.pad(thud(r, 110, 0.8), (0, max(0, ns(0.45) - ns(0.35))))[: ns(0.45)]


def boing(dur=0.42, f0=220, f1=520, r=R):
    t = tt(dur)
    f = f0 + (f1 - f0) * (t / dur) ** 0.6
    f = f * (1 + 0.06 * np.sin(TAU * 18 * t) * np.exp(-t / 0.25))
    y = np.sin(phase(f)) + 0.3 * np.sin(2 * phase(f))
    return fades(y * np.exp(-t / 0.2) * 0.4, 0.002, 0.05)


def tape(dur=0.75, r=R):
    """packing tape pulled off the roll: crackling band noise with stick-slip bursts"""
    n = ns(dur)
    t = np.arange(n) / SR
    bursts = (smooth_noise(n, r, 60.0) > 0.1).astype(float)
    y = bp(r.standard_normal(n), 900, 5000, 2) * (0.35 + 0.65 * bursts)
    y *= np.minimum(1, t / 0.03) * np.minimum(1, (dur - t) / 0.08)
    return y * 0.35


def rustle(dur=0.5, r=R):
    """banknotes counted out"""
    n = ns(dur)
    y = np.zeros(n)
    for k in range(5):
        i = ns(k * dur / 5.5)
        b = hp(r.standard_normal(ns(0.07)), 2500) * np.exp(-np.arange(ns(0.07)) / SR / 0.02)
        y[i: i + len(b)] += b * (0.7 + 0.3 * r.random())
    return y * 0.25


def coin(r=R):
    return fades(modal(0.9, [(2794, 1.0, 0.25), (3520 * 1.02, 0.6, 0.2), (5274, 0.3, 0.1), (6640, 0.15, 0.05)], r) * 0.35, 0.0005, 0.08)


def phone_off(r=R):
    out = np.zeros(ns(0.9))
    for i, f in enumerate([880, 660, 440]):
        y = np.sin(TAU * f * tt(0.16)) * np.minimum(1, np.arange(ns(0.16)) / ns(0.005))
        out[ns(i * 0.22): ns(i * 0.22) + len(y)] += fades(y, 0.003, 0.02) * 0.25
    return out


def wah(r=R):
    """sad trombone-ish 'no': two falling brass notes"""
    out = np.zeros(ns(1.4))
    for i, (m, d, fall) in enumerate([(55, 0.28, 0.0), (52, 0.75, -1.0)]):
        y = brass(m2f(m), d, 0.55, r, "horn", scoop=-30, fall=fall)
        out[ns(i * 0.3): ns(i * 0.3) + len(y)] += y
    return lp(out, 2500) * 0.5


def stab(r=R):
    """'do do baar' hit: brass stab chord + timpani"""
    out = np.zeros(ns(2.2))
    for m in (50, 57, 62, 65):
        y = brass(m2f(m), 0.22, 0.9, r, "stab")
        out[: len(y)] += y * 0.35
    y = timpani(m2f(38), 0.9, r, 2.0)
    out[: len(y)] += y * 0.8
    return out * 0.7


def stars(dur=1.2, r=R):
    """twinkle circling the head"""
    out = np.zeros(ns(dur + 0.6))
    for k, m in enumerate([96, 100, 103, 100, 96, 100, 103, 100]):
        y = glock(m2f(m), 0.35, r, 0.5)
        i = ns(k * dur / 8)
        out[i: i + len(y)] += y
    return out * 0.25


def sparkle(r=R):
    return chime((84, 88, 91, 96), 0.05, 0.45, r) * 0.6


# ================================================================ ambience
def street_amb(n, r):
    """Karachi street bed: traffic rumble, far horns, a little chatter-band noise"""
    x = lp(colored(n, r, -1.0), 700, 2) * 0.12 + bp(colored(n, r, -0.5), 600, 2500, 1) * 0.03
    x *= 1 + 0.3 * smooth_noise(n, r, 0.3)
    t = np.arange(n) / SR
    for k in range(int(n / SR / 4)):
        t0 = k * 4 + r.uniform(0, 3)
        f = r.choice([392, 440, 523, 587])
        d = r.uniform(0.15, 0.45)
        i = ns(t0)
        if i + ns(d) >= n:
            break
        tt_ = np.arange(ns(d)) / SR
        h = (np.sign(np.sin(TAU * f * tt_)) * 0.5 + np.sin(TAU * f * 1.26 * tt_) * 0.5)
        x[i: i + ns(d)] += lp(h, 2000) * 0.025 * fades(np.ones(ns(d)), 0.02, 0.05)
    return widen(x, r, 14, 0.9)


def room_amb(n, r):
    """room tone: ceiling-fan hum + faint street through the window"""
    t = np.arange(n) / SR
    x = lp(colored(n, r, -1.0), 300, 2) * 0.05 + np.sin(TAU * 100 * t) * 0.004 + bp(colored(n, r, -0.5), 500, 1500, 1) * 0.008
    x *= 1 + 0.25 * np.sin(TAU * 2.1 * t)
    return widen(x, r, 9, 0.6)


STREET = [(0, 167), (1227, 1447), (1671, 1772), (1988, 2100)]


def ambience():
    s = street_amb(N, rng(11)) * dbg(-2)
    rm = room_amb(N, rng(12)) * dbg(-4)
    k = np.zeros(N)
    for a, b in STREET:
        k[ns(F(a)): ns(F(b))] = 1
    k = ndimage.uniform_filter1d(k, ns(0.04))
    end = np.ones(N)
    end[ns(F(2100)):] = 0
    end = ndimage.uniform_filter1d(end, ns(0.5))
    return (s * k + rm * (1 - k)) * end


# ================================================================ score
BPM = 96
BEAT = 60 / BPM
KAFI = [62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79]      # D dorian (raag Kafi feel)
MAJ = [62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79]       # D major (bright, the DPay turn)


def tabla_na(r, vel=0.6):
    """dayan 'na': ringing treble drum, strong 2nd/3rd harmonic-like modes"""
    f = 520
    y = modal(0.5, [(f, 1.0, 0.16), (f * 2.0, 0.55, 0.09), (f * 3.0, 0.3, 0.05), (f * 4.0, 0.15, 0.03), (f * 1.5, 0.12, 0.03)], r)
    n = len(y)
    y += hp(r.standard_normal(n), 2000) * np.exp(-np.arange(n) / SR / 0.004) * 0.4
    return fades(y * vel * 0.3, 0.0003, 0.05)


def tabla_ge(r, vel=0.7):
    """bayan 'ge': low boom with the palm-pressure pitch bend"""
    t = tt(0.6)
    f = 95 * (1 + 0.55 * np.exp(-t / 0.05)) * (1 + 0.12 * np.exp(-t / 0.25))
    y = np.sin(phase(f)) * np.exp(-t / 0.22) + 0.2 * np.sin(2 * phase(f)) * np.exp(-t / 0.08)
    return fades(y * vel * 0.45, 0.001, 0.05)


def tabla_ti(r, vel=0.4):
    n = ns(0.12)
    y = bp(r.standard_normal(n), 1800, 6000) * np.exp(-np.arange(n) / SR / 0.012)
    return y * vel * 0.25


def place_m(buf, x, t, g=1.0, p=0.0):
    place(buf, pan(x, p) if np.ndim(x) == 1 else x, t, g)


def score():
    out = np.zeros((2, N))
    r = rng(21)
    # sections (seconds): hook, story groove, deadpan, stop, golden explainer, DPay lift, end chord
    S_HOOK, S_STORY, S_DEAD, S_STOP, S_GOLD, S_DPAY, S_END = 0.0, F(167), F(1052), F(1138), F(1227), F(1611), F(2100)
    # tabla keherwa-ish groove: ge . na ti | na ge na ti
    pat = [("ge", 0.0), ("na", 0.5), ("ti", 0.75), ("na", 1.0), ("ge", 1.5), ("na", 2.0), ("ti", 2.5), ("na", 3.0), ("ti", 3.5)]

    def groove(t0, t1, vel=0.8):
        bar = 4 * BEAT
        k = 0
        while t0 + k * bar < t1 - 0.05:
            for s, b in pat:
                tm = t0 + k * bar + b * BEAT
                if tm >= t1:
                    break
                v = vel * (0.85 + 0.3 * r.random())
                y = tabla_ge(r, v) if s == "ge" else tabla_na(r, v) if s == "na" else tabla_ti(r, v)
                place_m(out, y, tm + r.normal(0, 0.006), 1.0, -0.15 if s == "ge" else 0.2)
            k += 1

    def bassline(t0, t1, scale, vel=0.6):
        roots = [0, 0, 3, 4] if scale is KAFI else [0, 4, 5, 3]
        bar = 4 * BEAT
        k = 0
        while t0 + k * bar < t1 - 0.05:
            root = scale[roots[k % 4]] - 24
            for b, d in [(0, 0), (1.5, 7), (2, 0), (3, 7)]:
                tm = t0 + k * bar + b * BEAT
                if tm < t1:
                    place_m(out, pluck(m2f(root + (d if d == 0 else 7)), vel, r, 0.8, 0.35), tm, 0.55, -0.1)
            k += 1

    def melody(t0, t1, scale, phrase, vel=0.55, octave=0):
        bar = 4 * BEAT
        k = 0
        while t0 + k * 2 * bar < t1 - 0.3:
            for (deg, b, d) in phrase:
                tm = t0 + k * 2 * bar + b * BEAT
                if tm < t1 - 0.1:
                    y = pluck(m2f(scale[deg] + 12 * octave), vel * (0.9 + 0.2 * r.random()), r, 0.9 + d, 0.75, 0.12)
                    place_m(out, y, tm, 0.8, 0.25)
            k += 1

    A = [(4, 0, 0), (5, 0.5, 0), (4, 1, 0), (2, 1.5, 0.2), (3, 2.5, 0), (2, 3, 0), (0, 3.5, 0.4), (1, 5, 0), (2, 5.5, 0), (4, 6, 0.5)]
    B = [(7, 0, 0), (6, 0.5, 0), (4, 1, 0), (5, 2, 0), (4, 2.5, 0), (2, 3, 0.3), (4, 4, 0), (7, 4.5, 0), (9, 5, 0.6), (7, 6.5, 0)]
    # hook: plucks only, then a tabla pickup
    melody(S_HOOK + 0.2, S_STORY - 0.3, KAFI, A, 0.45)
    groove(S_HOOK + 4 * BEAT * 2, S_STORY, 0.45)
    # story
    groove(S_STORY, S_DEAD, 0.8)
    bassline(S_STORY, S_DEAD, KAFI, 0.55)
    melody(S_STORY, S_DEAD, KAFI, A, 0.5)
    melody(S_STORY + 8 * BEAT * 2, S_DEAD, KAFI, B, 0.35, 1)
    # deadpan: bass + soft tabla, then a full stop on "Buri khabar"
    bassline(S_DEAD, S_STOP - 0.1, KAFI, 0.45)
    groove(S_DEAD, S_STOP - 0.1, 0.45)
    # golden explainer: pad + slow plucks
    for i, ch in enumerate([[50, 57, 62, 65], [48, 55, 60, 64], [46, 53, 58, 62], [45, 52, 57, 61]]):
        tm = S_GOLD - 0.4 + i * 2 * BEAT * 2
        if tm < S_DPAY:
            place(out, pad([m2f(m) for m in ch], min(4 * BEAT, S_DPAY - tm), 0.35, r, 0.5, 0.8, 900), tm, 0.12)
    melody(S_GOLD + 0.3, S_DPAY - 0.4, KAFI, [(0, 0, 0.5), (2, 2, 0.5), (4, 4, 0.8)], 0.4)
    # the DPay lift (major, glock doubling) to the end card
    groove(S_DPAY, S_END, 0.75)
    bassline(S_DPAY, S_END, MAJ, 0.55)
    melody(S_DPAY, S_END, MAJ, A, 0.5)
    melody(S_DPAY + 8 * BEAT, S_END, MAJ, B, 0.4, 1)
    for i in range(int((S_END - S_DPAY) / (2 * BEAT))):
        tm = S_DPAY + i * 2 * BEAT
        place_m(out, glock(m2f(MAJ[[7, 9, 8, 7][i % 4]] + 12), 0.3, r, 1.2), tm, 0.25, 0.4)
    # end card: final chord + chime
    place(out, pad([m2f(m) for m in (50, 57, 62, 66, 69)], 2.0, 0.5, r, 0.05, 1.0, 1200), S_END, 0.18)
    place_m(out, chime((74, 78, 81, 86), 0.06, 0.6, r), S_END + 0.05, 0.6)
    place_m(out, tabla_ge(r, 0.9), S_END, 1.0)
    return out


# ================================================================ sfx timeline (frames)
def blip(f0=2200, r=R):
    """a tiny UI tick"""
    return modal(0.12, [(f0, 1.0, 0.025), (f0 * 2.3, 0.3, 0.01)], r) * 0.5


def hammer(r=R):
    """mallet on leather over a steel last: dull thud + a short ring"""
    y = thud(r, 140, 0.55)
    k = knock_metal(r) * 0.3
    out = np.zeros(max(len(y), len(k)))
    out[: len(y)] += y
    out[: len(k)] += k
    return out


def sfx():
    out = np.zeros((2, N))
    r = rng(31)
    P = lambda x, f, g=1.0, p=0.0: place_m(out, x, F(f), g, p)  # noqa: E731
    # hook: paper flutter of falling pictures
    for f in (10, 48, 88, 126):
        P(rustle(0.45, r), f, 0.45, 0.3 if f % 2 else -0.3)
    # whooshes on the flash and the big cuts
    for f, g in [(165, 0.5), (444, 0.3), (613, 0.3), (875, 0.35), (1225, 0.4), (1445, 0.3), (1669, 0.35), (1986, 0.45)]:
        P(whoosh(0.4, 250, 2600, r), f, g)
    # phone inserts slide in
    for f in (349, 516, 734, 934, 1341, 1611, 1713, 1772, 1912):
        P(whoosh(0.25, 800, 5000, r), f - 2, 0.25)
    # the page that never stops: notifications
    for f, p in [(322, 0.1), (380, -0.2), (392, 0.2), (410, -0.1), (416, 0.25), (422, -0.25), (428, 0.1)]:
        P(ping(r), f, 0.55, p)
    # Price? DM. Account number. ...the screenshot
    for f, p in [(446, -0.3), (469, 0.3), (487, -0.2), (540, 0.0)]:
        P(ping(r), f, 0.7, p)
    P(sparkle(r), 575, 0.45)
    # hammering boots
    for k in range(9):
        f = 202 + 12 + 14 * k
        if f < 320:
            P(hammer(r), f, 0.8, -0.1)
    for k in range(4):
        f = 1522 + 9 + 11 * k
        if f < 1564:
            P(hammer(r), f, 0.8, -0.1)
    # packing
    P(tape(0.6, r), 622, 0.8, -0.1)
    P(thud(r, 90, 0.5), 650, 0.6)
    # one more, one more
    for f in (662, 690, 712, 720, 726, 731):
        P(ping(r), f, 0.6, 0.2 if f % 2 else -0.2)
    # the gallery counting up to forty
    for f in range(736, 782, 2):
        P(blip(2400, r), f, 0.35)
    P(stab(r), 812, 0.7)
    # Saturday count in the bank app, the three that never came
    for f in range(936, 966, 2):
        P(blip(1800, r), f, 0.3)
    P(wah(r), 988, 0.55)
    P(stab(r), 987, 0.6)
    # good news / bad news
    P(sparkle(r), 1082, 0.5, 0.2)
    P(bonk(r), 1138, 0.9)
    P(stars(1.4, r), 1180, 0.7)
    # a picture of money
    P(boing(0.3, 300, 560, r), 1250, 0.5, 0.2)
    P(sparkle(r), 1290, 0.5, 0.2)
    P(chime((76, 79, 83), 0.07, 0.5, r), 1389, 0.45)
    # a dozen bank apps
    for i in range(6):
        P(ping(r), 1452 + 9 * i, 0.5, -0.4 + 0.16 * i)
    P(stab(r), 1564, 0.8)
    P(stars(1.2, r), 1572, 0.6)
    # the DPay link, the payment, the confirmation
    P(ping(r), 1625, 0.7)
    P(coin(r), 1740, 0.6)
    P(chime((79, 83, 86, 91), 0.06, 0.6, r), 1800, 0.6)
    P(sparkle(r), 1869, 0.6)
    P(sparkle(r), 1914, 0.4, 0.2)
    # end: logo
    P(chime((86, 90, 93, 98), 0.05, 0.5, r), 2104, 0.4)
    return out


# ================================================================ mix
def limiter(x, ceil_db=-1.0, look=0.003, rel=0.08):
    c = dbg(ceil_db)
    n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    kr = 1 - np.exp(-1 / (rel * SR))
    g2 = np.empty_like(g1)
    g = 1.0
    for k in range(n):
        g = min(g1[k], g + (1 - g) * kr)
        g2[k] = g
    g3 = np.minimum(ndimage.uniform_filter1d(g2, 2 * La + 1, mode="nearest"), 1.0)
    return x * g3[None, :]


def main():
    vpath, opath = sys.argv[1], sys.argv[2]
    v, sr = read_wav(vpath)
    assert sr == SR, sr
    voice = np.zeros((2, N))
    vv = v[0] if v.shape[0] == 1 else v.mean(0)
    voice[:, : min(N, len(vv))] = vv[:N]
    music, fx, amb = score(), sfx(), ambience()
    # a little room on the score
    ir = make_ir(1.1, 5)
    music = 0.85 * music + 0.25 * convolve_st(music, ir)[:, :N]
    # duck the score under speech (fast attack, slow release), -9 dB
    env = np.abs(hp(vv, 120))
    env = np.pad(env, (0, max(0, N - len(env))))[:N]
    env = ndimage.maximum_filter1d(env, ns(0.08))
    env = ndimage.uniform_filter1d(env, ns(0.25))
    speak = np.clip(env / (np.percentile(env[env > 0], 60) + 1e-9), 0, 1)
    duck = dbg(-9 * speak)
    vl = integrated(voice)
    music_g = dbg(-14 - integrated(music)) if np.isfinite(integrated(music)) else 1.0
    music *= music_g * duck[None, :]
    print(f"levels: music {integrated(music):.1f}, sfx {integrated(fx):.1f}, amb {integrated(amb):.1f} LUFS")
    mix = voice * dbg(-16 - vl) + music * dbg(-8) + fx * dbg(-5) + amb * dbg(3)
    mix = mix * dbg(-14 - integrated(mix))
    mix = limiter(mix, -1.0)
    print(f"voice {vl:.1f} LUFS in; mix {integrated(mix):.2f} LUFS, true peak {true_peak(mix):.2f} dBTP, {mix.shape[1] / SR:.2f} s")
    write_wav(opath, mix, 24)
    for name, x in (("music", music), ("sfx", fx), ("amb", amb)):
        write_wav(os.path.join(os.path.dirname(opath), f"stem_{name}.wav"), x, 24)


if __name__ == "__main__":
    main()
