// "The Parcel That Came Home" (DPay): Karachi COD-returns short, 2D cards in a 3D toon world (cartoon-3d-short
// pipeline). One three.js world posed per frame from story.ts; post chain ink -> lens blur -> bloom + NEUTRAL tone map
// + grade. On top: Roman Urdu subtitles timed to the voice, the DPay end card, and the audio mix.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Img, getInputProps, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { FLASH_AT, END_AT, SHOTS, PHONE, layersAt, dofAt } from "./story";
import SUBS from "./subs.json";
import { toStory, toFilm, FILM_END, FILM_TOTAL } from "./timemap";
import { Pen, phoneScreen } from "./toon";

export const PARCEL_FRAMES = FILM_TOTAL;

type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; subs: boolean; audio: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, subs: true, audio: true, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();
const KIT = {};

const Inner: React.FC<{ id: number }> = ({ id }) => {
  const f = toStory(useCurrentFrame());
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(KIT), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
  }), [camera, scene]);
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : <></>}
      {on.lens && on.pre ? <primitive object={fx.lens.pre} dispose={null} /> : <></>}
      {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : <></>}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : <></>}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : <></>}
    </EffectComposer>
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene));
  noInkFallback(world.root);
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  const phone = PHONE.some((p) => f >= p.a && f < p.b);
  if (phone) fx.lens.focus = 0.6;
  else {
    if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
    fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  }
  fx.lens.cInf = phone ? 14 : d.cInf;
  gradeFor(fx.grade, SHOTS[id - 1].light);
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; alpha: number }> = ({ id, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.1, far: 1500 }}>
      <Inner id={id} />
    </ThreeCanvas>
  </AbsoluteFill>
);

// ---------------- subtitles (Roman Urdu) ----------------
type Sub = { beat: string; ro: string; ur: string; s: number; e: number };
const subs = (SUBS as { subs: Sub[] }).subs;
const HL = /(DPay|advance|do sau rupay|do baar|muft|wapas)/gi;
const Subtitle: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const cur = subs.find((s, i) => t >= s.s - 0.05 && t < Math.max(s.e + 0.25, Math.min(subs[i + 1]?.s ?? 99, s.e + 0.6)));
  if (!cur || f >= FILM_END) return null;
  const k = (t - cur.s + 0.05) * 30, pop = interpolate(k, [0, 3, 6], [0.86, 1.05, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const parts = cur.ro.replace(/"/g, "").split(HL);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 1290, display: "flex", justifyContent: "center" }}>
      <div style={{ transform: `scale(${pop})`, textAlign: "center", fontFamily: "Inter, 'Arial Black', Arial, sans-serif", fontWeight: 900, fontSize: 64, lineHeight: 1.18,
        color: "#ffffff", WebkitTextStroke: "11px #1b1420", paintOrder: "stroke fill", letterSpacing: 0.5, textShadow: "0 6px 0 rgba(27,20,32,.55)" }}>
        {parts.map((p, i) => (i % 2 ? <span key={i} style={{ color: "#ffb21e" }}>{p}</span> : <span key={i}>{p}</span>))}
      </div>
    </div>
  );
};

// ---------------- phone inserts (crisp UI overlay; the world behind is defocused) ----------------
const phoneCache = new Map<string, string>();
const phoneUrl = (st: number, kind: "seller" | "buyer") => {
  const key = `${st}${kind}`;
  let u = phoneCache.get(key);
  if (!u) {
    const cv = document.createElement("canvas"); cv.width = 1280; cv.height = 2480;
    const g = cv.getContext("2d")!; g.scale(2, 2); phoneScreen(new Pen(g), st, kind);
    u = cv.toDataURL("image/png"); phoneCache.set(key, u);
  }
  return u;
};
const PhoneInsert: React.FC<{ f: number }> = ({ f }) => {
  const ph = PHONE.find((p) => f >= p.a && f < p.b);
  if (!ph) return null;
  const st = ph.state(f), k = f - ph.a, out = ph.b - f;
  const y = interpolate(k, [0, 7], [1300, 0], { extrapolateRight: "clamp", easing: (x) => 1 - (1 - x) ** 3 });
  const prev = ph.state(f - 1), bump = prev !== st || k < 1 ? 1.03 : 1;
  const dim = Math.min(1, k / 5, out / 3);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `rgba(20,16,28,${0.28 * dim})` }} />
      <div style={{ position: "absolute", left: (1080 - 720) / 2, top: 80, width: 720, height: 1396, transform: `translateY(${y}px) rotate(${-2 + 2 * Math.min(1, k / 8)}deg) scale(${bump})`,
        filter: "drop-shadow(0 30px 40px rgba(20,16,28,.45))" }}>
        <img src={phoneUrl(st, ph.kind)} style={{ width: "100%", height: "100%" }} />
      </div>
    </AbsoluteFill>
  );
};

// ---------------- end card ----------------
const EndCard: React.FC<{ f: number }> = ({ f }) => {
  if (f < FILM_END - 2) return null;
  const k = f - FILM_END;
  const bg = interpolate(k, [-2, 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const logo = interpolate(k, [4, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const sc = interpolate(k, [4, 12, 18], [0.7, 1.06, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const tag = interpolate(k, [16, 26], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const url = interpolate(k, [26, 36], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: `rgba(255,250,243,${bg})`, alignItems: "center", justifyContent: "center", flexDirection: "column", fontFamily: "Inter, Arial, sans-serif" }}>
      <div style={{ position: "absolute", inset: 0, opacity: bg, background: "radial-gradient(circle at 50% 42%, rgba(255,160,0,.18), rgba(255,77,0,0) 60%)" }} />
      <Img src={staticFile("parcel/dpay-lockup-en.png")} style={{ width: 560, opacity: logo, transform: `scale(${sc})`, marginTop: -140 }} />
      <div style={{ marginTop: 50, fontSize: 66, fontWeight: 900, color: "#1b1420", opacity: tag, transform: `translateY(${(1 - tag) * 24}px)` }}>Direct pay. No delay.</div>
      <div style={{ marginTop: 26, fontSize: 40, fontWeight: 700, color: "#56606a", opacity: tag }}>Pehle advance. Phir parcel.</div>
      <div style={{ marginTop: 70, padding: "18px 44px", borderRadius: 60, background: "linear-gradient(90deg,#ffa000,#ff4d00)", color: "#fff", fontSize: 46, fontWeight: 900, opacity: url,
        transform: `translateY(${(1 - url) * 24}px)` }}>dpay.com.pk</div>
    </AbsoluteFill>
  );
};

export const ParcelShort: React.FC = () => {
  const f = useCurrentFrame();
  const on = toggles();
  const g = toStory(f), fl = Math.round(toFilm(FLASH_AT));
  const flash = f >= fl && f < fl + 4 ? [1, 0.75, 0.45, 0.2][f - fl] : 0;
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      {f < FILM_END + 12 && layersAt(Math.min(g, END_AT - 1)).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      <PhoneInsert f={g} />
      {on.subs && <Subtitle f={f} />}
      <EndCard f={f} />
      {on.audio && <Audio src={staticFile("parcel/audio.wav")} />}
    </AbsoluteFill>
  );
};
