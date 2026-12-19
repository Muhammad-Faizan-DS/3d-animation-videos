# Shared SFX + ambience + mastering for DPay Urdu shorts. Own synthesis (numpy + scipy), built on dsp.py / instruments.py
# from the MIT-licensed cartoon-3d-short skill (see LICENSE-original-cartoon-3d-short). Every function returns a mono
# numpy array at SR unless noted. Per-video sound.py imports from here; it never copies another video's sound.py.
import numpy as np
from scipy import ndimage, signal
from dsp import SR, TAU, ns, tt, dbg, rng, lp, hp, bp, fades, modal, pan, st, place, widen, colored, smooth_noise, phase  # noqa: F401
from instruments import m2f, pluck, pad, glock, brass, timpani, snare, cymbal, vibes, musicbox  # noqa: F401

R = rng(7)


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



def blip(f0=2200, r=R):
    """a tiny UI tick"""
    return modal(0.12, [(f0, 1.0, 0.025), (f0 * 2.3, 0.3, 0.01)], r) * 0.5


def typing(dur=1.0, r=R):
    """phone keyboard taps"""
    out = np.zeros(ns(dur))
    t = 0.0
    while t < dur - 0.05:
        b = blip(r.uniform(2600, 3400), r) * r.uniform(0.3, 0.6)
        i = ns(t)
        out[i: i + len(b)] += b[: len(out) - i]
        t += r.uniform(0.07, 0.16)
    return out


def record_scratch(r=R):
    """meme 'record scratch' freeze"""
    n = ns(0.45)
    t = np.arange(n) / SR
    f = 900 * (1 - 0.8 * t / 0.45) * (1 + 0.4 * np.sin(TAU * 9 * t))
    y = bp(r.standard_normal(n), 400, 4000, 2) * 0.6 + np.sin(phase(f)) * 0.3
    return fades(y * np.exp(-t / 0.25), 0.002, 0.05)


def vine_boom(r=R):
    """the meme boom: deep sine drop + click"""
    t = tt(1.2)
    f = 70 * (1 + 1.5 * np.exp(-t / 0.03))
    y = np.sin(phase(f)) * np.exp(-t / 0.45) + 0.4 * np.tanh(3 * np.sin(phase(f))) * np.exp(-t / 0.12)
    return fades(y * 0.9, 0.0005, 0.1)


def cash_register(r=R):
    return np.concatenate([knock_metal(r) * 0.4, np.zeros(ns(0.04)), chime((84, 88), 0.05, 0.7, r)])


def crowd_gasp(r=R):
    n = ns(0.8)
    t = np.arange(n) / SR
    y = bp(colored(n, r, -0.3), 500, 3000, 2) * np.sin(np.pi * np.clip(t / 0.8, 0, 1)) ** 0.5
    return fades(y * 0.4, 0.02, 0.3)


# ================================================================ ambience beds (pick ones that fit the video's sets)
def street_amb(n, r):
    """busy street: traffic rumble, far horns"""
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


def night_amb(n, r):
    """night: crickets + far dogs + soft wind"""
    t = np.arange(n) / SR
    x = lp(colored(n, r, -1.0), 400, 2) * 0.03
    chirp = (np.sin(TAU * 4300 * t) * (np.sin(TAU * 14 * t) > 0.6) * (0.5 + 0.5 * np.sin(TAU * 0.7 * t)))
    x += chirp * 0.006
    return widen(x, r, 11, 0.8)


def bazaar_amb(n, r):
    """bazaar: dense chatter band + clinks"""
    x = bp(colored(n, r, -0.4), 300, 3000, 2) * 0.06 * (1 + 0.4 * smooth_noise(n, r, 0.8))
    for k in range(int(n / SR * 1.5)):
        i = int(r.uniform(0, n - ns(0.3)))
        c = modal(0.25, [(r.uniform(2500, 4200), 1, 0.06)], r) * 0.02
        x[i: i + len(c)] += c[: n - i]
    return widen(x, r, 17, 0.9)


def beds(n, spans, kinds, r_seed=11, fade=0.04):
    """crossfade ambience beds over time. spans: [(t0_s, t1_s, kind)], kinds: {name: fn}"""
    out = np.zeros((2, n))
    for name, fn in kinds.items():
        k = np.zeros(n)
        for a, b, kk in spans:
            if kk == name:
                k[ns(a): ns(b)] = 1
        if k.any():
            k = ndimage.uniform_filter1d(k, ns(fade))
            out += fn(n, rng(r_seed + hash(name) % 97)) * k[None, :]
    return out


# ================================================================ mastering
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



def master(voice_mono, music, fx, amb, duck_db=-9.0, music_db=-8.0, fx_db=-5.0, amb_db=3.0):
    """voice at -16 LUFS rel, score ducked under speech, whole mix to -14 LUFS / -1 dBTP. returns (mix, stems)"""
    from dsp import integrated, make_ir, convolve_st
    N = music.shape[1]
    voice = np.zeros((2, N))
    voice[:, : min(N, len(voice_mono))] = voice_mono[:N]
    ir = make_ir(1.1, 5)
    music = 0.85 * music + 0.25 * convolve_st(music, ir)[:, :N]
    env = np.abs(hp(voice_mono, 120))
    env = np.pad(env, (0, max(0, N - len(env))))[:N]
    env = ndimage.uniform_filter1d(ndimage.maximum_filter1d(env, ns(0.08)), ns(0.25))
    speak = np.clip(env / (np.percentile(env[env > 0], 60) + 1e-9), 0, 1)
    vl = integrated(voice)
    if np.isfinite(integrated(music)):
        music = music * dbg(-14 - integrated(music))
    music = music * dbg(duck_db * speak)[None, :]
    mix = voice * dbg(-16 - vl) + music * dbg(music_db) + fx * dbg(fx_db) + amb * dbg(amb_db)
    mix = limiter(mix * dbg(-14 - integrated(mix)), -1.0)
    return mix, {"music": music, "sfx": fx, "amb": amb}
