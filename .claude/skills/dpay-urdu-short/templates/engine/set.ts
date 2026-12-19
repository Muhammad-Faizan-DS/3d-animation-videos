// PER VIDEO: the world of THIS film, built from scratch with kit.ts (VARIETY.md: never import or copy another video's
// set). This starter is a deliberately bare placeholder stage (floor, back wall, one sign) so the engine renders;
// delete it and build the real places of your story.
import * as THREE from "three";
import { Batch, col, glow, box, signPanel, quad, V, tex } from "./kit";
import { checkerTex, plasterTex } from "./paint";
import { SX } from "./places";

/** handles the per-frame update can move (swinging signs, doors, spinning fans...) */
export type SetHandles = { update?: (f: number) => void };

export const buildSets = (root: THREE.Object3D): SetHandles => {
  const b = new Batch();
  b.add(quad(V(SX - 6, 0, 4), V(SX + 6, 0, 4), V(SX + 6, 0, -8), V(SX - 6, 0, -8), 12, 12), tex("starterFloor", checkerTex("starter", "#f1e4cf", "#7fb8a8", 4)));
  b.add(box(SX - 6, 0, 2, SX + 6, 3.2, 2.2), tex("starterWall", plasterTex("starter", "#f3dfc4")));
  b.add(box(SX - 1.2, 2.3, 1.95, SX + 1.2, 2.9, 2.0), col("#2b2b36"));
  signPanel(b, "starter", "REPLACE THIS SET", "#2b2b36", "#ffd36b", SX, 2.6, 1.94, 2.3, 0.5);
  b.add(new THREE.SphereGeometry(0.08, 12, 8), glow("starterLamp", "#fff0c8", 2), new THREE.Matrix4().makeTranslation(SX, 2.95, 0.5));
  b.build(root);
  return {};
};
