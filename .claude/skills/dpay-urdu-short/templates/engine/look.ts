// ENGINE: art-direction looks. Every video uses the same character family (bean heads, plum ink) but may wear a
// different "look" (VARIETY.md: never the same look two videos in a row). A look sets the world ink, bloom, a grade
// nudge and a crisp 2D overlay drawn over the 3D frame in Short.tsx.
export type LookName = "ink" | "paper" | "halftone" | "neon" | "pastel" | "vhs";
export type Look = {
  ink: { color: string; widthNear: number; widthFar: number; strength: number };
  bloom: { intensity: number; threshold: number };
  sat: number;                 // CSS saturate() on the 3D layer
  contrast: number;            // CSS contrast() on the 3D layer
  extra?: string;              // more CSS filter on the 3D layer, e.g. "sepia(.25) brightness(1.05)"
  tint?: { color: string; blend: "multiply" | "screen" | "soft-light" | "overlay" | "color"; opacity: number };  // a colour wash over the world
  vignette?: number;           // 0..1 dark edges
  overlay: "none" | "paper" | "halftone" | "scan" | "glow";
  overlayOpacity: number;
  subStroke: string;           // subtitle outline colour
};
export const LOOKS: Record<LookName, Look> = {
  // the classic: near-black world ink, clean
  ink: { ink: { color: "#030303", widthNear: 5.1, widthFar: 3.3, strength: 1 }, bloom: { intensity: 0.5, threshold: 1.0 }, sat: 1, contrast: 1,
    overlay: "none", overlayOpacity: 0, subStroke: "#1b1420" },
  // storybook paper: brown ink, a fibre-paper grain multiplied over everything, a touch softer colour
  paper: { ink: { color: "#3a2618", widthNear: 6.0, widthFar: 3.8, strength: 0.95 }, bloom: { intensity: 0.35, threshold: 1.1 }, sat: 0.92, contrast: 1.02,
    overlay: "paper", overlayOpacity: 0.95, subStroke: "#3a2618",
    extra: "sepia(.28) brightness(1.04)", tint: { color: "#f3d9a8", blend: "multiply", opacity: 0.35 }, vignette: 0.45 },
  // comic print: thick ink, punchy colour, a fine dot screen
  halftone: { ink: { color: "#101018", widthNear: 7.0, widthFar: 4.4, strength: 1 }, bloom: { intensity: 0.3, threshold: 1.1 }, sat: 1.18, contrast: 1.08,
    overlay: "halftone", overlayOpacity: 0.42, subStroke: "#101018",
    extra: "saturate(1.15)", vignette: 0.2 },
  // night / club / inside-the-phone: violet ink, strong bloom on emissives, glow vignette
  neon: { ink: { color: "#1a0f3a", widthNear: 4.4, widthFar: 2.8, strength: 1 }, bloom: { intensity: 1.1, threshold: 0.85 }, sat: 1.15, contrast: 1.05,
    overlay: "glow", overlayOpacity: 0.75, subStroke: "#1a0f3a",
    tint: { color: "#5a2bd6", blend: "soft-light", opacity: 0.45 }, vignette: 0.5 },
  // soft pastel: thin warm-grey ink, lifted, low contrast
  pastel: { ink: { color: "#5a4a5a", widthNear: 3.8, widthFar: 2.6, strength: 0.85 }, bloom: { intensity: 0.45, threshold: 1.0 }, sat: 0.85, contrast: 0.94,
    overlay: "none", overlayOpacity: 0, subStroke: "#4a3a4a",
    extra: "brightness(1.08)", tint: { color: "#ffe6f2", blend: "screen", opacity: 0.22 } },
  // retro TV / nostalgia beats: scanlines + slight colour bleed
  vhs: { ink: { color: "#120c10", widthNear: 5.1, widthFar: 3.3, strength: 1 }, bloom: { intensity: 0.7, threshold: 0.95 }, sat: 1.1, contrast: 1.06,
    overlay: "scan", overlayOpacity: 0.7, subStroke: "#120c10",
    extra: "blur(.6px) sepia(.18)", tint: { color: "#2ad1c9", blend: "soft-light", opacity: 0.25 }, vignette: 0.6 },
};
