// "The Parcel That Came Home" (DPay short, Urdu voice): timeline, camera grammar and lens, timed to
// shorts/dpay/parcel/voice/subs.json (frame = 30 x seconds). Camera grammar from the cartoon-3d-short skill:
// smootherstep glides of 18-40 f, hard cuts on big reframes, every hold creeps in, impact kicks flip sign each frame.
export const FPS = 30;
export const VOICE_FRAMES = 1980;     // 66.0 s of narration
export const END_AT = 1990;           // end card (logo + tagline) from here
export const TOTAL = 2070;
export const D0 = 0;                  // ground height (build.ts imports this)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- places ----------------
export const RX = 100;                           // Bilal's room set (open front, camera side = -z)
export const BILAL_AT: V3 = [RX, 0, 0.3];
export const BILAL_DOOR: V3 = [RX + 1.2, 0, -0.75]; // Bilal at the door, paying the rider
export const DOOR_IN: V3 = [RX + 2.1, 0, -0.8];  // rider standing in the room's door (right wall)
export const DOOR_A: V3 = [6.4, 0, 20.3];        // customer who "never ordered" (right side gate)
export const DOOR_B: V3 = [-5.4, 0, 40.2];       // wrong address (left side, blank wall)
export const BALCONY: V3 = [6.05, 3.55, 55];     // customer who changed her mind
export const GUY_AT: V3 = [-5.5, 0, -20];        // the buyer (left side door)
export const FIVE_Z = [70, 74, 78, 82, 86];       // five parcels on five doorsteps (right side, x = 5.3)

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type SetName = "street" | "room";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 170, light: "day", set: "street" },
  { id: 2, a: 170, b: 330, light: "day", set: "room", sunAz: -125, sunEl: 58 },
  { id: 3, a: 330, b: 509, light: "day", set: "room", sunAz: -125, sunEl: 58 },
  { id: 4, a: 509, b: 622, light: "day", set: "street" },
  { id: 5, a: 622, b: 776, light: "day", set: "room", sunAz: -125, sunEl: 58 },
  { id: 6, a: 776, b: 939, light: "day", set: "street" },
  { id: 7, a: 939, b: 1087, light: "day", set: "room", sunAz: -125, sunEl: 58 },
  { id: 8, a: 1087, b: 1262, light: "day", set: "room", sunAz: -125, sunEl: 58 },
  { id: 9, a: 1262, b: 1394, light: "golden", set: "street", sunAz: -150, sunEl: 20 },
  { id: 10, a: 1394, b: 1478, light: "golden", set: "street", sunAz: 168, sunEl: 24 },
  { id: 11, a: 1478, b: 1628, light: "day", set: "room", sunAz: -140, sunEl: 50 },
  { id: 12, a: 1628, b: 1855, light: "day", set: "room", sunAz: -125, sunEl: 58 },
  { id: 13, a: 1855, b: TOTAL, light: "day", set: "room", sunAz: -125, sunEl: 58 },
];
/** shots that change set mid-shot (cuts inside one shot id): which set each camera key uses */
export const XFADE: Record<number, number> = { 9: 8, 12: 8 };
export const FLASH_AT = 170;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- moving things ----------------
/** courier bike (x, z, heading +1 = toward +z) per beat; null = not on the street */
export type Bike = { x: number; z: number; dir: 1 | -1; parcels: number; v: number };
export const bikeAt = (f: number): Bike | null => {
  const t = f / FPS;
  if (f < 170) return { x: -1.6, z: 46 - 7.5 * t, dir: -1, parcels: 1, v: 7.5 };
  if (f >= 458 && f < 509) return { x: 1.6, z: -8 + 8 * (t - 15.27), dir: 1, parcels: 1, v: 8 };
  if (f >= 622 && f < 652) return { x: -1.6, z: 30 - 8 * (t - 20.72), dir: -1, parcels: 1, v: 8 };
  if (f >= 1947) return { x: 1.6, z: -12 + Math.max(0, t - 64.9) * 6 + 0.5 * Math.max(0, t - 64.9) ** 2, dir: 1, parcels: 2, v: 6 };
  return null;
};

/** the bike at f, or at the nearest frame that has one (camera keys are evaluated outside their own range too) */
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
/** a held framing that creeps in from f0 */
const hold = (pos: V3, look: V3, f0: number, rate = 0.0025, rest: Partial<Cam> = {}, punch = 0) => (f: number) => dolly(pos, look, pushK(f, f0, rate, punch), rest);
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

const B = BILAL_AT, R = (x: number, y: number, z: number): V3 => [RX + x, y, z];
const eyesB: V3 = [B[0], 1.5, B[2]];
/** square-on side view of the bike: camera level with it across the road, looking straight at the middle of the
 *  bike (lookY a little under the rider's middle so the subtitle band sits under the wheels) */
const bikeCam = (f: number, side: number, h: number, fov = 40, lookY = 0.55): Shot => {
  const b = bikeNear(f);
  return { pos: [b.x + side, h, b.z], look: [b.x, lookY, b.z], fov };
};

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: hold([4, 15, -22], [0, 2, 24], 0, 0.0022, { fov: 42 }) },
    { f: 53, dur: 34, s: (f) => bikeCam(f, 5.6, 1.0, 40) },          // down to the bike as it comes at us
    { f: 123, cut: true, s: hold([3.0, 1.6, 22.7], [6.05, 1.45, 19.9], 123, 0.003, { fov: 38, roll: -0.03 }) }, // "khareedar... nahin"
  ],
  2: [
    { f: 170, s: hold(R(0.3, 1.55, -2.7), add(eyesB, [0, -0.05, 0]), 170, 0.0025) },  // "Yeh Bilal hai"
    { f: 217, dur: 30, s: hold(R(1.7, 2.3, -5.6), R(-0.5, 1.2, 0.6), 217, 0.0018, { fov: 44 }) }, // the room: covers, shelf, window
    { f: 280, dur: 24, s: hold(R(0.7, 1.6, -2.3), R(0, 1.35, 0.3), 280, 0.0035, { fov: 38, roll: 0.03 }) }, // cash on delivery
  ],
  3: [
    { f: 330, s: hold(R(0.15, 1.62, -1.35), R(0, 1.55, 0.3), 330, 0.003, { fov: 36 }) },          // "Order aaya" ping
    { f: 372, cut: true, s: hold(R(-0.6, 1.3, -1.8), R(0, 1.1, 0.3), 372, 0.003, { fov: 38, roll: 0.04 }) }, // "Parcel pack"
    { f: 413, cut: true, s: hold(R(0.75, 1.6, -5.4), R(1.65, 1.3, -0.75), 413, 0.0025, { fov: 40 }) }, // "Courier ko paise"
    { f: 458, cut: true, set: "street", s: (f) => bikeCam(f, -6.4, 2.6, 44, 0.7) },                 // across the city
  ],
  4: [
    { f: 509, s: hold([1.6, 1.55, 14.6], [5.8, 1.4, 20.1], 509, 0.0025) },                           // knock knock
    { f: 574, cut: true, s: hold([3.3, 1.6, 17.4], [6.4, 1.5, 20.5], 574, 0.0035, { fov: 36, roll: -0.04 }, 0.006) }, // "Maine to order hi nahin kiya!"
  ],
  5: [
    { f: 622, set: "street", s: (f) => bikeCam(f, 5.6, 1.0, 40) },                      // back on the bike
    { f: 652, cut: true, set: "room", s: hold(R(0.8, 1.55, -5.0), R(1.65, 1.3, -0.75), 652, 0.0025) }, // pays again
    { f: 720, cut: true, set: "room", s: hold(R(0.2, 1.55, -1.9), R(0, 1.4, 0.3), 720, 0.004, { fov: 38, roll: 0.04 }) }, // his own parcel
  ],
  6: [
    { f: 776, s: hold([-1.4, 1.6, 36.3], [-4.75, 1.45, 40.3], 776, 0.003) },                         // wrong address
    { f: 834, cut: true, s: hold([-2.5, 1.62, 38.2], [-4.75, 1.6, 40.4], 834, 0.003, { fov: 36, roll: 0.03 }) }, // phone off
    { f: 875, cut: true, s: hold([1.0, 2.2, 48.6], [5.9, 4.3, 55], 875, 0.003, { fov: 40, roll: -0.03 }) }, // mood changed
  ],
  7: [
    { f: 939, s: hold(R(1.8, 2.4, -5.2), R(-0.7, 1.2, 0.2), 939, 0.002, { fov: 44 }) },          // end of the month
    { f: 967, dur: 36, s: hold(R(-0.6, 1.6, -2.5), R(-2.2, 1.25, 0.4), 967, 0.002, { fov: 40 }) }, // the shelf
    { f: 1050, cut: true, s: hold(R(0.22, 1.62, -1.25), R(0, 1.55, 0.3), 1050, 0.003, { fov: 36, roll: -0.04 }, 0.006) }, // "Do do baar"
  ],
  8: [
    { f: 1087, s: hold(R(0.9, 1.5, -2.9), R(-0.1, 1.2, 0), 1087, 0.0025, { fov: 42 }) },          // good news
    { f: 1182, cut: true, s: hold(R(0.6, 1.45, -2.05), R(-0.1, 1.25, 0), 1182, 0.003, { fov: 40, roll: -0.05 }) }, // bad news
  ],
  9: [
    { f: 1262, s: hold([0.5, 3.2, -34], [-3.2, 1.9, -18], 1262, 0.002, { fov: 44 }) },             // "Dekho" (night-blue turn)
    { f: 1351, cut: true, s: hold([-1.5, 1.6, -24.6], [-5.6, 1.45, -20], 1351, 0.003, { fov: 38 }) }, // refusing is free
  ],
  10: [
    { f: 1394, s: hold([3.3, 0.85, 64.0], [5.9, 0.5, 79], 1394, 0.0015, { fov: 42 }) },
    { f: 1411, dur: 40, s: hold([3.7, 0.8, 74.0], [5.9, 0.45, 84.0], 1411, 0.002, { fov: 40, roll: 0.03 }) }, // every fifth comes back
  ],
  11: [
    { f: 1478, s: hold(R(0.3, 1.55, -2.5), add(eyesB, [0, -0.05, 0]), 1478, 0.0025) },          // a small advance
    { f: 1540, cut: true, set: "street", s: hold([-2.4, 1.6, -23.7], [-5.6, 1.5, -20], 1540, 0.0025, { fov: 38 }) }, // the one who pays
    { f: 1587, dur: 24, set: "street", s: hold([-3.6, 1.62, -22.3], [-5.6, 1.55, -20], 1587, 0.003, { fov: 36 }, 0.006) }, // real buyer
  ],
  12: [
    { f: 1628, s: hold(R(0.3, 1.55, -2.5), add(eyesB, [0, -0.05, 0]), 1628, 0.0025) },
    { f: 1662, cut: true, s: hold(R(0.25, 1.5, -1.95), R(0, 1.45, 0.3), 1662, 0.0022, { fov: 38 }) }, // the DPay link (phone insert)
    { f: 1720, cut: true, set: "street", s: hold([-2.4, 1.6, -23.7], [-5.6, 1.5, -20], 1720, 0.0025, { fov: 38 }) }, // buyer pays from his app
    { f: 1750, cut: true, set: "street", s: hold([-3.1, 1.58, -22.6], [-5.6, 1.45, -20], 1750, 0.002, { fov: 38 }) }, // buyer's phone insert
    { f: 1799, cut: true, set: "room", s: hold(R(0.25, 1.5, -1.95), R(0, 1.45, 0.3), 1799, 0.002, { fov: 38 }, 0.005) }, // verified
  ],
  13: [
    { f: 1855, s: hold(R(0.75, 1.6, -5.4), R(1.65, 1.3, -0.75), 1855, 0.0025) },                     // courier still comes every day
    { f: 1911, dur: 26, s: hold(R(1.0, 1.55, -3.6), R(1.65, 1.35, -0.75), 1911, 0.003, { fov: 38, roll: 0.03 }) }, // "Bas ab..."
    { f: 1947, cut: true, set: "street", s: (f) => {                                             // ...pickups: ride off, crane up over Karachi
      const b = bikeNear(f), u = glide((f - 1947) / 110);
      return { pos: [b.x - 5.6 - 5 * u, 1.0 + 9 * u, b.z - 7 * u], look: [b.x, 0.55 + 0.6 * u, b.z + 5 * u], fov: 40 + 6 * u, roll: 0 };
    } },
  ],
};

const KICKS: [number, number][] = [[520, 0.35], [532, 0.35], [544, 0.45], [574, 0.8], [1050, 1.0], [1182, 0.6], [1452, 0.5], [1799, 0.4]];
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
/** which set the camera of shot `id` is in at frame f (a shot may cut between room and street) */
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
/** the camera key index active at f (cast.ts stages per key) */
export const keyAt = (id: number, f: number) => { let i = 0; CAMS[id].forEach((k, j) => { if (f >= k.f) i = j; }); return i; };

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const at = (p: V3) => () => p;
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },                                     // street aerial
  { f: 53, dur: 34, cInf: 8 },                          // down at the bike
  { f: 123, cInf: 12, focus: at([6.3, 1.5, 20.6]) },    // uncle at the gate
  { f: 170, cInf: 11, focus: at(eyesB) },               // Bilal MS
  { f: 217, dur: 30, cInf: 0 },                         // room wide
  { f: 280, dur: 24, cInf: 10, focus: at(eyesB) },
  { f: 330, cInf: 13, focus: at(eyesB) },               // CU
  { f: 372, cInf: 11, focus: at(R(0, 1.1, 0.3)) },      // the parcel
  { f: 413, cInf: 8 },                                  // door 2-shot
  { f: 458, cInf: 0 },                                  // aerial ride
  { f: 509, cInf: 9, focus: at([5.5, 1.5, 19.8]) },     // knock
  { f: 574, cInf: 13, focus: at([6.4, 1.55, 20.6]) },   // uncle CU
  { f: 622, cInf: 6 },                                  // ride back
  { f: 652, cInf: 8 },
  { f: 720, cInf: 12, focus: at(eyesB) },
  { f: 776, cInf: 9, focus: at([-4.6, 1.5, 40.4]) },
  { f: 834, cInf: 12, focus: at([-4.6, 1.55, 40.4]) },
  { f: 875, cInf: 7, focus: at([6.05, 5.0, 55]) },
  { f: 939, cInf: 0 },                                  // room wide
  { f: 967, dur: 36, cInf: 7 },                         // shelf
  { f: 1050, cInf: 14, focus: at(eyesB) },              // "do do baar"
  { f: 1087, cInf: 9, focus: at(eyesB) },
  { f: 1182, cInf: 11, focus: at(eyesB) },
  { f: 1262, cInf: 0 },                                 // golden wide
  { f: 1351, cInf: 11, focus: at([-5.5, 1.5, -20]) },
  { f: 1394, cInf: 6 },                                 // five parcels
  { f: 1478, cInf: 11, focus: at(eyesB) },
  { f: 1540, cInf: 11, focus: at([-5.5, 1.5, -20]) },
  { f: 1628, cInf: 11, focus: at(eyesB) },
  { f: 1662, cInf: 16 },                                // phone insert: focus = look -> set per shot in world (phone)
  { f: 1720, cInf: 11, focus: at([-5.5, 1.5, -20]) },
  { f: 1750, cInf: 16 },
  { f: 1799, cInf: 16 },
  { f: 1855, cInf: 8 },
  { f: 1947, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
/** phone inserts: frames where a phone screen card hangs in front of the lens (state, viewer) */
export const PHONE: { a: number; b: number; state: (f: number) => number; kind: "seller" | "buyer" }[] = [
  { a: 288, b: 330, state: () => 0, kind: "seller" },
  { a: 1662, b: 1720, state: (f) => (f < 1668 ? 0 : 1), kind: "seller" },
  { a: 1750, b: 1799, state: (f) => (f < 1770 ? 1 : 2), kind: "buyer" },
  { a: 1799, b: 1855, state: () => 3, kind: "seller" },
];
