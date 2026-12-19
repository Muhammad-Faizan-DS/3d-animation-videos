# Soundtrack for "DM for Price": Urdu voice + fresh lo-fi marimba/pluck groove (distinct from videos 1-3)
# + synthesized SFX (pings, bubble pops, camera shutter, lane whoosh, Seen sting, poofs, 2am clock ticks,
# typing clicks, swipe whoosh, DPay confirm chime, heart pops) + night kitchen / inbox ambience.
# Mastered to -14 LUFS, <= -1 dBTP, 48 kHz stereo.
# usage: python sound.py <voice.wav> <out.wav>
import os
import sys
import numpy as np
from scipy import ndimage, signal

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../../../../.claude/skills/cartoon-3d-short/templates/audio"))
from dsp import SR, TAU, ns, tt, dbg, rng, lp, hp, bp, fades, modal, pan, st, place, make_ir, convolve_st, read_wav, write_wav, integrated, true_peak, colored, smooth_noise, phase  # noqa: E402
from instruments import m2f, pluck, pad, glock  # noqa: E402

FPS = 30
TOTAL = 2256
DUR = TOTAL / FPS
N = ns(DUR)
F = lambda f: f / FPS  # noqa: E731
R = rng(42)

# Story beats (frames, matching video/src/videos/dm/story.ts)
T = dict(
    hook1=0, hook2=144, set1=218, set2=258, set3=345,
    act1=424, act2=480, act3=546, act4=663, act5=724, act6=832, act7=930, act8=1015,
    snap1=1068, snap2=1142, snap3=1195, dead1=1231, dead2=1292,
    you1=1365, you2=1488, you3=1611, dp1=1705, dp2=1802, dp3=1899, cb1=1985, cb2=2045, tag=2136,
)


def place_m(out, x, t, g=1.0, p=0.0):
    L, Rch = pan(x * g, p)
    i = ns(t)
    if i >= N or i + len(L) <= 0:
        return
    a, b = max(0, i), min(N, i + len(L))
    out[0, a:b] += L[a - i: b - i]
    out[1, a:b] += Rch[a - i: b - i]


# ================================================================ sound effects
def whoosh(dur=0.45, lo=300, hi=2500, r=R):
    n = ns(dur)
    t = np.arange(n) / SR
    x = r.standard_normal(n)
    k = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    y = bp(x, lo, lo * 3, 2) + 0.6 * bp(x, lo * 2, hi, 2)
    return fades(y * k * 0.45, 0.005, 0.05)


def ping(r=R, f0=1318.5, f1=1760.0):
    out = np.zeros(ns(0.55))
    for i, (f, a) in enumerate([(f0, 0.7), (f1, 0.6)]):
        y = modal(0.45, [(f, 1.0, 0.16), (f * 2.01, 0.25, 0.05), (f * 3.0, 0.08, 0.02)], r)
        out[ns(i * 0.08): ns(i * 0.08) + len(y)] += a * y
    return fades(out * 0.5, 0.001, 0.05)


def pop_fx(f0=420, f1=880, r=R):
    """soft UI bubble pop"""
    dur = 0.12
    t = tt(dur)
    f = f0 + (f1 - f0) * (t / dur) ** 0.5
    y = np.sin(phase(f)) * np.exp(-t / 0.03)
    return fades(y * 0.5, 0.001, 0.02)


def shutter(r=R):
    """camera shutter double-click + crisp transient"""
    out = np.zeros(ns(0.25))
    for off, freq, amp in [(0.0, 2600, 0.8), (0.055, 1900, 0.6)]:
        n = ns(0.06)
        t = np.arange(n) / SR
        c = bp(r.standard_normal(n), freq * 0.7, freq * 1.6, 2) * np.exp(-t / 0.008)
        c += np.sin(TAU * 420 * t) * np.exp(-t / 0.012) * 0.3
        out[ns(off): ns(off) + n] += c * amp
    return fades(out * 0.7, 0.0005, 0.03)


def seen_sting(r=R):
    """minor-second / tritone "Seen" sting"""
    y = modal(0.6, [(659.25, 0.8, 0.22), (698.46, 0.7, 0.22), (1318.5, 0.3, 0.12)], r)
    return fades(y * 0.55, 0.001, 0.08)


def poof(r=R):
    """airy vanish poof"""
    n = ns(0.35)
    t = np.arange(n) / SR
    y = lp(r.standard_normal(n), 1400, 2) * np.exp(-t / 0.07) * 0.6
    y += np.sin(TAU * 180 * t * np.exp(-t / 0.06)) * np.exp(-t / 0.05) * 0.35
    return fades(y, 0.002, 0.05)


def clock_tick(hi=True, r=R):
    f = 1650 if hi else 1280
    y = modal(0.12, [(f, 1.0, 0.018), (f * 2.1, 0.4, 0.008)], r)
    return fades(y * 0.55, 0.0005, 0.02)


def type_click(r=R):
    n = ns(0.04)
    t = np.arange(n) / SR
    y = bp(r.standard_normal(n), 1800, 5200, 2) * np.exp(-t / 0.006)
    return fades(y * 0.45, 0.0005, 0.01)


def swipe_whoosh(r=R):
    n = ns(0.28)
    t = np.arange(n) / SR
    f = 400 + 2600 * (t / 0.28) ** 1.4
    y = bp(r.standard_normal(n), 600, 4000, 2) * np.sin(np.pi * t / 0.28) ** 1.5
    y += 0.2 * np.sin(phase(f)) * np.exp(-t / 0.12)
    return fades(y * 0.5, 0.002, 0.04)


def chime(notes=(77, 81, 84, 89), gap=0.065, vel=0.6, r=R):
    out = np.zeros(ns(gap * len(notes) + 1.8))
    for i, m in enumerate(notes):
        y = glock(m2f(m), vel, r, 1.6)
        out[ns(i * gap): ns(i * gap) + len(y)] += y
    return out * 0.6


def bonk(r=R):
    y = modal(0.4, [(560, 1.0, 0.08), (1120, 0.35, 0.04)], r, glide=0.35, glide_tau=0.03)
    return fades(y * 0.65, 0.0005, 0.05)


# ================================================================ music (104 BPM, F major / D minor)
def marimba(f, dur=0.5, vel=0.6, r=R):
    """warm woody marimba/kalimba hit"""
    y = modal(dur, [(f, 1.0, 0.16), (f * 3.98, 0.22, 0.04), (f * 2.0, 0.15, 0.08)], r)
    return fades(y * vel * 0.6, 0.001, 0.04)


def soft_kick(r=R):
    n = ns(0.18)
    t = np.arange(n) / SR
    f = 48 + 75 * np.exp(-t / 0.025)
    return fades(np.sin(phase(f)) * np.exp(-t / 0.07) * 0.7, 0.001, 0.03)


def finger_snap(r=R):
    n = ns(0.09)
    t = np.arange(n) / SR
    y = bp(r.standard_normal(n), 1500, 4800, 2) * np.exp(-t / 0.014)
    y += np.sin(TAU * 1900 * t) * np.exp(-t / 0.01) * 0.25
    return fades(y * 0.5, 0.0005, 0.02)


def hat(r=R, open_=False):
    n = ns(0.14 if open_ else 0.05)
    t = np.arange(n) / SR
    y = hp(r.standard_normal(n), 6500, 2) * np.exp(-t / (0.04 if open_ else 0.012))
    return fades(y * 0.28, 0.0005, 0.01)


def score():
    out = np.zeros((2, N))
    r = rng(19)
    BEAT = 60.0 / 104.0
    BAR = 4 * BEAT
    # D natural minor / F major pentatonic-ish feel
    DM = [62, 64, 65, 67, 69, 70, 72, 74, 76, 77, 79, 81]
    FM = [65, 67, 69, 72, 74, 77, 79, 81, 84, 86, 89]

    S_HOOK = F(T["hook1"])
    S_SET = F(T["set1"])
    S_DEAD = F(T["dead1"])
    S_STOP = F(T["dead2"])
    S_YOU = F(T["you1"])
    S_DPAY = F(T["dp1"])
    S_END = F(T["tag"])

    def groove(t0, t1, amp=0.7):
        k = 0
        while t0 + k * BEAT < t1 - 0.05:
            tm = t0 + k * BEAT
            b = k % 4
            if b in (0, 2):
                place_m(out, soft_kick(r), tm, amp * 0.65)
            if b in (1, 3):
                place_m(out, finger_snap(r), tm, amp * 0.5, 0.15 if b == 1 else -0.15)
            place_m(out, hat(r), tm + 0.5 * BEAT, amp * 0.4, -0.2)
            k += 1

    def bass(t0, t1, notes, amp=0.5):
        k = 0
        while t0 + k * BAR < t1 - 0.1:
            m = notes[k % len(notes)] - 24
            for b in (0, 1.5, 2.5):
                tm = t0 + k * BAR + b * BEAT
                if tm < t1:
                    place_m(out, pluck(m2f(m), 0.6, r, 0.6, 0.3), tm, amp)
            k += 1

    def arp(t0, t1, scale, pat, amp=0.55, pan_x=0.2):
        k = 0
        while t0 + k * 2 * BAR < t1 - 0.2:
            for deg, b in pat:
                tm = t0 + k * 2 * BAR + b * BEAT
                if tm < t1 - 0.05:
                    place_m(out, marimba(m2f(scale[deg]), 0.55, 0.65, r), tm, amp, pan_x)
            k += 1

    P_MIN = [(0, 0), (2, 0.5), (4, 1), (3, 1.5), (2, 2.5), (0, 3), (4, 4), (5, 4.5), (4, 5), (2, 6), (1, 7)]
    P_MAJ = [(0, 0), (2, 0.5), (3, 1), (4, 1.5), (5, 2.5), (4, 3), (3, 4), (4, 4.5), (5, 5.5), (7, 6.5)]

    # Hook: sparse marimba plucks
    arp(S_HOOK + 0.15, S_SET - 0.2, DM, P_MIN, 0.5, -0.2)
    # Story: groovy lo-fi beat + marimba + soft bass
    groove(S_SET, S_DEAD - 0.1, 0.75)
    bass(S_SET, S_DEAD - 0.1, [62, 60, 58, 57], 0.55)
    arp(S_SET, S_DEAD - 0.1, DM, P_MIN, 0.55, 0.25)
    # Deadpan pause: stop on "Buri khabar"
    groove(S_DEAD, S_STOP - 0.1, 0.4)
    # You see: warm pad + sparse plucks
    for i, ch in enumerate([[50, 57, 62, 65], [48, 55, 60, 64], [46, 53, 58, 62], [45, 52, 57, 61]]):
        tm = S_YOU + i * 2 * BAR
        if tm < S_DPAY:
            place(out, pad([m2f(m) for m in ch], min(2 * BAR, S_DPAY - tm), 0.35, r, 0.4, 0.7, 900), tm, 0.14)
    arp(S_YOU + 0.2, S_DPAY - 0.3, DM, [(0, 0), (2, 2), (4, 4), (2, 6)], 0.4, -0.25)
    # DPay lift: bright F major + glock
    groove(S_DPAY, S_END, 0.75)
    bass(S_DPAY, S_END, [65, 60, 62, 58], 0.55)
    arp(S_DPAY, S_END, FM, P_MAJ, 0.6, 0.2)
    for i in range(int((S_END - S_DPAY) / (2 * BEAT))):
        tm = S_DPAY + i * 2 * BEAT
        place_m(out, glock(m2f(FM[[4, 5, 6, 5][i % 4]] + 12), 0.35, r, 1.1), tm, 0.28, -0.3)
    # End card: warm F major chord + DPay chime
    place(out, pad([m2f(m) for m in (53, 60, 65, 69, 72)], 2.2, 0.5, r, 0.05, 1.0, 1200), S_END, 0.18)
    place_m(out, chime((77, 81, 84, 89), 0.06, 0.6, r), S_END + 0.05, 0.65)
    return out


# ================================================================ sfx timeline
def sfx():
    out = np.zeros((2, N))
    r = rng(73)
    P = lambda x, f, g=1.0, p=0.0: place_m(out, x, F(f), g, p)  # noqa: E731

    # Hook: message pings in the bubble avenue
    for f, p in [(18, -0.4), (58, 0.4), (98, -0.2), (146, 0.3)]:
        P(ping(r), f, 0.45, p)
    # Exterior -> Kitchen cut
    P(whoosh(0.4, 250, 2200, r), T["set2"] + 48, 0.35)
    # Instagram profile & cake photo flash
    P(pop_fx(440, 760, r), T["set3"] + 10, 0.5)
    P(shutter(r), T["act1"] + 40, 0.85)  # FLASH_AT
    P(pop_fx(500, 920, r), T["act2"] + 6, 0.55)
    P(ping(r), T["act2"] + 40, 0.6, 0.2)
    # Bubble lane race
    P(whoosh(0.5, 300, 3200, r), T["act3"], 0.55)
    for k in range(6):
        P(pop_fx(380 + k * 55, 760 + k * 60, r), T["act3"] + 14 + k * 17, 0.45, -0.5 + 0.2 * k)
    # Mehak replying -> "Seen" sting
    for k in range(3):
        P(pop_fx(520, 860, r), T["act4"] + 12 + k * 18, 0.45, 0.2)
    P(seen_sting(r), T["act5"] + 30, 0.75)
    # "Payment kaise karun?" -> account no, transfer, screenshot -> half vanish
    P(pop_fx(420, 720, r), T["act6"] + 8, 0.5)
    for f in (T["act7"], T["act7"] + 25, T["act7"] + 50):
        P(pop_fx(460, 820, r), f, 0.45, -0.2)
    for k in range(4):
        P(poof(r), T["act8"] + k * 7, 0.6, -0.4 + 0.25 * k)
    # 2 a.m. clock ticks
    for k in range(6):
        P(clock_tick(k % 2 == 0, r), T["snap1"] + k * 12, 0.65)
    P(pop_fx(600, 1050, r), T["snap1"] + 45, 0.5)
    # Deadpan bonk on "sirf poocha"
    P(bonk(r), T["dead2"] + 14, 0.75)
    # You see: typing clicks + thumb swipe away
    for k in range(5):
        P(type_click(r), T["you2"] + 12 + k * 16, 0.6, 0.15)
    P(swipe_whoosh(r), T["you3"] + 6, 0.75)
    # DPay: link pop, pay ping, confirm chime
    P(pop_fx(520, 960, r), T["dp1"] + 20, 0.6)
    P(ping(r, 1174.7, 1568.0), T["dp2"] + 50, 0.65)
    P(chime((77, 81, 84, 89), 0.055, 0.6, r), T["dp3"] + 18, 0.65)
    # Callback: heart pops & happy DMs
    for k in range(6):
        P(pop_fx(540 + k * 45, 980 + k * 50, r), T["cb1"] + 10 + k * 16, 0.48, -0.4 + 0.16 * k)
    # End card DPay chime
    P(chime((84, 88, 91, 96), 0.05, 0.5, r), T["tag"] + 4, 0.5)
    return out


def ambience():
    r = rng(99)
    n_amb = colored(N, r, -1.2)
    a = hp(n_amb, 120) * 0.008
    return st(a)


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
    ir = make_ir(1.0, 5)
    music = 0.85 * music + 0.25 * convolve_st(music, ir)[:, :N]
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


if __name__ == "__main__":
    main()
