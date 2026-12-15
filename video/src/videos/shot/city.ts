// Karachi: one street along z (road x -4..4 sunk 12 cm, sidewalks to |x| 6.5 with painted kerbs, flat-roof plaster
// blocks with chajjas over the windows, balconies, AC units, roof water tanks, shop shutters + signboards, poles and
// sagging wires, neem trees, a rooftop sea behind) and Bilal's room set at x = 100 (open front toward -z).
import * as THREE from "three";
import { Batch, boxGeo, quad, V, lam, prop, inTheWay, Kit } from "./build";
import { ctex, rng, jit } from "./paint";
import { RX, DOOR_A, DOOR_B, BALCONY, GUY_AT, FIVE_Z } from "./story";

export const ROAD_Y = -0.12;
export const FRONT = 6.5; // street fronts at |x| = 6.5
const INKL = "rgba(40,30,40,0.85)";

// ---------------- painted textures ----------------
const asphalt = () => ctex("asphalt", 1024, 1024, (g, r) => {
  g.fillStyle = "#6b6a6e"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 22; i++) { g.fillStyle = r() < 0.5 ? "rgba(70,68,76,.35)" : "rgba(130,126,120,.25)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 40 + r() * 120, 30 + r() * 70, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(40,36,44,.3)"; g.lineWidth = 2;
  for (let i = 0; i < 6; i++) { let x = r() * 1024, y = r() * 1024; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 90; y += (r() - 0.5) * 90; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "0,0,0"},.08)`; g.fillRect(r() * 1024, r() * 1024, 3, 3); }
});
const pavers = () => ctex("pavers", 512, 512, (g, r) => {
  g.fillStyle = "#b7aea0"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    g.fillStyle = jit(r, "#c4bbac", 0.07, 4, 0.2); g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
    if (r() < 0.12) { g.fillStyle = "rgba(90,80,70,.25)"; g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58); }
  }
});
const kerbTex = () => ctex("kerb", 256, 64, (g) => {
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? "#2a2a30" : "#f0c834"; g.fillRect(i * 64, 0, 64, 64); }
});
const dirt = () => ctex("dirt", 512, 512, (g, r) => {
  g.fillStyle = "#c9b28c"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 80; i++) { g.fillStyle = jit(r, "#bfa47c", 0.1); g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 50, 6 + r() * 30, r() * 3, 0, 7); g.fill(); }
});
const tiles = () => ctex("roomTiles", 512, 512, (g, r) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.fillStyle = jit(r, (x + y) % 2 ? "#e6dcc6" : "#d9ccb2", 0.04); g.fillRect(x * 128, y * 128, 128, 128);
    for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(120,100,80,${0.08 + r() * 0.1})`; g.fillRect(x * 128 + r() * 124, y * 128 + r() * 124, 3, 3); }
  }
  g.strokeStyle = "rgba(120,105,90,.6)"; g.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
});
/** generic far facade tile: 3 m x 3 m, one window with a chajja shadow */
const farTile = (wall: string) => ctex("far" + wall, 192, 192, (g) => {
  g.fillStyle = wall; g.fillRect(0, 0, 192, 192);
  g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(40, 52, 112, 14);
  g.fillStyle = "#34506a"; g.fillRect(56, 66, 80, 86);
  g.strokeStyle = "#2b3a44"; g.lineWidth = 4; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(56 + i * 20, 66); g.lineTo(56 + i * 20, 152); g.stroke(); }
});

// ---------------- street-front blocks ----------------
type Ground = { kind: "shop" | "door" | "gate" | "blank"; u: number; w?: number; sign?: string; signCol?: string; plate?: string };
type Block = { side: 1 | -1; z0: number; z1: number; floors: number; wall: string; trim: string; ground: Ground[]; balcony?: number[]; tank?: string };
const WALLS = ["#e6d6b0", "#dfc27c", "#a9cdb6", "#e3ad9c", "#a7c7dc", "#ddd3c4", "#d9a865", "#c9b6d8"];
const TRIMS = ["#2f6a5a", "#2f5f8a", "#8a3b3b", "#3b4a3a", "#5a4a8a"];
const SIGNS = [["ANARKALI SHOE MART", "#2f8a4f"], ["CITY MOBILE CENTRE", "#d23b3b"], ["AL-NOOR TAILORS", "#2f5f8a"], ["LAHORI CHAI", "#e08a1e"],
  ["BISMILLAH LEATHER", "#6a3b8a"], ["NEW STAR BAKERY", "#c0353a"], ["ANARKALI CLOTH HOUSE", "#2f6a8a"], ["ZAM ZAM PHOTOSTAT", "#3a7a3a"]] as const;
const GF = 3.4, UF = 3.0, PXM = 64;
const heightOf = (floors: number) => GF + (floors - 1) * UF;
/** windows of upper floor fl (1..): centres in u along the facade */
const winsOf = (w: number) => { const n = Math.max(1, Math.floor(w / 2.6)); return Array.from({ length: n }, (_, i) => ((i + 0.5) * w) / n); };

const facadeTex = (key: string, B: Block) => {
  const w = B.z1 - B.z0, h = heightOf(B.floors);
  return ctex("kf" + key, Math.round(w * PXM), Math.round(h * PXM), (g, r) => {
    const W = Math.round(w * PXM), H = Math.round(h * PXM), Y = (m: number) => H - m * PXM, X = (m: number) => m * PXM;
    g.fillStyle = B.wall; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(${r() > 0.55 ? "255,255,255" : "70,50,40"},.06)`; g.beginPath(); g.ellipse(r() * W, r() * H, 20 + r() * 60, 10 + r() * 30, 0, 0, 7); g.fill(); }
    // floor bands
    g.fillStyle = "rgba(0,0,0,.12)";
    for (let fl = 1; fl < B.floors; fl++) g.fillRect(0, Y(GF + (fl - 1) * UF) - 6, W, 12);
    // upper windows: frame, glass, grille, rust streaks
    for (let fl = 1; fl < B.floors; fl++) for (const u of winsOf(w)) {
      const yb = GF + (fl - 1) * UF + 0.9, x0 = X(u - 0.6), y0 = Y(yb + 1.4), ww = X(1.2), wh = 1.4 * PXM;
      g.fillStyle = "rgba(120,80,50,.18)"; g.fillRect(x0 + 10, Y(yb), 8, 60); g.fillRect(x0 + ww - 22, Y(yb), 6, 44);
      g.fillStyle = B.trim; g.fillRect(x0 - 6, y0 - 6, ww + 12, wh + 12);
      const gg = g.createLinearGradient(x0, y0, x0, y0 + wh); gg.addColorStop(0, "#5d86a8"); gg.addColorStop(1, "#2e4b66");
      g.fillStyle = gg; g.fillRect(x0, y0, ww, wh);
      if (r() < 0.6) { g.fillStyle = jit(r, ["#e9d27c", "#d8735e", "#8fc0a0", "#f2efe6"][Math.floor(r() * 4)], 0.05); g.fillRect(x0 + 4, y0 + 4, ww * (0.3 + r() * 0.3), wh - 8); }
      g.strokeStyle = "#26302e"; g.lineWidth = 4;
      for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x0 + (i * ww) / 6, y0); g.lineTo(x0 + (i * ww) / 6, y0 + wh); g.stroke(); }
      g.beginPath(); g.moveTo(x0, y0 + wh / 2); g.lineTo(x0 + ww, y0 + wh / 2); g.stroke();
      g.strokeStyle = INKL; g.lineWidth = 3; g.strokeRect(x0 - 6, y0 - 6, ww + 12, wh + 12);
    }
    // ground floor
    for (const gd of B.ground) {
      const gw = gd.w ?? (gd.kind === "shop" ? 3.2 : gd.kind === "gate" ? 1.6 : 1.1), x0 = X(gd.u - gw / 2), x1 = X(gd.u + gw / 2);
      if (gd.kind === "shop") {
        const top = Y(2.7);
        g.fillStyle = "#8d9196"; g.fillRect(x0, top, x1 - x0, H - top);
        g.fillStyle = "#a9adb2";
        for (let y = top; y < H; y += 14) g.fillRect(x0, y, x1 - x0, 6);
        g.fillStyle = "#5d6166"; g.fillRect(x0 + (x1 - x0) / 2 - 18, H - 22, 36, 10);
        g.strokeStyle = INKL; g.lineWidth = 4; g.strokeRect(x0, top, x1 - x0, H - top);
      } else if (gd.kind === "door") {
        const top = Y(2.25);
        g.fillStyle = "#e9e2d2"; g.fillRect(x0 - 10, top - 10, x1 - x0 + 20, H - top + 10);
        g.fillStyle = jit(r, ["#7a4a2c", "#2f6a5a", "#3b4a6a"][Math.floor(r() * 3)], 0.05); g.fillRect(x0, top, x1 - x0, H - top);
        g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 4;
        g.strokeRect(x0 + 10, top + 12, x1 - x0 - 20, (H - top) / 2 - 18); g.strokeRect(x0 + 10, top + (H - top) / 2 + 6, x1 - x0 - 20, (H - top) / 2 - 18);
        g.fillStyle = "#e8c45a"; g.beginPath(); g.arc(x1 - 14, top + (H - top) * 0.52, 5, 0, 7); g.fill();
        g.strokeStyle = INKL; g.lineWidth = 4; g.strokeRect(x0, top, x1 - x0, H - top);
      } else if (gd.kind === "gate") {
        const top = Y(2.3);
        g.fillStyle = "#3f7d5a"; g.fillRect(x0, top, x1 - x0, H - top);
        g.fillStyle = "#2c5a40";
        for (let x = x0 + 8; x < x1 - 4; x += 16) g.fillRect(x, top + 8, 6, H - top - 12);
        g.fillRect(x0, top + 30, x1 - x0, 8); g.fillRect(x0, H - 60, x1 - x0, 8);
        g.fillStyle = "#1e3a2a"; g.fillRect((x0 + x1) / 2 - 3, top, 6, H - top);
        g.strokeStyle = INKL; g.lineWidth = 4; g.strokeRect(x0, top, x1 - x0, H - top);
      }
      if (gd.plate) {
        g.fillStyle = "#1f4f8a"; g.fillRect(X(gd.u + gw / 2 + 0.2), Y(2.0), 74, 40);
        g.fillStyle = "#ffffff"; g.font = "700 24px Arial, sans-serif"; g.fillText(gd.plate, X(gd.u + gw / 2 + 0.2) + 8, Y(2.0) + 29);
      }
    }
    g.fillStyle = "rgba(60,45,40,.3)"; g.fillRect(0, H - 18, W, 18);
  });
};
const signTex = (text: string, col: string) => ctex("sign" + text, 640, 128, (g) => {
  g.fillStyle = col; g.fillRect(0, 0, 640, 128);
  g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(0, 0, 640, 40);
  g.strokeStyle = "#f6f0dc"; g.lineWidth = 8; g.strokeRect(8, 8, 624, 112);
  g.fillStyle = "#fffbe8"; g.font = "900 54px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  let s = 54; while (g.measureText(text).width > 580 && s > 20) { s -= 2; g.font = `900 ${s}px Arial, sans-serif`; }
  g.fillText(text, 320, 68);
});

const M = {
  roof: () => lam("kRoof", () => ({ color: "#bdb4a6" })),
  tankBlack: () => lam("tankBlack", () => ({ color: "#34363e" })),
  tankBlue: () => lam("tankBlue", () => ({ color: "#3b78b8" })),
  tankWhite: () => lam("tankWhite", () => ({ color: "#e8e6df" })),
  metal: () => lam("grille", () => ({ color: "#3a4a44" })),
  ac: () => lam("acUnit", () => ({ color: "#ece9e1" })),
  acDark: () => lam("acGrill", () => ({ color: "#8f948f" })),
  pole: () => lam("pole", () => ({ color: "#a8a297" })),
  wire: () => lam("wire", () => ({ color: "#26262c" })),
  wall: (c: string) => lam("kWall" + c, () => ({ color: c })),
  slab: (c: string) => lam("kSlab" + c, () => ({ color: jitStatic(c) })),
};
const jitStatic = (c: string) => { const col = new THREE.Color(c); col.offsetHSL(0, -0.05, -0.06); return "#" + col.getHexString(); };

/** a street-front block: plaster mass, painted front, chajjas, balconies, AC units, parapet, water tank */
const block = (b: Batch, B: Block, key: string, r: () => number) => {
  const h = heightOf(B.floors), X = B.side * FRONT, Xb = B.side * (FRONT + 10), w = B.z1 - B.z0;
  const xa = Math.min(X, Xb), xb = Math.max(X, Xb);
  b.add(boxGeo(V(xa, 0, B.z0), V(xb, h, B.z1)), M.wall(B.wall));
  // painted front 2 cm proud of the mass (u runs to screen-right for someone on the street facing it)
  const fx = X - B.side * 0.02;
  const front = lam("kf" + key, () => ({ map: facadeTex(key, B) }));
  if (B.side > 0) b.add(quad(V(fx, 0, B.z0), V(fx, 0, B.z1), V(fx, h, B.z1), V(fx, h, B.z0)), front);
  else b.add(quad(V(fx, 0, B.z1), V(fx, 0, B.z0), V(fx, h, B.z0), V(fx, h, B.z1)), front);
  const zAt = (u: number) => (B.side > 0 ? B.z0 + u : B.z1 - u);
  const out = (d: number) => X - B.side * d; // d metres out from the front, toward the road
  const slab = M.slab(B.wall);
  // parapet + roof
  b.add(boxGeo(V(Math.min(out(0.15), X), h, B.z0), V(Math.max(out(0.15), X), h + 0.9, B.z1)), slab);
  b.add(boxGeo(V(xa, h - 0.02, B.z0), V(xb, h + 0.05, B.z1)), M.roof());
  // chajjas over upper windows and a long one over the shops
  for (let fl = 1; fl < B.floors; fl++) for (const u of winsOf(w)) {
    const y = GF + (fl - 1) * UF + 0.9 + 1.4 + 0.12, z = zAt(u);
    b.add(boxGeo(V(Math.min(out(0.55), X), y, z - 0.85), V(Math.max(out(0.55), X), y + 0.1, z + 0.85)), slab);
    if (r() < 0.28 && !(B.balcony?.includes(fl))) { // AC unit under a window
      const ay = y - 2.0, az = z + (r() < 0.5 ? -1 : 1) * 0.95;
      b.add(boxGeo(V(Math.min(out(0.5), X), ay, az - 0.4), V(Math.max(out(0.5), X), ay + 0.55, az + 0.4)), M.ac());
      b.add(boxGeo(V(Math.min(out(0.51), out(0.49)), ay + 0.08, az - 0.3), V(Math.max(out(0.51), out(0.49)), ay + 0.47, az + 0.3)), M.acDark());
    }
  }
  b.add(boxGeo(V(Math.min(out(0.8), X), 2.95, B.z0 + 0.1), V(Math.max(out(0.8), X), 3.07, B.z1 - 0.1)), slab);
  // balconies: slab + iron railing
  for (const fl of B.balcony ?? []) {
    const y = GF + (fl - 1) * UF, za = B.z0 + 1, zb = B.z1 - 1;
    b.add(boxGeo(V(Math.min(out(1.2), X), y - 0.15, za), V(Math.max(out(1.2), X), y, zb)), slab);
    const rx = out(1.15), mt = M.metal();
    b.add(boxGeo(V(rx - 0.04, y + 0.95, za), V(rx + 0.04, y + 1.03, zb)), mt);
    b.add(boxGeo(V(rx - 0.03, y + 0.1, za), V(rx + 0.03, y + 0.16, zb)), mt);
    for (let z = za; z <= zb + 0.01; z += 0.22) b.add(boxGeo(V(rx - 0.02, y, z - 0.02), V(rx + 0.02, y + 1.0, z + 0.02)), mt);
    for (const z of [za, zb]) b.add(boxGeo(V(Math.min(rx, X), y + 0.95, z - 0.03), V(Math.max(rx, X), y + 1.03, z + 0.03)), mt);
  }
  // signboards over the shops
  for (const gd of B.ground) if (gd.kind === "shop" && gd.sign) {
    const z = zAt(gd.u), sw = Math.min(4.2, (gd.w ?? 3.2) + 0.6), sx = out(0.12);
    b.add(boxGeo(V(Math.min(sx, X), 3.1, z - sw / 2), V(Math.max(sx, X), 3.85, z + sw / 2)), M.metal());
    const st = lam("sign" + gd.sign, () => ({ map: signTex(gd.sign!, gd.signCol ?? "#2f8a4f") })), q = sx - B.side * 0.005;
    if (B.side > 0) b.add(quad(V(q, 3.13, z - sw / 2 + 0.03), V(q, 3.13, z + sw / 2 - 0.03), V(q, 3.82, z + sw / 2 - 0.03), V(q, 3.82, z - sw / 2 + 0.03)), st);
    else b.add(quad(V(q, 3.13, z + sw / 2 - 0.03), V(q, 3.13, z - sw / 2 + 0.03), V(q, 3.82, z - sw / 2 + 0.03), V(q, 3.82, z + sw / 2 - 0.03)), st);
  }
  // doorsteps
  for (const gd of B.ground) if (gd.kind === "door" || gd.kind === "gate") {
    const z = zAt(gd.u), gw = (gd.w ?? (gd.kind === "gate" ? 1.6 : 1.1)) / 2 + 0.15;
    b.add(boxGeo(V(Math.min(out(0.4), X), 0, z - gw), V(Math.max(out(0.4), X), 0.14, z + gw)), M.slab("#cfc6b6"));
  }
  // water tank (+ a stand) on the roof
  const tm = B.tank === "blue" ? M.tankBlue() : B.tank === "white" ? M.tankWhite() : M.tankBlack();
  const tz = B.z0 + w * (0.25 + r() * 0.5), tx = B.side * (FRONT + 3 + r() * 4);
  b.add(new THREE.CylinderGeometry(0.75, 0.75, 1.3, 18), tm, new THREE.Matrix4().makeTranslation(tx, h + 0.95, tz));
  b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 14), tm, new THREE.Matrix4().makeTranslation(tx, h + 1.66, tz));
  b.add(boxGeo(V(tx - 0.8, h, tz - 0.8), V(tx + 0.8, h + 0.3, tz + 0.8)), M.roof());
  if (r() < 0.4) { // stair room on the roof
    const sz = B.z0 + 1.2, sx = B.side * (FRONT + 6.5);
    b.add(boxGeo(V(Math.min(sx, sx + B.side * 2.4), h, sz), V(Math.max(sx, sx + B.side * 2.4), h + 2.4, sz + 2.6)), M.wall(B.wall));
  }
};

/** the street-front plan: special doors for the story, shops elsewhere */
const plan = (r: () => number): Block[] => {
  const out: Block[] = [];
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length) % a.length];
  let si = 0;
  const shop = (u: number, w = 3.2): Ground => { const s = SIGNS[si++ % SIGNS.length]; return { kind: "shop", u, w, sign: s[0], signCol: s[1] }; };
  const special = (side: 1 | -1, z0: number, z1: number, floors: number, wall: string, ground: Ground[], extra: Partial<Block> = {}) =>
    out.push({ side, z0, z1, floors, wall, trim: pick(TRIMS), ground, ...extra });
  const uOf = (side: 1 | -1, z0: number, z1: number, z: number) => (side > 0 ? z - z0 : z1 - z);
  // right side (x > 0)
  special(1, 15, 25, 2, "#a9cdb6", [{ kind: "gate", u: uOf(1, 15, 25, DOOR_A[2]), plate: "C-27" }, shop(uOf(1, 15, 25, 16.9), 2.6)]);
  special(1, 50, 60, 3, "#e3ad9c", [shop(1.9, 2.8), { kind: "door", u: 5 }, shop(8.1, 2.8)], { balcony: [1], tank: "blue" });
  special(1, 66, 76, 2, "#dfc27c", FIVE_Z.slice(0, 2).map((z) => ({ kind: "door" as const, u: uOf(1, 66, 76, z) })));
  special(1, 76, 90, 2, "#a7c7dc", FIVE_Z.slice(2).map((z) => ({ kind: "door" as const, u: uOf(1, 76, 90, z) })), { tank: "white" });
  // left side (x < 0)
  special(-1, -25, -15, 2, "#a7c7dc", [{ kind: "door", u: uOf(-1, -25, -15, GUY_AT[2]) }, shop(uOf(-1, -25, -15, -16.9), 2.6)], { tank: "blue" });
  special(-1, 35, 46, 3, "#e9cf8a", [{ kind: "blank", u: uOf(-1, 35, 46, DOOR_B[2]), w: 2, plate: "14-B" }, shop(uOf(-1, 35, 46, 44.2), 2.6)], { balcony: [2] });
  const taken = (side: number, z0: number, z1: number) => out.some((o) => o.side === side && z0 < o.z1 && z1 > o.z0);
  for (const side of [1, -1] as const) {
    let z = -70;
    while (z < 150) {
      const w = pick([8, 9, 10, 12]);
      if (taken(side, z, z + w)) { const nx = out.filter((o) => o.side === side && o.z1 > z).sort((a, b) => a.z0 - b.z0)[0]; z = Math.max(z + 1, nx ? nx.z1 : z + 1); continue; }
      const nxt = out.filter((o) => o.side === side && o.z0 >= z).sort((a, b) => a.z0 - b.z0)[0];
      const ww = nxt && nxt.z0 < z + w ? nxt.z0 - z : w;
      if (ww >= 5) {
        const ground: Ground[] = ww > 8 ? [shop(ww * 0.3, 3.0), { kind: "door", u: ww * 0.68 }] : [r() < 0.6 ? shop(ww / 2, 3.2) : { kind: "door", u: ww / 2 }];
        out.push({ side, z0: z, z1: z + ww, floors: pick([2, 3, 3, 4]), wall: pick(WALLS), trim: pick(TRIMS), ground, balcony: r() < 0.4 ? [1 + Math.floor(r() * 2)] : undefined, tank: pick(["black", "blue", "white", "black"]) });
      }
      z += ww;
    }
  }
  return out;
};

// ---------------- room set ----------------
export const SHELF = { x0: RX - 2.45, x1: RX - 2.05, z0: -1.3, z1: 1.5, ys: [0.12, 0.72, 1.32, 1.92] };
/** shelf slots, filled in order (cast/world put a parcel in the first n) */
export const SHELF_SLOTS: [number, number, number, number][] = (() => {
  const s: [number, number, number, number][] = [];
  for (const y of SHELF.ys) for (let k = 0; k < 5; k++) s.push([SHELF.x0 + 0.2, y + 0.04, SHELF.z0 + 0.3 + k * 0.56, 0.36 + 0.06 * ((k * 7 + y * 10) % 3)]);
  return s;
})();
export const ROOM = { x0: RX - 2.5, x1: RX + 2.5, z0: -6, z1: 2, h: 3.4, door: [-1.5, -0.2] as [number, number] };

const roomPoster = () => ctex("roomPoster", 300, 420, (g) => {
  g.fillStyle = "#1f3a5a"; g.fillRect(0, 0, 300, 420);
  g.fillStyle = "#f6c945"; g.beginPath(); g.arc(150, 150, 90, 0, 7); g.fill();
  g.fillStyle = "#2f8a4f"; g.fillRect(0, 300, 300, 120);
  g.fillStyle = "#ffffff"; g.font = "900 44px Arial, sans-serif"; g.textAlign = "center"; g.fillText("HANDMADE", 150, 372);
  g.strokeStyle = "#f6f0dc"; g.lineWidth = 12; g.strokeRect(6, 6, 288, 408);
});
const calendar = () => ctex("calendar", 240, 300, (g) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 240, 300);
  g.fillStyle = "#c0353a"; g.fillRect(0, 0, 240, 70);
  g.fillStyle = "#ffffff"; g.font = "800 34px Arial, sans-serif"; g.textAlign = "center"; g.fillText("2026", 120, 48);
  g.fillStyle = "#555"; for (let i = 0; i < 30; i++) g.fillRect(20 + (i % 6) * 35, 92 + Math.floor(i / 6) * 40, 22, 22);
  g.fillStyle = "#c0353a"; g.fillRect(20 + 4 * 35, 92 + 4 * 40, 22, 22);
});
const laptopScreen = () => ctex("laptopScreen", 512, 320, (g) => {
  g.fillStyle = "#f4f2ee"; g.fillRect(0, 0, 512, 320);
  g.fillStyle = "#ff6a1a"; g.fillRect(0, 0, 512, 46);
  g.fillStyle = "#ffffff"; g.font = "800 26px Arial, sans-serif"; g.fillText("hira.boots", 18, 32);
  const cols = ["#e84a5f", "#2a9d8f", "#f4a261", "#264653", "#9b5de5", "#00bbf9"];
  for (let i = 0; i < 6; i++) { const x = 24 + (i % 3) * 162, y = 66 + Math.floor(i / 3) * 124; g.fillStyle = "#e6e2da"; g.fillRect(x, y, 140, 108); g.fillStyle = cols[i]; g.fillRect(x + 44, y + 10, 52, 88); g.fillStyle = "#222"; g.beginPath(); g.arc(x + 58, y + 24, 6, 0, 7); g.fill(); }
});
const windowView = () => ctex("windowView", 256, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#7fb2e6"); gr.addColorStop(1, "#cfe0ef");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});

const room = (b: Batch, root: THREE.Object3D) => {
  const x0 = ROOM.x0, x1 = ROOM.x1, z0 = ROOM.z0, z1 = ROOM.z1, H = ROOM.h, t = 0.15;
  const wallC = "#f0d7b4", wall = M.wall(wallC), skirt = lam("skirt", () => ({ color: "#a27c58" }));
  const floor = lam("roomTiles", () => ({ map: tiles() }));
  b.add(quad(V(x0, 0.001, z1), V(x1, 0.001, z1), V(x1, 0.001, z0), V(x0, 0.001, z0), (x1 - x0) / 2, (z1 - z0) / 2), floor);
  // back wall (z = z1) with a window opening x 98.3..99.7, y 1.1..2.3
  const wx0 = RX - 1.7, wx1 = RX - 0.3, wy0 = 1.1, wy1 = 2.3;
  b.add(boxGeo(V(x0 - t, 0, z1), V(wx0, H, z1 + t)), wall);
  b.add(boxGeo(V(wx1, 0, z1), V(x1 + t, H, z1 + t)), wall);
  b.add(boxGeo(V(wx0, 0, z1), V(wx1, wy0, z1 + t)), wall);
  b.add(boxGeo(V(wx0, wy1, z1), V(wx1, H, z1 + t)), wall);
  const mt = M.metal();
  for (let x = wx0 + 0.2; x < wx1 - 0.05; x += 0.2) b.add(boxGeo(V(x - 0.015, wy0, z1 + 0.06), V(x + 0.015, wy1, z1 + 0.09)), mt);
  for (const y of [wy0 + 0.4, wy0 + 0.8]) b.add(boxGeo(V(wx0, y - 0.015, z1 + 0.06), V(wx1, y + 0.015, z1 + 0.09)), mt);
  const frame = lam("winFrame", () => ({ color: "#2f6a5a" }));
  b.add(boxGeo(V(wx0 - 0.06, wy0 - 0.08, z1 - 0.03), V(wx1 + 0.06, wy0, z1 + t)), frame);
  b.add(boxGeo(V(wx0 - 0.06, wy1, z1 - 0.03), V(wx1 + 0.06, wy1 + 0.06, z1 + t)), frame);
  // left wall (x = x0), right wall (x = x1) with the door opening
  b.add(boxGeo(V(x0 - t, 0, z0), V(x0, H, z1)), wall);
  const [dz0, dz1] = ROOM.door;
  // wall pieces stop where the frame starts: no coplanar faces between wall and frame (they z-fought = flicker)
  b.add(boxGeo(V(x1, 0, z0), V(x1 + t, H, dz0 - 0.08)), wall);
  b.add(boxGeo(V(x1, 0, dz1 + 0.08), V(x1 + t, H, z1)), wall);
  b.add(boxGeo(V(x1, 2.28, dz0 - 0.08), V(x1 + t, H, dz1 + 0.08)), wall);
  const doorC = lam("doorFrame", () => ({ color: "#7a4a2c" }));
  b.add(boxGeo(V(x1 - 0.04, 0.002, dz0 - 0.08), V(x1 + t + 0.04, 2.2, dz0)), doorC);
  b.add(boxGeo(V(x1 - 0.04, 0.002, dz1), V(x1 + t + 0.04, 2.2, dz1 + 0.08)), doorC);
  b.add(boxGeo(V(x1 - 0.04, 2.2, dz0 - 0.08), V(x1 + t + 0.04, 2.28, dz1 + 0.08)), doorC);
  // open door leaf swung out into the corridor (clear of the jamb), corridor wall behind
  const leafC = lam("doorLeaf", () => ({ color: "#8a5634" }));
  b.add(boxGeo(V(x1 + t + 0.06, 0.004, dz1 + 0.1), V(x1 + t + 1.2, 2.16, dz1 + 0.15)), leafC);
  b.add(boxGeo(V(x1 + 1.6, 0, z0), V(x1 + 1.75, H, z1)), M.wall("#d8cbb0"));
  b.add(quad(V(x1 + t, 0.001, z1), V(x1 + 1.6, 0.001, z1), V(x1 + 1.6, 0.001, z0), V(x1 + t, 0.001, z0), 0.8, 4), floor);
  // skirting
  b.add(boxGeo(V(x0, 0, z1 - 0.03), V(x1, 0.12, z1)), skirt);
  b.add(boxGeo(V(x0, 0, z0), V(x0 + 0.03, 0.12, z1)), skirt);
  // the shelf (grey steel rack against the left wall)
  const steel = lam("rack", () => ({ color: "#8a929c" }));
  for (const y of SHELF.ys) b.add(boxGeo(V(SHELF.x0, y, SHELF.z0), V(SHELF.x1, y + 0.04, SHELF.z1)), steel);
  for (const x of [SHELF.x0, SHELF.x1 - 0.04]) for (const z of [SHELF.z0, SHELF.z1 - 0.04]) b.add(boxGeo(V(x, 0, z), V(x + 0.04, 2.4, z + 0.04)), steel);
  // desk behind Bilal: top, legs, laptop, covers, tape
  const wood = lam("desk", () => ({ color: "#a8754a" })), dy = 0.76;
  b.add(boxGeo(V(RX - 1.2, dy - 0.05, 1.0), V(RX + 1.3, dy, 1.75)), wood);
  for (const x of [RX - 1.15, RX + 1.2]) for (const z of [1.05, 1.65]) b.add(boxGeo(V(x, 0, z), V(x + 0.06, dy - 0.05, z + 0.06)), wood);
  const lapG = lam("laptop", () => ({ color: "#3a3d46" }));
  b.add(boxGeo(V(RX + 0.25, dy, 1.15), V(RX + 0.85, dy + 0.025, 1.55)), lapG);
  const scr = new THREE.Matrix4().makeRotationX(-0.25).setPosition(RX + 0.55, dy + 0.2, 1.58);
  b.add(new THREE.BoxGeometry(0.6, 0.38, 0.02), lapG, scr);
  b.add(new THREE.PlaneGeometry(0.55, 0.33).rotateY(Math.PI), lam("laptopScreen", () => ({ map: laptopScreen(), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.25, emissiveMap: laptopScreen() })),
    scr.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.012)));
  // leather offcuts and finished boots on the bench
  const hides = ["#8a4b2a", "#a5642f", "#5a3a2a", "#c08a4a"];
  hides.forEach((c, i) => b.add(boxGeo(V(RX - 1.1 + i * 0.3, dy, 1.1 + (i % 2) * 0.22), V(RX - 0.86 + i * 0.3, dy + 0.012, 1.36 + (i % 2) * 0.22)), lam("hide" + c, () => ({ color: c }))));
  const boot3 = (x: number, y: number, z: number, c: string, s2 = 1) => {
    const m = lam("boot" + c, () => ({ color: c })), sole = lam("bootSole", () => ({ color: "#2e1d16" }));
    b.add(boxGeo(V(x - 0.05 * s2, y, z - 0.06 * s2), V(x + 0.05 * s2, y + 0.24 * s2, z + 0.05 * s2)), m);
    b.add(boxGeo(V(x - 0.05 * s2, y, z - 0.18 * s2), V(x + 0.05 * s2, y + 0.08 * s2, z - 0.05 * s2)), m);
    b.add(boxGeo(V(x - 0.055 * s2, y, z - 0.19 * s2), V(x + 0.055 * s2, y + 0.02 * s2, z + 0.06 * s2)), sole);
  };
  boot3(RX - 0.3, dy, 1.45, "#8a4b2a"); boot3(RX - 0.17, dy, 1.45, "#8a4b2a");
  boot3(RX + 1.05, dy, 1.3, "#2b2522"); boot3(RX + 1.18, dy, 1.3, "#2b2522");
  // boots on the rack shelves (the stock)
  const bootCols = ["#8a4b2a", "#2b2522", "#a5642f", "#5a3a2a", "#c08a4a"];
  SHELF.ys.slice(1).forEach((y, j) => { for (let k = 0; k < 4; k++) { const z = SHELF.z0 + 0.3 + k * 0.62, c = bootCols[(j * 2 + k) % 5]; boot3(SHELF.x0 + 0.22, y + 0.04, z, c, 1.1); boot3(SHELF.x0 + 0.22, y + 0.04, z + 0.15, c, 1.1); } });
  b.add(new THREE.TorusGeometry(0.07, 0.03, 8, 16).rotateX(Math.PI / 2), lam("tape", () => ({ color: "#d9b56a" })), new THREE.Matrix4().makeTranslation(RX - 0.1, dy + 0.03, 1.3));
  // chair at the desk
  const chair = lam("chair", () => ({ color: "#2f5f8a" }));
  b.add(boxGeo(V(RX - 0.55, 0.44, 1.75), V(RX - 0.05, 0.49, 2.0)), chair);
  // wall dressing: poster, calendar, clock, tube light, a mirror of order slips
  const poster = lam("poster", () => ({ map: roomPoster() }));
  b.add(quad(V(RX + 1.4, 1.3, z1 - 0.01), V(RX + 0.75, 1.3, z1 - 0.01), V(RX + 0.75, 2.21, z1 - 0.01), V(RX + 1.4, 2.21, z1 - 0.01)), poster);
  b.add(quad(V(x1 - 0.01, 1.35, 0.6), V(x1 - 0.01, 1.35, 1.1), V(x1 - 0.01, 1.98, 1.1), V(x1 - 0.01, 1.98, 0.6)), lam("calendar", () => ({ map: calendar() })));
  b.add(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 24).rotateX(Math.PI / 2), lam("clockFace", () => ({ color: "#f4f1ea" })), new THREE.Matrix4().makeTranslation(RX + 0.1, 2.6, z1 - 0.03));
  b.add(boxGeo(V(RX + 0.08, 2.58, z1 - 0.06), V(RX + 0.12, 2.72, z1 - 0.05)), lam("clockHand", () => ({ color: "#222" })));
  b.add(boxGeo(V(RX - 0.6, 2.85, z1 - 0.08), V(RX + 0.6, 2.92, z1 - 0.01)), lam("tube", () => ({ color: "#ffffff", emissive: new THREE.Color("#fffdf2"), emissiveIntensity: 0.6 })));
  // ceiling (casts no shadow, so the high sun still lights the set) and the window's sky card (unlit)
  const ceil = new THREE.Mesh(boxGeo(V(x0 - t, H, z0), V(x1 + t, H + 0.12, z1 + t), 0, true), M.wall("#e9e4d8"));
  ceil.castShadow = false; ceil.receiveShadow = true; root.add(ceil);
  const sky = new THREE.Mesh(quad(V(wx1 + 12, -2, z1 + 30), V(wx0 - 12, -2, z1 + 30), V(wx0 - 12, 20, z1 + 30), V(wx1 + 12, 20, z1 + 30)), new THREE.MeshBasicMaterial({ map: windowView(), fog: false }));
  root.add(sky);
};

// ---------------- the street + city ----------------
export const buildCity = (root: THREE.Object3D, kit: Kit) => {
  const b = new Batch(), r = rng(7);
  // road (sunk), lane marks, sidewalks, kerbs, dirt beyond
  const asp = lam("asphalt", () => ({ map: asphalt() }));
  b.add(quad(V(-4, ROAD_Y, 180), V(4, ROAD_Y, 180), V(4, ROAD_Y, -120), V(-4, ROAD_Y, -120), 1, 300 / 8), asp);
  const paint = lam("lanePaint", () => ({ color: "#e9e2c8" }));
  for (let z = -118; z < 178; z += 6) b.add(quad(V(-0.06, ROAD_Y + 0.004, z + 2.6), V(0.06, ROAD_Y + 0.004, z + 2.6), V(0.06, ROAD_Y + 0.004, z), V(-0.06, ROAD_Y + 0.004, z)), paint);
  const pav = lam("pavers", () => ({ map: pavers() })), kerb = lam("kerb", () => ({ map: kerbTex() }));
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -FRONT : 4.12, xb = s < 0 ? -4.12 : FRONT;
    b.add(quad(V(xa, 0, 180), V(xb, 0, 180), V(xb, 0, -120), V(xa, 0, -120), (xb - xa) / 4, 300 / 4), pav);
    const kx = s * 4.06;
    b.add(boxGeo(V(kx - 0.06, ROAD_Y, -120), V(kx + 0.06, 0.01, 180), 0.5), kerb);
  }
  const dt = lam("dirt", () => ({ map: dirt() }));
  for (const [xa, xb] of [[-600, -4.12], [4.12, 600]]) b.add(quad(V(xa, -0.02, 600), V(xb, -0.02, 600), V(xb, -0.02, -600), V(xa, -0.02, -600), Math.abs(xb - xa) / 10, 120), dt);
  // street-front blocks
  plan(r).forEach((B, i) => block(b, B, `${i}`, r));
  // a rooftop sea behind both fronts (cheap tiled facades), and the backdrop behind Bilal's room
  const far = WALLS.map((c) => lam("farM" + c, () => ({ map: farTile(c) })));
  const bg = (x0: number, x1: number, z0: number, z1: number, h: number, k: number) => {
    b.add(boxGeo(V(x0, 0, z0), V(x1, h, z1), 3), far[k % far.length]);
    b.add(boxGeo(V(x0, h, z0), V(x1, h + 0.7, z1)), M.slab(WALLS[k % WALLS.length]));
    if (k % 3 !== 1) { const tx = (x0 + x1) / 2 + (k % 2 ? 1 : -1), tz = (z0 + z1) / 2; b.add(new THREE.CylinderGeometry(0.75, 0.75, 1.3, 14), k % 2 ? M.tankBlack() : M.tankBlue(), new THREE.Matrix4().makeTranslation(tx, h + 0.65, tz)); }
  };
  let k = 0;
  for (const s of [-1, 1]) for (let row = 0; row < 5; row++) {
    let z = -110 + r() * 6;
    while (z < 190) {
      const w = 8 + r() * 10, d = 8 + r() * 6, xa = s * (FRONT + 12 + row * 17 + r() * 3), h = 5 + r() * (row > 2 ? 22 : 11);
      bg(Math.min(xa, xa + s * d), Math.max(xa, xa + s * d), z, z + w, h, k++);
      z += w + 1 + r() * 3;
    }
  }
  for (let i = 0; i < 14; i++) { const z = -100 - r() * 30, x = -40 + i * 6; bg(x, x + 5, z - 6, z, 8 + r() * 26, k++); }
  for (let i = 0; i < 18; i++) { const z = 200 + r() * 40, x = -50 + i * 6; bg(x, x + 5, z, z + 6, 8 + r() * 30, k++); }
  for (let i = 0; i < 9; i++) { const x = RX - 16 + i * 3.8, h = 3 + r() * 5; bg(x, x + 3.4, 12 + r() * 3, 19, h, k++); }
  // poles + sagging wires on both sidewalks, trees between them
  const poleM = M.pole(), wireM = M.wire();
  for (const s of [-1, 1]) {
    const px = s * 4.45, zs: number[] = [];
    for (let z = -110; z < 180; z += 14) {
      const pz = z + (s > 0 ? 7 : 0);
      if (inTheWay(px - 0.2, px + 0.2, 0, 8, pz - 0.2, pz + 0.2, true) || (s > 0 && pz > 58 && pz < 95)) { zs.push(NaN); continue; }
      b.add(boxGeo(V(px - 0.12, 0, pz - 0.12), V(px + 0.12, 8, pz + 0.12)), poleM);
      b.add(boxGeo(V(px - 0.04, 7.3, pz - 0.6), V(px + 0.04, 7.4, pz + 0.6)), poleM);
      zs.push(pz);
    }
    for (let i = 0; i + 1 < zs.length; i++) {
      if (Number.isNaN(zs[i]) || Number.isNaN(zs[i + 1])) continue;
      for (const [dzA, y0, sag] of [[-0.5, 7.4, 0.7], [0.5, 7.4, 0.9], [0, 6.9, 1.1]] as const) {
        const a = V(px, y0, zs[i] + dzA), c = V(px, y0, zs[i + 1] + dzA), n = 6;
        for (let j = 0; j < n; j++) {
          const p0 = a.clone().lerp(c, j / n).add(V(0, -sag * 4 * (j / n) * (1 - j / n), 0)), p1 = a.clone().lerp(c, (j + 1) / n).add(V(0, -sag * 4 * ((j + 1) / n) * (1 - (j + 1) / n), 0));
          const len = p0.distanceTo(p1), g = new THREE.CylinderGeometry(0.018, 0.018, len, 4);
          b.add(g, wireM, new THREE.Matrix4().compose(p0.clone().add(p1).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), p1.clone().sub(p0).normalize()), V(1, 1, 1)));
        }
      }
    }
    for (let z = -100; z < 170; z += 9 + r() * 10) {
      const tz = z + r() * 3;
      const near = (q: number[]) => Math.abs(tz - q[2]) < 3.2 && Math.sign(q[0]) === s;
      if ([DOOR_A, DOOR_B, BALCONY, GUY_AT].some((q) => near(q as unknown as number[])) || (s > 0 && tz > 64 && tz < 92)) continue;
      prop(b, kit, r() < 0.5 ? "tree_fat" : "tree_oak", s * 5.6, 0, tz, 5 + r() * 2.5, r() * 6);
    }
  }
  room(b, root);
  b.build(root);
};
