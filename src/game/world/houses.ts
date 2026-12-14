/**
 * The gable-roofed house every building in the valley is made from: walls, two roof planes and their
 * snow, gables, a door, lit windows.
 *
 * Split from landmarks.ts. Two things changed here, both from a critic's frames:
 *
 *  - A wall was one flat box of colour, and seen close (the cabin's side, beside the porch) it was a
 *    blank brown sheet. Walls are now boarded: a slightly darker strip proud of the wall every 0.42 u,
 *    trim boards on the corners, and on the bigger houses a lit window in each side wall.
 *  - Pell's letter is for "Nana, the blue house", and four doors in the valley were blue once. A house
 *    can now wear paint: the walls in one colour, the corners and window frames in another, and its
 *    own door colour (landmarks.ts says which house wears what).
 */

import * as THREE from 'three';
import type { PaletteKey } from '../../core/palette';
import { GEO, GeoBuilder, propMatrix } from './geoBuilder';

export interface HouseLook {
  /** Door colour. Bare timber unless painted. */
  door?: PaletteKey;
  /** Corner boards and window frames. A shade of the wall unless painted. */
  trim?: PaletteKey;
  /** A lit window in each side wall, for houses big enough to have rooms there. */
  sideWindows?: boolean;
  /** A doorstep, and what lies on it. */
  step?: PaletteKey;
  /** A stone chimney with smoke standing off it: a stove lit inside. */
  chimney?: boolean;
  /** What the house is, hung on a sign by the door: a loaf for the bakery, a letter for the post. */
  sign?: 'loaf' | 'letter' | 'bell';
  /** A striped awning over the front windows, for a shop. */
  awning?: boolean;
}

/** The board line a wall colour wears: a step darker in the same family. */
const BOARD: Partial<Record<PaletteKey, PaletteKey>> = {
  WOOD_LT: 'WOOD_MID', WOOD_MID: 'WOOD_DK', WOOD_DK: 'BARK', WATER_DEEP: 'WATER_DK', ICE_DEEP: 'WATER_DEEP',
};

/** Boards across one wall: `along` is the wall's run (x or z), `at` its face position on the other axis. */
function boards(b: GeoBuilder, run: number, face: number, alongX: boolean, h: number, wall: PaletteKey): void {
  const line = BOARD[wall] ?? 'ROCK_DK';
  for (let y = 0.42; y < h - 0.1; y += 0.42) {
    if (alongX) b.box(0, y, face, run, 0.06, 0.05, line);
    else b.box(face, y, 0, 0.05, 0.06, run, line);
  }
}

/** A lit window with a frame, on the wall whose outward normal is (nx, nz), centred at (cx, cz). */
function pane(b: GeoBuilder, cx: number, cz: number, nx: number, nz: number, frame: PaletteKey): void {
  const w = 0.84, y0 = 1.05, y1 = 1.95;
  // Frame: a slightly bigger board behind the glass.
  if (nz !== 0) b.box(cx, y0 - 0.1, cz + nz * 0.03, w + 0.24, y1 - y0 + 0.2, 0.06, frame);
  else b.box(cx + nx * 0.03, y0 - 0.1, cz, 0.06, y1 - y0 + 0.2, w + 0.24, frame);
  b.glow();
  const ox = nx * 0.07, oz = nz * 0.07;
  const sx = nz !== 0 ? w / 2 : 0, sz = nx !== 0 ? w / 2 : 0;
  b.quad(
    [cx - sx + ox, y0, cz - sz + oz], [cx + sx + ox, y0, cz + sz + oz],
    [cx + sx + ox, y1, cz + sz + oz], [cx - sx + ox, y1, cz - sz + oz],
    'LANTERN', [cx + nx * 2, 1.5, cz + nz * 2],
  );
  b.glow(false);
}

/** Gable-roofed box: walls, two roof planes, two snow slabs, two gables, door, lit windows. */
export function house(b: GeoBuilder, w: number, d: number, h: number, wall: PaletteKey, windows: number, look: HouseLook = {}): void {
  b.box(0, -0.8, 0, w, h + 0.8, d, wall);
  const x0 = -w / 2 - 0.32;
  const x1 = w / 2 + 0.32;
  const z0 = -d / 2 - 0.32;
  const z1 = d / 2 + 0.32;
  const yr = h + Math.min(w * 0.42, 2.6);
  b.quad([x0, h, z1], [x0, h, z0], [0, yr, z0], [0, yr, z1], 'WOOD_DK', [x0 - 1, h + 0.5, 0]);
  b.quad([x1, h, z0], [x1, h, z1], [0, yr, z1], [0, yr, z0], 'WOOD_DK', [x1 + 1, h + 0.5, 0]);
  b.quad([x0, h + 0.15, z1], [x0, h + 0.15, z0], [0, yr + 0.15, z0], [0, yr + 0.15, z1], 'SNOW_LT', [x0 - 1, h + 0.8, 0]);
  b.quad([x1, h + 0.15, z0], [x1, h + 0.15, z1], [0, yr + 0.15, z1], [0, yr + 0.15, z0], 'SNOW_LT', [x1 + 1, h + 0.8, 0]);
  b.tri([x0, h, z1], [x1, h, z1], [0, yr, z1], wall, [0, h + 0.4, z1 + 1]);
  b.tri([x1, h, z0], [x0, h, z0], [0, yr, z0], wall, [0, h + 0.4, z0 - 1]);

  boards(b, w, d / 2 + 0.02, true, h, wall);
  boards(b, w, -d / 2 - 0.02, true, h, wall);
  boards(b, d, w / 2 + 0.02, false, h, wall);
  boards(b, d, -w / 2 - 0.02, false, h, wall);
  const trim = look.trim ?? BOARD[wall] ?? 'WOOD_DK';
  for (const [cx, cz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) {
    b.box(cx * (w / 2 + 0.02), -0.2, cz * (d / 2 + 0.02), 0.2, h + 0.2, 0.2, trim);
  }

  b.box(w * 0.16, 0, d / 2, 0.9, 1.9, 0.1, look.door ?? 'WOOD_DK');
  if (look.step) {
    b.box(w * 0.16, -0.1, d / 2 + 0.4, 1.2, 0.2, 0.6, 'WOOD_LT');
    b.box(w * 0.16 + 0.1, 0.1, d / 2 + 0.45, 0.7, 0.02, 0.4, look.step);
  }
  for (let i = 0; i < windows; i++) {
    const wx = windows === 1 ? w * 0.28 : -w * 0.28 + (w * 0.56 * i) / (windows - 1);
    pane(b, wx, d / 2 + 0.02, 0, 1, trim);
  }
  if (look.sideWindows) for (const sx of [-1, 1]) pane(b, sx * (w / 2 + 0.02), -d * 0.12, sx, 0, trim);
  b.add(GEO.box, propMatrix(0, yr + 0.2, 0, 0.24, 0.16, d + 0.7), 'WOOD_DK', 'SNOW_HI', 0.5);
  trade(b, w, d, h, yr, look);
}

/**
 * What a house is for, said in things on it rather than words: critics rounds 156 to 161 saw the hamlet
 * as "a few orange sheds", the bakery and the post office no different from a shed.
 */
function trade(b: GeoBuilder, w: number, d: number, h: number, yr: number, look: HouseLook): void {
  if (look.chimney) {
    // On the back slope, dark brick, capped with snow, standing a little clear of the ridge; smoke in
    // three soft grey puffs, growing and drifting off downwind.
    const cx = -w * 0.22, cz = -d * 0.18;
    const base = h + (yr - h) * (1 - Math.abs(cx) / (w / 2 + 0.32)) - 0.3;
    b.box(cx, base, cz, 0.5, yr - base + 0.35, 0.5, 'BARK', 'SNOW_LT');
    const top = yr + 0.35;
    for (let i = 0; i < 3; i++) {
      const s = 0.28 + i * 0.14;
      b.add(GEO.octa, propMatrix(cx + 0.35 + i * 0.55, top + 0.45 + i * 0.5, cz - 0.15 * i, s, s * 0.7, s), 'ROCK_LT');
    }
  }
  if (look.awning) {
    // Red and cream stripes, sloping out over the windows.
    const n = 7, run = w * 0.9;
    for (let i = 0; i < n; i++) {
      const x = -run / 2 + (run * (i + 0.5)) / n;
      b.add(GEO.box, new THREE.Matrix4().compose(new THREE.Vector3(x, h - 0.35, d / 2 + 0.45), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0, 0)), new THREE.Vector3(run / n + 0.01, 0.06, 1)), i % 2 ? 'SNOW_HI' : 'PIP_SCARF');
    }
  }
  if (look.sign) {
    // A board hung off a bracket beside the door, its picture lit so it reads at dusk.
    // Big enough to read from the square: critic round 159 could not tell the bakery from a house.
    const sx = w * 0.16 - 1.15, sy = 1.9, sz = d / 2 + 0.6;
    b.box(sx + 0.4, sy + 0.95, sz - 0.3, 0.1, 0.1, 0.7, 'WOOD_DK');
    b.box(sx, sy - 0.05, sz, 1.2, 0.9, 0.1, 'WOOD_LT');
    b.glow();
    if (look.sign === 'loaf') {
      b.add(GEO.octa, propMatrix(sx, sy + 0.4, sz + 0.08, 0.48, 0.26, 0.08), 'AMBER');
    } else if (look.sign === 'letter') {
      b.box(sx, sy + 0.12, sz + 0.06, 0.8, 0.52, 0.02, 'SNOW_HI');
      b.add(GEO.octa, propMatrix(sx, sy + 0.46, sz + 0.08, 0.4, 0.17, 0.02), 'PIP_SCARF');
    } else {
      b.add(BELL_ICON, propMatrix(sx, sy + 0.08, sz + 0.08, 0.55, 0.55, 0.25), 'AMBER');
    }
    b.glow(false);
  }
}

const BELL_ICON = new THREE.ConeGeometry(0.5, 0.9, 6).translate(0, 0.45, 0);
