// "DM for Price" sets, all new for this film:
//  1. Mehak's home kitchen at night (KX): checker floor, teal-star backsplash, mint cabinets, gas hob, a glowing oven,
//     a fridge papered with order slips, an island with the cake on a stand, a ring light + phone for the Instagram
//     shot, pendant lamp, fairy lights, a window onto the Margalla hills.
//  2. Outside (HX): her white house on a quiet Islamabad street at night, pines, lamp posts, the hills and a moon.
//  3. Inside the inbox (IX): an avenue of giant chat-bubble towers on a violet grid, a hanging "DM for price" tag,
//     a neon "Seen" sign and four gates (reply / account number / transfer / screenshot).
import * as THREE from "three";
import { Batch, boxGeo, quad, V, lam } from "./build";
import { ctex, rng, jit } from "./paint";
import { NOINK } from "./ink";
import { KX, KITCHEN, ISLAND, CAKE_AT, BOXES_AT, CLOCK_AT, HX, HOUSE, KWIN, IX, TAG_AT, GATES_Z, GATE_TEXT, SEEN_AT } from "./places";

const glow = (key: string, c: string, k = 1) => lam("glow" + key, () => ({ color: c, emissive: new THREE.Color(c), emissiveIntensity: k }));
const col = (c: string) => lam("c" + c, () => ({ color: c }));
const M4 = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, s, s));
const cyl = (r0: number, r1: number, h: number, n = 24) => new THREE.CylinderGeometry(r0, r1, h, n);
const FONT = "Arial Rounded MT Bold, Arial, sans-serif";

// ======================= textures =======================
const checker = () => ctex("dmChecker", 512, 512, (g, r) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.fillStyle = jit(r, (x + y) % 2 ? "#c9744f" : "#f2e6d2", 0.04); g.fillRect(x * 128, y * 128, 128, 128);
    for (let k = 0; k < 24; k++) { g.fillStyle = `rgba(90,60,40,${0.05 + r() * 0.08})`; g.fillRect(x * 128 + r() * 124, y * 128 + r() * 124, 3, 3); }
  }
  g.strokeStyle = "rgba(110,80,60,.5)"; g.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
});
/** white tiles with a teal eight-point star (kitchen backsplash) */
const starTiles = () => ctex("dmStarTiles", 512, 256, (g) => {
  g.fillStyle = "#f4f6f2"; g.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) {
    const cx = x * 128 + 64, cy = y * 128 + 64;
    g.fillStyle = "#2f8f9a";
    for (const a of [0, Math.PI / 4]) { g.save(); g.translate(cx, cy); g.rotate(a); g.fillRect(-26, -26, 52, 52); g.restore(); }
    g.fillStyle = "#f4f6f2"; g.beginPath(); g.arc(cx, cy, 16, 0, 7); g.fill();
    g.fillStyle = "#e8a23a"; g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill();
    g.fillStyle = "#2f8f9a"; for (const [dx, dy] of [[-64, -64], [64, -64], [-64, 64], [64, 64]]) { g.beginPath(); g.arc(cx + dx, cy + dy, 12, 0, 7); g.fill(); }
  }
  g.strokeStyle = "rgba(120,130,130,.55)"; g.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 256); g.stroke(); }
  for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
});
/** fridge door: order slips, magnets and a little "ORDERS" board */
const fridgeTex = () => ctex("dmFridge", 256, 560, (g, r) => {
  g.fillStyle = "#f4efe4"; g.fillRect(0, 0, 256, 560);
  g.fillStyle = "#d8d0c2"; g.fillRect(0, 196, 256, 6);
  g.fillStyle = "#8a8f96"; g.fillRect(222, 60, 12, 110); g.fillRect(222, 230, 12, 160);
  const cols = ["#ffe57a", "#ffb3c7", "#b7f0d8", "#bcd7ff", "#ffd2a1"];
  for (let i = 0; i < 11; i++) {
    const x = 18 + (i % 3) * 64 + r() * 8, y = 222 + Math.floor(i / 3) * 78 + r() * 10, a = (r() - 0.5) * 0.3;
    g.save(); g.translate(x + 28, y + 30); g.rotate(a);
    g.fillStyle = cols[i % 5]; g.fillRect(-28, -30, 56, 62);
    g.fillStyle = "rgba(60,40,60,.55)"; for (let k = 0; k < 4; k++) g.fillRect(-20, -18 + k * 12, 40 - k * 6, 4);
    g.fillStyle = ["#e2453c", "#2f6adf", "#2a9d5a"][i % 3]; g.beginPath(); g.arc(0, -30, 6, 0, 7); g.fill();
    g.restore();
  }
  g.fillStyle = "#2b2b36"; g.fillRect(30, 40, 150, 100);
  g.fillStyle = "#ffffff"; g.font = `800 26px ${FONT}`; g.fillText("ORDERS", 50, 76);
  g.fillStyle = "#ffd36b"; g.font = `800 20px ${FONT}`; g.fillText("Sat: 2 cakes", 46, 110);
});
const nightView = () => ctex("dmNightView", 512, 384, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, "#141a3e"); gr.addColorStop(0.7, "#2c3570"); gr.addColorStop(1, "#4a4a86");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; g.fillRect(r() * 512, r() * 200, 2, 2); }
  g.fillStyle = "#fff6d8"; g.beginPath(); g.arc(380, 80, 30, 0, 7); g.fill();
  g.fillStyle = "#1d3a32"; g.beginPath(); g.moveTo(0, 260);
  for (let x = 0; x <= 512; x += 32) g.lineTo(x, 230 - 40 * Math.sin(x / 90) - 20 * Math.sin(x / 37 + 1));
  g.lineTo(512, 384); g.lineTo(0, 384); g.fill();
  for (let i = 0; i < 70; i++) { g.fillStyle = ["#ffd27a", "#fff1c4", "#ffb35c"][i % 3]; g.fillRect(r() * 512, 290 + r() * 90, 3, 3); }
});
const clockTex = () => ctex("dmClock", 256, 256, (g) => {
  g.fillStyle = "#fffaf0"; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
  g.strokeStyle = "#c0353a"; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.stroke();
  g.fillStyle = "#2b2b36"; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillRect(128 + Math.sin(a) * 88 - 4, 128 - Math.cos(a) * 88 - 4, 8, 8); }
  const hand = (a: number, l: number, w: number) => { g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke(); };
  g.strokeStyle = "#2b2b36"; hand((2 / 12) * Math.PI * 2, 56, 12); hand(0, 84, 8);
});
const cakeBox = () => ctex("dmCakeBox", 256, 256, (g) => {
  g.fillStyle = "#f7b6c8"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#ffffff"; g.fillRect(112, 0, 32, 256);
  g.fillStyle = "#c0356a"; g.font = `800 30px ${FONT}`; g.textAlign = "center"; g.fillText("Mehak's", 128, 118); g.fillText("Bakes", 128, 152);
  g.strokeStyle = "rgba(150,60,90,.7)"; g.lineWidth = 6; g.strokeRect(0, 0, 256, 256);
});
const jarLabel = (c: string) => ctex("dmJar" + c, 128, 128, (g) => { g.fillStyle = c; g.fillRect(0, 0, 128, 128); g.fillStyle = "#fffaf0"; g.fillRect(20, 40, 88, 48); });

// ======================= 1. the kitchen =======================
const kitchen = (b: Batch, root: THREE.Object3D) => {
  const { x0, x1, z0, z1, h: H } = KITCHEN, t = 0.15;
  b.add(quad(V(x0, 0.001, z1), V(x1, 0.001, z1), V(x1, 0.001, z0), V(x0, 0.001, z0), (x1 - x0) / 1.0, (z1 - z0) / 1.0), lam("dmChecker", () => ({ map: checker() })));
  const plaster = col("#f3dfc4"), side = col("#f0cdb8");
  // back wall with the tile band behind the counter
  b.add(boxGeo(V(x0 - t, 0, z1), V(x1 + t, H, z1 + t)), plaster);
  b.add(quad(V(x0, 0.9, z1 - 0.005), V(KX + 1.65, 0.9, z1 - 0.005), V(KX + 1.65, 1.78, z1 - 0.005), V(x0, 1.78, z1 - 0.005), (KX + 1.65 - x0) / 1.0, 1), lam("dmStar", () => ({ map: starTiles() })));
  // left wall with the window (z -0.9..0.7, y 1.1..2.25)
  const wz0 = -0.9, wz1 = 0.7, wy0 = 1.1, wy1 = 2.25;
  b.add(boxGeo(V(x0 - t, 0, z0), V(x0, H, wz0)), side);
  b.add(boxGeo(V(x0 - t, 0, wz1), V(x0, H, z1)), side);
  b.add(boxGeo(V(x0 - t, 0, wz0), V(x0, wy0, wz1)), side);
  b.add(boxGeo(V(x0 - t, wy1, wz0), V(x0, H, wz1)), side);
  const frame = col("#ffffff");
  b.add(boxGeo(V(x0 - 0.02, wy0 - 0.06, wz0 - 0.06), V(x0 + 0.05, wy0, wz1 + 0.06)), frame);
  b.add(boxGeo(V(x0 - 0.02, wy1, wz0 - 0.06), V(x0 + 0.05, wy1 + 0.06, wz1 + 0.06)), frame);
  b.add(boxGeo(V(x0 - 0.02, wy0, (wz0 + wz1) / 2 - 0.025), V(x0 + 0.03, wy1, (wz0 + wz1) / 2 + 0.025)), frame);
  const curtain = col("#e86a7a");
  for (const [za, zb] of [[wz0 - 0.38, wz0 - 0.02], [wz1 + 0.02, wz1 + 0.38]]) b.add(boxGeo(V(x0 + 0.02, 0.9, za), V(x0 + 0.1, 2.5, zb)), curtain);
  b.add(boxGeo(V(x0 + 0.08, 2.5, wz0 - 0.45), V(x0 + 0.12, 2.54, wz1 + 0.45)), col("#9a7b56"));
  const view = new THREE.Mesh(quad(V(x0 - 3, 0.2, wz1 + 3), V(x0 - 3, 0.2, wz0 - 3), V(x0 - 3, 3.6, wz0 - 3), V(x0 - 3, 3.6, wz1 + 3)), new THREE.MeshBasicMaterial({ map: nightView(), fog: false }));
  view.layers.set(NOINK); root.add(view);
  // right wall with a dark hallway door (z -0.6..0.4)
  const dz0 = -0.6, dz1 = 0.4;
  b.add(boxGeo(V(x1, 0, z0), V(x1 + t, H, dz0)), side);
  b.add(boxGeo(V(x1, 0, dz1), V(x1 + t, H, z1)), side);
  b.add(boxGeo(V(x1, 2.15, dz0), V(x1 + t, H, dz1)), side);
  b.add(boxGeo(V(x1 + 0.6, 0, dz0 - 1), V(x1 + 0.7, H, dz1 + 1)), col("#4a3f5c"));
  const jamb = col("#8a5a3c");
  b.add(boxGeo(V(x1 - 0.03, 0, dz0 - 0.07), V(x1 + t + 0.03, 2.15, dz0)), jamb);
  b.add(boxGeo(V(x1 - 0.03, 0, dz1), V(x1 + t + 0.03, 2.15, dz1 + 0.07)), jamb);
  b.add(boxGeo(V(x1 - 0.03, 2.15, dz0 - 0.07), V(x1 + t + 0.03, 2.22, dz1 + 0.07)), jamb);
  // back counter: mint cabinets, terrazzo top, handles
  const mint = col("#8fd3bf"), top = col("#efe6da"), brass = col("#d9a53a");
  const cx1 = KX + 1.65;
  b.add(boxGeo(V(x0, 0, z1 - 0.62), V(cx1, 0.86, z1)), mint);
  b.add(boxGeo(V(x0, 0.86, z1 - 0.66), V(cx1, 0.92, z1)), top);
  b.add(boxGeo(V(x0, 0, z1 - 0.64), V(cx1, 0.1, z1 - 0.6)), col("#5e9d8b"));
  for (let x = x0 + 0.3; x < cx1 - 0.2; x += 0.6) {
    b.add(boxGeo(V(x + 0.27, 0.12, z1 - 0.635), V(x + 0.29, 0.84, z1 - 0.625)), col("#6fb8a3"));
    b.add(boxGeo(V(x - 0.04, 0.7, z1 - 0.66), V(x + 0.04, 0.72, z1 - 0.63)), brass);
  }
  // upper cabinets (left part) + an open shelf with jars (right part)
  b.add(boxGeo(V(x0, 1.85, z1 - 0.36), V(KX + 0.3, 2.6, z1)), mint);
  for (let x = x0 + 0.4; x < KX + 0.2; x += 0.6) {
    b.add(boxGeo(V(x + 0.27, 1.87, z1 - 0.375), V(x + 0.29, 2.58, z1 - 0.365)), col("#6fb8a3"));
    b.add(boxGeo(V(x - 0.04, 1.95, z1 - 0.39), V(x + 0.04, 1.97, z1 - 0.36)), brass);
  }
  const shelf = col("#b98455");
  for (const y of [1.95, 2.4]) b.add(boxGeo(V(KX + 0.45, y, z1 - 0.28), V(KX + 1.65, y + 0.04, z1)), shelf);
  const JC = ["#e2453c", "#f2b33d", "#2f8f9a", "#7b5ac9", "#e86a7a"];
  for (let i = 0; i < 7; i++) {
    const y = i < 5 ? 1.99 : 2.44, x = KX + 0.58 + (i < 5 ? i : i - 5) * 0.24;
    b.add(cyl(0.07, 0.07, 0.2, 16), lam("dmJar" + i, () => ({ map: jarLabel(["#f6efe2", "#efe3cc", "#fff7ea"][i % 3]) })), M4(x, y + 0.1, z1 - 0.14));
    b.add(cyl(0.075, 0.075, 0.04, 16), col(JC[i % 5]), M4(x, y + 0.22, z1 - 0.14));
  }
  // gas hob + kettle + pot
  b.add(boxGeo(V(KX - 2.95, 0.92, z1 - 0.55), V(KX - 2.15, 0.96, z1 - 0.1)), col("#2b2b33"));
  for (const x of [KX - 2.75, KX - 2.35]) b.add(new THREE.TorusGeometry(0.08, 0.015, 6, 18).rotateX(Math.PI / 2), col("#5a5a66"), M4(x, 0.97, z1 - 0.32));
  b.add(cyl(0.1, 0.13, 0.2, 18), col("#e2453c"), M4(KX - 2.75, 1.07, z1 - 0.32));
  b.add(new THREE.ConeGeometry(0.1, 0.08, 18), col("#e2453c"), M4(KX - 2.75, 1.21, z1 - 0.32));
  b.add(cyl(0.015, 0.015, 0.16, 6), col("#2b2b33"), M4(KX - 2.62, 1.14, z1 - 0.32, 0, 0, -0.9));
  b.add(cyl(0.14, 0.14, 0.16, 18), col("#9aa3ad"), M4(KX - 2.35, 1.05, z1 - 0.32));
  // the oven, glowing
  const ov0 = KX - 1.75, ov1 = KX - 1.0;
  b.add(boxGeo(V(ov0, 0.92, z1 - 0.58), V(ov1, 1.38, z1 - 0.08)), col("#f4f1ea"));
  b.add(boxGeo(V(ov0 + 0.06, 1.0, z1 - 0.585), V(ov1 - 0.18, 1.3, z1 - 0.575)), glow("Oven", "#ff9a3c", 1.4));
  for (let k = 0; k < 3; k++) b.add(cyl(0.022, 0.022, 0.02, 10).rotateX(Math.PI / 2), col("#2b2b36"), M4(ov1 - 0.09, 1.25 - k * 0.1, z1 - 0.59));
  // mixer on the counter
  b.add(boxGeo(V(KX - 0.6, 0.92, z1 - 0.5), V(KX - 0.3, 1.0, z1 - 0.2)), col("#7bc6e6"));
  b.add(boxGeo(V(KX - 0.6, 1.0, z1 - 0.2), V(KX - 0.44, 1.35, z1 - 0.08)), col("#7bc6e6"));
  b.add(boxGeo(V(KX - 0.6, 1.25, z1 - 0.45), V(KX - 0.3, 1.38, z1 - 0.15)), col("#7bc6e6"));
  b.add(cyl(0.12, 0.08, 0.14, 18), col("#cfd6dd"), M4(KX - 0.45, 1.07, z1 - 0.33));
  // fridge
  const fz0 = z1 - 0.75, fx0 = KX + 1.8, fx1 = KX + 2.7;
  b.add(boxGeo(V(fx0, 0, fz0), V(fx1, 1.95, z1)), col("#f4efe4"));
  b.add(quad(V(fx0, 0.05, fz0 - 0.005), V(fx1, 0.05, fz0 - 0.005), V(fx1, 1.9, fz0 - 0.005), V(fx0, 1.9, fz0 - 0.005)), lam("dmFridge", () => ({ map: fridgeTex() })));
  // the island: wood body, cream top
  const I = ISLAND;
  b.add(boxGeo(V(I.x0 + 0.05, 0, I.z0 + 0.05), V(I.x1 - 0.05, I.y - 0.05, I.z1 - 0.05)), col("#c08a5a"));
  for (let x = I.x0 + 0.25; x < I.x1 - 0.1; x += 0.3) b.add(boxGeo(V(x, 0.08, I.z0 + 0.04), V(x + 0.02, I.y - 0.1, I.z0 + 0.05)), col("#a06e44"));
  b.add(boxGeo(V(I.x0, I.y - 0.05, I.z0), V(I.x1, I.y, I.z1)), col("#f6efe4"));
  // on the island: cake stand + two-tier cake + strawberries, bowl with whisk, flour bag, piping bag, phone on a tripod
  const [cx, cy, cz] = CAKE_AT;
  b.add(cyl(0.05, 0.08, 0.02, 20), col("#ffffff"), M4(cx, cy + 0.01, cz));
  b.add(cyl(0.025, 0.025, 0.12, 12), col("#ffffff"), M4(cx, cy + 0.08, cz));
  b.add(cyl(0.21, 0.21, 0.02, 32), col("#ffffff"), M4(cx, cy + 0.15, cz));
  b.add(cyl(0.17, 0.17, 0.14, 32), col("#f4a6b8"), M4(cx, cy + 0.23, cz));
  b.add(new THREE.TorusGeometry(0.17, 0.018, 8, 32).rotateX(Math.PI / 2), col("#fff1e0"), M4(cx, cy + 0.17, cz));
  b.add(cyl(0.115, 0.115, 0.11, 32), col("#fff1e0"), M4(cx, cy + 0.355, cz));
  b.add(new THREE.TorusGeometry(0.115, 0.016, 8, 32).rotateX(Math.PI / 2), col("#f4a6b8"), M4(cx, cy + 0.41, cz));
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; b.add(new THREE.SphereGeometry(0.026, 10, 8), col("#e0283c"), M4(cx + Math.cos(a) * 0.07, cy + 0.425, cz + Math.sin(a) * 0.07)); }
  b.add(new THREE.SphereGeometry(0.16, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), col("#f2b33d"), M4(KX - 0.55, I.y + 0.16, -0.15));
  b.add(cyl(0.01, 0.01, 0.3, 6), col("#9aa3ad"), M4(KX - 0.5, I.y + 0.25, -0.12, 0, 0, -0.4));
  b.add(boxGeo(V(KX - 0.25, I.y, 0.0), V(KX - 0.02, I.y + 0.3, 0.16)), col("#e9dcc4"));
  b.add(new THREE.ConeGeometry(0.05, 0.22, 12), col("#b7f0d8"), M4(KX + 0.2, I.y + 0.04, -0.3, 0.4, 0, Math.PI / 2));
  for (const a of [0, 2.1, 4.2]) b.add(cyl(0.006, 0.006, 0.26, 5), col("#2b2b36"), M4(KX + 1.0 + Math.cos(a) * 0.05 - 0.02, I.y + 0.12, -0.45 + Math.sin(a) * 0.05, 0, Math.sin(a) * 0.2, Math.cos(a) * 0.2));
  b.add(boxGeo(V(KX + 0.93, I.y + 0.24, -0.47), V(KX + 1.07, I.y + 0.5, -0.455)), col("#2b2b36"));
  // ring light on a stand (the Instagram photo set-up), right of the island
  b.add(cyl(0.015, 0.015, 1.6, 8), col("#2b2b36"), M4(KX + 1.95, 0.8, -0.35));
  for (const a of [0, 2.1, 4.2]) b.add(cyl(0.012, 0.012, 0.5, 6), col("#2b2b36"), M4(KX + 1.95 + Math.cos(a) * 0.15, 0.15, -0.35 + Math.sin(a) * 0.15, 0, Math.sin(a) * 0.6, Math.cos(a) * 0.6));
  b.add(new THREE.TorusGeometry(0.3, 0.03, 8, 40), glow("Ring", "#fffbef", 1.0), M4(KX + 1.95, 1.62, -0.35, -1.0));
  // cake boxes on the back counter (stack)
  const bx = lam("dmCakeBox", () => ({ map: cakeBox() }));
  for (let i = 0; i < 3; i++) b.add(boxGeo(V(BOXES_AT[0] - 0.17 + (i % 2) * 0.02, BOXES_AT[1] + 0.02 + i * 0.2, BOXES_AT[2] - 0.17), V(BOXES_AT[0] + 0.17 + (i % 2) * 0.02, BOXES_AT[1] + 0.2 + i * 0.2, BOXES_AT[2] + 0.17)), bx);
  // pendant lamp over the island, fairy lights along the back wall, wall clock
  const lx = KX + 0.3;
  b.add(cyl(0.006, 0.006, 0.55, 5), col("#2b2b36"), M4(lx, H - 0.27, -0.1));
  b.add(cyl(0.06, 0.28, 0.24, 24), col("#2f6a5a"), M4(lx, H - 0.66, -0.1));
  b.add(new THREE.SphereGeometry(0.07, 14, 10), glow("Bulb", "#fff0c8", 2.0), M4(lx, H - 0.8, -0.1));
  const FL = ["#ffd36b", "#ff8fa3", "#8fe3ff", "#b6ff9a"];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40, x = x0 + 0.1 + u * (x1 - x0 - 0.2), y = 2.78 - 0.12 * Math.sin(u * Math.PI * 6) ** 2;
    b.add(new THREE.SphereGeometry(0.025, 8, 6), glow("Fl" + (i % 4), FL[i % 4], 1.6), M4(x, y, z1 - 0.05));
  }
  b.add(cyl(0.19, 0.19, 0.04, 32).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2), lam("dmClock", () => ({ map: clockTex() })), M4(CLOCK_AT[0], CLOCK_AT[1], CLOCK_AT[2] - 0.03, 0, 0, 0));
  // ceiling (no shadow, so the key light still reaches the set)
  const ceil = new THREE.Mesh(boxGeo(V(x0 - t, H, z0), V(x1 + t, H + 0.12, z1 + t), 0, true), col("#f7eee0"));
  ceil.castShadow = false; ceil.receiveShadow = true; root.add(ceil);
};

// ======================= 2. outside: Mehak's house at night =======================
const houseFront = () => ctex("dmHouse", 768, 512, (g, r) => {
  g.fillStyle = "#ece7dc"; g.fillRect(0, 0, 768, 512);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "80,70,60"},.05)`; g.fillRect(r() * 768, r() * 512, 60, 20); }
  g.fillStyle = "#b9a58a"; g.fillRect(0, 250, 768, 14);
});
const gateTex = () => ctex("dmGate", 256, 128, (g) => {
  g.fillStyle = "#1f2430"; g.fillRect(0, 0, 256, 128);
  g.fillStyle = "#3a4152"; for (let x = 8; x < 256; x += 18) g.fillRect(x, 8, 6, 112);
  g.fillStyle = "#d9a53a"; g.fillRect(0, 56, 256, 6);
});
const house = (b: Batch, root: THREE.Object3D, r: () => number) => {
  // street (asphalt), kerbs, the pavement + green verge on the house side
  b.add(quad(V(HX - 80, -0.1, 4), V(HX + 80, -0.1, 4), V(HX + 80, -0.1, -10), V(HX - 80, -0.1, -10), 20, 2), col("#3c3f4a"));
  for (let x = HX - 78; x < HX + 78; x += 5) b.add(quad(V(x, -0.095, -3.05), V(x + 2.4, -0.095, -3.05), V(x + 2.4, -0.095, -2.95), V(x, -0.095, -2.95)), col("#e9e2c8"));
  b.add(boxGeo(V(HX - 80, -0.1, 4), V(HX + 80, 0.02, 4.2)), col("#d8d3c8"));
  b.add(quad(V(HX - 80, 0.02, 7.5), V(HX + 80, 0.02, 7.5), V(HX + 80, 0.02, 4.2), V(HX - 80, 0.02, 4.2), 40, 1), col("#4f7f4a"));
  b.add(quad(V(HX - 200, -0.12, 200), V(HX + 200, -0.12, 200), V(HX + 200, -0.12, 7.5), V(HX - 200, -0.12, 7.5), 40, 20), col("#3f6a3c"));
  b.add(quad(V(HX - 200, -0.12, -10), V(HX + 200, -0.12, -10), V(HX + 200, -0.12, -80), V(HX - 200, -0.12, -80), 40, 20), col("#3f6a3c"));
  // the house: two white storeys with a flat roof, a wide upper balcony, warm windows
  const { x0, x1, z0, z1 } = HOUSE;
  b.add(boxGeo(V(x0, 0, z0), V(x1, 6.4, z1)), lam("dmHouseM", () => ({ map: houseFront() })));
  b.add(boxGeo(V(x0 - 0.3, 6.4, z0 - 0.3), V(x1 + 0.3, 6.7, z1 + 0.3)), col("#d9d2c4"));
  b.add(boxGeo(V(x0 - 0.4, 3.2, z0 - 1.4), V(x1 - 3, 3.4, z0)), col("#d9d2c4"));
  b.add(boxGeo(V(x0 - 0.4, 3.4, z0 - 1.4), V(x1 - 3, 4.4, z0 - 1.32)), col("#f1ede5"));
  const warm = glow("Win", "#ffcf7a", 1.3), dim = glow("WinD", "#7fa0d6", 0.5), fr = col("#5a4636");
  const win = (xa: number, xb: number, ya: number, yb: number, lit: boolean) => {
    b.add(boxGeo(V(xa - 0.08, ya - 0.08, z0 - 0.06), V(xb + 0.08, yb + 0.08, z0 - 0.01)), fr);
    b.add(quad(V(xa, ya, z0 - 0.07), V(xb, ya, z0 - 0.07), V(xb, yb, z0 - 0.07), V(xa, yb, z0 - 0.07)).rotateY(0), lit ? warm : dim);
  };
  // quads face -z: build them with x decreasing so the normal points to the street
  const winQ = (xa: number, xb: number, ya: number, yb: number, lit: boolean) => {
    b.add(boxGeo(V(xa - 0.08, ya - 0.08, z0 - 0.06), V(xb + 0.08, yb + 0.08, z0 - 0.01)), fr);
    b.add(quad(V(xb, ya, z0 - 0.07), V(xa, ya, z0 - 0.07), V(xa, yb, z0 - 0.07), V(xb, yb, z0 - 0.07)), lit ? warm : dim);
  };
  void win;
  winQ(x0 + 1.0, x0 + 3.2, 1.0, 2.5, false);
  winQ(KWIN[0] - 1.0, KWIN[0] + 1.0, 1.1, 2.5, true);           // the kitchen
  winQ(x0 + 1.2, x0 + 3.0, 4.4, 5.8, false); winQ(x0 + 4.4, x0 + 6.2, 4.4, 5.8, true); winQ(x1 - 2.6, x1 - 0.8, 4.4, 5.8, false);
  b.add(boxGeo(V(HX - 1.6, 0, z0 - 0.08), V(HX - 0.4, 2.4, z0 - 0.02)), col("#7a4a2c"));
  b.add(new THREE.SphereGeometry(0.1, 10, 8), glow("Porch", "#ffe2a0", 2), M4(HX - 0.2, 2.5, z0 - 0.15));
  // boundary wall + black gate + bougainvillea
  const wall = col("#e4dccb");
  b.add(boxGeo(V(x0 - 2, 0, 6.8), V(HX - 2.4, 1.9, 7.1)), wall);
  b.add(boxGeo(V(HX + 1.6, 0, 6.8), V(x1 + 2, 1.9, 7.1)), wall);
  b.add(boxGeo(V(x0 - 2, 1.9, 6.75), V(HX - 2.4, 2.0, 7.15)), col("#b9a58a"));
  b.add(boxGeo(V(HX + 1.6, 1.9, 6.75), V(x1 + 2, 2.0, 7.15)), col("#b9a58a"));
  b.add(quad(V(HX + 1.6, 0, 6.9), V(HX - 2.4, 0, 6.9), V(HX - 2.4, 1.8, 6.9), V(HX + 1.6, 1.8, 6.9)), lam("dmGate", () => ({ map: gateTex() })));
  for (const x of [HX - 2.55, HX + 1.75]) b.add(boxGeo(V(x - 0.15, 0, 6.7), V(x + 0.15, 2.3, 7.2)), col("#cfc4ad"));
  const pink = col("#e0479a"), pink2 = col("#f26fb4"), leaf = col("#3f7a3a");
  for (let i = 0; i < 46; i++) {
    const x = x0 - 1.6 + r() * 5.5, y = 1.7 + r() * 0.7, z = 6.9 + (r() - 0.5) * 0.4, s = 0.18 + r() * 0.18;
    b.add(new THREE.SphereGeometry(s, 9, 7), i % 3 === 0 ? leaf : i % 2 ? pink : pink2, M4(x, y, z));
  }
  for (let i = 0; i < 36; i++) {
    const x = HX + 2.0 + r() * 5.5, y = 1.7 + r() * 0.7, z = 6.9 + (r() - 0.5) * 0.4, s = 0.18 + r() * 0.18;
    b.add(new THREE.SphereGeometry(s, 9, 7), i % 3 === 0 ? leaf : i % 2 ? pink : pink2, M4(x, y, z));
  }
  // pines along the verge + lamp posts with warm heads and light pools
  const pine = (x: number, z: number, h: number) => {
    b.add(cyl(0.12, 0.16, h * 0.35, 8), col("#6a4a32"), M4(x, h * 0.17, z));
    for (let k = 0; k < 3; k++) b.add(new THREE.ConeGeometry(h * (0.3 - k * 0.07), h * 0.42, 10), col(["#2f5a3c", "#36674a", "#3d7350"][k]), M4(x, h * (0.4 + k * 0.2), z));
  };
  pine(HX - 9.5, 5.8, 7.2); pine(HX + 9.2, 5.8, 6.8);
  for (let x = HX - 70; x < HX + 70; x += 9 + r() * 6) if (Math.abs(x - HX) > 10.5) pine(x, 5.6 + r() * 1.2, 6 + r() * 3);
  for (let x = HX - 60; x < HX + 60; x += 7 + r() * 5) pine(x, -14 - r() * 6, 7 + r() * 4);
  const lampHead = glow("Lamp", "#ffd58a", 2.2), lampPool = glow("LampPool", "#ffd080", 0.38);
  for (const x of [HX - 22, HX - 7.5, HX + 7.5, HX + 22]) {
    b.add(cyl(0.07, 0.1, 5.2, 8), col("#3a3f4a"), M4(x, 2.6, 4.6));
    b.add(boxGeo(V(x - 0.04, 5.1, 3.6), V(x + 0.04, 5.18, 4.6)), col("#3a3f4a"));
    b.add(boxGeo(V(x - 0.18, 4.98, 3.45), V(x + 0.18, 5.08, 3.85)), lampHead);
    b.add(new THREE.CircleGeometry(2.6, 20).rotateX(-Math.PI / 2), lampPool, M4(x, -0.09, 2.4));
  }
  b.add(new THREE.CircleGeometry(1.6, 16).rotateX(-Math.PI / 2), lampPool, M4(HX - 0.8, 0.03, 7.5));
  // the Margalla hills: long dark green humps with a sprinkle of lights, a moon
  const hill = col("#24443a"), hill2 = col("#2c5244");
  for (let i = 0; i < 9; i++) {
    const x = HX - 260 + i * 65 + r() * 20, z = 140 + r() * 55, w = 90 + r() * 70, h = 40 + r() * 35;
    b.add(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? hill : hill2, new THREE.Matrix4().compose(V(x, -2, z), new THREE.Quaternion(), V(w, h, 30)));
  }
  const dots = glow("HillDot", "#ffd27a", 2);
  for (let i = 0; i < 60; i++) { const x = HX - 200 + r() * 400, z = 118 + r() * 10; b.add(new THREE.SphereGeometry(0.35, 6, 4), dots, M4(x, 1 + r() * 6, z)); }
  const moon = new THREE.Mesh(new THREE.SphereGeometry(14, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.2), fog: false }));
  moon.position.set(HX + 14, 80, 280); moon.layers.set(NOINK); root.add(moon);
};

// ======================= 3. inside the inbox =======================
const voidGrid = () => ctex("dmVoidGrid", 512, 512, (g) => {
  g.fillStyle = "#2b2160"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#45358f"; g.lineWidth = 6;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const x0 = x * 128 + 14, y0 = y * 128 + 14, w = 100, r = 24;
    g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x0 + w, y0, x0 + w, y0 + w, r); g.arcTo(x0 + w, y0 + w, x0, y0 + w, r); g.arcTo(x0, y0 + w, x0, y0, r); g.arcTo(x0, y0, x0 + w, y0, r); g.stroke();
  }
});
type Bub = { text: string; mine: boolean };
const BUBS: Bub[] = [
  { text: "Price?", mine: false }, { text: "Price plz", mine: false }, { text: "Kitne ka hai?", mine: false }, { text: "Rate?", mine: false },
  { text: "PP", mine: false }, { text: "Price??", mine: false }, { text: "How much?", mine: false }, { text: "Kitnay ka?", mine: false },
  { text: "DM sent", mine: true }, { text: "Price batayein", mine: false }, { text: "Rs 4,500", mine: true }, { text: "Seen", mine: true },
  { text: "Price pls!!", mine: false }, { text: "Available?", mine: false },
];
const bubbleText = (B: Bub, w: number, h: number) => ctex(`dmBt|${B.text}|${w.toFixed(1)}|${h.toFixed(1)}`, 512, Math.round((512 * h) / w), (g) => {
  const H = Math.round((512 * h) / w);
  g.fillStyle = B.mine ? "#8b5cf6" : "#ffffff"; g.fillRect(0, 0, 512, H);
  g.fillStyle = B.mine ? "#ffffff" : "#2b2340"; g.textAlign = "center"; g.textBaseline = "middle";
  let fs = Math.round(H * 0.5); g.font = `800 ${fs}px ${FONT}`;
  while (g.measureText(B.text).width > 470 && fs > 20) { fs -= 4; g.font = `800 ${fs}px ${FONT}`; }
  g.fillText(B.text, 256, H * 0.54);
});
/** a rounded chat bubble with a tail, extruded, facing -z, bottom centre at the origin */
const bubbleGeo = (w: number, h: number, tailRight: boolean) => {
  const r = Math.min(w, h) * 0.32, s = new THREE.Shape(), x0 = -w / 2, x1 = w / 2;
  s.moveTo(x0 + r, 0);
  if (!tailRight) { s.lineTo(x0 + r * 0.2, 0); s.lineTo(x0 - r * 0.25, -r * 0.55); s.lineTo(x0 + r * 0.05, r * 0.25); s.quadraticCurveTo(x0, r * 0.6, x0, r); }
  else { s.lineTo(x1 - r, 0); s.lineTo(x1 - r * 0.2, 0); s.lineTo(x1 + r * 0.25, -r * 0.55); s.lineTo(x1 - r * 0.05, r * 0.25); s.quadraticCurveTo(x1, r * 0.6, x1, r); }
  if (!tailRight) { s.lineTo(x0, h - r); s.quadraticCurveTo(x0, h, x0 + r, h); s.lineTo(x1 - r, h); s.quadraticCurveTo(x1, h, x1, h - r); s.lineTo(x1, r); s.quadraticCurveTo(x1, 0, x1 - r, 0); s.lineTo(x0 + r, 0); }
  else { s.lineTo(x1, h - r); s.quadraticCurveTo(x1, h, x1 - r, h); s.lineTo(x0 + r, h); s.quadraticCurveTo(x0, h, x0, h - r); s.lineTo(x0, r); s.quadraticCurveTo(x0, 0, x0 + r, 0); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2, curveSegments: 8 });
  return { g, r };
};
const bubble = (b: Batch, B: Bub, x: number, y: number, z: number, w: number, h: number, yaw: number) => {
  const { g, r } = bubbleGeo(w, h, B.mine);
  const m = M4(x, y, z, Math.PI + yaw);
  b.add(g, B.mine ? col("#8b5cf6") : col("#ffffff"), m);
  const ix = w / 2 - r * 0.55, iy0 = r * 0.5, iy1 = h - r * 0.5, zf = 0.5 + 0.081;
  const tw = 2 * ix, th = iy1 - iy0;
  b.add(quad(V(-ix, iy0, zf), V(ix, iy0, zf), V(ix, iy1, zf), V(-ix, iy1, zf)), lam(`dmBt|${B.text}|${tw.toFixed(1)}|${th.toFixed(1)}`, () => ({ map: bubbleText(B, tw, th) })), m);
};
const tagTex = () => ctex("dmTag", 512, 820, (g) => {
  g.fillStyle = "#f2d29b"; g.fillRect(0, 0, 512, 820);
  g.strokeStyle = "rgba(150,100,50,.5)"; g.lineWidth = 10; g.setLineDash([26, 16]); g.strokeRect(34, 160, 444, 620); g.setLineDash([]);
  g.fillStyle = "#3a2a1e"; g.textAlign = "center"; g.font = `900 150px ${FONT}`; g.fillText("DM", 256, 400);
  g.font = `800 86px ${FONT}`; g.fillText("for", 256, 510); g.fillText("price", 256, 610);
  g.fillStyle = "#c0353a"; g.font = `900 64px ${FONT}`; g.fillText("Rs ???", 256, 720);
});
/** the hanging price tag (its own mesh so it can swing; pivot = the string's top) */
const priceTag = (root: THREE.Object3D) => {
  const pivot = new THREE.Group(); pivot.position.set(...TAG_AT);
  const w = 2.6, h = 4.2, s = new THREE.Shape();
  s.moveTo(-w / 2, -h); s.lineTo(w / 2, -h); s.lineTo(w / 2, -0.9); s.lineTo(0, 0); s.lineTo(-w / 2, -0.9); s.lineTo(-w / 2, -h);
  const hole = new THREE.Path(); hole.absarc(0, -0.55, 0.16, 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 });
  g.translate(0, -1.2, -0.06); g.rotateY(Math.PI);
  const body = new THREE.Mesh(g, col("#e6bf7f")); body.castShadow = true; body.receiveShadow = true;
  const face = new THREE.Mesh(quad(V(w / 2 - 0.05, -1.2 - h + 0.05, -0.1), V(-w / 2 + 0.05, -1.2 - h + 0.05, -0.1), V(-w / 2 + 0.05, -1.2 - 1.0, -0.1), V(w / 2 - 0.05, -1.2 - 1.0, -0.1)),
    lam("dmTag", () => ({ map: tagTex() })));
  const str = new THREE.Mesh(cyl(0.03, 0.03, 30, 6).translate(0, 15 - 1.75, 0), col("#3a2a1e"));
  pivot.add(body, face, str); root.add(pivot);
  return pivot;
};
const seenTex = () => ctex("dmSeen", 512, 200, (g) => {
  g.fillStyle = "#16112e"; g.fillRect(0, 0, 512, 200);
  g.strokeStyle = "#ff5fa2"; g.lineWidth = 10; g.strokeRect(10, 10, 492, 180);
  g.shadowColor = "#ff8cc4"; g.shadowBlur = 24; g.fillStyle = "#ffd1e6"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `900 120px ${FONT}`; g.fillText("Seen ✓✓", 256, 104);
});
const gateTex2 = (text: string, c: string) => ctex("dmGateT" + text, 512, 128, (g) => {
  g.fillStyle = c; g.fillRect(0, 0, 512, 128);
  g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle";
  let fs = 64; g.font = `900 ${fs}px ${FONT}`; while (g.measureText(text).width > 470) { fs -= 4; g.font = `900 ${fs}px ${FONT}`; }
  g.fillText(text, 256, 68);
});
const inbox = (b: Batch, root: THREE.Object3D, r: () => number) => {
  b.add(quad(V(IX - 300, 0, 400), V(IX + 300, 0, 400), V(IX + 300, 0, -200), V(IX - 300, 0, -200), 600 / 4, 600 / 4), lam("dmVoidGrid", () => ({ map: voidGrid() })));
  // a glowing "chat lane" down the middle
  b.add(quad(V(IX - 1.6, 0.005, 160), V(IX + 1.6, 0.005, 160), V(IX + 1.6, 0.005, -20), V(IX - 1.6, 0.005, -20)), col("#3d2f86"));
  for (let z = -18; z < 158; z += 3) b.add(quad(V(IX - 0.12, 0.01, z + 1.2), V(IX + 0.12, 0.01, z + 1.2), V(IX + 0.12, 0.01, z), V(IX - 0.12, 0.01, z)), glow("Lane", "#b79bff", 0.8));
  // bubble towers on both sides
  let k = 0;
  for (const sd of [-1, 1]) for (let row = 0; row < 3; row++) {
    let z = -6 + r() * 4 + row * 3;
    while (z < 150) {
      const x = IX + sd * (5.2 + row * 7.2 + r() * 2), n = 2 + Math.floor(r() * (row === 0 ? 2 : 4));
      let y = 0.3;
      for (let i = 0; i < n; i++) {
        const B = BUBS[k++ % BUBS.length], w = 2.6 + r() * 2.4, h = 1.3 + r() * 0.9;
        bubble(b, B, x + (r() - 0.5) * 0.8, y, z, w, h, sd * (0.3 + r() * 0.2));
        y += h + 0.7 + r() * 0.5;
      }
      z += 8 + r() * 5;
    }
  }
  // the neon "Seen" sign on two posts
  const [sx, sy, sz] = SEEN_AT;
  b.add(quad(V(sx + 2.6, sy - 1, sz), V(sx - 2.6, sy - 1, sz), V(sx - 2.6, sy + 1, sz), V(sx + 2.6, sy + 1, sz)), lam("dmSeen", () => ({ map: seenTex(), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.9, emissiveMap: seenTex() })));
  b.add(boxGeo(V(sx - 2.7, sy - 1.1, sz + 0.01), V(sx + 2.7, sy + 1.1, sz + 0.2)), col("#16112e"));
  for (const x of [sx - 2, sx + 2]) b.add(boxGeo(V(x - 0.1, 0, sz + 0.05), V(x + 0.1, sy - 1.1, sz + 0.15)), col("#16112e"));
  // the four gates (arches across the lane)
  const GC = ["#ff7a45", "#e84a8a", "#2fb3a0", "#f2b33d"];
  GATES_Z.forEach((gz, i) => {
    const c = col(GC[i]);
    for (const x of [IX - 2.4, IX + 2.4]) b.add(boxGeo(V(x - 0.25, 0, gz - 0.25), V(x + 0.25, 4.2, gz + 0.25)), c);
    b.add(boxGeo(V(IX - 2.9, 4.2, gz - 0.3), V(IX + 2.9, 5.3, gz + 0.3)), c);
    b.add(quad(V(IX + 2.75, 4.28, gz - 0.31), V(IX - 2.75, 4.28, gz - 0.31), V(IX - 2.75, 5.22, gz - 0.31), V(IX + 2.75, 5.22, gz - 0.31)), lam("dmGateT" + i, () => ({ map: gateTex2(GATE_TEXT[i], GC[i]) })));
  });
  // stars (points, no ink)
  const pts: number[] = [];
  for (let i = 0; i < 900; i++) { const a = r() * Math.PI * 2, e = 0.05 + r() * 1.3, d = 700; pts.push(IX + Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: new THREE.Color(1.4, 1.3, 1.6), size: 2.2, sizeAttenuation: false, fog: false }));
  stars.layers.set(NOINK); root.add(stars);
  const pts2: number[] = [];
  for (let i = 0; i < 500; i++) { const a = r() * Math.PI * 2, e = 0.08 + r() * 1.3, d = 700; pts2.push(HX + Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d); }
  const sg2 = new THREE.BufferGeometry(); sg2.setAttribute("position", new THREE.Float32BufferAttribute(pts2, 3));
  const stars2 = new THREE.Points(sg2, new THREE.PointsMaterial({ color: new THREE.Color(1.2, 1.2, 1.3), size: 1.8, sizeAttenuation: false, fog: false }));
  stars2.layers.set(NOINK); root.add(stars2);
};

export type SetHandles = { tag: THREE.Object3D };
export const buildSets = (root: THREE.Object3D): SetHandles => {
  const b = new Batch(), r = rng(11);
  kitchen(b, root);
  house(b, root, r);
  inbox(b, root, r);
  b.build(root);
  return { tag: priceTag(root) };
};
