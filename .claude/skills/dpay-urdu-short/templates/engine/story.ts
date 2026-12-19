// PER VIDEO (the machinery at the bottom is engine): the film's timeline, timed to the recorded voice.
// T holds one frame per beat, generated from the recording (beats.ts; frame = 30 x seconds incl. the 0.25 s lead).
// Edit: T, SHOTS, CAMS, KICKS, DOF, PHONE, STICKERS, FILM (look, tagline, highlight words). Keep the helpers.
import type { LightName } from "./lights";
import { BEATS, VOICE_END_AT, VOICE_TOTAL } from "./beats";
import type { LookName } from "./look";
import { V3, HERO_AT, HAMZA_AT } from "./places";
export type { V3 } from "./places";
export const FPS = 30;

// ---------------- beats (frames) ----------------
// BEATS comes from the voice (make_voice.py writes beats.ts). Add in-between marks here as offsets from a beat, e.g.
// `slam: BEATS.action + 45`, never as free-floating numbers, so a re-record moves everything together.
export const T = { ...BEATS, hook: 0 };
export const END_AT = VOICE_END_AT;     // end card starts here (the tag line is read over it)
export const TOTAL = VOICE_TOTAL;

// ---------------- film-level choices (VARIETY.md: each video picks a new combination) ----------------
export const FILM = {
  look: "ink" as LookName,               // look.ts preset: ink | paper | halftone | neon | pastel | vhs
  tagline: "Direct pay. No delay.",      // second line under the logo; make it a punchline from THIS script
  punch: "DM nahin… DPay.",              // optional third line (the script's tag line), "" to hide
  highlight: ["DPay", "price", "Price"], // words painted orange in the subtitles
  cardBg: "#fcf6ff",                     // end-card background tint (match the film's palette)
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- shots ----------------
export type Light = LightName;
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: T.b2, light: "kitchen" },
  { id: 2, a: T.b2, b: TOTAL, light: "kitchen" },
];
export const FLASH_AT = -100;          // white flash frame (e.g. a camera flash or the hook's snap); -100 = none
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- stickers & on-screen text (crisp overlay, Short.tsx) ----------------
// ENGAGEMENT.md: one every 3-6 s at most; never over the subtitle band (y 1240-1480) or a face.
// kind: "word" (big outlined word), "tag" (rounded label), "arrow" (points at something), "meme" (top caption bar),
//       "stamp" (rotated rubber stamp). x, y = centre in 1080x1920 px. anim: pop | slam | wiggle | slide.
export type Sticker = { a: number; b: number; kind: "word" | "tag" | "arrow" | "meme" | "stamp"; text?: string; x: number; y: number;
  rot?: number; size?: number; color?: string; bg?: string; anim?: "pop" | "slam" | "wiggle" | "slide"; dir?: number };
export const STICKERS: Sticker[] = [
  { a: 20, b: 85, kind: "word", text: "PRICE??", x: 640, y: 1050, rot: -8, color: "#ffd84a", anim: "slam" },
  { a: 40, b: 88, kind: "meme", text: "Har post ka haal", x: 540, y: 170, anim: "slide" },
  { a: T.b2 + 30, b: T.tag, kind: "stamp", text: "PAID ✓", x: 440, y: 520, rot: -12, color: "#1fa463", anim: "slam" },
  { a: T.b2 + 10, b: T.b2 + 60, kind: "arrow", text: "DPay link", x: 760, y: 820, rot: 20, anim: "wiggle" },
];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const pushK = (f: number, f0: number, rate: number) => Math.exp(-rate * Math.max(0, f - f0));
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
/** a hold that creeps in (never a dead static hold) */
export const hold = (pos: V3, look: V3, f0: number, rate = 0.0025, rest: Partial<Cam> = {}) => (f: number) => dolly(pos, look, pushK(f, f0, rate), rest);
/** a slow sideways drift */
export const drift = (pos: V3, look: V3, f0: number, vx: number, rest: Partial<Cam> = {}) => (f: number): Shot =>
  ({ pos: [pos[0] + vx * (f - f0), pos[1], pos[2]], look, ...rest });
/** an orbit around a point (radius r, height h, angle a0 + w*(f-f0)) */
export const orbit = (c: V3, r: number, h: number, a0: number, w: number, f0: number, rest: Partial<Cam> = {}) => (f: number): Shot => {
  const a = a0 + w * (f - f0); return { pos: [c[0] + Math.sin(a) * r, h, c[2] - Math.cos(a) * r], look: c, ...rest };
};
/** a whip: very fast glide between two framings (use dur 6-8 on the key) */
const mid: V3 = [(HERO_AT[0] + HAMZA_AT[0]) / 2, 1.45, (HERO_AT[2] + HAMZA_AT[2]) / 2];

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: hold([HERO_AT[0] + 0.3, 1.4, -3.6], [HERO_AT[0], 1.15, HERO_AT[2]], 0, 0.003, { fov: 36 }) },
    { f: 45, cut: true, s: hold([HERO_AT[0] - 0.6, 1.3, -1.0], [HERO_AT[0], 1.55, HERO_AT[2]], 45, 0.004, { fov: 30, roll: 0.05 }) },
  ],
  2: [
    { f: T.b2, s: orbit(mid, 3.2, 1.6, -0.25, 0.004, T.b2, { fov: 40 }) },
  ],
};

const KICKS: [number, number][] = [[45, 0.7], [T.b2 + 30, 0.6]];
export const kickAt = (f: number) => {
  let a = 0;
  for (const [f0, g] of KICKS) { const n = Math.round(f - f0); if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5; }
  return a;
};
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
export const lightAt = (id: number, _f: number): Light => SHOTS[id - 1].light;
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyAt = (id: number, f: number) => { let i = 0; CAMS[id].forEach((k, j) => { if (f >= k.f) i = j; }); return i; };
/** every camera key start, for the pacing check (tools/pacing.mjs reads the bundle; QA also measures the render) */
export const CUTS = Object.values(CAMS).flatMap((ks) => ks.map((k) => k.f)).sort((a, b) => a - b);

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const at = (p: V3) => () => p;
export const DOF: Dof[] = [
  { f: 0, cInf: 12, focus: at([HERO_AT[0], 1.5, HERO_AT[2]]) },
  { f: T.b2, cInf: 8, focus: at(mid) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
/** phone inserts: a crisp phone screen in front of the lens (state key per frame, see screens.ts) */
export const PHONE: { a: number; b: number; state: (f: number) => string }[] = [
  { a: T.b2 + 5, b: T.tag - 4, state: (f) => (f < T.b2 + 25 ? "pay0" : "confirm1") },
];
