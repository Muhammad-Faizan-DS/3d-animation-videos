// "Screenshot Bhej Diya" cast as lit flat cards in the 3D world (pool / Actor / Fx machinery from the cartoon-3d-short
// skill): Hira, the man who pays in pictures, Sana (the real customer), street folk and customers in Hira's boots; plus
// the effects (chat bubbles, screenshot cards, bank-app tiles, x40, stars, bursts).
import * as THREE from "three";
import {
  Pen, bodyFront, bikeRider, fxBurst, fxShadow, fxContact, fxQuestion, fxStars, fxKnock,
  HIRA, SANA, GUY, RIDER, BOOTED, KARACHI_FOLK, Outfit, Expr, FrontOpts, Prop,
} from "./toon";
import { FPS, V3, SHOTS, HIRA_AT, BENCH_AT, GUY_AT, BUYER_AT, CREW, bikeAt, clamp01 } from "./story";
import { fxBubble, fxShotCard, fxFrameMoney, fxApp, fxCount, fxBoot } from "./screens";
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
const W_HIRA: Who = { i: 1, o: HIRA, okey: "hira" }, W_GUY: Who = { i: 5, o: GUY, okey: "guy" }, W_SANA: Who = { i: 4, o: SANA, okey: "sana" };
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
const hammerK = (f: number, f0: number, period = 14) => { const u = (((f - f0) % period) + period) % period / period; return q(u < 0.7 ? 0 : (u - 0.7) / 0.3, 8); };
const starsAt = (out: Stage, f: number, f0: number, f1: number, at: V3, y = 2.05) => {
  if (f < f0 || f >= f1) return;
  const u = q(((f - f0) / 14) % 1, 30);
  out.fx.push({ key: `stars${u}`, cw: 420, ch: 210, draw: (p) => fxStars(p, u), x: at[0], y, z: at[2] - 0.05, w: 0.62, h: 0.31 });
};
/** the boot on the last at the bench (a card in front of Hira) with hammer-strike lines */
const anvil = (out: Stage, cam: CamInfo, f: number, f0: number, period: number) => {
  const at = beside(cam, BENCH_AT, 0.16, 1.02, 0.42);
  out.fx.push({ key: "bootcard", cw: 300, ch: 300, draw: (p) => fxBoot(p.g), x: at[0], y: at[1], z: at[2], w: 0.36, h: 0.36 });
  const n = ((f - f0) % period + period) % period - Math.round(period * 0.85);
  if (n >= 0 && n < 6) { const u = q(n / 6, 30); out.fx.push({ key: `knock${u}`, cw: 300, ch: 300, draw: (p) => fxKnock(p, u), x: at[0] - 0.02, y: at[1] + 0.1, z: at[2] - 0.05, w: 0.4, h: 0.4 }); }
};
const BANKS: [string, string][] = [["#24476b", "Bank 1"], ["#25a35a", "Wallet"], ["#8c3b4a", "Bank 2"], ["#3b6fb5", "Bank 3"], ["#d98a1e", "Wallet 2"], ["#5a4a8a", "Bank 4"]];

// ---------------- the shots ----------------
export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  LNAME = SHOTS[id - 1].light;
  SUN = cam.sun.clone().normalize();
  const street = cam.pos.x < 50;
  const P = (who: Who, at: V3, a: Act, sc = 1) => person(cam, out, f, who, at, a, sc);
  const H = HIRA_AT;
  if (street) folk(cam, out, f, id === 1, id === 10 ? CREW : id === 9 ? [BUYER_AT] : [GUY_AT]);
  if (street) {
    if (id === 1) { // pictures of money falling over the bazaar
      for (let i = 0; i < 18; i++) {
        const y = 4 + 11 * hh(i, 3) - 0.05 * f;
        if (y < 0.4) continue;
        const x = -4.5 + 9 * hh(i, 1), z = 1 + 26 * hh(i, 2), rot = q(0.5 * Math.sin(f * 0.05 + i * 1.7), 20);
        out.fx.push({ key: "shotcard", cw: 300, ch: 520, draw: (p) => fxShotCard(p.g), x, y, z, w: 1.1, h: 1.9, rot });
      }
    }
    if (id === 7) {
      if (f < 1288) P(W_GUY, GUY_AT, { expr: "grin", prop: "phone", look: 1 });
      else P(W_GUY, GUY_AT, { expr: f < 1341 ? "smile_closed" : "grin", prop: f < 1341 ? "shrug" : "phone", swaps: [1288] });
      pop(out, f, 1250, 1288, "shotcard", 300, 520, (p) => fxShotCard(p.g), beside(cam, GUY_AT, 0.75, 1.45), 0.5, 0.12);
      pop(out, f, 1290, 1341, "framemoney", 400, 320, (p) => fxFrameMoney(p.g), beside(cam, GUY_AT, 0.48, 1.95), 0.5, -0.08);
    }
    if (id === 9) P(W_SANA, BUYER_AT, { expr: f < 1713 ? "smile" : "grin", prop: "phone", look: -1 });
    if (id === 10) {
      const ex: Expr[] = ["grin", "smile", "laugh", "smile_closed"];
      CREW.forEach((c, i) => {
        P({ i: 40 + i, o: BOOTED[i], okey: `booted${i}` }, c, { expr: ex[i], prop: i % 2 ? "thumb" : null, look: 1 - (i % 3) });
        const f0 = 1994 + 7 * i, u = q(Math.min(1, (f - f0) / 14), 30);
        if (f >= f0 && f < f0 + 16) out.fx.push({ key: `shine${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u, "#fff3b0", 8, 30, 200), x: c[0] + 0.25, y: 0.12, z: c[2] - 0.3, w: 0.5, h: 0.5 });
      });
    }
    return out;
  }
  // ---- the workshop ----
  let at: V3 = H, a: Act = { expr: "neutral" };
  switch (id) {
    case 2:
      if (f < 202) a = { expr: "smile", swaps: [169] };
      else if (f < 320) { at = BENCH_AT; a = { expr: f < 276 ? "smile" : "grin", prop: ["hammer", hammerK(f, 202)] }; anvil(out, cam, f, 202, 14); }
      else { a = { expr: "grin", prop: "phone" }; pop(out, f, 322, 346, "burst", 500, 500, (p) => fxBurst(p, 0.4, "#fff3b0"), beside(cam, H, 0.22, 1.42, 0.2), 0.32); }
      break;
    case 3:
      a = { expr: f < 469 ? "smile" : f < 487 ? "smile_closed" : "grin", prop: "phone", swaps: [469, 487] };
      pop(out, f, 446, 516, "bub-price", 520, 200, (p) => fxBubble(p.g, "Price?", false, 520), beside(cam, H, -0.2, 2.02), 0.4, 0.05);
      pop(out, f, 469, 516, "bub-dm", 360, 200, (p) => fxBubble(p.g, "DM", true, 360), beside(cam, H, 0.33, 1.9), 0.3, -0.05);
      pop(out, f, 487, 516, "bub-acc", 800, 200, (p) => fxBubble(p.g, "Account no.?", false, 800), beside(cam, H, -0.12, 1.7), 0.66, 0.04);
      break;
    case 4:
      if (f < 658) { at = BENCH_AT; a = { expr: "smile", prop: "parcel" }; }
      else if (f < 805) {
        a = { expr: f < 700 ? "smile" : f < 734 ? "neutral" : "nervous", prop: "phone", swaps: [700] };
        const t0 = [662, 690, 712, 720, 726, 731];
        t0.forEach((f0, i) => {
          const ang = -0.9 + i * 0.36, r = 0.62;
          pop(out, f, f0, 805, "shotcard", 300, 520, (p) => fxShotCard(p.g), beside(cam, H, Math.sin(ang) * r * 1.2, 1.45 + Math.cos(ang) * 0.42), 0.34, ang * 0.3);
        });
      } else {
        a = { expr: "dazed", prop: "phone", swaps: [805] };
        pop(out, f, 812, 877, "x40", 300, 180, (p) => fxCount(p.g, "x40"), beside(cam, H, 0.0, 1.72, 0.7), 0.16, -0.1);
      }
      break;
    case 5:
      a = { expr: f < 934 ? "neutral" : "nervous", prop: "phone", look: -1, swaps: [934] };
      break;
    case 6:
      if (f < 1138) {
        a = { expr: f < 1079 ? "grin" : "smile", prop: f < 1079 ? "thumb" : "phone", swaps: [1079] };
        pop(out, f, 1082, 1134, "shotcard", 300, 520, (p) => fxShotCard(p.g), beside(cam, H, 0.45, 1.5), 0.36, -0.1);
      } else {
        a = { expr: f < 1180 ? "shock" : "dazed", prop: "phone", swaps: [1138, 1180] };
        starsAt(out, f, 1180, 1227, H, 1.86);
        pop(out, f, 1168, 1222, "shotcard", 300, 520, (p) => fxShotCard(p.g), beside(cam, H, 0.42, 1.45), 0.34, 0.12);
        pop(out, f, 1180, 1222, "question", 200, 300, fxQuestion, beside(cam, H, 0.62, 1.82), 0.2, 0.15);
      }
      break;
    case 8:
      if (f < 1522) {
        a = { expr: f < 1490 ? "neutral" : "nervous", prop: "phone", swaps: [1490] };
        BANKS.forEach(([c, l], i) => {
          const ang = -1.5 + i * 0.6;
          pop(out, f, 1452 + i * 9, 1522, `app${i}`, 220, 220, (p) => fxApp(p.g, c, l), beside(cam, H, Math.sin(ang) * 0.42, 1.52 + Math.cos(ang) * 0.36), 0.2, ang * 0.15);
        });
      } else if (f < 1564) { at = BENCH_AT; a = { expr: "pained", prop: ["hammer", hammerK(f, 1522, 11)] }; anvil(out, cam, f, 1522, 11); }
      else { a = { expr: f < 1572 ? "shock" : "dazed", prop: "phone", swaps: [1564, 1572] }; starsAt(out, f, 1572, 1611, H, 1.84); }
      break;
    case 9:
      if (f < 1867) a = { expr: f < 1800 ? "smile" : "grin", prop: "phone", swaps: [1800] };
      else { a = { expr: "laugh", prop: "thumb", swaps: [1867] }; pop(out, f, 1869, 1900, "burst", 500, 500, (p) => fxBurst(p, 0.5, "#fff3b0"), beside(cam, H, 0.35, 1.5, 0.3), 0.6); }
      break;
    case 10:
      a = { expr: "smile_closed", prop: "phone" };
      break;
  }
  P(W_HIRA, at, a);
  return out;
};
export { FPS };
