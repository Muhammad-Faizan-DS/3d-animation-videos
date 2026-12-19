// ENGINE: a toolkit of building blocks for making a NEW set every video (set.ts uses these). These are primitives,
// not set pieces: a box, a cylinder, a glowing material, a rounded/extruded shape, a text panel, a star field.
// Rule (VARIETY.md): never import another video's set.ts, and never copy its geometry; compose new sets from these.
import * as THREE from "three";
import { Batch, boxGeo, quad, V, lam } from "./build";
import { textTex } from "./paint";
import { NOINK } from "./ink";

export { Batch, boxGeo, quad, V, lam };
/** flat toon colour material */
export const col = (c: string) => lam("c" + c, () => ({ color: c }));
/** emissive material (lamps, screens, neon): k > 1 blooms */
export const glow = (key: string, c: string, k = 1) => lam("glow" + key, () => ({ color: c, emissive: new THREE.Color(c), emissiveIntensity: k }));
/** textured material from a canvas texture */
export const tex = (key: string, map: THREE.Texture, emissive = 0) =>
  lam("t" + key, () => (emissive ? { map, emissive: new THREE.Color("#ffffff"), emissiveIntensity: emissive, emissiveMap: map } : { map }));
/** transform matrix: position, yaw (ry), pitch (rx), roll (rz), uniform scale */
export const M4 = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, s, s));
/** non-uniform scale matrix */
export const M4s = (x: number, y: number, z: number, sx: number, sy: number, sz: number, ry = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(sx, sy, sz));
export const cyl = (r0: number, r1: number, h: number, n = 24) => new THREE.CylinderGeometry(r0, r1, h, n);
export const sph = (r: number, n = 16) => new THREE.SphereGeometry(r, n, Math.max(6, Math.round(n * 0.6)));
/** box between two corners (alias of boxGeo with numbers) */
export const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => boxGeo(V(x0, y0, z0), V(x1, y1, z1));
/** rounded rectangle shape (w x h, corner r) centred on x, bottom at y = 0 */
export const roundRect = (w: number, h: number, r: number) => {
  const s = new THREE.Shape(), x0 = -w / 2, x1 = w / 2;
  s.moveTo(x0 + r, 0); s.lineTo(x1 - r, 0); s.quadraticCurveTo(x1, 0, x1, r); s.lineTo(x1, h - r); s.quadraticCurveTo(x1, h, x1 - r, h);
  s.lineTo(x0 + r, h); s.quadraticCurveTo(x0, h, x0, h - r); s.lineTo(x0, r); s.quadraticCurveTo(x0, 0, x0 + r, 0);
  return s;
};
/** extrude a 2D shape (front face toward +z before your matrix; rotate by PI to face a camera at -z) */
export const extrude = (shape: THREE.Shape, depth = 0.3, bevel = 0.05) =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 10 });
/** a vertical sign panel facing -z (toward the usual camera side), centred at (x, y, z), w x h metres */
export const signPanel = (b: Batch, key: string, text: string, bg: string, fg: string, x: number, y: number, z: number, w: number, h: number) => {
  b.add(quad(V(x + w / 2, y - h / 2, z), V(x - w / 2, y - h / 2, z), V(x - w / 2, y + h / 2, z), V(x + w / 2, y + h / 2, z)),
    tex("sign" + key, textTex(key, text, bg, fg, 512, Math.max(64, Math.round((512 * h) / w)))));
};
/** a star field (points, never inked) on a dome of radius d around (cx, 0, cz) */
export const stars = (root: THREE.Object3D, cx: number, cz: number, n = 800, d = 700, seed = 1, colour = new THREE.Color(1.3, 1.25, 1.5)) => {
  let s = seed * 9301 + 49297; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pts: number[] = [];
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, e = 0.05 + r() * 1.3; pts.push(cx + Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, cz + Math.sin(a) * Math.cos(e) * d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: colour, size: 2, sizeAttenuation: false, fog: false }));
  p.layers.set(NOINK); root.add(p); return p;
};
/** an unlit backdrop card (painted sky view through a window, a distant skyline), never inked */
export const backdrop = (root: THREE.Object3D, map: THREE.Texture, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
  const m = new THREE.Mesh(quad(a, b, c, d), new THREE.MeshBasicMaterial({ map, fog: false }));
  m.layers.set(NOINK); root.add(m); return m;
};
