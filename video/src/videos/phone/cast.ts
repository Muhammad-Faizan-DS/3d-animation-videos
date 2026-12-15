// "A Nation That Pays by Phone" cast as lit flat cards in the 3D world (pool / Actor / Fx machinery from the
// cartoon-3d-short skill): Asad the kurta seller, Sana the buyer, the courier (on foot and on the bike card), the chai
// wala, Nani, the rickshaw wala, the screenshot editor, street folk; plus effects (paid pings, QR stand, Eidi, bubbles).
import * as THREE from "three";
import {
  Pen, bodyFront, bikeRider, fxBurst, fxShadow, fxContact, fxQuestion, fxKnock, fxNote200,
  ASAD, SANA, GUY, RIDER, UNCLE, NANI, RICK, KARACHI_FOLK, Outfit, Expr, FrontOpts, Prop,
} from "./toon";
import { FPS, V3, SHOTS, SELLER_AT, SELLER_DOOR, DOOR_IN, GUY_AT, BUYER_AT, RIDER_GATE, CHAI_AT, CHAI_BUYER, NANI_AT, RICK_AT, bikeAt, clamp01, smooth } from "./story";
import { fxBubble, fxShotCard, fxApp, fxCount, fxPaid, fxQR, fxEnvelope, fxBag } from "./screens";
import { ROAD_Y } from "./city";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216;
/** bike card units: the rider inside is drawn at 1.05 x the person design, so the same metres per unit / 1.05 */
export const BU = SU / 1.05;
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
export const BIKE = (() => { const g = new THREE.PlaneGeometry(1400 * BU, 1000 * BU); g.translate(0, (985 - 500) * BU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = this.r!.key.includes("|phone") ? 10 : 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "bike"; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean; noDepth?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; fwd: THREE.Vector3; up: THREE.Vector3; fov: number; sun: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const tmp = new THREE.Vector3();
let SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
let LNAME: "day" | "golden" = "day";
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

// ---------------- blinks ----------------
const LID = [0.5, 1, 1, 0.5];
const lidAt = (f: number, i: number, swaps: number[] = []) => {
  f = Math.round(f); // story time is fractional on the recorded-voice timeline
  for (const fs of swaps) { const k = f - (fs - 2) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

// ---------------- people ----------------
type Who = { i: number; o: Outfit; okey: string };
const W_ASAD: Who = { i: 1, o: ASAD, okey: "asad" }, W_GUY: Who = { i: 5, o: GUY, okey: "guy" }, W_SANA: Who = { i: 4, o: SANA, okey: "sana" };
const W_RIDER: Who = { i: 2, o: RIDER, okey: "rider" }, W_CHAI: Who = { i: 3, o: UNCLE, okey: "chai" }, W_NANI: Who = { i: 6, o: NANI, okey: "nani" };
const W_RICK: Who = { i: 7, o: RICK, okey: "rick" }, W_CHAIB: Who = { i: 8, o: KARACHI_FOLK[2], okey: "chaib" };
type Act = { expr?: Expr; prop?: Prop; wave?: number; look?: number; toward?: V3; facing?: -1 | 0 | 1; headTilt?: number; swaps?: number[] };

const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

/** a standing person (front view; facing turns the face toward a world point) */
const person = (cam: CamInfo, out: Stage, f: number, who: Who, at: V3, a: Act, scale = 1, shadow = true) => {
  const [x, y, z] = at;
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  if (d < 0.6 || (who.i >= 20 && d < 3)) return;
  const [w, h, k] = tier(d);
  let facing = a.facing ?? 0, mirror = false;
  // props are held in the screen-right hand: a person turned toward someone on their left is drawn mirrored
  if (a.toward) { const s = (a.toward[0] - x) * cam.right.x + (a.toward[2] - z) * cam.right.z; facing = Math.abs(s) < 0.15 ? 0 : 1; mirror = s < -0.15; }
  const fo: FrontOpts = { mode: "stand", expr: a.expr ?? "neutral", prop: a.prop ?? null, wave: a.wave, look: a.look ?? 0, facing: facing as -1 | 0 | 1,
    headTilt: a.headTilt, blink: a.expr === "laugh" || a.expr === "smile_closed" ? 0 : lidAt(f, who.i, a.swaps), light: light2D(cam, mirror), seed: who.i + 2 };
  out.places.push({ key: `F|${who.okey}|${fkey(fo)}`, x, y, z, scale, mirror, draw: (p) => bodyFront(p, who.o, fo), size: [w, h, k] });
  if (shadow) blob(out, x, y, z, scale);
};

/** the courier bike card at the bike path position (null = no bike) */
const bike = (cam: CamInfo, out: Stage, f: number, parcels?: number) => {
  const b = bikeAt(f);
  if (!b) return;
  const x = b.x, z = b.z, y = ROAD_Y;
  const d = cam.pos.distanceTo(tmp.set(x, y + 1, z));
  const k = d < 5 ? 1.5 : d < 14 ? 0.8 : 0.4;
  // the card stands along the road (a true side view), not turned to the camera: a billboard turned toward a camera
  // looking down the road crosses the lanes at an angle and reads as a tilted bike. Far away it may turn a little
  // toward the camera so it never goes edge-on.
  const sd = cam.pos.x >= x ? 1 : -1, side = (sd * Math.PI) / 2;
  const bb = Math.atan2(cam.pos.x - x, cam.pos.z - z);
  let dy = Math.atan2(Math.sin(bb - side), Math.cos(bb - side));
  const lim = THREE.MathUtils.clamp((d - 8) / 20, 0, 1) * THREE.MathUtils.degToRad(50);
  dy = THREE.MathUtils.clamp(dy, -lim, lim);
  const yaw = side + dy;
  const mirror = sd === b.dir;
  const spin = q(((z / (118 * BU)) * b.dir) % ((Math.PI * 2) / 3), 12 / ((Math.PI * 2) / 3));
  const n = parcels ?? b.parcels, light = light2D(cam, mirror), blink = lidAt(f, 2);
  out.places.push({ key: `B|${spin}|${n}|${q(light)}|${blink}`, geo: "bike", x, y, z, mirror, yaw, size: [Math.round(1400 * k), Math.round(1000 * k), k],
    draw: (p) => bikeRider(p, RIDER, { spin, parcel: n, expr: "neutral", light, blink, seed: 4 }) });
  blob(out, x, y, z, 1.6);
};

/** an effect card at a world point, popping in over 4 frames */
const pop = (out: Stage, f: number, f0: number, f1: number, key: string, cw: number, ch: number, draw: (p: Pen) => void, at: V3, w: number, rot = 0) => {
  if (f < f0 || f >= f1) return;
  const u = Math.min(1, (f - f0 + 1) / 4), s = u < 1 ? 0.4 + 0.75 * u : 1 + 0.04 * Math.sin((f - f0) * 0.35), e = f > f1 - 4 ? (f1 - f) / 4 : 1;
  out.fx.push({ key, cw, ch, draw, x: at[0], y: at[1], z: at[2], w: w * s * e, h: (w * ch) / cw * s * e, rot: rot + 0.05 * Math.sin((f - f0) * 0.2) });
};
const near = (p: V3, dx: number, dz: number, dy = 0): V3 => [p[0] + dx, p[1] + dy, p[2] + dz];
/** a point beside `at`, s metres to screen-right, dy up, a little toward the lens */
const beside = (cam: CamInfo, at: V3, s: number, dy: number, toLens = 0.3): V3 => {
  const tx = cam.pos.x - at[0], tz = cam.pos.z - at[2], n = Math.hypot(tx, tz) || 1;
  return [at[0] + cam.right.x * s + (tx / n) * toLens, at[1] + dy, at[2] + cam.right.z * s + (tz / n) * toLens];
};
const FOLK: { o: number; at: V3; expr: Expr }[] = [
  { o: 0, at: [-5.6, 0, 6], expr: "smile" }, { o: 1, at: [-5.2, 0, 12.5], expr: "neutral" }, { o: 3, at: [5.4, 0, 28], expr: "smile_closed" },
  { o: 2, at: [-5.0, 0, 25], expr: "grin" }, { o: 0, at: [5.6, 0, 44], expr: "neutral" }, { o: 1, at: [-5.5, 0, 58], expr: "smile" },
  { o: 3, at: [-5.3, 0, -8], expr: "neutral" }, { o: 2, at: [5.5, 0, -12], expr: "smile" }, { o: 1, at: [5.2, 0, -30], expr: "neutral" },
  { o: 0, at: [-5.4, 0, 66], expr: "grin" }, { o: 2, at: [-5.2, 0, 80], expr: "smile_closed" }, { o: 3, at: [5.3, 0, 6], expr: "smile" },
  { o: 0, at: [5.5, 0, 11], expr: "neutral" },
];
const folk = (cam: CamInfo, out: Stage, f: number, phones: boolean, keepOff: V3[]) =>
  FOLK.forEach((p, i) => {
    if (cam.pos.distanceTo(tmp.set(...p.at)) > 70) return;
    if (keepOff.some((q) => Math.hypot(q[0] - p.at[0], q[2] - p.at[2]) < 3.5)) return;
    person(cam, out, f, { i: 20 + i, o: KARACHI_FOLK[p.o], okey: `folk${p.o}` }, p.at, { expr: p.expr, look: i % 3 - 1, prop: phones && i % 3 !== 2 ? "phone" : null });
  });
const knockK = (f: number, hits: number[]) => {
  let k = 0;
  for (const fh of hits) { const n = f - fh; if (n >= -4 && n < 0) k = Math.max(k, smooth((n + 4) / 4)); else if (n >= 0 && n < 6) k = Math.max(k, 1 - n / 6); }
  return k;
};
/** green "paid" pings popping over the street folk's phones */
const PING_AT: V3[] = Array.from({ length: 22 }, (_, i) => [(i % 2 ? 1 : -1) * (5.2 + 0.6 * hh(i, 4)), 2.4 + 5 * hh(i, 5), 2 + 58 * hh(i, 6)] as V3);
const pings = (out: Stage, f: number, f0: number, f1: number, w = 2.4) => PING_AT.forEach((p, i) => {
  const span = Math.max(1, f1 - f0 - 30), a = f0 + Math.round(hh(i, 7) * span), b = a + 30;
  pop(out, f, a, b, "paid", 220, 220, (pp) => fxPaid(pp.g), p, w);
});

// ---------------- the shots ----------------
export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  LNAME = SHOTS[id - 1].light;
  SUN = cam.sun.clone().normalize();
  const street = cam.pos.x < 50;
  const P = (who: Who, at: V3, a: Act, sc = 1) => person(cam, out, f, who, at, a, sc);
  if (street) {
    folk(cam, out, f, id <= 2 || id === 5, [CHAI_AT, CHAI_BUYER, NANI_AT, RICK_AT, BUYER_AT, RIDER_GATE, GUY_AT]);
    bike(cam, out, f);
    if (id === 1 && f < 167) pings(out, f, 10, 167);
    if (id === 2 && f >= 435) pings(out, f, 440, 511);
    if (id === 5) pings(out, f, 958, 1015);
    // the regulars
    P(W_CHAI, CHAI_AT, { expr: id === 2 && f >= 230 && f < 289 ? "grin" : "smile", look: 1 });
    P(W_CHAIB, CHAI_BUYER, { expr: "smile", prop: "phone", look: -1 });
    P(W_NANI, NANI_AT, { expr: id === 2 && f >= 289 && f < 354 ? "grin" : "smile_closed", prop: "phone", swaps: [300] });
    P(W_RICK, RICK_AT, { expr: id === 2 && f >= 392 && f < 435 ? "grin" : "neutral", prop: id === 2 && f >= 354 && f < 435 ? "thumb" : null, swaps: [392] });
    out.fx.push({ key: "qr", cw: 260, ch: 340, draw: (p) => fxQR(p.g), x: CHAI_AT[0] + 0.25, y: 1.05, z: CHAI_AT[2] - 0.55, w: 0.34, h: 0.44 });
    if (id === 2) {
      pop(out, f, 262, 289, "paid", 220, 220, (p) => fxPaid(p.g), [CHAI_BUYER[0], 2.15, CHAI_BUYER[2]], 0.34);
      pop(out, f, 300, 354, "eidi", 300, 200, (p) => fxEnvelope(p.g), beside(cam, NANI_AT, 0.55, 1.75 + 0.004 * (f - 300)), 0.42, 0.1);
      pop(out, f, 392, 435, "bub-raast", 760, 200, (p) => fxBubble(p.g, "Raast kar dein!", false, 760), beside(cam, RICK_AT, 0.05, 2.15), 0.86, 0.04);
    }
    // Sana at her gate (not home in shot 4)
    if (id !== 4 && !(id === 1)) {
      let a: Act = { expr: "smile", prop: "phone", look: -1 };
      if (id === 3) a = f < 602 ? { expr: "smile", prop: "phone", swaps: [568] } : { expr: "grin", prop: "phone", swaps: [602] };
      if (id === 6) a = { expr: "stern", prop: "phone", swaps: [1181] };
      if (id === 7) a = f < 1389 ? { expr: "stern", prop: "phone" } : { expr: "stern", prop: "no", wave: Math.sin(f * 0.5), swaps: [1389] };
      if (id === 8) a = { expr: f < 1760 ? "smile" : "grin", prop: "phone", swaps: [1760] };
      if (id === 9) a = f < 1955 ? { expr: "smile" } : { expr: "grin", prop: f < 1973 ? "cash" : "thumb", toward: RIDER_GATE, swaps: [1973] };
      P(W_SANA, BUYER_AT, a);
    }
    if (id === 3) pop(out, f, 604, 644, "bub-cod", 760, 200, (p) => fxBubble(p.g, "COD please!", false, 760), beside(cam, BUYER_AT, -0.05, 2.12), 0.8, 0.04);
    if (id === 6) pop(out, f, 1186, 1205, "question", 200, 300, fxQuestion, beside(cam, BUYER_AT, 0.42, 1.95), 0.26, 0.15);
    // the courier at Sana's gate
    if (id === 1 && f >= 167) {
      P(W_RIDER, RIDER_GATE, { expr: "nervous", prop: "parcel", look: 1 });
      pop(out, f, 172, 207, "bag", 260, 300, (p) => fxBag(p.g, false), beside(cam, RIDER_GATE, 0.5, 1.0), 0.34, 0.1);
      pop(out, f, 176, 207, "cod", 300, 180, (p) => fxCount(p.g, "COD"), beside(cam, RIDER_GATE, -0.45, 2.15), 0.5, -0.08);
    }
    if (id === 4 && f >= 824 && f < 854) {
      const hits = [828, 836, 844];
      P(W_RIDER, RIDER_GATE, { expr: f < 844 ? "neutral" : "pained", prop: ["knock", knockK(f, hits)], toward: [6.4, 0, 20.3] });
      for (const fh of hits) if (f >= fh && f < fh + 7) { const u = (f - fh) / 7; out.fx.push({ key: `knock${q(u, 30)}`, cw: 300, ch: 300, draw: (p) => fxKnock(p, q(u, 30)), x: 6.3, y: 1.5, z: 19.85, w: 0.55, h: 0.55 }); }
      pop(out, f, 836, 854, "question", 200, 300, fxQuestion, beside(cam, RIDER_GATE, 0.4, 2.2), 0.3, 0.15);
    }
    if (id === 9 && f >= 1955) {
      P(W_RIDER, RIDER_GATE, { expr: "grin", prop: f < 1973 ? "parcel" : "thumb", toward: BUYER_AT, swaps: [1973] });
      pop(out, f, 1978, 2033, "bagx", 260, 300, (p) => fxBag(p.g, true), beside(cam, RIDER_GATE, -0.3, 1.72), 0.3, -0.08);
    }
    if (id === 7) {
      P(W_GUY, GUY_AT, { expr: f < 1562 ? "neutral" : "grin", prop: "phone", look: 1, swaps: [1562] });
      pop(out, f, 1566, 1644, "shotcard", 300, 520, (p) => fxShotCard(p.g), beside(cam, GUY_AT, 0.48, 1.5), 0.42, 0.12);
      pop(out, f, 1572, 1600, "burst", 500, 500, (p) => fxBurst(p, 0.5, "#fff3b0"), beside(cam, GUY_AT, 0.48, 1.5, 0.35), 0.5);
    }
    return out;
  }
  // ---- Asad's room ----
  let at: V3 = SELLER_AT, a: Act = { expr: "neutral" };
  const door = (b: Act) => P(W_RIDER, DOOR_IN, { toward: SELLER_DOOR, ...b });
  switch (id) {
    case 3: a = f < 668 ? { expr: "pained", prop: "phone", swaps: [646] } : { expr: "smile_closed", prop: "thumb", swaps: [668] }; break;
    case 5:
      if (f < 1015) {
        at = SELLER_DOOR; a = { expr: "pained", prop: "cashOut", toward: DOOR_IN, swaps: [886] }; door({ expr: "nervous", prop: "parcel" });
        pop(out, f, 900, 956, "note1", 300, 180, fxNote200, beside(cam, SELLER_DOOR, 0.35, 1.95), 0.3, 0.12);
        pop(out, f, 925, 956, "note2", 300, 180, fxNote200, beside(cam, SELLER_DOOR, 0.65, 2.15), 0.3, -0.1);
      } else a = { expr: "dazed", prop: "cash", swaps: [1015] };
      break;
    case 6:
      if (f < 1181) {
        a = { expr: "grin", prop: "phone" };
        pop(out, f, 1130, 1181, "app0", 220, 220, (p) => fxApp(p.g, "#24476b", "Bank"), beside(cam, SELLER_AT, -0.3, 1.85), 0.24, -0.1);
        pop(out, f, 1138, 1181, "app1", 220, 220, (p) => fxApp(p.g, "#25a35a", "Wallet"), beside(cam, SELLER_AT, 0.3, 1.85), 0.24, 0.1);
      } else a = { expr: "stern", prop: "phone", look: 1, swaps: [1205] };
      break;
    case 8:
      if (f < 1865) a = { expr: f < 1830 ? "smile" : "grin", prop: "phone", swaps: [1830] };
      else { a = { expr: "laugh", prop: "thumb", swaps: [1865] }; pop(out, f, 1867, 1900, "burst", 500, 500, (p) => fxBurst(p, 0.5, "#fff3b0"), beside(cam, SELLER_AT, 0.35, 1.5, 0.3), 0.6); }
      break;
  }
  if (id === 5 && f < 1015) { /* at the door */ }
  P(W_ASAD, at, a);
  return out;
};
export { FPS };
