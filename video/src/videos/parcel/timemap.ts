// Story time <-> film time. The animation (story.ts / cast.ts / world.ts) is written in "story frames", timed to the
// first TTS read. The film now runs on the recorded voice: timemap.json (shorts/dpay/parcel/make_voice_el.py) pairs
// each line's start in story frames with its start in the recording, and everything between is stretched linearly.
import TM from "./timemap.json";
const A = (TM as unknown as { anchors: [number, number][] }).anchors;
export const FILM_END: number = TM.end;      // end card from here (film frames)
export const FILM_TOTAL: number = TM.total;
const lerp = (x: number, i: 0 | 1) => {
  const j = 1 - i;
  if (x <= A[0][i]) return A[0][j] + (x - A[0][i]);
  for (let k = 0; k + 1 < A.length; k++) {
    const [p, q] = [A[k], A[k + 1]];
    if (x <= q[i]) return q[i] === p[i] ? q[j] : p[j] + ((x - p[i]) * (q[j] - p[j])) / (q[i] - p[i]);
  }
  const L = A[A.length - 1]; return L[j] + (x - L[i]);
};
/** film frame -> story frame (fractional) */
export const toStory = (f: number) => lerp(f, 1);
/** story frame -> film frame (fractional) */
export const toFilm = (g: number) => lerp(g, 0);
