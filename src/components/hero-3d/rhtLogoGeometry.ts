/**
 * Pure mathematical geometry, double-sided faceted topology, and 360-degree
 * interactive drag/inertia kinematics for the 3D RHT Ventures shield emblem
 * (emblem ONLY — strictly excludes the "VENTURES" bottom wordmark).
 *
 * Zero DOM/WebGL side effects so every contour, facet normal, clearance,
 * and 360° orbital drag curve can be unit-tested deterministically under node:test.
 */

export type Vec2 = readonly [number, number];
export type Vec3 = readonly [number, number, number];
export type RgbTuple = readonly [number, number, number];

export interface Box3Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface FacetedMeshData {
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  triangleCount: number;
  bounds: Box3Bounds;
}

export interface ShieldStation {
  id: string;
  outer: Vec2;
  crest: Vec2;
  inner: Vec2;
  /** True for the tapered bottom-left / bottom-right sharp tips */
  collapsed?: boolean;
  /** Colors applied to the segment BETWEEN this station and the next station */
  outerFrontColor?: string;
  innerFrontColor?: string;
  outerRimColor?: string;
  innerWallColor?: string;
}

export interface OrbitDragState {
  isDragging: boolean;
  /** Accumulated user-controlled target yaw (radians, unbounded for full 360°+ spin) */
  targetSpinYaw: number;
  /** Accumulated user-controlled target pitch (radians, clamped cleanly) */
  targetSpinPitch: number;
  /** Smoothly damped current yaw offset */
  spinYaw: number;
  /** Smoothly damped current pitch offset */
  spinPitch: number;
  /** Angular momentum velocities (rad/s) applied after pointer release */
  velYaw: number;
  velPitch: number;
}

export interface LogoRigInput {
  elapsedSec: number;
  dtSec: number;
  pointerX: number;
  pointerY: number;
  viewportWidth: number;
  viewportHeight: number;
  centerOffsetX: number;
  prefersReducedMotion: boolean;
  currentYaw: number;
  currentPitch: number;
  currentRoll: number;
  currentFloatY: number;
  orbit: OrbitDragState;
  /** Seconds elapsed since the user last moved, dragged, or scrolled (0 when active) */
  idleSec?: number;
}

export interface LogoRigPose {
  yaw: number;
  pitch: number;
  roll: number;
  floatY: number;
  anchorX: number;
  anchorY: number;
  scale: number;
  nextOrbit: OrbitDragState;
}

export function createInitialOrbitDragState(): OrbitDragState {
  return {
    isDragging: false,
    targetSpinYaw: 0,
    targetSpinPitch: 0,
    spinYaw: 0,
    spinPitch: 0,
    velYaw: 0,
    velPitch: 0,
  };
}

/**
 * Pure pointer-drag delta integrator for buttery 360° cursor-hold rotation.
 * Horizontal drag spins yaw freely across unlimited 360° turns; vertical drag
 * tilts pitch smoothly within [-1.18, +1.18] rad (~±68°).
 */
export function applyOrbitDragDelta(
  orbit: OrbitDragState,
  deltaPxX: number,
  deltaPxY: number,
  dtSec: number
): OrbitDragState {
  const yawSensitivity = 0.0108;
  const pitchSensitivity = 0.0086;
  const dYaw = deltaPxX * yawSensitivity;
  const dPitch = deltaPxY * pitchSensitivity;
  const safeDt = Math.max(0.008, Math.min(0.05, dtSec));

  const instVelYaw = clamp(dYaw / safeDt, -11, 11);
  const instVelPitch = clamp(dPitch / safeDt, -7, 7);

  return {
    ...orbit,
    isDragging: true,
    targetSpinYaw: orbit.targetSpinYaw + dYaw,
    targetSpinPitch: clamp(orbit.targetSpinPitch + dPitch, -1.18, 1.18),
    velYaw: orbit.velYaw * 0.45 + instVelYaw * 0.55,
    velPitch: orbit.velPitch * 0.45 + instVelPitch * 0.55,
  };
}

/** Convert sRGB hex color (#rrggbb) into linear RGB tuple for Three.js vertex colors. */
export function hexToLinearRgb(hex: string): RgbTuple {
  const clean = hex.replace('#', '').trim();
  const num = parseInt(clean, 16);
  const sr = ((num >> 16) & 255) / 255;
  const sg = ((num >> 8) & 255) / 255;
  const sb = (num & 255) / 255;
  const toLinear = (c: number) =>
    c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return [toLinear(sr), toLinear(sg), toLinear(sb)];
}

/** Signed shoelace area of a 2D polygon (>0 = CCW, <0 = CW). */
export function signedPolygonArea(points: readonly Vec2[]): number {
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    area += x1 * y2 - x2 * y1;
  }
  return area * 0.5;
}

export function computeContourBounds(points: readonly Vec2[]): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of points) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { minX, maxX, minY, maxY };
}

/**
 * 15-station cross-section topology of the open-bottom faceted hexagonal shield.
 * Symmetric double-sided jewel bevels make the emblem equally striking across
 * full 360° rotation!
 */
export const HEX_SHIELD_STATIONS: readonly ShieldStation[] = [
  {
    id: 'bl_tip',
    outer: [-0.22, -1.00],
    crest: [-0.22, -1.00],
    inner: [-0.22, -1.00],
    collapsed: true,
    outerFrontColor: '#d45210',
    innerFrontColor: '#8d2b06',
    outerRimColor: '#5c1f06',
    innerWallColor: '#3f1505',
  },
  {
    id: 'bl_mid',
    outer: [-0.66, -0.74],
    crest: [-0.62, -0.64],
    inner: [-0.59, -0.51],
    outerFrontColor: '#ef6a18',
    innerFrontColor: '#b53e0a',
    outerRimColor: '#752908',
    innerWallColor: '#4c1a06',
  },
  {
    id: 'll_corner',
    outer: [-1.11, -0.46],
    crest: [-1.00, -0.39],
    inner: [-0.89, -0.33],
    outerFrontColor: '#f5761e',
    innerFrontColor: '#c64c0e',
    outerRimColor: '#7d2d0a',
    innerWallColor: '#501d07',
  },
  {
    id: 'ml_split',
    outer: [-1.09, -0.07],
    crest: [-0.99, 0.04],
    inner: [-0.89, 0.14],
    outerFrontColor: '#1550c2',
    innerFrontColor: '#0f388d',
    outerRimColor: '#0b2868',
    innerWallColor: '#081d4d',
  },
  {
    id: 'ul_corner',
    outer: [-1.10, 0.58],
    crest: [-0.99, 0.50],
    inner: [-0.89, 0.42],
    outerFrontColor: '#1c68e3',
    innerFrontColor: '#144cb0',
    outerRimColor: '#0e3582',
    innerWallColor: '#0b2963',
  },
  {
    id: 'tl_mid',
    outer: [-0.55, 0.81],
    crest: [-0.50, 0.70],
    inner: [-0.45, 0.59],
    outerFrontColor: '#288cf8',
    innerFrontColor: '#1c68d1',
    outerRimColor: '#134a9d',
    innerWallColor: '#0f397a',
  },
  {
    id: 'tl_crown',
    outer: [-0.23, 0.94],
    crest: [-0.21, 0.82],
    inner: [-0.19, 0.69],
    outerFrontColor: '#54c5ff',
    innerFrontColor: '#2786f0',
    outerRimColor: '#1a62bd',
    innerWallColor: '#13488f',
  },
  {
    id: 'top_apex',
    outer: [0.0, 1.03],
    crest: [0.0, 0.90],
    inner: [0.0, 0.76],
    outerFrontColor: '#4ebeff',
    innerFrontColor: '#705680',
    outerRimColor: '#2979c9',
    innerWallColor: '#443554',
  },
  {
    id: 'tr_blend',
    outer: [0.49, 0.83],
    crest: [0.37, 0.75],
    inner: [0.25, 0.66],
    outerFrontColor: '#ffa844',
    innerFrontColor: '#ec7b1f',
    outerRimColor: '#b55512',
    innerWallColor: '#7c360b',
  },
  {
    id: 'tr_shoulder',
    outer: [0.92, 0.65],
    crest: [0.83, 0.57],
    inner: [0.72, 0.48],
    outerFrontColor: '#ff9a34',
    innerFrontColor: '#e46c18',
    outerRimColor: '#a8490e',
    innerWallColor: '#702e08',
  },
  {
    id: 'ur_corner',
    outer: [1.10, 0.58],
    crest: [0.99, 0.50],
    inner: [0.89, 0.42],
    outerFrontColor: '#f78a24',
    innerFrontColor: '#d66014',
    outerRimColor: '#99400c',
    innerWallColor: '#632807',
  },
  {
    id: 'mr_split',
    outer: [1.09, 0.08],
    crest: [0.99, -0.03],
    inner: [0.89, -0.14],
    outerFrontColor: '#19b8c2',
    innerFrontColor: '#10808a',
    outerRimColor: '#0b5e67',
    innerWallColor: '#08434b',
  },
  {
    id: 'lr_corner',
    outer: [1.11, -0.46],
    crest: [1.00, -0.39],
    inner: [0.89, -0.33],
    outerFrontColor: '#14a3ad',
    innerFrontColor: '#0c6f79',
    outerRimColor: '#094e57',
    innerWallColor: '#063940',
  },
  {
    id: 'br_mid',
    outer: [0.66, -0.74],
    crest: [0.62, -0.64],
    inner: [0.59, -0.51],
    outerFrontColor: '#108a94',
    innerFrontColor: '#0a5a63',
    outerRimColor: '#074048',
    innerWallColor: '#052d33',
  },
  {
    id: 'br_tip',
    outer: [0.22, -1.00],
    crest: [0.22, -1.00],
    inner: [0.22, -1.00],
    collapsed: true,
  },
];

interface TriangleAcc {
  positions: number[];
  normals: number[];
  colors: number[];
}

function pushFlatTriangle(acc: TriangleAcc, a: Vec3, b: Vec3, c: Vec3, rgb: RgbTuple): void {
  const ux = b[0] - a[0];
  const uy = b[1] - a[1];
  const uz = b[2] - a[2];
  const vx = c[0] - a[0];
  const vy = c[1] - a[1];
  const vz = c[2] - a[2];

  let nx = uy * vz - uz * vy;
  let ny = uz * vx - ux * vz;
  let nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz);
  if (len < 1e-8) return;
  nx /= len;
  ny /= len;
  nz /= len;

  acc.positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  acc.normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
  acc.colors.push(rgb[0], rgb[1], rgb[2], rgb[0], rgb[1], rgb[2], rgb[0], rgb[1], rgb[2]);
}

function pushFlatQuad(
  acc: TriangleAcc,
  a: Vec3,
  b: Vec3,
  c: Vec3,
  d: Vec3,
  rgbA: RgbTuple,
  rgbB: RgbTuple = rgbA
): void {
  pushFlatTriangle(acc, a, b, c, rgbA);
  pushFlatTriangle(acc, a, c, d, rgbB);
}

function tintLinearRgb(rgb: RgbTuple, mult: number): RgbTuple {
  return [
    Math.min(1, Math.max(0, rgb[0] * mult)),
    Math.min(1, Math.max(0, rgb[1] * mult)),
    Math.min(1, Math.max(0, rgb[2] * mult)),
  ];
}

function finalizeFacetedMesh(acc: TriangleAcc): FacetedMeshData {
  const positions = new Float32Array(acc.positions);
  const normals = new Float32Array(acc.normals);
  const colors = new Float32Array(acc.colors);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const y = positions[i + 1];
    const z = positions[i + 2];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return {
    positions,
    normals,
    colors,
    triangleCount: positions.length / 9,
    bounds: { minX, maxX, minY, maxY, minZ, maxZ },
  };
}

/**
 * Builds the sleek, DOUBLE-SIDED jewel-faceted 3D hexagonal shield ring geometry
 * centered symmetrically on z = 0:
 * - Raised diamond-cut front crest (+0.165) AND mirrored rear crest (-0.165)
 * - Slim precision-machined outer rim wall (z in [-0.065, +0.065])
 * - Tapered inner cavity bevels framing the dark anodized core on BOTH faces
 * So spinning the emblem 360° reveals a seamless sculpted luxury artifact from every angle!
 */
export function buildFacetedHexShieldMeshData(
  stations: readonly ShieldStation[] = HEX_SHIELD_STATIONS
): FacetedMeshData {
  const acc: TriangleAcc = { positions: [], normals: [], colors: [] };

  const Z_CREST = 0.165;
  const Z_OUTER = 0.062;
  const Z_INNER = 0.042;
  const Z_TIP = 0.048;

  const getStationRings = (s: ShieldStation) => {
    if (s.collapsed) {
      const f: Vec3 = [s.outer[0], s.outer[1], Z_TIP];
      const b: Vec3 = [s.outer[0], s.outer[1], -Z_TIP];
      return {
        outerF: f,
        crestF: f,
        innerF: f,
        outerB: b,
        crestB: b,
        innerB: b,
      };
    }
    return {
      outerF: [s.outer[0], s.outer[1], Z_OUTER] as Vec3,
      crestF: [s.crest[0], s.crest[1], Z_CREST] as Vec3,
      innerF: [s.inner[0], s.inner[1], Z_INNER] as Vec3,
      outerB: [s.outer[0], s.outer[1], -Z_OUTER] as Vec3,
      crestB: [s.crest[0], s.crest[1], -Z_CREST] as Vec3,
      innerB: [s.inner[0], s.inner[1], -Z_INNER] as Vec3,
    };
  };

  for (let i = 0; i < stations.length - 1; i++) {
    const s0 = stations[i];
    const s1 = stations[i + 1];
    const r0 = getStationRings(s0);
    const r1 = getStationRings(s1);

    const outerFrontRgb = hexToLinearRgb(s0.outerFrontColor || '#2672d4');
    const innerFrontRgb = hexToLinearRgb(s0.innerFrontColor || '#17489a');
    const outerRimRgb = hexToLinearRgb(s0.outerRimColor || '#102f68');
    const innerWallRgb = hexToLinearRgb(s0.innerWallColor || '#0d2248');

    const outerFrontB = tintLinearRgb(outerFrontRgb, 0.90);
    const innerFrontB = tintLinearRgb(innerFrontRgb, 0.89);

    // Front (+Z) diamond-cut faceted bevels
    pushFlatQuad(acc, r0.outerF, r0.crestF, r1.crestF, r1.outerF, outerFrontRgb, outerFrontB);
    pushFlatQuad(acc, r0.crestF, r0.innerF, r1.innerF, r1.crestF, innerFrontRgb, innerFrontB);

    // Back (-Z) mirrored diamond-cut faceted bevels (reversed winding for outward -Z normals!)
    pushFlatQuad(acc, r1.outerB, r1.crestB, r0.crestB, r0.outerB, outerFrontRgb, outerFrontB);
    pushFlatQuad(acc, r1.crestB, r1.innerB, r0.innerB, r0.crestB, innerFrontRgb, innerFrontB);

    // Sleek machined perimeter & inner cavity walls bridging front <-> back
    pushFlatQuad(acc, r0.outerB, r0.outerF, r1.outerF, r1.outerB, outerRimRgb);
    pushFlatQuad(acc, r0.innerF, r0.innerB, r1.innerB, r1.innerF, innerWallRgb);
  }

  return finalizeFacetedMesh(acc);
}

/**
 * Builds the sleek, DOUBLE-SIDED 3D chiseled prismatic dual-tone Outer "V" Chevron
 * centered symmetrically on z = 0:
 * - Left wing: brushed titanium-silver outer slope + sleek gunmetal inner slope
 * - Right wing: luminous metallic aqua-teal outer slope + deep ocean teal inner slope
 * Mirrored front (+Z) and back (-Z) crests look like a razor-honed blade from all 360°!
 */
export function buildOuterVChevronMeshData(): {
  leftWing: FacetedMeshData;
  rightWing: FacetedMeshData;
} {
  const buildWing = (side: -1 | 1): FacetedMeshData => {
    const acc: TriangleAcc = { positions: [], normals: [], colors: [] };

    const Z_CREST = 0.17;
    const Z_EDGE = 0.056;

    const tipOuter: Vec2 = [side * 0.56, -0.34];
    const tipInner: Vec2 = [side * 0.36, -0.39];
    const tipCrest: Vec2 = [side * 0.46, -0.38];

    const midOuter: Vec2 = [side * 0.30, -0.71];
    const midInner: Vec2 = [side * 0.19, -0.63];
    const midCrest: Vec2 = [side * 0.25, -0.67];

    const apexOuter: Vec2 = [0.0, -1.14];
    const apexInner: Vec2 = [0.0, -0.85];
    const apexCrest: Vec2 = [0.0, -1.00];

    const stations = [
      { o: tipOuter, c: tipCrest, i: tipInner, zc: Z_CREST * 0.86, ze: Z_EDGE },
      { o: midOuter, c: midCrest, i: midInner, zc: Z_CREST, ze: Z_EDGE },
      { o: apexOuter, c: apexCrest, i: apexInner, zc: Z_CREST * 0.96, ze: Z_EDGE * 0.92 },
    ];

    const isLeft = side === -1;
    const segColors = isLeft
      ? [
          {
            outerFront: hexToLinearRgb('#e8eff6'),
            innerFront: hexToLinearRgb('#abb5c2'),
            outerWall: hexToLinearRgb('#525b68'),
            innerWall: hexToLinearRgb('#3d4551'),
          },
          {
            outerFront: hexToLinearRgb('#c2ccd8'),
            innerFront: hexToLinearRgb('#707a88'),
            outerWall: hexToLinearRgb('#3f4753'),
            innerWall: hexToLinearRgb('#2f3640'),
          },
        ]
      : [
          {
            outerFront: hexToLinearRgb('#1cb9c2'),
            innerFront: hexToLinearRgb('#11808a'),
            outerWall: hexToLinearRgb('#0b5b64'),
            innerWall: hexToLinearRgb('#08424a'),
          },
          {
            outerFront: hexToLinearRgb('#138d97'),
            innerFront: hexToLinearRgb('#0d5963'),
            outerWall: hexToLinearRgb('#0b3f48'),
            innerWall: hexToLinearRgb('#14353d'),
          },
        ];

    const toRing = (st: (typeof stations)[number]) => ({
      of: [st.o[0], st.o[1], st.ze] as Vec3,
      cf: [st.c[0], st.c[1], st.zc] as Vec3,
      inf: [st.i[0], st.i[1], st.ze] as Vec3,
      ob: [st.o[0], st.o[1], -st.ze] as Vec3,
      cb: [st.c[0], st.c[1], -st.zc] as Vec3,
      inb: [st.i[0], st.i[1], -st.ze] as Vec3,
    });

    for (let k = 0; k < stations.length - 1; k++) {
      const a = toRing(stations[k]);
      const b = toRing(stations[k + 1]);
      const col = segColors[k];

      if (side === -1) {
        // Front (+Z) facets
        pushFlatQuad(acc, a.of, b.of, b.cf, a.cf, col.outerFront, tintLinearRgb(col.outerFront, 0.94));
        pushFlatQuad(acc, a.cf, b.cf, b.inf, a.inf, col.innerFront, tintLinearRgb(col.innerFront, 0.94));
        // Back (-Z) mirrored facets (reversed winding)
        pushFlatQuad(acc, b.ob, a.ob, a.cb, b.cb, col.outerFront, tintLinearRgb(col.outerFront, 0.94));
        pushFlatQuad(acc, b.cb, a.cb, a.inb, b.inb, col.innerFront, tintLinearRgb(col.innerFront, 0.94));
        // Sleek chamfered side walls
        pushFlatQuad(acc, a.ob, b.ob, b.of, a.of, col.outerWall);
        pushFlatQuad(acc, a.inf, b.inf, b.inb, a.inb, col.innerWall);
      } else {
        // Front (+Z) facets
        pushFlatQuad(acc, a.cf, b.cf, b.of, a.of, col.outerFront, tintLinearRgb(col.outerFront, 0.94));
        pushFlatQuad(acc, a.inf, b.inf, b.cf, a.cf, col.innerFront, tintLinearRgb(col.innerFront, 0.94));
        // Back (-Z) mirrored facets (reversed winding)
        pushFlatQuad(acc, b.cb, a.cb, a.ob, b.ob, col.outerFront, tintLinearRgb(col.outerFront, 0.94));
        pushFlatQuad(acc, b.inb, a.inb, a.cb, b.cb, col.innerFront, tintLinearRgb(col.innerFront, 0.94));
        // Sleek chamfered side walls
        pushFlatQuad(acc, a.of, b.of, b.ob, a.ob, col.outerWall);
        pushFlatQuad(acc, a.inb, b.inb, b.inf, a.inf, col.innerWall);
      }
    }

    // Closed diamond end cap at the sharp upper blade tip (k = 0)
    const tip = toRing(stations[0]);
    const capRgb = segColors[0].outerWall;
    if (side === -1) {
      pushFlatTriangle(acc, tip.of, tip.cf, tip.ob, capRgb);
      pushFlatTriangle(acc, tip.cf, tip.cb, tip.ob, capRgb);
      pushFlatTriangle(acc, tip.cf, tip.inf, tip.cb, capRgb);
      pushFlatTriangle(acc, tip.inf, tip.inb, tip.cb, capRgb);
    } else {
      pushFlatTriangle(acc, tip.cf, tip.of, tip.ob, capRgb);
      pushFlatTriangle(acc, tip.cb, tip.cf, tip.ob, capRgb);
      pushFlatTriangle(acc, tip.inf, tip.cf, tip.cb, capRgb);
      pushFlatTriangle(acc, tip.inb, tip.inf, tip.cb, capRgb);
    }

    return finalizeFacetedMesh(acc);
  };

  return {
    leftWing: buildWing(-1),
    rightWing: buildWing(1),
  };
}

/**
 * High-precision 2D vector contours for the brushed-titanium "RHT" monogram
 * (with R's diagonal leg seamlessly forming the inner silver "V" chevron),
 * the recessed dark anodized shield core, and the inner machined metallic bezel.
 */
export const RHT_MONOGRAM_CONTOURS = {
  rWithInnerVOuter: [
    [-0.75, -0.22],
    [-0.59, -0.22],
    [-0.59, 0.02],
    [-0.49, 0.02],
    [0.0, -0.70],
    [0.31, -0.29],
    [0.24, -0.32],
    [0.0, -0.48],
    [-0.33, 0.03],
    [-0.27, 0.06],
    [-0.23, 0.11],
    [-0.21, 0.17],
    [-0.20, 0.24],
    [-0.21, 0.31],
    [-0.24, 0.37],
    [-0.29, 0.41],
    [-0.36, 0.44],
    [-0.43, 0.44],
    [-0.75, 0.44],
  ] as readonly Vec2[],

  rCounterHole: [
    [-0.59, 0.31],
    [-0.43, 0.31],
    [-0.39, 0.30],
    [-0.36, 0.27],
    [-0.35, 0.23],
    [-0.36, 0.19],
    [-0.39, 0.16],
    [-0.43, 0.15],
    [-0.59, 0.15],
  ] as readonly Vec2[],

  hLetter: [
    [-0.16, -0.14],
    [-0.08, -0.22],
    [-0.01, -0.22],
    [-0.01, 0.05],
    [0.15, 0.05],
    [0.15, -0.22],
    [0.30, -0.22],
    [0.30, 0.44],
    [0.15, 0.44],
    [0.15, 0.19],
    [-0.01, 0.19],
    [-0.01, 0.44],
    [-0.16, 0.44],
  ] as readonly Vec2[],

  tLetter: [
    [0.49, -0.22],
    [0.64, -0.22],
    [0.64, 0.30],
    [0.72, 0.30],
    [0.82, 0.44],
    [0.35, 0.44],
    [0.35, 0.30],
    [0.49, 0.30],
  ] as readonly Vec2[],

  /**
   * Slim recessed anodized carbon-graphite inner core centered on z = 0,
   * tucked strictly inside the hex cavity with open-bottom V notch preserved.
   */
  innerCoreBackplate: [
    [0.0, -0.89],
    [0.54, -0.49],
    [0.91, -0.35],
    [0.91, 0.44],
    [0.0, 0.80],
    [-0.91, 0.44],
    [-0.91, -0.35],
    [-0.54, -0.49],
  ] as readonly Vec2[],

  /**
   * Machined titanium inner bezel perimeter lining the hex cavity edge
   * (outer CCW contour + inner CW hole) for razor-sharp watch-case craftsmanship.
   */
  innerBezelOuter: [
    [0.0, 0.80],
    [-0.91, 0.44],
    [-0.91, -0.35],
    [-0.56, -0.52],
    [0.0, -0.92],
    [0.56, -0.52],
    [0.91, -0.35],
    [0.91, 0.44],
  ] as readonly Vec2[],

  innerBezelHole: [
    [0.0, 0.74],
    [0.85, 0.40],
    [0.85, -0.31],
    [0.52, -0.47],
    [0.0, -0.85],
    [-0.52, -0.47],
    [-0.85, -0.31],
    [-0.85, 0.40],
  ] as readonly Vec2[],
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function dampValue(current: number, target: number, lambda: number, dt: number): number {
  const factor = 1 - Math.exp(-lambda * Math.max(0, dt));
  return current + (target - current) * factor;
}

export const ORBIT_IDLE_RESET_SEC = 3.0;

/**
 * Unwinds the 3D emblem smoothly along the shortest path back to its default
 * front-facing orientation (0° modulo 360°, 0° pitch).
 */
export function resetOrbitStateToDefault(orbit: OrbitDragState): OrbitDragState {
  const twoPi = Math.PI * 2;
  const nearestZero = Math.round(orbit.targetSpinYaw / twoPi) * twoPi;
  return {
    ...orbit,
    isDragging: false,
    targetSpinYaw: nearestZero,
    targetSpinPitch: 0,
    velYaw: 0,
    velPitch: 0,
  };
}

/**
 * Returns true once the user has neither dragged, moved the pointer, nor scrolled
 * for at least thresholdSec (default 3.0s) and the emblem is away from its default pose.
 */
export function shouldAutoResetOrbit(
  orbit: OrbitDragState,
  idleSec: number,
  thresholdSec: number = ORBIT_IDLE_RESET_SEC
): boolean {
  if (orbit.isDragging || idleSec < thresholdSec) return false;
  const twoPi = Math.PI * 2;
  const nearestZero = Math.round(orbit.targetSpinYaw / twoPi) * twoPi;
  const yawDelta = Math.abs(orbit.targetSpinYaw - nearestZero);
  return (
    yawDelta > 0.004 ||
    Math.abs(orbit.targetSpinPitch) > 0.004 ||
    Math.abs(orbit.velYaw) > 0.004 ||
    Math.abs(orbit.velPitch) > 0.004
  );
}

/**
 * Computes the hero emblem's responsive world anchor, commanding sculptural scale,
 * and smoothly damped 360° cursor-hold drag + rotational inertia + subtle hover parallax.
 */
export function computeRhtLogoPose(input: LogoRigInput): LogoRigPose {
  const aspect = Math.max(0.45, input.viewportWidth / Math.max(1, input.viewportHeight));
  const isCompact = input.viewportWidth < 900;
  const isCenteredStage = Math.abs(input.centerOffsetX) < 0.02;

  const scale = isCompact
    ? clamp(aspect * 1.16, 0.56, 0.84)
    : isCenteredStage
      ? clamp(1.06 + Math.min(0.1, (aspect - 1.2) * 0.14), 1.04, 1.16)
      : clamp(1.06 + Math.min(0.12, (aspect - 1.2) * 0.16), 1.04, 1.18);

  const anchorX =
    isCompact || isCenteredStage
      ? 0.0
      : clamp(input.centerOffsetX * aspect * 3.85, -1.9, 1.95);
  const anchorY = isCompact ? 0.05 : 0.02;

  const px = clamp(input.pointerX, -1, 1);
  const py = clamp(input.pointerY, -1, 1);
  const dt = clamp(input.dtSec, 0, 0.05);
  const idleSec = Math.max(0, input.idleSec ?? 0);
  const isFrontRest = !input.orbit.isDragging && idleSec >= ORBIT_IDLE_RESET_SEC;

  const baseYaw = isFrontRest || isCompact ? 0.0 : isCenteredStage ? -0.14 : -0.18;
  const basePitch = isFrontRest ? 0.0 : 0.05;

  // Integrate user-controlled 360° drag & smooth bearing inertia
  let targetSpinYaw = input.orbit.targetSpinYaw;
  let targetSpinPitch = input.orbit.targetSpinPitch;
  let velYaw = input.orbit.velYaw;
  let velPitch = input.orbit.velPitch;

  if (isFrontRest) {
    const twoPi = Math.PI * 2;
    targetSpinYaw = Math.round(targetSpinYaw / twoPi) * twoPi;
    targetSpinPitch = 0;
    velYaw = 0;
    velPitch = 0;
  } else if (!input.orbit.isDragging) {
    // Silk-smooth ceramic-bearing momentum coast after pointer release
    targetSpinYaw += velYaw * dt;
    targetSpinPitch = clamp(targetSpinPitch + velPitch * dt, -1.18, 1.18);
    const coastDecay = Math.exp(-3.1 * dt);
    velYaw *= coastDecay;
    velPitch *= coastDecay;
    if (Math.abs(velYaw) < 0.002) velYaw = 0;
    if (Math.abs(velPitch) < 0.002) velPitch = 0;
  }

  const orbitLambda = input.orbit.isDragging ? 18.0 : isFrontRest ? 6.5 : 8.5;
  const spinYaw = dampValue(input.orbit.spinYaw, targetSpinYaw, orbitLambda, dt);
  const spinPitch = dampValue(input.orbit.spinPitch, targetSpinPitch, orbitLambda, dt);

  const nextOrbit: OrbitDragState = {
    isDragging: input.orbit.isDragging,
    targetSpinYaw,
    targetSpinPitch,
    spinYaw,
    spinPitch,
    velYaw,
    velPitch,
  };

  if (input.prefersReducedMotion) {
    return {
      yaw: baseYaw + spinYaw,
      pitch: clamp(basePitch + spinPitch, -1.25, 1.25),
      roll: 0,
      floatY: 0,
      anchorX,
      anchorY,
      scale,
      nextOrbit,
    };
  }

  const t = input.elapsedSec;
  const swayWeight = isFrontRest ? 0.0 : input.orbit.isDragging ? 0.15 : 1.0;
  const idleYaw = (Math.sin(t * 0.44) * 0.105 + Math.sin(t * 0.19 + 0.9) * 0.04) * swayWeight;
  const idlePitch = Math.cos(t * 0.36 + 0.4) * 0.048 * swayWeight;
  const idleRoll = Math.sin(t * 0.28 + 1.2) * 0.02 * swayWeight;
  const targetFloatY = isFrontRest ? 0.0 : Math.sin(t * 0.78) * 0.058;

  const hoverYaw = input.orbit.isDragging || isFrontRest ? 0 : px * 0.24;
  const hoverPitch = input.orbit.isDragging || isFrontRest ? 0 : -py * 0.17;

  const targetYaw = baseYaw + spinYaw + idleYaw + hoverYaw;
  const targetPitch = clamp(basePitch + spinPitch + idlePitch + hoverPitch, -1.25, 1.25);
  const targetRoll = isFrontRest
    ? 0
    : clamp(idleRoll - (input.orbit.isDragging ? 0 : px * 0.036), -0.1, 0.1);

  const followLambda = input.orbit.isDragging ? 20.0 : isFrontRest ? 5.6 : 6.2;

  return {
    yaw: dampValue(input.currentYaw, targetYaw, followLambda, dt),
    pitch: dampValue(input.currentPitch, targetPitch, followLambda, dt),
    roll: dampValue(input.currentRoll, targetRoll, isFrontRest ? 5.6 : 5.0, dt),
    floatY: dampValue(input.currentFloatY, targetFloatY, isFrontRest ? 4.8 : 4.0, dt),
    anchorX,
    anchorY,
    scale,
    nextOrbit,
  };
}

export interface LumeaOrbitRingSpec {
  radius: number;
  coreTubeRadius: number;
  auraTubeRadius: number;
  baseY: number;
  baseZ: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  responsiveScale: number;
}

export interface LumeaDualOrbitRingSpecs {
  upper: LumeaOrbitRingSpec;
  lower: LumeaOrbitRingSpec;
}

/**
 * Calibrated pure 3D framing for the twin counter-tilted architectural optical
 * light rings embracing the 3D RHT emblem: sweeps wider across the uncluttered
 * sanctuary stage with balanced 3D elliptical aperture, crisp depth separation,
 * and zero viewport clipping across desktop and mobile viewports.
 */
export function computeLumeaOrbitRingSpecs(aspectRatio: number): LumeaDualOrbitRingSpecs {
  const isCompact = aspectRatio < 0.85;
  // Rings are children of anchorGroup and inherit pose.scale; keep generous clearance on mobile
  const responsiveScale = isCompact ? 0.96 : 1.0;

  return {
    upper: {
      radius: 1.88,
      coreTubeRadius: 0.021,
      auraTubeRadius: 0.086,
      baseY: isCompact ? 0.62 : 0.58,
      baseZ: -0.14,
      rotX: 1.28,
      rotY: 0.17,
      rotZ: -0.16,
      responsiveScale,
    },
    lower: {
      radius: 1.74,
      coreTubeRadius: 0.019,
      auraTubeRadius: 0.076,
      baseY: isCompact ? -0.64 : -0.60,
      baseZ: -0.12,
      rotX: 1.88,
      rotY: -0.17,
      rotZ: 0.15,
      responsiveScale,
    },
  };
}

/**
 * Perspective projection of an orbital ring's front (+Z) and back (-Z)
 * vertical extremes onto the z = 0 emblem plane for deterministic framing tests.
 */
export function projectOrbitRingVerticalBounds(
  spec: LumeaOrbitRingSpec,
  cameraZ = 7.45,
  emblemScale = 1.12
): { frontYProj: number; backYProj: number; aperture: number; maxAbsYProj: number } {
  const r = spec.radius * spec.responsiveScale * emblemScale;
  const baseY = spec.baseY * emblemScale;
  const baseZ = spec.baseZ * emblemScale;
  const cosX = Math.cos(spec.rotX);
  const sinX = Math.sin(spec.rotX);

  const frontY = baseY + r * cosX;
  const frontZ = baseZ + r * sinX;
  const backY = baseY - r * cosX;
  const backZ = baseZ - r * sinX;

  const frontYProj = frontY * (cameraZ / Math.max(0.5, cameraZ - frontZ));
  const backYProj = backY * (cameraZ / Math.max(0.5, cameraZ - backZ));

  return {
    frontYProj,
    backYProj,
    aperture: Math.abs(frontYProj - backYProj),
    maxAbsYProj: Math.max(Math.abs(frontYProj), Math.abs(backYProj)),
  };
}


