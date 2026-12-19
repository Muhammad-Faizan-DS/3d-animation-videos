// Hand-painted look textures drawn on canvases (cached): grass, cobbles, stone courses, deck planks, water,
// river bed, roof tiles, bricks, plaster facades with windows/doors/timber frames, iron chain links.
import * as THREE from "three";

export const rng = (seed: number) => {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
};
const cache = new Map<string, THREE.CanvasTexture>();
export const ctex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void) => {
  let t = cache.get(key);
  if (!t) {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    draw(cv.getContext("2d")!, rng(key.length * 131 + key.charCodeAt(0)));
    t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    cache.set(key, t);
  }
  return t;
};
/** clone with its own repeat */
export const rep = (t: THREE.Texture, x: number, y: number) => {
  const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c;
};
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length];
const INKL = "rgba(40,30,40,0.85)";
const _jc = new THREE.Color(), _hsl = { h: 0, s: 0, l: 0 };
/** per-tile colour jitter in sRGB HSL: lightness x(1 +- dv), hue +- dh degrees, saturation x(1 +- ds) -> css hex.
 *  (MAT pass: reviewer saw tiled brick / cobbles / blocks; about +-10 % per tile breaks the repetition) */
export const jit = (r: () => number, hex: string, dv = 0.1, dh = 5, ds = 0.15) => {
  _jc.set(hex).getHSL(_hsl);
  const k = (a: number) => 1 + (r() * 2 - 1) * a;
  _jc.setHSL((_hsl.h + ((r() * 2 - 1) * dh) / 360 + 1) % 1, Math.min(1, _hsl.s * k(ds)), Math.min(0.97, _hsl.l * k(dv)));
  return "#" + _jc.getHexString();
};


// ---------------- generic pattern painters (parameters, not finished assets: every video picks its own colours) ----------------
/** checker / tile floor: n x n tiles of colours a/b with grout lines */
export const checkerTex = (key: string, a: string, b: string, n = 4, grout = "rgba(90,70,60,.5)") => ctex("chk" + key, 512, 512, (g, r) => {
  const s = 512 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    g.fillStyle = jit(r, (x + y) % 2 ? a : b, 0.04); g.fillRect(x * s, y * s, s, s);
    for (let k = 0; k < 18; k++) { g.fillStyle = `rgba(80,60,50,${0.04 + r() * 0.07})`; g.fillRect(x * s + r() * (s - 4), y * s + r() * (s - 4), 3, 3); }
  }
  g.strokeStyle = grout; g.lineWidth = 3;
  for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); }
});
/** a plaster / painted wall with soft mottling */
export const plasterTex = (key: string, base: string, amount = 0.06) => ctex("pl" + key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "70,50,40"},${amount})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 70, 10 + r() * 40, r() * 3, 0, 7); g.fill(); }
});
/** stripes (awnings, fabric, road marks) */
export const stripeTex = (key: string, cols: string[], n = 8, vertical = true) => ctex("st" + key, 256, 256, (g) => {
  const s = 256 / n;
  for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; if (vertical) g.fillRect(i * s, 0, s, 256); else g.fillRect(0, i * s, 256, s); }
});
/** a text panel: background colour, centred bold text that shrinks to fit (signs, labels, screens in the set) */
export const textTex = (key: string, text: string, bg: string, fg: string, w = 512, h = 160, font = "Arial Rounded MT Bold, Arial, sans-serif") =>
  ctex("tx" + key, w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
    let fs = Math.round(h * 0.55); g.font = `900 ${fs}px ${font}`;
    while (g.measureText(text).width > w * 0.9 && fs > 12) { fs -= 2; g.font = `900 ${fs}px ${font}`; }
    g.fillText(text, w / 2, h * 0.54);
  });
