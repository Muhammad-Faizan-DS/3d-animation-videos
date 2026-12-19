// "DM for Price" (DPay short, Urdu voice): timeline, camera grammar and lens. Beat frames live in T (one entry per
// subtitle chunk); they are set from the recorded voice (shorts/dpay/dm/voice_el/subs.json, frame = 30 x seconds).
import type { LightName } from "./lights";
import { V3, KX, MEHAK_AT, CAKE_AT, CLOCK_AT, HX, KWIN, IX, TAG_AT, SEEN_AT, GATES_Z } from "./places";
export type { V3 } from "./places";
export const FPS = 30;
export const D0 = 0;

// ---------------- beats (frames) ----------------
export const T = {
  hook1: 0, hook2: 144, set1: 218, set2: 258, set3: 345,
  act1: 424, act2: 480, act3: 546, act4: 663, act5: 724, act6: 832, act7: 930, act8: 1015,
  snap1: 1068, snap2: 1142, snap3: 1195, dead1: 1231, dead2: 1292,
  you1: 1365, you2: 1488, you3: 1611, dp1: 1705, dp2: 1802, dp3: 1899, cb1: 1985, cb2: 2045, tag: 2136,
};
export const END_AT = T.tag;
export const TOTAL = T.tag + 120;

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- the walk through the gates ("you see") ----------------
/** Ali, the buyer: walks toward the lens down the lane, slowing at each gate; at the last he scrolls away */
export const ALI_Z0 = 100;
export const aliAt = (f: number): { z: number; x: number; walking: boolean } => {
  const a = T.you1, b = T.you3 + 40;
  const u = clamp01((f - a) / (b - a));
  // eased walk with a pause at each gate
  const stops = GATES_Z.slice().reverse().map((z) => z - 1.2);
  let z = ALI_Z0 - (ALI_Z0 - 40) * u;
  for (const s of stops) if (z < s + 1.2 && z > s - 1.2) z = s + (z - s) * 0.35;
  const off = f > T.you3 ? smooth((f - T.you3 - 10) / 30) * 2.6 : 0;   // drifts out of the lane at the end
  return { z, x: IX + off, walking: u > 0 && u < 1 };
};
export const tagSwing = (f: number) => 0.09 * Math.sin(f * 0.055) + 0.03 * Math.sin(f * 0.13 + 1);

// ---------------- shots ----------------
export type Light = LightName;
export type SetName = "kitchen" | "out" | "inbox";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: T.set1, light: "neon", set: "inbox" },
  { id: 2, a: T.set1, b: T.set2 + 50, light: "out", set: "out" },
  { id: 3, a: T.set2 + 50, b: T.act3, light: "kitchen", set: "kitchen" },
  { id: 4, a: T.act3, b: T.act4, light: "neon", set: "inbox" },
  { id: 5, a: T.act4, b: T.act5 + 30, light: "kitchen", set: "kitchen" },
  { id: 6, a: T.act5 + 30, b: T.snap1, light: "neon", set: "inbox" },
  { id: 7, a: T.snap1, b: T.dead1, light: "kitchen", set: "kitchen" },
  { id: 8, a: T.dead1, b: T.dead2, light: "neon", set: "inbox" },
  { id: 9, a: T.dead2, b: T.you1, light: "kitchen", set: "kitchen" },
  { id: 10, a: T.you1, b: T.dp1, light: "neon", set: "inbox" },
  { id: 11, a: T.dp1, b: TOTAL, light: "kitchen", set: "kitchen" },
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = T.act1 + 40;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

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
const hold = (pos: V3, look: V3, f0: number, rate = 0.0025, rest: Partial<Cam> = {}) => (f: number) => dolly(pos, look, pushK(f, f0, rate), rest);
/** a slow sideways drift (orbit-ish) instead of a push */
const drift = (pos: V3, look: V3, f0: number, vx: number, rest: Partial<Cam> = {}) => (f: number): Shot =>
  ({ pos: [pos[0] + vx * (f - f0), pos[1], pos[2]], look, ...rest });
const K = (x: number, y: number, z: number): V3 => [KX + x, y, z];
const eyes: V3 = [MEHAK_AT[0], 1.48, MEHAK_AT[2]];
const K_WIDE = (f0: number, rest: Partial<Cam> = {}) => drift(K(-0.6, 1.8, -4.3), K(0.15, 1.3, 1.0), f0, 0.0022, { fov: 46, ...rest });
const K_MS = (f0: number, rest: Partial<Cam> = {}) => hold(K(0.45, 1.5, -1.9), [eyes[0], 1.36, eyes[2]], f0, 0.0025, { fov: 38, ...rest });
const K_CU = (f0: number, rest: Partial<Cam> = {}) => hold(K(0.3, 1.56, -0.85), [eyes[0], 1.47, eyes[2]], f0, 0.003, { fov: 34, ...rest });
const K_CAKE = (f0: number, rest: Partial<Cam> = {}) => hold(K(0.75, 1.32, -1.15), [CAKE_AT[0] - 0.05, 1.28, CAKE_AT[2] + 0.4], f0, 0.003, { fov: 36, ...rest });
const K_CLOCK = (f0: number) => hold([CLOCK_AT[0] - 0.2, 2.35, CLOCK_AT[2] - 1.5], CLOCK_AT, f0, 0.004, { fov: 30 });
const lane = (f: number, z0: number, v: number, h = 2.0, fov = 52): Shot => {
  const z = z0 + v * f; return { pos: [IX + 0.9 * Math.sin(f * 0.02), h + 0.25 * Math.sin(f * 0.035), z], look: [IX, h + 0.4, z + 22], fov };
};
const aliCam = (f: number, back = 5.2, side = 1.6, h = 1.75, fov = 40): Shot => {
  const a = aliAt(f); return { pos: [IX + side, h, a.z - back], look: [IX + 0.2 + (a.x - IX) * 0.4, 1.3, a.z + 1], fov };
};

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: hold([IX + 3, 17, -16], [IX, 5, 26], 0, 0.002, { fov: 44 }) },                     // a sky of bubbles
    { f: 40, dur: 80, s: hold([IX + 0.6, 4.4, 9.5], [IX, 4.0, 18], 40, 0.002, { fov: 42 }) },     // ...down to the tag
    { f: T.hook2, dur: 60, s: hold([IX + 0.2, 4.2, 12.2], [IX, 4.0, 18], T.hook2, 0.002, { fov: 40 }) }, // "DM for price"
  ],
  2: [
    { f: T.set1, s: hold([HX - 12, 2.2, -16], [HX + 1.5, 4.5, 12], T.set1, 0.002, { fov: 52 }) }, // Islamabad, night
    { f: T.set2, dur: 50, s: hold([HX + 2.0, 1.9, 1.6], KWIN, T.set2, 0.004, { fov: 38 }) },      // ...the lit kitchen window
  ],
  3: [
    { f: T.set2 + 50, s: K_WIDE(T.set2 + 50) },                                                  // cakes from her kitchen
    { f: T.set3, cut: true, s: K_MS(T.set3) },                                                   // Instagram page (insert)
    { f: T.act1, cut: true, s: K_CAKE(T.act1) },                                                 // photo of the cake (flash)
    { f: T.act2, cut: true, s: K_MS(T.act2, { fov: 36 }) },                                      // "DM for price" (insert)
  ],
  4: [{ f: T.act3, s: (f) => lane(f - T.act3, -10, 0.16) }],                                     // price? price plz?
  5: [
    { f: T.act4, s: K_MS(T.act4, { fov: 36 }) },                                                 // replies to every one
    { f: T.act5, cut: true, s: K_CU(T.act5) },                                                   // tells the rate...
  ],
  6: [
    { f: T.act5 + 30, s: hold([IX + 2.4, 4.2, 17], SEEN_AT, T.act5 + 30, 0.004, { fov: 38 }) },   // "Seen"
    { f: T.act6, cut: true, s: hold([IX + 4.2, 2.4, 18], [IX, 1.3, 34], T.act6, 0.0015, { fov: 42 }) }, // the ones left ask how to pay
    { f: T.act7, dur: 70, s: hold([IX + 3.2, 3.6, 21], [IX, 2.2, 40], T.act7, 0.0015, { fov: 46 }) },  // account no, transfer, screenshot
  ],
  7: [
    { f: T.snap1, s: K_CLOCK(T.snap1) },                                                         // 2 a.m.
    { f: T.snap1 + 45, cut: true, s: K_MS(T.snap1 + 45, { fov: 36 }) },                          // 200 x "price?"...
    { f: T.snap3, cut: true, s: K_CU(T.snap3, { roll: -0.03 }) },                                // ...12 cakes
  ],
  8: [{ f: T.dead1, s: hold([IX + 5, 5, 16], [IX, 1.4, 36], T.dead1, 0.002, { fov: 46 }) }],     // everyone asked
  9: [{ f: T.dead2, s: K_CU(T.dead2, { roll: 0.03 }) }],                                         // ...only asked
  10: [
    { f: T.you1, s: (f) => aliCam(f, 6.5, 2.0, 2.0, 42) },                                       // ready the moment he asks
    { f: T.you2, cut: true, s: (f) => aliCam(f, 4.6, 1.4, 1.7, 40) },                             // reply, account, transfer...
    { f: T.you3, cut: true, s: (f) => aliCam(f, 3.6, -1.2, 1.6, 36) },                            // ...thumb scrolls away
  ],
  11: [
    { f: T.dp1, s: K_MS(T.dp1) },                                                                // a DPay link with every cake (insert)
    { f: T.dp3 + 40, cut: true, s: K_CU(T.dp3 + 40) },                                            // confirmed
    { f: T.cb1, cut: true, s: K_WIDE(T.cb1, { fov: 42 }) },                                       // DMs still full...
    { f: T.cb2, cut: true, s: K_MS(T.cb2) },                                                     // "cake zabardast tha!"
  ],
};

const KICKS: [number, number][] = [[T.act3, 0.6], [T.act5 + 30, 0.7], [T.act8, 0.6], [T.snap3, 0.6], [T.dead2, 0.8]];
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
export const setAt = (id: number, _f: number): SetName => SHOTS[id - 1].set;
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

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const at = (p: V3) => () => p;
export const DOF: Dof[] = [
  { f: 0, cInf: 0 }, { f: T.hook2, dur: 40, cInf: 7, focus: at([TAG_AT[0], 4.2, TAG_AT[2]]) },
  { f: T.set1, cInf: 0 }, { f: T.set2, dur: 40, cInf: 7, focus: at(KWIN) },
  { f: T.set2 + 50, cInf: 6, focus: at(eyes) }, { f: T.set3, cInf: 11, focus: at(eyes) }, { f: T.act1, cInf: 13, focus: at([CAKE_AT[0], 1.25, CAKE_AT[2]]) },
  { f: T.act2, cInf: 11, focus: at(eyes) },
  { f: T.act3, cInf: 4 }, { f: T.act4, cInf: 11, focus: at(eyes) }, { f: T.act5, cInf: 13, focus: at(eyes) },
  { f: T.act5 + 30, cInf: 8, focus: at(SEEN_AT) }, { f: T.act6, cInf: 7, focus: at([IX, 1.4, 34]) }, { f: T.act7, cInf: 5, focus: at([IX, 1.6, 40]) },
  { f: T.snap1, cInf: 12, focus: at(CLOCK_AT) }, { f: T.snap1 + 45, cInf: 11, focus: at(eyes) }, { f: T.snap3, cInf: 13, focus: at(eyes) },
  { f: T.dead1, cInf: 5, focus: at([IX, 1.4, 34]) }, { f: T.dead2, cInf: 13, focus: at(eyes) },
  { f: T.you1, cInf: 8, focus: (f) => [aliAt(f).x, 1.45, aliAt(f).z] },
  { f: T.dp1, cInf: 11, focus: at(eyes) }, { f: T.dp3 + 40, cInf: 13, focus: at(eyes) }, { f: T.cb1, cInf: 6, focus: at(eyes) }, { f: T.cb2, cInf: 11, focus: at(eyes) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
/** phone inserts: a crisp phone screen in front of the lens (screen state key per frame, see screens.ts) */
export const PHONE: { a: number; b: number; state: (f: number) => string }[] = [
  { a: T.set3 + 10, b: T.act1, state: () => "profile0" },
  { a: T.act2 + 6, b: T.act3, state: (f) => (f < T.act2 + 40 ? "post0" : "post1") },
  { a: T.act6 + 8, b: T.act7 - 4, state: () => "how0" },
  { a: T.dp1 + 20, b: T.dp2, state: () => "link0" },
  { a: T.dp2, b: T.dp3, state: (f) => (f < T.dp2 + 50 ? "pay0" : "pay1") },
  { a: T.dp3, b: T.dp3 + 40, state: (f) => (f < T.dp3 + 18 ? "confirm0" : "confirm1") },
];
