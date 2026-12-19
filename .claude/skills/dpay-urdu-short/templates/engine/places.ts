// PER VIDEO: where everything is. No imports, so set.ts, story.ts and cast.ts can all share it.
// Give every set its own far-apart origin (e.g. x = 0, 300, -300) so sets never see each other.
export type V3 = [number, number, number];
export const SX = 0;                                  // the starter set's origin (replace)
export const HERO_AT: V3 = [SX - 0.6, 0, 0];
export const HAMZA_AT: V3 = [SX + 0.7, 0, 0.2];
