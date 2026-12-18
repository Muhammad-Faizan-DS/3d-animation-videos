// "DM for Price": where everything is (no imports, so set.ts, story.ts and cast.ts can all share it).
export type V3 = [number, number, number];

// ---- Mehak's kitchen (Islamabad, night). Open front toward -z (the camera side). ----
export const KX = 200;
export const KITCHEN = { x0: KX - 3.4, x1: KX + 3.4, z0: -6, z1: 2.4, h: 3.0 };
export const ISLAND = { x0: KX - 0.9, x1: KX + 1.5, z0: -0.55, z1: 0.35, y: 0.92 };
export const MEHAK_AT: V3 = [KX + 0.2, 0, 0.95];          // behind the island, facing the lens
export const CAKE_AT: V3 = [KX + 0.95, ISLAND.y, -0.12];  // the cake on its stand, on the island
export const BOXES_AT: V3 = [KX - 0.55, 0.9, 2.05];       // pink cake boxes on the back counter
export const CLOCK_AT: V3 = [KX + 1.1, 2.62, 2.37];

// ---- outside: Mehak's house on a quiet F-sector street, Margalla hills behind ----
export const HX = 400;
export const HOUSE = { x0: HX - 6, x1: HX + 6, z0: 8, z1: 18 };   // the house faces -z (the street at z ~ 0)
export const KWIN: V3 = [HX + 2.6, 1.8, 7.95];                     // the lit kitchen window

// ---- inside the inbox: an avenue of chat-bubble towers along +z ----
export const IX = -300;
export const TAG_AT: V3 = [IX, 7.5, 18];                           // the giant "DM for price" tag hangs here (pivot at top)
export const GATES_Z = [46, 60, 74, 88];                           // the four steps after "price?"
// the buyer walks TOWARD the lens (-z), so the first step is the farthest gate
export const GATE_TEXT = ["Screenshot", "Transfer", "Account number", "Reply ka intezaar"];
export const SEEN_AT: V3 = [IX + 7.5, 7.5, 30];
