// "Screenshot Bhej Diya" (DPay short, Urdu voice): timeline, camera grammar and lens, timed straight to the recorded
// voice (shorts/dpay/screenshot/voice_el/subs.json, frame = 30 x seconds incl. the 0.25 s lead).
export const FPS = 30;
export const END_AT = 2100;           // end card from "Screenshot nahin..." (the tagline is read over it)
export const TOTAL = 2218;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- places ----------------
export const RX = 100;                           // Hira's workshop set (open front, camera side = -z)
export const HIRA_AT: V3 = [RX, 0, 0.3];
export const BENCH_AT: V3 = [RX + 0.35, 0, 0.55];  // Hira at the bench (hammering, packing)
export const DOOR_A: V3 = [6.4, 0, 20.3];        // street spots kept from the city plan (trees keep clear of them)
export const DOOR_B: V3 = [-5.4, 0, 40.2];
export const BALCONY: V3 = [6.05, 3.55, 55];
export const GUY_AT: V3 = [-5.5, 0, -20];        // the man who pays in pictures
export const BUYER_AT: V3 = [5.7, 0, 19.6];      // the real customer (DPay)
export const FIVE_Z: number[] = [];
export const CREW: V3[] = [[-5.2, 0, 3.2], [-5.45, 0, 4.6], [-5.1, 0, 6.0], [-5.4, 0, 7.4]]; // customers in Hira's boots

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type SetName = "street" | "room";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number };
const RS = { sunAz: -125, sunEl: 58 };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 167, light: "day", set: "street" },
  { id: 2, a: 167, b: 446, light: "day", set: "room", ...RS },
  { id: 3, a: 446, b: 615, light: "day", set: "room", ...RS },
  { id: 4, a: 615, b: 877, light: "day", set: "room", ...RS },
  { id: 5, a: 877, b: 1052, light: "golden", set: "room", sunAz: -25, sunEl: 16 },
  { id: 6, a: 1052, b: 1227, light: "day", set: "room", ...RS },
  { id: 7, a: 1227, b: 1447, light: "golden", set: "street", sunAz: -150, sunEl: 20 },
  { id: 8, a: 1447, b: 1611, light: "day", set: "room", ...RS },
  { id: 9, a: 1611, b: 1912, light: "day", set: "room", ...RS },
  { id: 10, a: 1912, b: TOTAL, light: "day", set: "room", ...RS },
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = 167;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

/** no courier bike in this film (cast.ts keeps the hook) */
export type Bike = { x: number; z: number; dir: 1 | -1; parcels: number; v: number };
export const bikeAt = (_f: number): Bike | null => null;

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

const H = HIRA_AT, R = (x: number, y: number, z: number): V3 => [RX + x, y, z];
export const eyesH: V3 = [H[0], 1.5, H[2]];
const MS = (f0: number, rest: Partial<Cam> = {}, punch = 0) => hold(R(0.3, 1.55, -2.7), add(eyesH, [0, -0.05, 0]), f0, 0.0025, rest, punch);
const CU = (f0: number, rest: Partial<Cam> = {}, punch = 0) => hold(R(0.15, 1.6, -1.4), R(0, 1.52, 0.3), f0, 0.003, { fov: 36, ...rest }, punch);
const WIDE = (f0: number) => hold(R(1.7, 2.3, -5.6), R(-0.5, 1.2, 0.6), f0, 0.0018, { fov: 44 });
const BENCH = (f0: number, rest: Partial<Cam> = {}) => hold(R(-1.1, 1.75, -2.3), R(0.35, 1.05, 0.75), f0, 0.003, { fov: 40, ...rest });
const BUYER = (f0: number) => hold([1.6, 1.55, 14.6], [5.8, 1.4, 19.9], f0, 0.0025);
const GUY_MS = (f0: number, rest: Partial<Cam> = {}) => hold([-1.5, 1.6, -24.6], [-5.6, 1.45, -20], f0, 0.003, { fov: 38, ...rest });

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: hold([4, 15, -22], [0, 2, 24], 0, 0.0022, { fov: 42 }) },                    // a bazaar, pictures of money raining
    { f: 92, dur: 60, s: hold([2.6, 3.4, -9], [-1.5, 2.2, 12], 92, 0.002, { fov: 42 }) },     // down among the shoppers' phones
  ],
  2: [
    { f: 167, s: MS(167) },                                                                   // "Yeh Hira hai"
    { f: 202, cut: true, s: WIDE(202) },                                                      // the workshop
    { f: 276, cut: true, s: BENCH(276, { roll: 0.03 }) },                                     // "chamre ke boot"
    { f: 320, cut: true, s: CU(320, { roll: -0.03 }) },                                       // her whole shop: a phone (insert 349-441)
  ],
  3: [
    { f: 446, s: MS(446, { fov: 40 }) },                                                      // Price? DM. Account number
    { f: 516, cut: true, s: CU(516) },                                                        // the screenshot (insert)
  ],
  4: [
    { f: 615, s: BENCH(615) },                                                                // packs the boots
    { f: 658, cut: true, s: MS(658, { fov: 42 }) },                                           // ek aur, phir ek aur
    { f: 734, cut: true, s: CU(734) },                                                        // gallery (insert)
    { f: 805, cut: true, s: CU(805, { roll: 0.04 }, 0.005) },                                 // forty times the bank app
  ],
  5: [
    { f: 877, s: hold(R(0.9, 1.5, -2.9), R(-0.1, 1.2, 0), 877, 0.0025, { fov: 42 }) },      // Saturday evening, the count
    { f: 934, cut: true, s: CU(934) },                                                        // bank list / three in the gallery (inserts)
  ],
  6: [
    { f: 1052, s: hold(R(0.9, 1.5, -2.9), R(-0.1, 1.2, 0), 1052, 0.0025, { fov: 42 }) },    // good news
    { f: 1138, cut: true, s: hold(R(0.6, 1.45, -2.05), R(-0.1, 1.25, 0), 1138, 0.003, { fov: 40, roll: -0.05 }) }, // bad news
  ],
  7: [
    { f: 1227, s: hold([0.5, 3.2, -34], [-3.2, 1.9, -18], 1227, 0.002, { fov: 44 }) },      // "Dekho" (golden turn)
    { f: 1246, cut: true, s: GUY_MS(1246) },                                                  // a screenshot is not money
    { f: 1288, cut: true, s: hold([-2.6, 1.62, -22.9], [-5.6, 1.6, -20], 1288, 0.003, { fov: 36, roll: 0.03 }) }, // a picture of money
    { f: 1341, cut: true, s: GUY_MS(1341, { fov: 40 }) },                                     // the only proof (insert)
  ],
  8: [
    { f: 1447, s: MS(1447, { fov: 42 }) },                                                    // every order, a dozen apps
    { f: 1522, cut: true, s: BENCH(1522, { roll: -0.03 }) },                                  // ...and make boots too
    { f: 1564, cut: true, s: CU(1564, { roll: 0.05 }, 0.006) },                               // nobody can
  ],
  9: [
    { f: 1611, s: CU(1611) },                                                                 // one DPay link (insert)
    { f: 1671, cut: true, set: "street", s: BUYER(1671) },                                    // the customer pays from any app
    { f: 1713, cut: true, set: "street", s: hold([3.3, 1.6, 17.4], [6.0, 1.5, 20.0], 1713, 0.002, { fov: 36 }) }, // buyer insert
    { f: 1772, cut: true, set: "room", s: CU(1772) },                                         // DPay confirms (insert)
    { f: 1867, cut: true, set: "room", s: MS(1867, {}, 0.005) },                              // no screenshot needed
  ],
  10: [
    { f: 1912, s: CU(1912) },                                                                 // the gallery now (insert)
    { f: 1988, cut: true, set: "street", s: hold([-2.0, 0.6, -0.2], [-5.3, 0.45, 5.2], 1988, 0.003, { fov: 38 }) },   // boots first
    { f: 2029, dur: 60, set: "street", s: hold([-1.3, 1.6, 0.6], [-5.3, 1.05, 5.3], 2029, 0.002, { fov: 44 }) },   // up to the happy faces
  ],
};

const KICKS: [number, number][] = [[167, 0.3], [987, 0.6], [1138, 0.9], [1564, 0.8], [1867, 0.4]];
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
const BENCH_F: V3 = R(0.3, 1.05, 0.6);
export const DOF: Dof[] = [
  { f: 0, cInf: 0 }, { f: 92, dur: 60, cInf: 5 },
  { f: 167, cInf: 11, focus: at(eyesH) }, { f: 202, cInf: 0 }, { f: 276, cInf: 11, focus: at(BENCH_F) }, { f: 320, cInf: 13, focus: at(eyesH) },
  { f: 446, cInf: 11, focus: at(eyesH) }, { f: 516, cInf: 13, focus: at(eyesH) },
  { f: 615, cInf: 11, focus: at(BENCH_F) }, { f: 658, cInf: 10, focus: at(eyesH) }, { f: 734, cInf: 13, focus: at(eyesH) },
  { f: 877, cInf: 9, focus: at(eyesH) }, { f: 934, cInf: 13, focus: at(eyesH) },
  { f: 1052, cInf: 9, focus: at(eyesH) }, { f: 1138, cInf: 11, focus: at(eyesH) },
  { f: 1227, cInf: 0 }, { f: 1246, cInf: 11, focus: at([-5.5, 1.5, -20]) }, { f: 1288, cInf: 13, focus: at([-5.5, 1.55, -20]) },
  { f: 1341, cInf: 11, focus: at([-5.5, 1.5, -20]) },
  { f: 1447, cInf: 10, focus: at(eyesH) }, { f: 1522, cInf: 11, focus: at(BENCH_F) }, { f: 1564, cInf: 13, focus: at(eyesH) },
  { f: 1611, cInf: 13, focus: at(eyesH) }, { f: 1671, cInf: 9, focus: at([5.6, 1.5, 19.6]) }, { f: 1713, cInf: 12, focus: at([5.7, 1.5, 19.6]) },
  { f: 1772, cInf: 13, focus: at(eyesH) }, { f: 1867, cInf: 11, focus: at(eyesH) },
  { f: 1912, cInf: 13, focus: at(eyesH) }, { f: 1988, cInf: 8, focus: at([-5.3, 0.4, 5.0]) }, { f: 2029, dur: 60, cInf: 7, focus: at([-5.3, 1.1, 5.3]) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
/** phone inserts: a crisp phone screen in front of the lens (screen state key per frame, see screens.ts) */
export const PHONE: { a: number; b: number; state: (f: number) => string }[] = [
  { a: 349, b: 441, state: (f) => (f < 380 ? "insta0" : f < 410 ? "insta1" : "insta2") },
  { a: 516, b: 611, state: (f) => (f < 540 ? "chat2" : f < 575 ? "chat3" : "shot") },
  { a: 734, b: 805, state: (f) => `gallery${Math.min(40, Math.max(6, Math.round(6 + (f - 734) * 0.75)))}` },
  { a: 934, b: 1048, state: (f) => (f < 987 ? `bank${Math.min(37, Math.round((f - 934) * 1.2))}` : "missing") },
  { a: 1341, b: 1445, state: (f) => (f < 1389 ? "credit0" : "credit1") },
  { a: 1611, b: 1671, state: (f) => (f < 1625 ? "link0" : "link1") },
  { a: 1713, b: 1772, state: (f) => (f < 1740 ? "pay0" : "pay1") },
  { a: 1772, b: 1867, state: (f) => (f < 1800 ? "confirm0" : "confirm1") },
  { a: 1912, b: 1988, state: () => "happy" },
];
