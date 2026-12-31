import * as THREE from "three";
import { createSeededRandom } from "@/scene/materials/storybookTextures";

export interface CosmosCloud {
  geometry: THREE.BufferGeometry;
  count: number;
}

function makeGeo(
  P: Float32Array,
  C: Float32Array,
  S: Float32Array,
  Ph: Float32Array,
  T: Float32Array,
): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  g.setAttribute("aColor", new THREE.BufferAttribute(C, 3));
  g.setAttribute("aSize", new THREE.BufferAttribute(S, 1));
  g.setAttribute("aPhase", new THREE.BufferAttribute(Ph, 1));
  g.setAttribute("aTag", new THREE.BufferAttribute(T, 1));
  g.computeBoundingSphere();
  return g;
}

function put(
  i: number,
  x: number, y: number, z: number,
  r: number, g: number, b: number,
  size: number, phase: number, tag: number,
  P: Float32Array, C: Float32Array, S: Float32Array, Ph: Float32Array, T: Float32Array,
): void {
  const i3 = i * 3;
  P[i3] = x; P[i3 + 1] = y; P[i3 + 2] = z;
  C[i3] = r; C[i3 + 1] = g; C[i3 + 2] = b;
  S[i] = size; Ph[i] = phase; T[i] = tag;
}

/**
 * 00 — THE EYE: Gigantic, symmetrical, terrifying prehistoric predator eye.
 * Every point placed deliberately:
 *   tag 0 = staggered hexagonal reptilian hide scales & heavy brow ridge (deep forest green / umber / moss)
 *   tag 1 = 68 radially striated iris filaments (molten amber / volcanic rust / emerald-ochre)
 *   tag 2 = razor-sharp vertical black slit pupil rim (intense glowing amber-red edge)
 *   tag 3 = curved wet specular cornea catchlights
 *   tag 4 = upper & lower wet fleshy eyelid rims
 */
export function samplePredatorEye(count: number): CosmosCloud {
  const rand = createSeededRandom(68001);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  const eyeRx = 2.65;
  const eyeRy = 1.48;
  let idx = 0;

  // 1) Precision radial iris filaments (34% of budget)
  const irisCount = Math.floor(count * 0.34);
  for (let k = 0; k < irisCount && idx < count; k += 1) {
    const spoke = Math.floor(rand() * 72);
    const baseAngle = (spoke / 72) * Math.PI * 2;
    const t = rand(); // 0 = inner pupil edge -> 1 = limbal dark outer edge
    const r = 0.24 + t * 1.18;
    const wave = Math.sin(t * 9.0 + spoke * 0.7) * 0.038;
    const ang = baseAngle + wave + (rand() - 0.5) * 0.025;
    const x = Math.cos(ang) * r * 1.18;
    const y = Math.sin(ang) * r * 0.94;
    // Clip cleanly inside almond aperture AND outside vertical black slit pupil!
    const slitHalfW = 0.2 * Math.max(0.0, 1.0 - Math.pow(y / 1.18, 2.0)) + 0.03;
    const almond = Math.pow(x / eyeRx, 2.0) + Math.pow(y / eyeRy, 2.0);
    if (almond > 0.96 || (Math.abs(x) < slitHalfW && Math.abs(y) < 1.18)) {
      put(idx, 0, 0, -25, 0, 0, 0, 0.01, rand(), 1, P, C, S, Ph, T);
      idx += 1;
      continue;
    }
    const z = Math.sqrt(Math.max(0, 1.0 - r * r * 0.42)) * 0.55;
    const spokeBright = 0.6 + 0.4 * Math.abs(Math.sin(spoke * 1.7));
    const innerHot = Math.exp(-Math.pow((t - 0.08) / 0.22, 2.0));
    const outerRust = Math.pow(t, 1.35);
    const emeraldRing = Math.exp(-Math.pow((t - 0.72) / 0.16, 2.0)) * 0.28;
    const cr = 0.96 * spokeBright * (1 - outerRust * 0.44) + innerHot * 0.35;
    const cg = (0.5 + (spoke % 5 === 0 ? 0.18 : 0)) * spokeBright * (1 - outerRust * 0.58) + innerHot * 0.28 + emeraldRing;
    const cb = 0.08 + outerRust * 0.06 + emeraldRing * 0.42;
    put(idx, x, y, z, cr, cg, cb, 1.15 + spokeBright * 0.8 + innerHot * 0.58, rand(), 1, P, C, S, Ph, T);
    idx += 1;
  }

  // 2) Razor-sharp fiery inner rim outlining the pitch-black vertical slit pupil (6%)
  const slitCount = Math.floor(count * 0.06);
  for (let k = 0; k < slitCount && idx < count; k += 1) {
    const side = rand() < 0.5 ? -1 : 1;
    const y = (rand() - 0.5) * 2.26;
    const slitHalfW = 0.2 * Math.max(0.0, 1.0 - Math.pow(y / 1.18, 2.0)) + 0.032;
    const x = side * (slitHalfW + rand() * 0.048);
    const z = 0.58 + (1 - Math.abs(y) / 1.2) * 0.1;
    put(idx, x, y, z, 1.0, 0.78, 0.22, 1.25 + rand() * 0.6, rand(), 2, P, C, S, Ph, T);
    idx += 1;
  }

  // 3) Glossy curved wet specular catchlights (upper-left reflection + tiny lower glint) (4%)
  const catchCount = Math.floor(count * 0.04);
  for (let k = 0; k < catchCount && idx < count; k += 1) {
    const big = rand() < 0.72;
    const a = rand() * Math.PI * 2;
    const rad = Math.pow(rand(), 0.45);
    const x = big ? -0.62 + Math.cos(a) * rad * 0.34 : 0.44 + Math.cos(a) * rad * 0.14;
    const y = big ? 0.52 + Math.sin(a) * rad * 0.22 : -0.36 + Math.sin(a) * rad * 0.1;
    put(idx, x, y, 0.72, 1.0, 0.96, 0.86, 1.25 + rand() * 0.55, rand(), 3, P, C, S, Ph, T);
    idx += 1;
  }

  // 4) Heavy arched upper & lower eyelid wet rims (10%)
  const lidCount = Math.floor(count * 0.1);
  for (let k = 0; k < lidCount && idx < count; k += 1) {
    const upper = rand() < 0.52;
    const u = (rand() - 0.5) * 2.0; // -1..+1
    const arch = Math.sqrt(Math.max(0, 1.0 - u * u * 0.94));
    const thick = (rand() - 0.5) * 0.22;
    const x = u * (eyeRx + 0.12);
    const y = (upper ? 1 : -1) * arch * (eyeRy + 0.02) + thick;
    const z = 0.28 + arch * 0.32 - Math.abs(thick) * 0.4;
    const wet = upper ? 0.48 + arch * 0.4 : 0.52 + arch * 0.44;
    put(
      idx, x, y, z,
      0.28 + wet * 0.52,
      0.26 + wet * 0.32,
      0.1 + wet * 0.1,
      1.0 + rand() * 0.75, rand(), 4,
      P, C, S, Ph, T,
    );
    idx += 1;
  }

  // 5) Dense, symmetrical, staggered hexagonal reptilian scales & brow ridge across FULL viewport!
  while (idx < count) {
    const x = (rand() - 0.5) * 14.8;
    const y = (rand() - 0.5) * 8.2;
    const almond = Math.pow(x / (eyeRx + 0.08), 2.0) + Math.pow(y / (eyeRy + 0.04), 2.0);
    if (almond < 1.0) {
      put(idx, 0, 0, -25, 0, 0, 0, 0.01, rand(), 0, P, C, S, Ph, T);
      idx += 1;
      continue;
    }
    // Crisp staggered hexagonal reptilian pebble scales & heavy brow ridge!
    const cellW = 0.38;
    const cellH = 0.32;
    const row = Math.round(y / cellH);
    const rowOffset = (Math.abs(row) % 2) * (cellW * 0.5);
    const cx = Math.round((x - rowOffset) / cellW) * cellW + rowOffset;
    const cy = row * cellH;
    const dx = x - cx;
    const dy = y - cy;
    const scaleDist = Math.hypot(dx, dy);
    const isCrevice = scaleDist > 0.135;
    const dome = Math.max(0.0, 1.0 - scaleDist / 0.145);

    // Dramatic overhanging supraorbital brow ridge + lower socket pouch
    const brow = Math.exp(-Math.pow((y - (1.82 + Math.cos(x * 0.36) * 0.42)) / 0.62, 2.0));
    const pouch = Math.exp(-Math.pow((y + (1.72 + Math.cos(x * 0.32) * 0.28)) / 0.55, 2.0));
    const eyeBounce = Math.exp(-(almond - 1.0) * 0.42);
    const vign = Math.max(0.0, 1.0 - Math.pow(Math.hypot(x / 7.8, y / 4.4), 1.55));

    const relief = isCrevice ? 0.08 : (0.38 + dome * 0.62);
    const lit = relief * (0.28 + brow * 0.75 + pouch * 0.38 + eyeBounce * 0.72) * vign;
    // Deep forest emerald & moss scales with restrained amber brow/rim reflection
    const r = 0.04 + lit * 0.42 + brow * eyeBounce * 0.36 + (isCrevice ? 0 : dome * 0.12);
    const g = 0.08 + lit * 0.78;
    const b = 0.04 + lit * 0.28;
    const z = (isCrevice ? -0.18 : dome * 0.18) + brow * 0.6 + eyeBounce * 0.25 - Math.hypot(x, y) * 0.08;
    put(idx, x, y, z, r, g, b, isCrevice ? 0.7 : 1.05 + dome * 0.95 * vign, rand(), 0, P, C, S, Ph, T);
    idx += 1;
  }

  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/**
 * 01 — THE LOST WORLD: Symmetrical architectural conifer colonnade (Capsule Point Circus symmetry!).
 */
export function sampleLostWorld(count: number): CosmosCloud {
  const rand = createSeededRandom(22002);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  const pairs: ReadonlyArray<[number, number, number, number]> = [
    [3.1, -4.6, 5.4, 1.55],
    [4.8, -2.9, 5.9, 1.85],
    [6.6, -1.2, 6.4, 2.1],
    [8.4, 0.6, 5.8, 1.9],
    [5.8, -5.8, 6.2, 2.0],
    [2.1, -7.2, 4.9, 1.4],
  ];

  for (let i = 0; i < count; i += 1) {
    const pick = rand();
    const side = rand() < 0.5 ? -1 : 1;

    if (pick < 0.52) {
      // Symmetrical towering conifer colonnade with crisp tiered needle discs
      const [px, tz, h, rMax] = pairs[Math.floor(rand() * pairs.length)];
      const tx = side * px;
      if (rand() < 0.26) {
        const y = rand() * h * 0.82;
        const a = rand() * Math.PI * 2;
        const r = 0.14 + (1 - y / h) * 0.2;
        const lit = Math.cos(a - (side < 0 ? 0.25 : Math.PI - 0.25)) * 0.5 + 0.5;
        put(
          i, tx + Math.cos(a) * r, -1.5 + y, tz + Math.sin(a) * r,
          0.26 + lit * 0.42, 0.22 + lit * 0.28, 0.12 + lit * 0.12,
          1.05 + rand() * 0.5, rand(), 0, P, C, S, Ph, T,
        );
      } else {
        const tier = Math.floor(rand() * 5);
        const yBase = h * (0.4 + tier * 0.13);
        const a = rand() * Math.PI * 2;
        const r = Math.pow(rand(), 0.58) * rMax * (1.12 - tier * 0.16);
        const droop = Math.pow(Math.max(0, r / rMax), 1.4) * 0.55;
        const warmRim = r / rMax > 0.78 && tier >= 2;
        const shade = (tier / 4) * 0.45 + 0.35;
        put(
          i, tx + Math.cos(a) * r, -1.5 + yBase - droop, tz + Math.sin(a) * r * 0.88,
          warmRim ? 0.94 : 0.14 + shade * 0.28,
          warmRim ? 0.78 : 0.5 + shade * 0.42,
          warmRim ? 0.36 : 0.26 + shade * 0.22,
          0.95 + rand() * 0.95, rand(), 0, P, C, S, Ph, T,
        );
      }
    } else if (pick < 0.78) {
      // Orderly horizontal rows of sculpted fern fronds carpeting the foreground symmetrically
      const row = Math.floor(rand() * 5);
      const colIdx = Math.floor(rand() * 9);
      const cx = (colIdx - 4) * 2.1;
      const cz = 0.8 + row * 0.85;
      const frond = Math.floor(rand() * 6);
      const a = (frond / 6) * Math.PI * 2 + row * 0.4;
      const t = rand();
      const fx = cx + Math.cos(a) * t * 1.15;
      const fz = cz + Math.sin(a) * t * 0.85;
      const fy = -1.5 + Math.sin(t * Math.PI * 0.85) * (0.72 - row * 0.08);
      put(
        i, fx, fy, fz,
        0.16 + t * 0.44, 0.46 + t * 0.38, 0.2 + t * 0.16,
        0.95 + rand() * 0.7, rand(), 1, P, C, S, Ph, T,
      );
    } else if (pick < 0.9) {
      // Distant symmetrical mountain amphitheatre silhouettes behind the central corridor
      const u = (rand() - 0.5) * 2.0;
      const x = u * 13.0;
      const ridge = 1.6 + Math.abs(u) * 2.6 + Math.cos(x * 0.8) * 0.45;
      const y = -1.5 + Math.pow(rand(), 0.72) * ridge;
      put(
        i, x, y, -9.2,
        0.16 + (y / 4.2) * 0.24, 0.3 + (y / 4.2) * 0.28, 0.34 + (y / 4.2) * 0.28,
        0.9 + rand() * 0.7, rand(), 2, P, C, S, Ph, T,
      );
    } else {
      // Centered serene crescent moon crown high above the central forest corridor
      const a = Math.PI * 0.55 + rand() * (Math.PI * 0.9);
      const thick = Math.sin(((a - Math.PI * 0.55) / (Math.PI * 0.9)) * Math.PI);
      const r = 1.55 - rand() * thick * 0.48;
      put(
        i, Math.cos(a) * r, 3.6 + Math.sin(a) * r, -7.8,
        0.86, 0.82, 0.68, 1.05 + rand() * 0.8, rand(), 4, P, C, S, Ph, T,
      );
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** Calm centered stepped waterfall & mirror corridor (40K / 20K). */
export function sampleWaterfallAndRiver(count: number): CosmosCloud {
  const rand = createSeededRandom(33003);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    if (rand() < 0.46) {
      const colIdx = Math.floor(rand() * 24);
      const x = ((colIdx / 23) - 0.5) * 1.9;
      const y = 1.75;
      const z = -4.2 + (rand() - 0.5) * 0.14;
      put(i, x, y, z, 0.42, 0.78, 0.96, 1.0 + rand() * 0.65, rand(), 1, P, C, S, Ph, T);
    } else {
      const z = -4.2 + rand() * 9.5;
      const width = 2.0 + (z + 4.2) * 0.4;
      const x = (rand() - 0.5) * width * 2.0;
      const glint = Math.exp(-x * x * 0.45) * 0.85;
      put(
        i, x, -1.48, z,
        0.22 + glint * 0.68, 0.48 + glint * 0.34, 0.78 + glint * 0.12,
        0.9 + rand() * 0.75, rand(), 2, P, C, S, Ph, T,
      );
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** 02 — FOOTPRINTS: Crisp topographic contour grid with 3 sculpted theropod impressions (100K / 50K). */
export function sampleFootprintLandscape(count: number): CosmosCloud {
  const rand = createSeededRandom(44004);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  const tracks: ReadonlyArray<[number, number, number, number]> = [
    [-2.5, 1.8, -0.22, 1.05],
    [0.35, -0.1, 0.15, 1.18],
    [-1.25, -2.35, -0.18, 0.96],
  ];

  for (let i = 0; i < count; i += 1) {
    if (i < count * 0.35) {
      const [px, pz, rot, sc] = tracks[i % tracks.length];
      const part = rand();
      let lx = 0; let lz = 0; let isRim = false;
      if (part < 0.34) {
        const t = rand();
        const hw = (0.34 - Math.pow(t, 1.3) * 0.31) * (0.78 + Math.sin(t * Math.PI) * 0.3);
        isRim = rand() < 0.55;
        lx = isRim ? (rand() < 0.5 ? -1 : 1) * hw : (rand() - 0.5) * 2 * hw;
        lz = -0.05 + t * 1.5;
      } else if (part < 0.58) {
        const t = rand();
        const hw = 0.25 - Math.pow(t, 1.35) * 0.23;
        isRim = rand() < 0.55;
        lx = -0.28 - t * 0.78 + (isRim ? (rand() < 0.5 ? -1 : 1) * hw : (rand() - 0.5) * 2 * hw);
        lz = 0.08 + t * 1.05;
      } else if (part < 0.82) {
        const t = rand();
        const hw = 0.25 - Math.pow(t, 1.35) * 0.23;
        isRim = rand() < 0.55;
        lx = 0.28 + t * 0.78 + (isRim ? (rand() < 0.5 ? -1 : 1) * hw : (rand() - 0.5) * 2 * hw);
        lz = 0.08 + t * 1.05;
      } else {
        const a = rand() * Math.PI * 2;
        const r = Math.pow(rand(), 0.4) * 0.5;
        isRim = r > 0.38;
        lx = Math.cos(a) * r; lz = -0.45 + Math.sin(a) * r * 0.8;
      }
      const c = Math.cos(rot); const s = Math.sin(rot);
      put(
        i, px + (lx * c - lz * s) * sc, isRim ? -0.9 : -1.16, pz + (lx * s + lz * c) * sc,
        isRim ? 1.0 : 0.62, isRim ? 0.74 : 0.32, isRim ? 0.24 : 0.1,
        isRim ? 1.3 + rand() * 0.55 : 0.82 + rand() * 0.4, rand(), 1, P, C, S, Ph, T,
      );
    } else {
      // Orderly horizontal topographic contour scan lines (precision engraving look!)
      const lineIdx = Math.floor(rand() * 38);
      const z = -7.5 + (lineIdx / 37) * 14.5;
      const x = (rand() - 0.5) * 19.0;
      const ridge = Math.sin(x * 0.55) * 0.22 + Math.cos(z * 0.5) * 0.2;
      const warm = Math.max(0, Math.min(1, 0.45 + ridge * 1.7));
      put(
        i, x, -1.08 + ridge, z,
        0.38 + warm * 0.44, 0.22 + warm * 0.26, 0.08 + warm * 0.12,
        0.85 + warm * 0.45, rand(), 0, P, C, S, Ph, T,
      );
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/**
 * 03 & 04 — Preserved Eco-Mode Quality Crisp Volumetric T-Rex (110K desktop / 72K mobile).
 * Surface-clean NormalBlending stipple (ZERO noisy internal fuzz, ZERO chaotic embers!).
 */
export function sampleTRexVolume(root: THREE.Object3D, count: number): CosmosCloud {
  const rand = createSeededRandom(55005);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  const triangles: Array<{
    a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3;
    normal: THREE.Vector3; area: number; tag: number;
  }> = [];

  root.updateMatrixWorld(true);
  const vA = new THREE.Vector3(); const vB = new THREE.Vector3(); const vC = new THREE.Vector3();
  const ab = new THREE.Vector3(); const ac = new THREE.Vector3();
  const cosY = Math.cos(0.24); const sinY = Math.sin(0.24);

  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const posAttr = mesh.geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (!posAttr) return;
    const name = mesh.name.toLowerCase();
    const isEye = name.includes("eye") || name.includes("sphere");
    const isTooth = name.includes("tooth");
    const idx = mesh.geometry.index;
    const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(posAttr.count / 3);

    for (let t = 0; t < triCount; t += 1) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      vA.fromBufferAttribute(posAttr, i0).multiplyScalar(1.56);
      vB.fromBufferAttribute(posAttr, i1).multiplyScalar(1.56);
      vC.fromBufferAttribute(posAttr, i2).multiplyScalar(1.56);
      const midZ = (vA.z + vB.z + vC.z) / 3;
      const midY = (vA.y + vB.y + vC.y) / 3;
      const tag = isEye ? 2 : isTooth ? 5 : midZ > 2.7 && midY > 1.72 ? 1 : midZ > -0.35 && midY > 1.05 ? 3 : 4;
      for (const v of [vA, vB, vC]) {
        const rx = v.x * cosY + v.z * sinY;
        const rz = -v.x * sinY + v.z * cosY;
        v.set(rx, v.y - 1.32, rz + 0.2);
      }
      ab.subVectors(vB, vA); ac.subVectors(vC, vA);
      const normal = new THREE.Vector3().crossVectors(ab, ac);
      const area = normal.length() * 0.5;
      if (area < 1e-6) continue;
      normal.normalize();
      triangles.push({
        a: vA.clone(), b: vB.clone(), c: vC.clone(), normal,
        area: isEye ? area * 65 : isTooth ? area * 9.0 : area, tag,
      });
    }
  });

  if (triangles.length === 0) return { geometry: makeGeo(P, C, S, Ph, T), count: 0 };

  let totalArea = 0;
  const cdf = new Float32Array(triangles.length);
  for (let i = 0; i < triangles.length; i += 1) { totalArea += triangles[i].area; cdf[i] = totalArea; }

  const keyDir = new THREE.Vector3(0.42, 0.88, 0.4).normalize();
  const sideDir = new THREE.Vector3(0.95, 0.12, 0.18).normalize();

  for (let i = 0; i < count; i += 1) {
    const target = rand() * totalArea;
    let lo = 0; let hi = triangles.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < target) lo = mid + 1; else hi = mid;
    }
    const tri = triangles[lo];
    let u = rand(); let v = rand();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const w = 1 - u - v;
    const x = tri.a.x * w + tri.b.x * u + tri.c.x * v;
    const y = tri.a.y * w + tri.b.y * u + tri.c.y * v;
    const z = tri.a.z * w + tri.b.z * u + tri.c.z * v;

    if (tri.tag === 2) {
      put(i, x, y, z, 1.0, 0.78, 0.18, 1.5 + rand() * 0.4, rand(), 2, P, C, S, Ph, T);
    } else if (tri.tag === 5) {
      put(i, x, y, z, 0.98, 0.94, 0.84, 1.15 + rand() * 0.35, rand(), 5, P, C, S, Ph, T);
    } else {
      const rim = Math.pow(Math.max(0, 1 - Math.abs(tri.normal.dot(sideDir))), 1.7);
      const top = Math.max(0, tri.normal.dot(keyDir));
      const lit = Math.min(1, rim * 0.96 + top * 0.65);
      put(
        i, x, y, z,
        0.24 + lit * 0.74, 0.06 + Math.pow(lit, 1.32) * 0.72, 0.05 + Math.pow(lit, 2.15) * 0.32,
        0.85 + lit * 0.72 + Math.pow(rand(), 2.2) * 0.55, rand(), tri.tag, P, C, S, Ph, T,
      );
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** 05 — EXTINCTION: Precision meteor arc, concentric shockwave rings & crimson-ember horizon (90K / 45K). */
export function sampleExtinctionStorm(count: number): CosmosCloud {
  const rand = createSeededRandom(66006);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const pick = rand();
    if (pick < 0.24) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const crag = Math.sin(phi * 5 + theta * 3) * 0.12 + Math.cos(phi * 8 - theta * 6) * 0.08;
      const r = Math.max(0.45, 0.85 + crag) * Math.pow(rand(), 0.22);
      put(
        i,
        1.5 + Math.sin(phi) * Math.cos(theta) * r,
        2.5 + Math.cos(phi) * r * 0.9,
        -3.4 + Math.sin(phi) * Math.sin(theta) * r,
        1.0, 0.56 + Math.max(0, -Math.cos(phi)) * 0.4, 0.18,
        1.15 + rand() * 0.7, rand(), 0, P, C, S, Ph, T,
      );
    } else if (pick < 0.52) {
      // Orderly parallel incandescent meteor trajectory streaks
      const line = Math.floor(rand() * 14);
      const off = ((line / 13) - 0.5) * 1.15;
      const t = rand();
      put(
        i, 1.7 + t * 6.5 + off, 2.65 + t * 4.2 - off * 0.45, -3.5 - t * 2.0,
        1.0, 0.78 - t * 0.52, 0.36 - t * 0.24, 0.9 + (1 - t) * 0.9, rand(), 1, P, C, S, Ph, T,
      );
    } else if (pick < 0.72) {
      // 3 crisp concentric atmospheric shockwave rings
      const ring = Math.floor(rand() * 3);
      const r = 2.0 + ring * 1.15;
      const a = rand() * Math.PI * 2;
      put(
        i, 1.5 + Math.cos(a) * r, 2.5 + Math.sin(a) * r * 0.62, -3.8,
        0.84, 0.28 + ring * 0.08, 0.72, 1.0 + rand() * 0.5, rand(), 2, P, C, S, Ph, T,
      );
    } else {
      // Orderly ember-rimmed horizon strata lines
      const row = Math.floor(rand() * 24);
      const z = -6.0 + (row / 23) * 11.0;
      const x = (rand() - 0.5) * 20.0;
      const mound = Math.sin(x * 0.42) * 0.42;
      put(
        i, x, -1.25 + mound, z,
        0.86, 0.24 + (row / 23) * 0.16, 0.18 + (1 - row / 23) * 0.28,
        0.85 + rand() * 0.45, rand(), 2, P, C, S, Ph, T,
      );
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** 06 — WHAT REMAINS: Museum-specimen fossil skeleton on orderly sediment strata (80K / 44K). */
export function sampleFossilStrata(root: THREE.Object3D | null, count: number): CosmosCloud {
  const rand = createSeededRandom(77007);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  const skullVerts: number[] = [];
  if (root) {
    root.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      const name = mesh.name.toLowerCase();
      const posAttr = mesh.geometry.attributes.position as THREE.BufferAttribute | undefined;
      if (!posAttr) return;
      const isTooth = name.includes("tooth");
      for (let v = 0; v < posAttr.count; v += isTooth ? 1 : 2) {
        const vx = posAttr.getX(v); const vy = posAttr.getY(v); const vz = posAttr.getZ(v);
        if (isTooth || (vz > 1.72 && vy > 1.12)) skullVerts.push(vx, vy, vz);
      }
    });
  }
  const numSkullV = Math.floor(skullVerts.length / 3);

  for (let i = 0; i < count; i += 1) {
    const band = rand();
    if (band < 0.26) {
      const seg = Math.floor(rand() * 26);
      const t = (seg + (rand() - 0.5) * 0.58) / 25;
      const isNeural = rand() < 0.3;
      const y = -0.32 + Math.sin(t * Math.PI) * 1.1 + (isNeural ? rand() * 0.28 : (rand() - 0.5) * 0.14);
      put(i, -4.8 + t * 7.6, y, Math.sin(t * 2.2) * 0.32, 0.96, 0.92, 0.82, 1.0 + rand() * 0.65, rand(), 0, P, C, S, Ph, T);
    } else if (band < 0.52) {
      const rib = Math.floor(rand() * 11);
      const t = rand();
      const ang = t * Math.PI;
      const side = rand() > 0.5 ? 1 : -1;
      const rh = 1.56 - Math.abs(rib - 5) * 0.13;
      put(i, -2.0 + rib * 0.4 + (rand() - 0.5) * 0.05, -1.05 + Math.sin(ang) * rh, Math.cos(ang) * 0.9 * side, 0.92, 0.88, 0.76, 0.98 + rand() * 0.6, rand(), 0, P, C, S, Ph, T);
    } else if (band < 0.72 && numSkullV > 0) {
      const vi = Math.floor(rand() * numSkullV) * 3;
      put(
        i, skullVerts[vi + 2] * 1.52 + 0.05, skullVerts[vi + 1] * 1.52 - 2.82, -skullVerts[vi] * 1.52,
        1.0, 0.96, 0.86, 1.15 + rand() * 0.6, rand(), 0, P, C, S, Ph, T,
      );
    } else if (band < 0.8) {
      const a = rand() * Math.PI * 5.5;
      const r = 0.08 + a * 0.056;
      const left = rand() < 0.5;
      put(i, (left ? -4.1 : 4.5) + Math.cos(a) * r, -1.12, (left ? 1.5 : -1.2) + Math.sin(a) * r, 0.94, 0.82, 0.52, 1.15 + rand() * 0.55, rand(), 0, P, C, S, Ph, T);
    } else {
      // Orderly horizontal geological strata lines
      const row = Math.floor(rand() * 18);
      put(i, (rand() - 0.5) * 18.0, -1.18 - row * 0.09, -4.0 + (row / 17) * 9.0, 0.62, 0.56, 0.48, 0.8 + rand() * 0.4, rand(), 0, P, C, S, Ph, T);
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** 07 — REFLECTION: Calm symmetrical concentric ripples & 5 glowing 3D stars (50K / 24K). */
export function sampleReflectionCosmos(count: number): CosmosCloud {
  const rand = createSeededRandom(88008);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  let idx = 0;
  const starsBudget = Math.floor(count * 0.2);
  const perStar = Math.floor(starsBudget / 5);
  for (let s = 0; s < 5; s += 1) {
    const sx = -1.6 + s * 0.8;
    const sy = 2.68 + (s === 2 ? 0.08 : 0);
    for (let k = 0; k < perStar && idx < count; k += 1) {
      const arm = Math.floor(rand() * 5);
      const a0 = -Math.PI / 2 + (arm * Math.PI * 2) / 5;
      const a1 = a0 + Math.PI / 5;
      const t = rand();
      const px = rand() < 0.5
        ? Math.cos(a0) * 0.26 * (1 - t) + Math.cos(a1) * 0.11 * t
        : Math.cos(a1) * 0.11 * (1 - t) + Math.cos(a0 + (Math.PI * 2) / 5) * 0.26 * t;
      const py = rand() < 0.5
        ? Math.sin(a0) * 0.26 * (1 - t) + Math.sin(a1) * 0.11 * t
        : Math.sin(a1) * 0.11 * (1 - t) + Math.sin(a0 + (Math.PI * 2) / 5) * 0.26 * t;
      put(idx, sx + px, sy + py, 0.25, 1.0, 0.86, 0.44, 1.2 + rand() * 0.55, rand(), 11 + s, P, C, S, Ph, T);
      idx += 1;
    }
  }

  while (idx < count) {
    const ring = Math.floor(rand() * 14);
    const r = 1.4 + ring * 0.65;
    const a = rand() * Math.PI * 2;
    const isHalo = rand() < 0.3;
    if (isHalo) {
      put(idx, Math.cos(a) * (4.2 + (ring % 3) * 0.4), Math.sin(a) * 2.75 + 0.1, -2.5, 0.84, 0.68, 0.36, 0.85 + rand() * 0.45, rand(), 0, P, C, S, Ph, T);
    } else {
      put(idx, Math.cos(a) * r, -1.95, Math.sin(a) * r * 0.6, 0.72, 0.62, 0.42, 0.88 + rand() * 0.5, rand(), 2, P, C, S, Ph, T);
    }
    idx += 1;
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}
