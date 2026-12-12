// The Parcel cast as lit flat cards in the 3D world (pool / Actor / Fx machinery from the cartoon-3d-short skill):
// Bilal, the rider (on foot and on the bike card), the uncle at the gate, the aunty on the balcony, the buyer, street
// folk; plus the effects (knocks, "?", phone off, Rs 200 note, burst) and the phone screen inserts.
import * as THREE from "three";
import {
  Pen, bodyFront, bikeRider, fxBurst, fxShadow, fxContact, fxQuestion, fxPhoneOff, fxKnock, fxNote200, fxStars,
  BILAL, RIDER, UNCLE, AUNTY, GUY, KARACHI_FOLK, Outfit, Expr, FrontOpts, Prop,
} from "./toon";
import { FPS, V3, SHOTS, BILAL_AT, BILAL_DOOR, DOOR_IN, DOOR_A, DOOR_B, BALCONY, GUY_AT, bikeAt, clamp01, smooth } from "./story";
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
const W_BILAL: Who = { i: 1, o: BILAL, okey: "bilal" }, W_RIDER: Who = { i: 2, o: RIDER, okey: "rider" }, W_UNCLE: Who = { i: 3, o: UNCLE, okey: "uncle" };
const W_AUNTY: Who = { i: 4, o: AUNTY, okey: "aunty" }, W_GUY: Who = { i: 5, o: GUY, okey: "guy" };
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
const knockK = (f: number, hits: number[]) => {
  let k = 0;
  for (const fh of hits) { const n = f - fh; if (n >= -4 && n < 0) k = Math.max(k, smooth((n + 4) / 4)); else if (n >= 0 && n < 6) k = Math.max(k, 1 - n / 6); }
  return k;
};
const near = (p: V3, dx: number, dz: number, dy = 0): V3 => [p[0] + dx, p[1] + dy, p[2] + dz];
const FOLK: { o: number; at: V3; expr: Expr }[] = [
  { o: 0, at: [-5.6, 0, 6], expr: "smile" }, { o: 1, at: [-5.2, 0, 12.5], expr: "neutral" }, { o: 3, at: [5.4, 0, 28], expr: "smile_closed" },
  { o: 2, at: [-5.0, 0, 25], expr: "grin" }, { o: 0, at: [5.6, 0, 44], expr: "neutral" }, { o: 1, at: [-5.5, 0, 58], expr: "smile" },
  { o: 3, at: [-5.3, 0, -8], expr: "neutral" }, { o: 2, at: [5.5, 0, -12], expr: "smile" }, { o: 1, at: [5.2, 0, -30], expr: "neutral" },
  { o: 0, at: [-5.4, 0, 66], expr: "grin" }, { o: 2, at: [-5.2, 0, 80], expr: "smile_closed" },
];
const folk = (cam: CamInfo, out: Stage, f: number) =>
  FOLK.forEach((p, i) => {
    if (cam.pos.distanceTo(tmp.set(...p.at)) > 70) return;
    const bk = bikeAt(f);
    if (bk && Math.abs(p.at[2] - bk.z) < 2.6) return; // never stand right behind the passing bike (reads as riding pillion)
    person(cam, out, f, { i: 20 + i, o: KARACHI_FOLK[p.o], okey: `folk${p.o}` }, p.at, { expr: p.expr, look: i % 3 - 1 });
  });

// ---------------- the shots ----------------
const R = (x: number, z: number): V3 => [BILAL_AT[0] + x, 0, z];
const RIDER_GATE: V3 = [5.7, 0, 19.5], RIDER_B: V3 = [-4.6, 0, 40.4], RIDER_BAL: V3 = [5.0, 0, 52.9], RIDER_GUY: V3 = [-5.0, 0, -21.5];

export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  LNAME = SHOTS[id - 1].light;
  SUN = cam.sun.clone().normalize();
  const street = cam.pos.x < 50;
  const P = (who: Who, at: V3, a: Act, sc = 1) => person(cam, out, f, who, at, a, sc);
  if (street) folk(cam, out, f);
  switch (id) {
    case 1: {
      if (f < 123) bike(cam, out, f);
      if (f < 123) P(W_UNCLE, DOOR_A, { expr: "neutral" });
      else {
        P(W_UNCLE, DOOR_A, { expr: f < 128 ? "stern" : "stern", prop: "no", wave: Math.sin(f * 0.55), toward: RIDER_GATE });
        P(W_RIDER, RIDER_GATE, { expr: "nervous", prop: "parcel", toward: DOOR_A });
      }
      break;
    }
    case 2: case 3: case 5: case 7: case 8: case 11: case 12: case 13: {
      if (street) break;
      const door = (a: Act) => P(W_RIDER, DOOR_IN, { toward: BILAL_DOOR, ...a });
      let b: Act = { expr: "neutral" };
      if (id === 2) b = f < 217 ? { expr: "smile", swaps: [172] } : f < 280 ? { expr: "grin", prop: "phone" } : { expr: "smile_closed", prop: "phone" };
      if (id === 3) {
        if (f < 372) { b = { expr: "grin", prop: "phone" }; pop(out, f, 333, 352, "burst", 500, 500, (p) => fxBurst(p, 0.4, "#fff3b0"), near(BILAL_AT, 0.3, -0.2, 1.42), 0.32); }
        else if (f < 413) b = { expr: "smile_closed", prop: "parcel" };
        else { b = { expr: "smile", prop: "cashOut", toward: DOOR_IN }; door({ expr: "grin", prop: f < 440 ? "parcel" : "cash" }); }
      }
      if (id === 5) {
        if (f < 720) { b = { expr: "pained", prop: "cashOut", toward: DOOR_IN, swaps: [652] }; door({ expr: "nervous", prop: "parcel" }); }
        else b = { expr: "dazed", prop: "parcel", swaps: [720] };
      }
      if (id === 7) b = f < 1050 ? { expr: "dazed", prop: "arms", look: -1 } : { expr: "shock", prop: "arms", swaps: [1050] };
      if (id === 8 && f >= 1186 && f < 1230) { const u = q(((f - 1186) / 14) % 1, 30); out.fx.push({ key: `stars${u}`, cw: 420, ch: 210, draw: (p) => fxStars(p, u), x: BILAL_AT[0], y: 2.05, z: BILAL_AT[2] - 0.05, w: 0.62, h: 0.31 }); }
      if (id === 8) b = f < 1182 ? { expr: f < 1108 ? "smile" : "smile_closed", prop: "thumb" } : { expr: f < 1220 ? "dazed" : "pained", swaps: [1182, 1220] };
      if (id === 11) {
        b = { expr: "grin", prop: "cash" };
        pop(out, f, 1490, 1540, "note200", 300, 180, fxNote200, near(BILAL_AT, -0.38, -0.25, 1.78), 0.3, 0.12);
      }
      if (id === 12) b = f < 1799 ? { expr: "smile", prop: "phone" } : { expr: "laugh", prop: "phone", swaps: [1799] };
      if (id === 13) {
        b = f < 1911 ? { expr: "smile", prop: "parcel", toward: DOOR_IN } : { expr: "grin", prop: "arms" };
        door({ expr: f < 1911 ? "smile" : "grin", prop: f < 1911 ? "thumb" : "parcel" });
      }
      const atDoor = (id === 3 && f >= 413) || (id === 5 && f < 720) || id === 13;
      P(W_BILAL, atDoor ? BILAL_DOOR : BILAL_AT, atDoor ? { ...b, toward: DOOR_IN } : b);
      break;
    }
    case 4: {
      const k = knockK(f, [520, 532, 544]);
      if (f < 574) P(W_RIDER, RIDER_GATE, { expr: "neutral", prop: f < 560 ? ["knock", k] : "parcel", toward: DOOR_A });
      for (const fh of [520, 532, 544]) if (f >= fh && f < fh + 7) {
        const u = (f - fh) / 7;
        out.fx.push({ key: `knock${q(u, 30)}`, cw: 300, ch: 300, draw: (p) => fxKnock(p, q(u, 30)), x: DOOR_A[0] - 0.1, y: 1.5, z: DOOR_A[2] - 0.45, w: 0.55, h: 0.55 });
      }
      if (f >= 562) P(W_UNCLE, DOOR_A, { expr: f < 590 ? "shock" : "stern", prop: "no", wave: Math.sin(f * 0.6), toward: RIDER_GATE, swaps: [574] });
      break;
    }
    case 6: {
      if (f < 875) {
        P(W_RIDER, RIDER_B, { expr: f < 834 ? "nervous" : "pained", prop: f < 834 ? "parcel" : "phoneEar", toward: f < 834 ? DOOR_B : undefined, look: f < 834 ? 0 : 1 });
        pop(out, f, 786, 830, "question", 200, 300, fxQuestion, near(RIDER_B, 0.35, 0, 2.35), 0.38, 0.15);
        pop(out, f, 840, 875, "phoneOff", 300, 300, fxPhoneOff, near(RIDER_B, -0.6, 0.35, 1.85), 0.45, -0.1);
      } else {
        P(W_AUNTY, [BALCONY[0], BALCONY[1], BALCONY[2]], { expr: f < 893 ? "neutral" : "smile_closed", prop: f < 893 ? null : "shrug", look: f < 893 ? 0 : -1, swaps: [893] }, 1);
        P(W_RIDER, RIDER_BAL, { expr: "nervous", prop: "parcel", toward: BALCONY });
      }
      break;
    }
    case 9: {
      if (f < 1351) P(W_GUY, GUY_AT, { expr: "grin", prop: "phone", look: 1 });
      else {
        P(W_GUY, GUY_AT, { expr: "smile_closed", prop: "no", wave: Math.sin(f * 0.5), toward: RIDER_GUY, swaps: [1351] });
        P(W_RIDER, RIDER_GUY, { expr: "nervous", prop: "parcel", toward: GUY_AT });
      }
      break;
    }
    case 10: {
      break;
    }
  }
  // street keys inside room shots (11, 12): the buyer
  if (street && (id === 11 || id === 12)) {
    const pays = id === 11 && f < 1587;
    P(W_GUY, GUY_AT, id === 11 ? { expr: pays ? "smile" : "grin", prop: pays ? "phone" : "thumb", swaps: [1587] } : { expr: "smile", prop: "phone", look: 1 });
    if (id === 11 && f >= 1595 && f < 1618) pop(out, f, 1595, 1618, "burst", 500, 500, (p) => fxBurst(p, 0.5, "#fff3b0"), near(GUY_AT, 0.6, -0.3, 1.6), 0.5);
  }
  if (street && id === 13) bike(cam, out, f, 2);
  if (street && (id === 3 || id === 5)) bike(cam, out, f);
  return out;
};
export { FPS };
