// The whole film as one three.js scene: sky + sun rig (camera-relative, frozen per shot), Karachi street and Bilal's
// room (city.ts), 3D parcels (shelf stock, return piles, five doorsteps), and the cast cards (cast.ts).
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { V, Ray, setSight, Kit } from "./build";
import { ctex, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, BIKE } from "./cast";
import { buildCity, SHELF_SLOTS } from "./city";
import { FPS, SHOTS, ShotDef, camAt, keyAt, RX, FIVE_Z, smooth } from "./story";

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const boxTex = () => ctex("parcelBox", 256, 256, (g, r) => {
  g.fillStyle = "#c9915a"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,240,210" : "90,60,30"},.07)`; g.fillRect(r() * 256, r() * 256, 40 + r() * 60, 6); }
  g.fillStyle = "#e6d3a2"; g.fillRect(110, 0, 36, 256);
  g.fillStyle = "#f7f4ec"; g.fillRect(30, 150, 66, 52);
  g.fillStyle = "#6a6a6a"; for (let i = 0; i < 4; i++) g.fillRect(38, 160 + i * 10, 50 - i * 8, 4);
  g.strokeStyle = "rgba(60,40,30,.8)"; g.lineWidth = 6; g.strokeRect(0, 0, 256, 256);
});

/** every street lens position of the film (trees and poles in the way are left out) */
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 8; f < s.b + 8; f += 2) {
    const c = camAt(s.id, Math.max(0, f));
    if (c.pos[0] > 50) continue;
    const o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = fw.length();
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};

type Box = { x: number; y: number; z: number; s: number; ry: number; rz?: number };
/** where every 3D parcel is at frame f */
const parcelsAt = (f: number): Box[] => {
  const out: Box[] = [];
  const shelfN = f < 720 ? 6 : f < 939 ? 9 : 20;
  SHELF_SLOTS.slice(0, shelfN).forEach(([x, y, z, s], i) => out.push({ x, y, z, s, ry: (i % 3 - 1) * 0.08 }));
  if (f >= 939 && f < 1855) {
    // return piles: right corner and in front-left of Bilal (grows a little through shots 7-8)
    const pile = (x0: number, z0: number, n: number, seed: number) => {
      for (let i = 0; i < n; i++) {
        const layer = Math.floor(i / 4), k = i % 4, s = 0.38 + 0.06 * ((i * 7 + seed) % 3);
        out.push({ x: x0 + (k % 2) * 0.46 + layer * 0.08, y: layer * 0.33, z: z0 + Math.floor(k / 2) * 0.44 - layer * 0.05, s, ry: ((i * 13 + seed) % 5 - 2) * 0.09 });
      }
    };
    pile(RX + 1.45, 0.2, f < 1087 ? 8 : 11, 1);
    pile(RX - 1.75, -0.7, f < 1087 ? 5 : 9, 4);
    // "bad news": a returned box drops out of frame-top onto Bilal's head (f 1182), then tumbles off to the floor
    if (f >= 1174) {
      const HEAD = 1.86;
      if (f < 1182) { const u = (f - 1174) / 8; out.push({ x: RX + 0.02, y: 3.4 - (3.4 - HEAD) * u * u, z: 0.12, s: 0.42, ry: 0.3, rz: 0.05 }); }
      else {
        const t = Math.min(1, (f - 1182) / 13), y = Math.max(0, HEAD + 1.2 * t - (HEAD + 1.2) * t * t);
        out.push({ x: RX - 0.15 - 0.75 * t, y: f - 1182 > 13 ? 0 : y, z: 0.12 - 0.2 * t, s: 0.42, ry: 0.3 + 2 * t, rz: f - 1182 > 13 ? 0 : 3.6 * t });
      }
    }
  }
  if (f >= 1394 && f < 1478) {
    FIVE_Z.forEach((z, i) => {
      if (i < 4 || f < 1425) { out.push({ x: 6.0, y: 0.14, z, s: 0.6, ry: i * 0.3 }); return; }
      // the fifth one hops back down the sidewalk toward the lens: 4 hops of 11 frames
      const t = Math.min(4, (f - 1425) / 11), n = Math.floor(t), u = t - n, hop = n < 4 ? 4 * u * (1 - u) : 0;
      const zz = z - 1.9 * Math.min(4, t), xx = 6.05 - 0.35 * Math.min(4, t);
      out.push({ x: xx, y: (t < 0.1 ? 0.14 : 0) + 0.55 * hop, z: zz, s: 0.6, ry: 1.2 + 0.4 * t, rz: n < 4 ? 0.25 * Math.sin(u * Math.PI) : 0 });
    });
  }
  return out;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private bikes: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private rrCache = new Map<string, number>();
  /** shadow frustum half-size, constant for a whole camera key: a size that changes every frame makes the shadow
   *  texels resize and shimmer on static walls (the door flicker) */
  private shadowR(id: number, s: ShotDef, f: number) {
    const k = keyAt(id, f), tag = `${id}:${k}`;
    let r = this.rrCache.get(tag);
    if (r !== undefined) return r;
    r = 12;
    for (let g = s.a; g < s.b; g += 2) {
      if (keyAt(id, g) !== k) continue;
      const c = camAt(id, g), d = Math.hypot(c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]);
      r = Math.max(r, THREE.MathUtils.clamp(d * 1.15 + 7, 12, 60));
    }
    r = Math.ceil(r / 2) * 2;
    this.rrCache.set(tag, r);
    return r;
  }
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private boxes: THREE.InstancedMesh;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }
    setSight(sightLines());
    buildCity(R, kit);
    setSight([]);
    const bm = new THREE.MeshLambertMaterial({ map: boxTex() });
    this.boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.78, 0.82).translate(0, 0.39, 0), lamTwo(bm), 64);
    this.boxes.castShadow = true; this.boxes.receiveShadow = true; this.boxes.frustumCulled = false;
    R.add(this.boxes);
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private bike(i: number) { while (this.bikes.length <= i) this.bikes.push(new Actor(this.root, BIKE)); return this.bikes[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.1; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = this.shadowR(id, s, f);
    if (s.light === "golden") Rr = Math.max(Rr, 24);
    // snap the shadow centre to the shadow-map texel grid (in light space) so texels never slide across surfaces
    {
      const lr = V(0, 1, 0).cross(sunDir).normalize(), lu = V(0, 0, 0).crossVectors(sunDir, lr), tx = (2 * Rr) / 4096;
      const a = focus.dot(lr), b = focus.dot(lu);
      focus.addScaledVector(lr, Math.round(a / tx) * tx - a).addScaledVector(lu, Math.round(b / tx) * tx - b);
    }
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, sun disc, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
      m.position.x += 0; // static sky
    }
    // ---- parcels ----
    const bx = parcelsAt(f), q = new THREE.Quaternion(), eu = new THREE.Euler();
    bx.forEach((p, i) => {
      q.setFromEuler(eu.set(0, p.ry, p.rz ?? 0));
      this.boxes.setMatrixAt(i, this.m4.compose(this.v.set(p.x, p.y, p.z), q, new THREE.Vector3(p.s, p.s, p.s)));
    });
    this.boxes.count = bx.length; this.boxes.instanceMatrix.needsUpdate = true;
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0), upv = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 1);
    const fwd = V(0, 0, 0); cam.getWorldDirection(fwd);
    const st = stage(id, f, { pos: cam.position.clone(), right, fwd, up: upv, fov: cam.fov, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0, bi = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = p.geo === "bike" ? this.bike(bi++) : this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    for (let i = bi; i < this.bikes.length; i++) this.bikes[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!p.noDepth && !this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mat.depthTest = !p.noDepth;
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    void t; void smooth;
    return focus;
  }
}
import { twoTone } from "./shade";
const lamTwo = (m: THREE.MeshLambertMaterial) => twoTone(m);
