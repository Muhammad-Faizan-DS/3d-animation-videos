// ENGINE + PER-VIDEO: the cast as lit flat cards in the 3D world. The top half (canvas pool, Actor, Fx, person, pop,
// beside, bub, lip) is engine and stays as is; stage() at the bottom is written fresh for every video.
import * as THREE from "three";
import { Pen, bodyFront, fxBurst, fxShadow, fxContact, HAMZA, Outfit, Expr, FrontOpts, Prop } from "./toon";
import { FPS, SHOTS, T, clamp01 } from "./story";
import { V3, HERO_AT, HAMZA_AT } from "./places";
import { fxBubble, fxCount } from "./screens";
import SUBS from "./subs.json";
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
let LNAME: string = "kitchen";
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
export type Who = { i: number; o: Outfit; okey: string; speaker?: string };
type Act = { expr?: Expr; prop?: Prop; wave?: number; look?: number; toward?: V3; facing?: -1 | 0 | 1; headTilt?: number; swaps?: number[]; walk?: number };

const CONTACT: [number, number, number] = [0.22, 0.2, 0.34];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  const cc = hexOf(CONTACT, k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.56 * sc, h: 0.42 * sc, flat: true, rot });
  void fxShadow;
};

// ---------------- lip-sync (character dialogue) ----------------
// subs.json chunks carry `who` (speaker id, "narrator" by default) and `w` (words with start seconds). While a word of
// this speaker is being said, the mouth cycles talk / talk_open; between words it rests on the base expression.
type SubW = { who?: string; s: number; e: number; w?: [string, number][] };
const SUBW = (SUBS as unknown as { subs: SubW[] }).subs;
export const speaking = (f: number, speaker: string) => {
  const t = f / FPS;
  for (const c of SUBW) {
    if ((c.who ?? "narrator") !== speaker || t < c.s - 0.05 || t > c.e + 0.05) continue;
    const ws = c.w ?? [];
    for (let i = 0; i < ws.length; i++) { const a = ws[i][1], b = i + 1 < ws.length ? ws[i + 1][1] : c.e; if (t >= a && t < Math.min(b, a + 0.6)) return true; }
    if (!ws.length) return true;
  }
  return false;
};
/** base expression, or a talking mouth when `speaker` is saying a word at frame f */
export const lip = (f: number, speaker: string | undefined, base: Expr): Expr => {
  if (!speaker || !speaking(f, speaker)) return base;
  const k = Math.floor(f / 3) % 3; return k === 0 ? "talk" : k === 1 ? "talk_open" : base;
};

/** a standing (or strolling, a.walk = phase) person, front view; talks if its Who has a speaker id */
export const person = (cam: CamInfo, out: Stage, f: number, who: Who, at: V3, a: Act, scale = 1, shadow = true) => {
  const [x, y, z] = at;
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  if (d < 0.6) return;
  const [w, h, k] = tier(d);
  let facing = a.facing ?? 0, mirror = false;
  if (a.toward) { const s = (a.toward[0] - x) * cam.right.x + (a.toward[2] - z) * cam.right.z; facing = Math.abs(s) < 0.15 ? 0 : 1; mirror = s < -0.15; }
  const expr = lip(f, who.speaker, a.expr ?? "neutral");
  const fo: FrontOpts = { mode: a.walk !== undefined ? "stroll" : "stand", phase: a.walk !== undefined ? q(a.walk % 1, 24) : 0, expr, prop: a.prop ?? null, wave: a.wave,
    look: a.look ?? 0, facing: facing as -1 | 0 | 1, headTilt: a.headTilt,
    blink: expr === "laugh" || expr === "smile_closed" ? 0 : lidAt(f, who.i, a.swaps), light: light2D(cam, mirror), seed: who.i + 2 };
  out.places.push({ key: `F|${who.okey}|${fkey(fo)}`, x, y, z, scale, mirror, draw: (p) => bodyFront(p, who.o, fo), size: [w, h, k] });
  if (shadow) blob(out, x, y, z, scale);
};

/** an effect card at a world point, popping in over 4 frames */
export const pop = (out: Stage, f: number, f0: number, f1: number, key: string, cw: number, ch: number, draw: (p: Pen) => void, at: V3, w: number, rot = 0) => {
  if (f < f0 || f >= f1) return;
  const u = Math.min(1, (f - f0 + 1) / 4), s = u < 1 ? 0.4 + 0.75 * u : 1 + 0.04 * Math.sin((f - f0) * 0.35), e = f > f1 - 4 ? (f1 - f) / 4 : 1;
  out.fx.push({ key, cw, ch, draw, x: at[0], y: at[1], z: at[2], w: w * s * e, h: (w * ch) / cw * s * e, rot: rot + 0.05 * Math.sin((f - f0) * 0.2) });
};
/** a point beside `at`, s metres to screen-right, dy up, a little toward the lens */
export const beside = (cam: CamInfo, at: V3, s: number, dy: number, toLens = 0.3): V3 => {
  const tx = cam.pos.x - at[0], tz = cam.pos.z - at[2], n = Math.hypot(tx, tz) || 1;
  return [at[0] + cam.right.x * s + (tx / n) * toLens, at[1] + dy, at[2] + cam.right.z * s + (tz / n) * toLens];
};
/** a chat-bubble fx card (white incoming, green "me") */
export const bub = (s: string, me = false, w = 760) => ({ key: `bub|${s}|${me}`, cw: w, ch: 200, draw: (p: Pen) => fxBubble(p.g, s, me, w) });

// ================= PER VIDEO: who is in this film, and stage() =================
// Replace everything below for each video. This starter shows the patterns: a hero, the recurring DPay-side face
// (HAMZA, CAST.md) with a speaking line, an fx bubble, a counter and a burst.
const W_HERO: Who = { i: 1, o: { jacket: "#3f7fb5", dress: "#3f7fb5", pants: "#e9e4d6", boots: "#4a3426", hat: "dupatta", cap: "#f2b33d", skin: "#e3ad88" }, okey: "hero", speaker: "hero" };
const W_HAMZA: Who = { i: 2, o: HAMZA, okey: "hamza", speaker: "hamza" };

export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  LNAME = SHOTS[id - 1].light;
  SUN = cam.sun.clone().normalize();
  const P = (who: Who, at: V3, a: Act, sc = 1) => person(cam, out, f, who, at, a, sc);
  switch (id) {
    case 1:
      P(W_HERO, HERO_AT, { expr: "nervous", prop: "phone" });
      { const b = bub("Price?"); pop(out, f, T.hook + 6, T.b2, b.key, b.cw, b.ch, b.draw, beside(cam, HERO_AT, 0.4, 1.9), 0.55, 0.05); }
      pop(out, f, T.hook + 20, T.b2, "x200", 300, 180, (p) => fxCount(p.g, "x200"), beside(cam, HERO_AT, -0.45, 1.75), 0.45, -0.06);
      break;
    case 2:
      P(W_HERO, HERO_AT, { expr: "grin", prop: "phone", toward: HAMZA_AT });
      P(W_HAMZA, HAMZA_AT, { expr: "smile", prop: "thumb", toward: HERO_AT });
      pop(out, f, T.b2 + 10, T.b2 + 40, "burst", 500, 500, (p) => fxBurst(p, 0.5, "#fff3b0"), beside(cam, HAMZA_AT, 0.3, 1.5, 0.3), 0.6);
      break;
  }
  return out;
};
export { FPS };
