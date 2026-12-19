// "DM for Price" cast as lit flat cards in the 3D world (pool / Actor / Fx machinery from the cartoon-3d-short skill):
// Mehak the home baker, Ali the buyer, the crowd of askers in the inbox; plus effects (bubbles, hearts, puffs, signs).
import * as THREE from "three";
import { Pen, bodyFront, fxBurst, fxShadow, fxContact, fxQuestion, fxPuff, MEHAK, ALI, BUYERS, Outfit, Expr, FrontOpts, Prop } from "./toon";
import { FPS, SHOTS, T, aliAt, clamp01, smooth } from "./story";
import { V3, KX, MEHAK_AT, CAKE_AT, IX, TAG_AT, GATES_Z } from "./places";
import { fxBubble, fxCount, fxHeart, fxTyping, fxSwipe, fxCake, fxSign } from "./screens";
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
type Who = { i: number; o: Outfit; okey: string };
const W_MEHAK: Who = { i: 1, o: MEHAK, okey: "mehak" }, W_ALI: Who = { i: 2, o: ALI, okey: "ali" };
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

/** a standing (or strolling) person, front view */
const person = (cam: CamInfo, out: Stage, f: number, who: Who, at: V3, a: Act, scale = 1, shadow = true) => {
  const [x, y, z] = at;
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  if (d < 0.6) return;
  const [w, h, k] = tier(d);
  let facing = a.facing ?? 0, mirror = false;
  if (a.toward) { const s = (a.toward[0] - x) * cam.right.x + (a.toward[2] - z) * cam.right.z; facing = Math.abs(s) < 0.15 ? 0 : 1; mirror = s < -0.15; }
  const fo: FrontOpts = { mode: a.walk !== undefined ? "stroll" : "stand", phase: a.walk !== undefined ? q(a.walk % 1, 24) : 0, expr: a.expr ?? "neutral", prop: a.prop ?? null, wave: a.wave,
    look: a.look ?? 0, facing: facing as -1 | 0 | 1, headTilt: a.headTilt,
    blink: a.expr === "laugh" || a.expr === "smile_closed" ? 0 : lidAt(f, who.i, a.swaps), light: light2D(cam, mirror), seed: who.i + 2 };
  out.places.push({ key: `F|${who.okey}|${fkey(fo)}`, x, y, z, scale, mirror, draw: (p) => bodyFront(p, who.o, fo), size: [w, h, k] });
  if (shadow) blob(out, x, y, z, scale);
};

/** an effect card at a world point, popping in over 4 frames */
const pop = (out: Stage, f: number, f0: number, f1: number, key: string, cw: number, ch: number, draw: (p: Pen) => void, at: V3, w: number, rot = 0) => {
  if (f < f0 || f >= f1) return;
  const u = Math.min(1, (f - f0 + 1) / 4), s = u < 1 ? 0.4 + 0.75 * u : 1 + 0.04 * Math.sin((f - f0) * 0.35), e = f > f1 - 4 ? (f1 - f) / 4 : 1;
  out.fx.push({ key, cw, ch, draw, x: at[0], y: at[1], z: at[2], w: w * s * e, h: (w * ch) / cw * s * e, rot: rot + 0.05 * Math.sin((f - f0) * 0.2) });
};
/** a point beside `at`, s metres to screen-right, dy up, a little toward the lens */
const beside = (cam: CamInfo, at: V3, s: number, dy: number, toLens = 0.3): V3 => {
  const tx = cam.pos.x - at[0], tz = cam.pos.z - at[2], n = Math.hypot(tx, tz) || 1;
  return [at[0] + cam.right.x * s + (tx / n) * toLens, at[1] + dy, at[2] + cam.right.z * s + (tz / n) * toLens];
};
const bub = (s: string, me = false, w = 760) => ({ key: `bub|${s}|${me}`, cw: w, ch: 200, draw: (p: Pen) => fxBubble(p.g, s, me, w) });
const ASKS = ["Price?", "Price plz", "Kitne ka hai?", "Rate?", "PP", "Price??", "How much?", "Kitnay ka?", "Price batayein", "Available?"];

// ---------------- the inbox crowd ----------------
const CROWD: { at: V3; o: number; expr: Expr }[] = Array.from({ length: 16 }, (_, i) => ({
  at: [IX + (i % 4 - 1.5) * 1.15 + 0.3 * hh(i, 1), 0, 30 + Math.floor(i / 4) * 2.6 + hh(i, 2)] as V3,
  o: i % BUYERS.length, expr: (["smile", "grin", "neutral", "smile_closed"] as Expr[])[i % 4],
}));
const crowd = (cam: CamInfo, out: Stage, f: number, n: number, vanish: number, ask: boolean) => {
  for (let i = 0; i < n; i++) {
    const c = CROWD[i], gone = vanish > 0 && i % 2 === 1 ? vanish + Math.round(hh(i, 5) * 30) : Infinity;
    if (f >= gone + 3) { if (f < gone + 18) out.fx.push({ key: `puff${q((f - gone - 3) / 15, 15)}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, q((f - gone - 3) / 15, 15)), x: c.at[0], y: 1.0, z: c.at[2], w: 1.6, h: 1.6 }); continue; }
    person(cam, out, f, { i: 20 + i, o: BUYERS[c.o], okey: `buyer${c.o}` }, c.at, { expr: f >= gone - 6 ? "shock" : c.expr, prop: "phone", look: i % 3 - 1 });
    if (ask) pop(out, f, Math.round(T.dead1 + 4 + hh(i, 8) * 25), T.dead2, "question", 200, 300, fxQuestion, [c.at[0] + 0.25, 2.25, c.at[2] - 0.2], 0.4, 0.15 * (i % 2 ? 1 : -1));
  }
};

// ---------------- the shots ----------------
export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  LNAME = SHOTS[id - 1].light;
  SUN = cam.sun.clone().normalize();
  const P = (who: Who, at: V3, a: Act, sc = 1) => person(cam, out, f, who, at, a, sc);
  const M = (a: Act) => P(W_MEHAK, MEHAK_AT, a);
  switch (id) {
    case 1: { // bubbles drifting up around the tag
      for (let i = 0; i < 10; i++) {
        const a = hh(i, 3) * Math.PI * 2, r = 4 + 5 * hh(i, 4), y = (1 + 14 * hh(i, 6) + f * 0.025) % 16;
        const b = bub(ASKS[i % ASKS.length]);
        out.fx.push({ ...b, x: TAG_AT[0] + Math.cos(a) * r, y, z: TAG_AT[2] + 3 + Math.sin(a) * r * 0.6, w: 1.3, h: 1.3 * 200 / 760 });
      }
      break;
    }
    case 3:
      if (f < T.set3) M({ expr: "smile", look: -1 });
      else if (f < T.act1) M({ expr: "smile", prop: "phone", swaps: [T.set3] });
      else if (f < T.act2) {
        M({ expr: "grin", prop: "phone", swaps: [T.act1] });
        pop(out, f, T.act1 + 38, T.act1 + 50, "flash", 500, 500, (p) => fxBurst(p, 0.55, "#ffffff"), beside(cam, MEHAK_AT, 0.05, 1.45, 0.5), 1.0);
      } else M({ expr: "grin", prop: "phone", swaps: [T.act2] });
      break;
    case 4: { // price? price plz? kitne ka hai? -- bubbles rushing at the lens down the lane
      for (let i = 0; i < 26; i++) {
        const f0 = T.act3 + Math.round(i * ((T.act4 - T.act3 - 10) / 26)), side = i % 2 ? 1 : -1;
        const z = cam.pos.z + 9 - (f - f0) * 0.12, x = IX + side * (1.0 + 1.6 * hh(i, 2)), y = 1.2 + 2.6 * hh(i, 3);
        const b = bub(ASKS[i % ASKS.length]);
        pop(out, f, f0, f0 + 60, b.key, b.cw, b.ch, b.draw, [x, y, z], 1.5, side * 0.08);
      }
      break;
    }
    case 5:
      if (f < T.act5) {
        M({ expr: "nervous", prop: "phone", look: 1, swaps: [T.act4] });
        for (let i = 0; i < 6; i++) {
          const f0 = T.act4 + 6 + i * 11, mine = i % 2 === 1;
          const b = mine ? bub("Rs 4,500", true, 640) : bub(ASKS[(i * 3) % ASKS.length]);
          pop(out, f, f0, Math.min(f0 + 30, T.act5), b.key, b.cw, b.ch, b.draw, beside(cam, MEHAK_AT, (mine ? 0.42 : -0.42) + 0.06 * (i % 3), 1.85 + 0.12 * (i % 3)), 0.5, mine ? 0.05 : -0.05);
        }
      } else {
        M({ expr: f < T.act5 + 22 ? "smile" : "dazed", prop: "phone", swaps: [T.act5 + 22] });
        const b = bub("Rs 4,500", true, 640);
        pop(out, f, T.act5 + 2, T.act5 + 30, b.key, b.cw, b.ch, b.draw, beside(cam, MEHAK_AT, 0.32, 1.78), 0.42, 0.05);
      }
      break;
    case 6:
      if (f >= T.act6) {
        crowd(cam, out, f, 12, f >= T.act8 ? T.act8 : 0, false);
        if (f < T.act7) for (let i = 0; i < 4; i++) { const c = CROWD[i * 3 + 1], b = bub("Payment kaise karun?", false, 980); pop(out, f, T.act6 + 6 + i * 12, T.act7, b.key, b.cw, b.ch, b.draw, [c.at[0], 2.35 + 0.2 * (i % 2), c.at[2] - 0.3], 1.3, 0.04 * (i % 2 ? 1 : -1)); }
        const SG: [string, string][] = [["Account number", "#2fb3a0"], ["Transfer", "#e84a8a"], ["Screenshot", "#ff7a45"]];
        if (f >= T.act7) SG.forEach(([s, c], i) => pop(out, f, T.act7 + 4 + i * 22, T.act8 + 30, `sign|${s}`, 760, 150, (p) => fxSign(p.g, s, c, 760), [IX - 2.2 + i * 2.2, 3.6 + 0.35 * (i % 2), 30], 2.0, 0.06 * (i - 1)));
      }
      break;
    case 7:
      if (f < T.snap1 + 45) break;
      if (f < T.snap3) {
        M({ expr: "dazed", prop: "phone", swaps: [T.snap1 + 45] });
        const b = bub("Price?", false, 520);
        pop(out, f, T.snap2, T.snap3, b.key, b.cw, b.ch, b.draw, beside(cam, MEHAK_AT, -0.48, 1.9), 0.5, -0.06);
        pop(out, f, T.snap2 + 6, T.snap3, "x200", 300, 180, (p) => fxCount(p.g, "x200"), beside(cam, MEHAK_AT, -0.48, 1.62), 0.5, -0.05);
      } else {
        M({ expr: "pained", prop: "phone", swaps: [T.snap3] });
        pop(out, f, T.snap3 + 2, T.dead1, "cake", 260, 240, (p) => fxCake(p.g), beside(cam, MEHAK_AT, 0.36, 1.86), 0.3, 0.06);
        pop(out, f, T.snap3 + 8, T.dead1, "x12", 300, 180, (p) => fxCount(p.g, "x12"), beside(cam, MEHAK_AT, 0.38, 1.63), 0.34, 0.05);
      }
      break;
    case 8: crowd(cam, out, f, 16, 0, true); break;
    case 9:
      M({ expr: "stern", prop: "phone", look: 1, swaps: [T.dead2] });
      break;
    case 10: {
      const a = aliAt(f), stopAt = GATES_Z.map((z) => z - 1.2);
      const gi = stopAt.findIndex((z) => Math.abs(a.z - z) < 1.4);
      const mood: Expr[] = ["grin", "smile", "neutral", "stern", "dazed"];
      const passed = GATES_Z.filter((z) => a.z < z - 1.2).length; // gates walked through (from the far end)
      const n = 4 - passed;
      const expr = f > T.you3 ? "neutral" : mood[Math.min(4, Math.max(0, 4 - n))];
      P(W_ALI, [a.x, 0, a.z], { expr, prop: "phone", walk: a.walking ? (ALI_PHASE * f) : undefined, look: f > T.you3 ? 1 : 0 });
      if (f < T.you2) { const b = bub("Order karna hai!", false, 860); pop(out, f, T.you1 + 20, T.you2, b.key, b.cw, b.ch, b.draw, beside(cam, [a.x, 0, a.z], 0.1, 2.25), 1.0, 0.04); }
      if (gi === 3) pop(out, f, T.you2 - 200, T.you3 + 200, `typing${Math.floor(f / 6) % 3}`, 300, 160, (p) => fxTyping(p.g, Math.floor(f / 6) % 3), beside(cam, [a.x, 0, a.z], 0.45, 2.15), 0.5);
      if (f >= T.you3) { const u = q(((f - T.you3) % 30) / 30, 15); out.fx.push({ key: `swipe${u}`, cw: 260, ch: 360, draw: (p) => fxSwipe(p.g, u), ...xyz(beside(cam, [a.x, 0, a.z], 0.42, 1.75)), w: 0.45, h: 0.62 }); }
      break;
    }
    case 11:
      if (f < T.dp3 + 40) M({ expr: f < T.dp3 ? "smile" : "grin", prop: "phone", swaps: [T.dp3] });
      else if (f < T.cb1) { M({ expr: "laugh", prop: "thumb", swaps: [T.dp3 + 40] }); pop(out, f, T.dp3 + 42, T.dp3 + 70, "burst", 500, 500, (p) => fxBurst(p, 0.5, "#fff3b0"), beside(cam, MEHAK_AT, 0.35, 1.5, 0.3), 0.6); }
      else {
        M({ expr: f < T.cb2 ? "grin" : "laugh", prop: "phone", swaps: [T.cb2] });
        const LOVE = ["Cake zabardast tha!", "Best cake ever!", "Order again!", "Mazaa aa gaya!"];
        for (let i = 0; i < 8; i++) {
          const f0 = T.cb1 + 4 + i * 9, s = (i % 2 ? 1 : -1) * (0.32 + 0.08 * (i % 3)), y = 1.78 + 0.16 * (i % 4);
          if (i % 2) pop(out, f, f0, TOTAL_F, "heart", 220, 200, (p) => fxHeart(p.g, i % 4 === 1 ? "#ff4f7b" : "#ff8fb1"), beside(cam, MEHAK_AT, s, y), 0.18, 0.1 * s);
          else { const b = bub(LOVE[(i / 2) % 4], false, 860); pop(out, f, f0, TOTAL_F, b.key, b.cw, b.ch, b.draw, beside(cam, MEHAK_AT, s * 0.72, y + 0.08), 0.46, -0.05 * s); }
        }
      }
      break;
  }
  return out;
};
const ALI_PHASE = 1 / 18;
const TOTAL_F = 1e9;
const xyz = (p: V3) => ({ x: p[0], y: p[1], z: p[2] });
void KX; void CAKE_AT; void smooth;
export { FPS };
