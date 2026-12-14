/**
 * Clothes that say who someone is, for villagers who share a species with someone else.
 *
 * Two red squirrels (Bram and Gus) and two ravens (Margit and Corm) were the same figure in a shade of
 * a different coat, and the critic took one for the other (round 71). The scarf colour alone does not
 * carry at a distance or at dusk. One worn thing, tied to what the person does, does: the shopkeeper
 * in an apron with a bell, the valley's news-bringer in a flat cap.
 *
 * Listed per villager in data/npcs.ts (`wear`); a villager with none wears only the scarf.
 * Parts are placed in the same body units as npcSpecies.ts.
 */

import * as THREE from 'three';
import type { NpcWear } from '../../core/contracts';
import { HEAD_Y, type Kit } from './npcSpecies';

const cloth = (hex: string, selfLight = 0.2): THREE.MeshLambertMaterial => {
  const m = new THREE.MeshLambertMaterial({ color: new THREE.Color(hex), flatShading: true });
  m.emissive.copy(m.color).multiplyScalar(selfLight);
  return m;
};

/** A shop apron's deep green: the opposite of a red squirrel's coat, so it reads at any distance. */
const APRON = cloth('#3E6650');
/** Brass, a little self-lit so it catches the eye the way a bell does. */
const BRASS = cloth('#E0B04A', 0.35);
/** A warm brown tweed: a black raven's head needs a light shape on it to show at dusk. */
const TWEED = cloth('#9A7B55');
const TWEED_DARK = cloth('#6E573C');
/** A boat captain's navy, with a gold badge. */
const NAVY = cloth('#2E3F66', 0.15);
/** Knitwear bright enough to carry at dusk: a mustard hat, a cream bobble. */
const MUSTARD = cloth('#D9A441', 0.25);
const CREAM = cloth('#F2EADB', 0.25);
/** A post bag's red leather, a strap a shade darker. */
const POST_RED = cloth('#A8402E', 0.2);
/** Rope: Bram's good rope, coiled. */
const HEMP = cloth('#C9A56A', 0.2);
/** Earmuffs: a red the raven's black takes well, on a grey band. */
const MUFF = cloth('#C8504A', 0.25);

export const WEAR: Readonly<Record<NpcWear, (k: Kit) => void>> = {
  apron: (k) => {
    // A bib and a skirt over the pale belly, so the front reads green, not cream.
    k.part('sphere', APRON, [0, 0.46, 0.25], [0.33, 0.28, 0.12]);
    k.part('sphere', APRON, [0, 0.76, 0.28], [0.2, 0.14, 0.07]);
    // A pocket, a shade darker, so the panel reads as cloth rather than a second belly.
    k.part('sphere', TWEED_DARK, [0, 0.4, 0.36], [0.15, 0.06, 0.03]);
    // Tied at the back: a green band round the waist and a big bow at the hip, beside the tail. With the
    // apron all in front, Gus from behind was Bram again (critic round 72).
    k.part('cyl', APRON, [0, 0.5, 0], [0.44, 0.13, 0.42]);
    k.part('sphere', APRON, [0.32, 0.52, -0.28], [0.09, 0.09, 0.08]);
    for (const side of [-1, 1]) {
      k.part('sphere', APRON, [0.32 + side * 0.15, 0.6, -0.3], [0.17, 0.11, 0.07], 0, side * -0.5);
      k.part('cyl', APRON, [0.32 + side * 0.07, 0.33, -0.31], [0.04, 0.16, 0.03], 0, side * 0.25);
    }
  },
  'neck-bell': (k) => {
    // A shop bell on a cord, hung on the apron bib where it shows against the green.
    // Big for a bell: at 384x216 it has to be several pixels across to read as one.
    k.part('cyl', TWEED_DARK, [0, 0.86, 0.33], [0.015, 0.1, 0.015]);
    k.part('cone', BRASS, [0, 0.72, 0.37], [0.14, 0.17, 0.14]);
    k.part('sphere', BRASS, [0, 0.63, 0.37], [0.1, 0.04, 0.1]);
  },
  'flat-cap': (k) => {
    // A newsboy's flat cap: a wide, low crown set at an angle, with a short peak over the beak.
    k.part('cyl', TWEED, [0.02, HEAD_Y + 0.22, -0.02], [0.3, 0.1, 0.3], 0, -0.14);
    k.part('sphere', TWEED, [0.02, HEAD_Y + 0.27, -0.03], [0.29, 0.07, 0.29], 0, -0.14);
    k.part('sphere', TWEED_DARK, [0, HEAD_Y + 0.18, 0.24], [0.2, 0.035, 0.13], 0.12);
    k.part('sphere', TWEED_DARK, [0.03, HEAD_Y + 0.33, -0.02], [0.05, 0.03, 0.05]);
  },
  // Critics rounds 158 to 161 took Skiff, Margit, Tamsin and Tuck for the same small brown or grey shape.
  // One worn thing each, tied to what they do, and big enough to read as a silhouette at chase distance.
  'captain-cap': (k) => {
    // Skiff, a boat captain with no water: a navy peaked cap with a white top and a gold badge.
    k.part('cyl', NAVY, [0, HEAD_Y + 0.2, 0], [0.27, 0.12, 0.27]);
    k.part('cyl', CREAM, [0, HEAD_Y + 0.3, -0.01], [0.3, 0.06, 0.3]);
    k.part('sphere', NAVY, [0, HEAD_Y + 0.15, 0.24], [0.2, 0.03, 0.14], 0.15);
    k.part('sphere', BRASS, [0, HEAD_Y + 0.22, 0.27], [0.05, 0.04, 0.02]);
  },
  'bobble-hat': (k) => {
    // Tamsin knits: her own hat, tall, with a big cream bobble on top.
    k.part('cone', MUSTARD, [0, HEAD_Y + 0.3, -0.02], [0.27, 0.32, 0.27]);
    k.part('cyl', CREAM, [0, HEAD_Y + 0.16, -0.01], [0.28, 0.07, 0.28]);
    k.part('sphere', CREAM, [0, HEAD_Y + 0.5, -0.02], [0.1, 0.1, 0.1]);
  },
  'baker-hat': (k) => {
    // Orla bakes: a tall white baker's hat, puffed at the top.
    k.part('cyl', CREAM, [0, HEAD_Y + 0.27, -0.01], [0.21, 0.22, 0.21]);
    k.part('sphere', CREAM, [0, HEAD_Y + 0.42, -0.01], [0.27, 0.13, 0.27]);
  },
  'post-bag': (k) => {
    // Pell carries the post: a red bag at the hip on a strap across the chest.
    k.part('sphere', POST_RED, [0.34, 0.5, 0.06], [0.1, 0.17, 0.2]);
    k.part('cyl', TWEED_DARK, [0.05, 0.78, 0.2], [0.03, 0.55, 0.03], 0.15, 0.75);
  },
  'rope-coil': (k) => {
    // Tuck keeps the bridge: a coil of rope over one shoulder and across the chest.
    k.part('cyl', HEMP, [0.08, 0.72, 0.1], [0.34, 0.06, 0.34], 0.1, 0.8);
    k.part('cyl', HEMP, [0.1, 0.7, 0.12], [0.29, 0.06, 0.29], 0.1, 0.8);
  },
  earmuffs: (k) => {
    // Margit stands out on the ice all day: red earmuffs on a band over the head.
    for (const side of [-1, 1]) k.part('sphere', MUFF, [side * 0.27, HEAD_Y + 0.02, 0], [0.1, 0.13, 0.13]);
    k.part('cyl', TWEED_DARK, [0, HEAD_Y + 0.26, 0], [0.03, 0.06, 0.03]);
    k.part('sphere', TWEED_DARK, [0, HEAD_Y + 0.18, 0], [0.3, 0.12, 0.05]);
  },
};
