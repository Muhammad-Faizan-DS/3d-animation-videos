// ENGINE: the composition. One three.js world posed per frame from story.ts; post chain ink -> lens blur -> bloom +
// NEUTRAL tone map + grade, then a crisp 2D layer: look overlay (look.ts), stickers/on-screen text (story.ts STICKERS),
// phone inserts (story.ts PHONE), Roman Urdu subtitles with speaker tags (subs.json), the DPay end card (story.ts FILM)
// and the audio mix. new_video.sh renames VideoShort / VIDEO_FRAMES / "VIDEO_ID/" for each film.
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
import { FLASH_AT, END_AT, TOTAL, SHOTS, PHONE, STICKERS, FILM, Sticker, layersAt, dofAt } from "./story";
import { LOOKS } from "./look";
import { SPEAKERS } from "./speakers";
import SUBS from "./subs.json";
import { screen } from "./screens";

export const VIDEO_FRAMES = TOTAL;
const LOOK = LOOKS[FILM.look];
const FILM_END = END_AT;

type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; subs: boolean; audio: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, subs: true, audio: true, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: LOOK.bloom.intensity, luminanceThreshold: LOOK.bloom.threshold, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();
const KIT = {};

const Inner: React.FC<{ id: number }> = ({ id }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(KIT), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera, LOOK.ink),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.kitchen, GRADE_STRENGTH.kitchen),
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
  <AbsoluteFill style={{ opacity: alpha, filter: `saturate(${LOOK.sat}) contrast(${LOOK.contrast}) ${LOOK.extra ?? ""}` }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.1, far: 1500 }}>
      <Inner id={id} />
    </ThreeCanvas>
  </AbsoluteFill>
);

// ---------------- subtitles (Roman Urdu) with speaker tags ----------------
type Sub = { beat: string; ro: string; s: number; e: number; who?: string };
const subs = (SUBS as { subs: Sub[] }).subs;
const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const HL = new RegExp(`(${FILM.highlight.map(esc).join("|")})`, "g");
const Subtitle: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const cur = subs.find((s, i) => t >= s.s - 0.05 && t < Math.max(s.e + 0.25, Math.min(subs[i + 1]?.s ?? 99, s.e + 0.6)));
  if (!cur || f >= FILM_END) return null;
  const k = (t - cur.s + 0.05) * 30, pop = interpolate(k, [0, 3, 6], [0.86, 1.05, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const parts = FILM.highlight.length ? cur.ro.replace(/"/g, "").split(HL) : [cur.ro.replace(/"/g, "")];
  const sp = SPEAKERS[cur.who ?? "narrator"];
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 1290, display: "flex", flexDirection: "column", alignItems: "center" }}>
      {sp && sp.tag ? (
        <div style={{ transform: `scale(${pop})`, marginBottom: 10, padding: "6px 22px", borderRadius: 30, background: sp.color, color: "#fff", fontFamily: "Inter, Arial, sans-serif",
          fontWeight: 900, fontSize: 34, border: `5px solid ${LOOK.subStroke}` }}>{sp.tag}</div>
      ) : null}
      <div style={{ transform: `scale(${pop})`, textAlign: "center", fontFamily: "Inter, 'Arial Black', Arial, sans-serif", fontWeight: 900, fontSize: 64, lineHeight: 1.18,
        color: sp && sp.tag ? sp.text ?? "#ffffff" : "#ffffff", WebkitTextStroke: `11px ${LOOK.subStroke}`, paintOrder: "stroke fill", letterSpacing: 0.5, textShadow: "0 6px 0 rgba(27,20,32,.55)" }}>
        {parts.map((p, i) => (i % 2 ? <span key={i} style={{ color: "#ffa000" }}>{p}</span> : <span key={i}>{p}</span>))}
      </div>
    </div>
  );
};

// ---------------- stickers & on-screen text ----------------
const ink = "#1b1420";
const StickerView: React.FC<{ s: Sticker; f: number }> = ({ s, f }) => {
  const k = f - s.a, out = s.b - f;
  const enter = s.anim === "slam" ? interpolate(k, [0, 3, 6], [2.2, 0.92, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : s.anim === "slide" ? 1 : interpolate(k, [0, 3, 6], [0.3, 1.1, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const dx = s.anim === "slide" ? interpolate(k, [0, 7], [(s.dir ?? -1) * 1100, 0], { extrapolateRight: "clamp", easing: (x) => 1 - (1 - x) ** 3 }) : 0;
  const wig = s.anim === "wiggle" ? 4 * Math.sin(k * 0.6) : 0;
  const fade = Math.min(1, out / 4);
  const rot = (s.rot ?? 0) + wig, size = s.size ?? 1;
  const base: React.CSSProperties = { position: "absolute", left: s.x, top: s.y, transform: `translate(-50%,-50%) translateX(${dx}px) rotate(${rot}deg) scale(${enter * size})`,
    opacity: fade, fontFamily: "Inter, 'Arial Black', Arial, sans-serif", fontWeight: 900, whiteSpace: "nowrap" };
  if (s.kind === "word") return <div style={{ ...base, fontSize: 130, color: s.color ?? "#ffa000", WebkitTextStroke: `18px ${ink}`, paintOrder: "stroke fill", textShadow: "0 10px 0 rgba(27,20,32,.5)" }}>{s.text}</div>;
  if (s.kind === "tag") return <div style={{ ...base, fontSize: 48, color: ink, background: s.bg ?? "#ff5a00", padding: "14px 34px", borderRadius: 40, border: `7px solid ${ink}` }}>{s.text}</div>;
  if (s.kind === "stamp") return <div style={{ ...base, fontSize: 76, color: s.color ?? "#e0393e", border: `10px solid ${s.color ?? "#e0393e"}`, padding: "6px 30px", borderRadius: 18, background: "rgba(255,255,255,.85)", letterSpacing: 4 }}>{s.text}</div>;
  if (s.kind === "meme") return (
    <div style={{ ...base, left: 540, width: 1000, textAlign: "center", fontSize: 60, color: "#fff", background: ink, padding: "18px 20px", borderRadius: 26, whiteSpace: "normal" }}>{s.text}</div>
  );
  // arrow: a fat curved arrow with an optional label at its tail
  return (
    <div style={{ ...base }}>
      <svg width="260" height="160" viewBox="0 0 260 160" style={{ display: "block" }}>
        <path d="M20 130 Q 120 20 220 60" fill="none" stroke={ink} strokeWidth="34" strokeLinecap="round" />
        <path d="M20 130 Q 120 20 220 60" fill="none" stroke={s.color ?? "#ffa000"} strokeWidth="18" strokeLinecap="round" />
        <path d="M200 20 L 250 70 L 185 95 Z" fill={s.color ?? "#ffa000"} stroke={ink} strokeWidth="9" strokeLinejoin="round" />
      </svg>
      {s.text ? <div style={{ position: "absolute", left: -40, top: 140, fontSize: 46, color: "#fff", WebkitTextStroke: `10px ${ink}`, paintOrder: "stroke fill" }}>{s.text}</div> : null}
    </div>
  );
};
const Stickers: React.FC<{ f: number }> = ({ f }) => <>{STICKERS.filter((s) => f >= s.a && f < s.b).map((s, i) => <StickerView key={i} s={s} f={f} />)}</>;

// ---------------- look overlay (paper grain, halftone, scanlines, glow) ----------------
const LookOverlay: React.FC<{ f: number }> = ({ f }) => (
  <>
    {LOOK.tint && <AbsoluteFill style={{ background: LOOK.tint.color, mixBlendMode: LOOK.tint.blend, opacity: LOOK.tint.opacity }} />}
    <LookTexture f={f} />
    {LOOK.vignette ? <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(10,6,14,${LOOK.vignette}) 100%)` }} /> : null}
  </>
);
const LookTexture: React.FC<{ f: number }> = ({ f }) => {
  const o = LOOK.overlayOpacity;
  if (LOOK.overlay === "none" || !o) return null;
  if (LOOK.overlay === "paper") return (
    <AbsoluteFill style={{ mixBlendMode: "multiply", opacity: o, pointerEvents: "none" }}>
      <svg width="1080" height="1920"><filter id="pf"><feTurbulence type="fractalNoise" baseFrequency="0.9 0.6" numOctaves="3" seed={3} />
        <feColorMatrix values="0 0 0 0 0.93  0 0 0 0 0.88  0 0 0 0 0.8  0 0 0 -1.1 1.05" /></filter><rect width="1080" height="1920" filter="url(#pf)" /></svg>
    </AbsoluteFill>
  );
  if (LOOK.overlay === "halftone") return (
    <AbsoluteFill style={{ opacity: o, mixBlendMode: "multiply", backgroundImage: "radial-gradient(rgba(20,16,30,.9) 2.2px, transparent 2.6px)", backgroundSize: "12px 12px" }} />
  );
  if (LOOK.overlay === "scan") return (
    <AbsoluteFill style={{ opacity: o, backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,.4) 0 3px, transparent 3px 7px)", transform: `translateY(${(f * 2) % 7}px)` }} />
  );
  return <AbsoluteFill style={{ opacity: o, background: "radial-gradient(ellipse at 50% 45%, rgba(255,90,200,0) 45%, rgba(120,40,200,.55) 100%)", mixBlendMode: "screen" }} />;
};

// ---------------- phone inserts (crisp UI overlay; the world behind is defocused) ----------------
const phoneCache = new Map<string, string>();
const phoneUrl = (st: string) => {
  let u = phoneCache.get(st);
  if (!u) {
    const cv = document.createElement("canvas"); cv.width = 1280; cv.height = 2480;
    const g = cv.getContext("2d")!; g.scale(2, 2); screen(g, st);
    u = cv.toDataURL("image/png"); phoneCache.set(st, u);
  }
  return u;
};
const PhoneInsert: React.FC<{ f: number }> = ({ f }) => {
  const ph = PHONE.find((p) => f >= p.a && f < p.b);
  if (!ph) return null;
  const st = ph.state(f), k = f - ph.a, out = ph.b - f;
  const y = interpolate(k, [0, 7], [1300, 0], { extrapolateRight: "clamp", easing: (x) => 1 - (1 - x) ** 3 });
  const kind = (s: string) => s.replace(/\d+$/, ""), prev = ph.state(f - 1), bump = kind(prev) !== kind(st) || k < 1 ? 1.03 : 1;
  const dim = Math.min(1, k / 5, out / 3);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `rgba(20,16,28,${0.28 * dim})` }} />
      <div style={{ position: "absolute", left: (1080 - 720) / 2, top: 80, width: 720, height: 1396, transform: `translateY(${y}px) rotate(${-2 + 2 * Math.min(1, k / 8)}deg) scale(${bump})`,
        filter: "drop-shadow(0 30px 40px rgba(20,16,28,.45))" }}>
        <img src={phoneUrl(st)} style={{ width: "100%", height: "100%" }} />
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
    <AbsoluteFill style={{ background: `${FILM.cardBg}${Math.round(bg * 255).toString(16).padStart(2, "0")}`, alignItems: "center", justifyContent: "center", flexDirection: "column", fontFamily: "Inter, Arial, sans-serif" }}>
      <div style={{ position: "absolute", inset: 0, opacity: bg, background: "radial-gradient(circle at 50% 42%, rgba(255,160,0,.16), rgba(139,92,246,.08) 45%, rgba(139,92,246,0) 70%)" }} />
      <Img src={staticFile("VIDEO_ID/dpay-lockup-en.png")} style={{ width: 560, opacity: logo, transform: `scale(${sc})`, marginTop: -140 }} />
      <div style={{ marginTop: 50, fontSize: 66, fontWeight: 900, color: "#1b1420", opacity: tag, transform: `translateY(${(1 - tag) * 24}px)` }}>Direct pay. No delay.</div>
      {FILM.tagline && FILM.tagline !== "Direct pay. No delay." ? <div style={{ marginTop: 22, fontSize: 44, fontWeight: 800, color: "#ff5a00", opacity: tag }}>{FILM.tagline}</div> : null}
      {FILM.punch ? <div style={{ marginTop: 18, fontSize: 40, fontWeight: 700, color: "#56606a", opacity: tag }}>{FILM.punch}</div> : null}
      <div style={{ marginTop: 70, padding: "18px 44px", borderRadius: 60, background: "linear-gradient(90deg,#ffa000,#ff4d00)", color: "#1b1420", fontSize: 46, fontWeight: 900, opacity: url,
        transform: `translateY(${(1 - url) * 24}px)` }}>dpay.com.pk</div>
    </AbsoluteFill>
  );
};

export const VideoShort: React.FC = () => {
  const f = useCurrentFrame();
  const on = toggles();
  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
  return (
    <AbsoluteFill style={{ background: "#1d1440" }}>
      {f < FILM_END + 12 && layersAt(Math.min(f, END_AT - 1)).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      <LookOverlay f={f} />
      <PhoneInsert f={f} />
      {f < FILM_END && <Stickers f={f} />}
      {on.subs && <Subtitle f={f} />}
      <EndCard f={f} />
      {on.audio && <Audio src={staticFile("VIDEO_ID/audio.wav")} />}
    </AbsoluteFill>
  );
};
