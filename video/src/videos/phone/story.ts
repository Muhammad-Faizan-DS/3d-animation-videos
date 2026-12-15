// "A Nation That Pays by Phone... Except Online" (DPay short, Urdu voice): timeline, camera grammar and lens, timed
// straight to the recorded voice (shorts/dpay/phone/voice_el/subs.json, frame = 30 x seconds incl. the 0.25 s lead).
export const FPS = 30;
export const END_AT = 2033;           // end card from "Phone se payment..." (the tagline is read over it)
export const TOTAL = 2154;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- places ----------------
export const RX = 100;                           // Asad's room (the kurta seller; open front, camera side = -z)
export const SELLER_AT: V3 = [RX, 0, 0.3];
export const SELLER_DOOR: V3 = [RX + 1.2, 0, -0.75];
export const DOOR_IN: V3 = [RX + 2.1, 0, -0.8];  // rider in the room's door (returns)
export const HIRA_AT = SELLER_AT;                 // (city.ts / shared helpers)
export const DOOR_A: V3 = [6.4, 0, 20.3];        // Sana's gate
export const DOOR_B: V3 = [-5.4, 0, 40.2];
export const BALCONY: V3 = [6.05, 3.55, 55];
export const BUYER_AT: V3 = [6.2, 0, 20.9];      // Sana at her gate
export const RIDER_GATE: V3 = [5.6, 0, 19.4];
export const CHAI_AT: V3 = [-5.4, 0, 12.5];      // chai dhaba wala + QR stand
export const CHAI_BUYER: V3 = [-5.0, 0, 11.2];
export const NANI_AT: V3 = [5.4, 0, 28];
export const RICK_AT: V3 = [-5.1, 0, 25];        // rickshaw wala
export const GUY_AT: V3 = [-5.5, 0, -20];        // "anyone can edit a screenshot"
export const FIVE_Z: number[] = [];
export const CREW: V3[] = [];

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type SetName = "street" | "room";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number };
const RS = { sunAz: -125, sunEl: 58 };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 207, light: "day", set: "street" },
  { id: 2, a: 207, b: 511, light: "day", set: "street" },
  { id: 3, a: 511, b: 703, light: "day", set: "street" },
  { id: 4, a: 703, b: 883, light: "day", set: "street" },
  { id: 5, a: 883, b: 1112, light: "day", set: "room", ...RS },
  { id: 6, a: 1112, b: 1272, light: "day", set: "room", ...RS },
  { id: 7, a: 1272, b: 1644, light: "golden", set: "street", sunAz: -150, sunEl: 20 },
  { id: 8, a: 1644, b: 1913, light: "day", set: "room", ...RS },
  { id: 9, a: 1913, b: TOTAL, light: "day", set: "street" },
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = 167;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- the courier bike ----------------
export type Bike = { x: number; z: number; dir: 1 | -1; parcels: number; v: number };
export const bikeAt = (f: number): Bike | null => {
  if (f >= 703 && f < 824) return { x: 1.6, z: -10 + 7.3 * (f - 703) / FPS, dir: 1, parcels: 1, v: 7.3 };
  if (f >= 854 && f < 883) return { x: -1.6, z: 20 - 8 * (f - 854) / FPS, dir: -1, parcels: 1, v: 8 };
  if (f >= 1913 && f < 1955) return { x: 1.6, z: 10 + 7 * (f - 1913) / FPS, dir: 1, parcels: 1, v: 7 };
  return null;
};
const bikeNear = (f: number): Bike => {
  for (let d = 0; d < 400; d++) { const b = bikeAt(f - d) ?? bikeAt(f + d); if (b) return b; }
  return { x: 0, z: 0, dir: 1, parcels: 1, v: 0 };
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; set?: SetName; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const hold = (pos: V3, look: V3, f0: number, rate = 0.0025, rest: Partial<Cam> = {}, punch = 0) => (f: number) => dolly(pos, look, pushK(f, f0, rate, punch), rest);
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

const H = SELLER_AT, R = (x: number, y: number, z: number): V3 => [RX + x, y, z];
export const eyesH: V3 = [H[0], 1.5, H[2]];
const MS = (f0: number, rest: Partial<Cam> = {}, punch = 0) => hold(R(0.3, 1.55, -2.7), add(eyesH, [0, -0.05, 0]), f0, 0.0025, rest, punch);
const CU = (f0: number, rest: Partial<Cam> = {}, punch = 0) => hold(R(0.15, 1.6, -1.4), R(0, 1.52, 0.3), f0, 0.003, { fov: 36, ...rest }, punch);
const DOOR2 = (f0: number, rest: Partial<Cam> = {}) => hold(R(0.75, 1.6, -5.4), R(1.65, 1.3, -0.75), f0, 0.0025, rest);
/** medium shot of someone on the left (-x) or right (+x) sidewalk, from the road */
const L_MS = (at: V3, f0: number, rest: Partial<Cam> = {}, punch = 0) => hold([at[0] + 4.0, 1.6, at[2] - 4.6], [at[0] - 0.1, 1.45, at[2]], f0, 0.003, { fov: 38, ...rest }, punch);
const R_MS = (at: V3, f0: number, rest: Partial<Cam> = {}, punch = 0) => hold([at[0] - 4.0, 1.6, at[2] - 4.6], [at[0] + 0.1, 1.45, at[2]], f0, 0.003, { fov: 38, ...rest }, punch);
const bikeCam = (f: number, side: number, h: number, fov = 40, lookY = 0.55): Shot => {
  const b = bikeNear(f);
  return { pos: [b.x + side, h, b.z], look: [b.x, lookY, b.z], fov };
};

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: hold([4, 15, -22], [0, 2, 24], 0, 0.0022, { fov: 42 }) },                 // a country that pays by phone
    { f: 167, cut: true, s: R_MS(RIDER_GATE, 167, { fov: 40 }) },                        // ...except online shopping (COD)
  ],
  2: [
    { f: 207, s: hold([2.6, 3.0, -4], [-1.0, 1.8, 14], 207, 0.002, { fov: 44 }) },        // khud dekh lo
    { f: 230, cut: true, s: L_MS(CHAI_AT, 230, { fov: 40 }) },                            // chai dhaba QR
    { f: 289, cut: true, s: R_MS(NANI_AT, 289) },                                         // Nani's Eidi
    { f: 354, cut: true, s: L_MS(RICK_AT, 354) },                                         // "Bhai, Raast kar dein"
    { f: 435, cut: true, s: hold([3, 6, -8], [0, 1.5, 22], 435, 0.001, { fov: 44 }) },
    { f: 445, dur: 60, s: hold([4, 14, -18], [0, 2, 26], 445, 0.002, { fov: 44 }) },      // the whole country, in seconds
  ],
  3: [
    { f: 511, s: R_MS(BUYER_AT, 511) },                                                   // Sana orders a kurta (insert)
    { f: 602, cut: true, s: R_MS(BUYER_AT, 602, { fov: 34, roll: 0.03 }) },               // "Cash on delivery, please"
    { f: 644, cut: true, set: "room", s: MS(644) },                                       // Asad agrees, majbooran
  ],
  4: [
    { f: 703, s: (f) => bikeCam(f, -5.4, 1.0, 40) },                                      // rider, parcel, change bag
    { f: 783, cut: true, s: (f) => { const b = bikeNear(f); return { pos: [b.x - 7, 9, b.z - 12], look: [b.x, 0.5, b.z + 4], fov: 44 }; } }, // the whole city
    { f: 824, cut: true, s: hold([1.6, 1.55, 14.6], [5.8, 1.4, 20.1], 824, 0.0025) },     // nobody home
    { f: 854, cut: true, s: (f) => bikeCam(f, 5.4, 1.0, 40) },                            // parcel back
  ],
  5: [
    { f: 883, s: DOOR2(883) },                                                            // pays for both trips
    { f: 956, cut: true, set: "street", s: hold([4, 14, -18], [0, 2, 26], 956, 0.002, { fov: 44 }) }, // 9 in 10 digital
    { f: 1015, cut: true, set: "room", s: CU(1015, { roll: -0.03 }) },                    // ...and the shop runs on envelopes
  ],
  6: [
    { f: 1112, s: hold(R(0.9, 1.5, -2.9), R(-0.1, 1.2, 0), 1112, 0.0025, { fov: 42 }) }, // everyone has a banking app
    { f: 1181, cut: true, set: "street", s: R_MS(BUYER_AT, 1181, { fov: 28, roll: -0.04 }, 0.005) }, // bad news (Sana)
    { f: 1205, cut: true, set: "room", s: CU(1205, { roll: 0.04 }) },                     // ...nobody trusts the other's
  ],
  7: [
    { f: 1272, s: hold([0.5, 3.2, -34], [-3.2, 1.9, -18], 1272, 0.002, { fov: 44 }) },  // "Dekho" (golden)
    { f: 1341, cut: true, s: R_MS(BUYER_AT, 1341, { fov: 38 }) },                         // trust
    { f: 1389, cut: true, s: R_MS(BUYER_AT, 1389, { fov: 34, roll: 0.03 }) },             // buyer won't pay a stranger
    { f: 1454, cut: true, s: L_MS(GUY_AT, 1454, { fov: 40 }) },                           // seller can't see it (insert)
    { f: 1562, cut: true, s: L_MS(GUY_AT, 1562, { fov: 34, roll: -0.03 }) },              // anyone can edit a screenshot
  ],
  8: [
    { f: 1644, s: MS(1644) },                                                             // DPay closes the gap (insert)
    { f: 1715, cut: true, set: "street", s: R_MS(BUYER_AT, 1715, { fov: 36 }) },          // pay from your own app (insert)
    { f: 1799, cut: true, set: "room", s: CU(1799) },                                     // DPay confirms (insert)
    { f: 1865, cut: true, set: "room", s: MS(1865, {}, 0.005) },
  ],
  9: [
    { f: 1913, s: (f) => bikeCam(f, -5.4, 1.0, 40) },                                     // the rider still comes
    { f: 1955, cut: true, s: hold([2.6, 1.6, 15.8], [5.9, 1.4, 20.2], 1955, 0.0025, { fov: 40 }) }, // bas is baar...
    { f: 1973, cut: true, s: hold([3.3, 1.6, 17.0], [5.6, 1.5, 19.4], 1973, 0.003, { fov: 36, roll: 0.03 }) }, // no change bag
  ],
};

const KICKS: [number, number][] = [[602, 0.5], [854, 0.6], [1181, 0.9], [1562, 0.6], [1865, 0.4]];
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
    cur = k.cut || k.set !== keys[i - 1].set && k.set ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
export const setAt = (id: number, f: number): SetName => {
  const keys = CAMS[id];
  let set: SetName = keys[0].set ?? SHOTS[id - 1].set;
  for (const k of keys) if (f >= k.f && k.set) set = k.set;
  return set;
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

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const at = (p: V3) => () => p;
const eye = (p: V3): V3 => [p[0], 1.5, p[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 0 }, { f: 167, cInf: 10, focus: at(eye(RIDER_GATE)) },
  { f: 207, cInf: 0 }, { f: 230, cInf: 10, focus: at(eye(CHAI_AT)) }, { f: 289, cInf: 10, focus: at(eye(NANI_AT)) }, { f: 354, cInf: 10, focus: at(eye(RICK_AT)) },
  { f: 435, cInf: 0 },
  { f: 511, cInf: 10, focus: at(eye(BUYER_AT)) }, { f: 602, cInf: 12, focus: at(eye(BUYER_AT)) }, { f: 644, cInf: 11, focus: at(eyesH) },
  { f: 703, cInf: 6 }, { f: 783, cInf: 0 }, { f: 824, cInf: 9, focus: at([5.5, 1.5, 19.8]) }, { f: 854, cInf: 6 },
  { f: 883, cInf: 8 }, { f: 956, cInf: 0 }, { f: 1015, cInf: 13, focus: at(eyesH) },
  { f: 1112, cInf: 9, focus: at(eyesH) }, { f: 1181, cInf: 12, focus: at(eye(BUYER_AT)) }, { f: 1205, cInf: 13, focus: at(eyesH) },
  { f: 1272, cInf: 0 }, { f: 1341, cInf: 10, focus: at(eye(BUYER_AT)) }, { f: 1389, cInf: 12, focus: at(eye(BUYER_AT)) },
  { f: 1454, cInf: 10, focus: at(eye(GUY_AT)) }, { f: 1562, cInf: 12, focus: at(eye(GUY_AT)) },
  { f: 1644, cInf: 11, focus: at(eyesH) }, { f: 1715, cInf: 12, focus: at(eye(BUYER_AT)) }, { f: 1799, cInf: 13, focus: at(eyesH) }, { f: 1865, cInf: 11, focus: at(eyesH) },
  { f: 1913, cInf: 6 }, { f: 1955, cInf: 9, focus: at([5.8, 1.5, 20]) }, { f: 1973, cInf: 12, focus: at(eye(RIDER_GATE)) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
/** phone inserts: a crisp phone screen in front of the lens (screen state key per frame, see screens.ts) */
export const PHONE: { a: number; b: number; state: (f: number) => string }[] = [
  { a: 530, b: 600, state: (f) => (f < 568 ? "kurta0" : "kurta1") },
  { a: 1460, b: 1556, state: (f) => (f < 1517 ? "waiting" : "askshot") },
  { a: 1660, b: 1712, state: () => "pay0" },
  { a: 1730, b: 1799, state: (f) => (f < 1760 ? "pay0" : "pay1") },
  { a: 1799, b: 1865, state: (f) => (f < 1830 ? "confirm0" : "confirm1") },
];
