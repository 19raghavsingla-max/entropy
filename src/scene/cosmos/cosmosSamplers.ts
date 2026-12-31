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

/** 00 — GENESIS: Vast full-viewport spiral cosmos nebula awakening (160K desktop / 64K mobile). */
export function sampleGenesisUniverse(count: number): CosmosCloud {
  const rand = createSeededRandom(11001);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const pick = rand();
    if (pick < 0.56) {
      // Sweeping 4-arm galactic nebula swirling from bottom-center out across full viewport
      const arm = Math.floor(rand() * 4);
      const r = 0.2 + Math.pow(rand(), 0.72) * 10.5;
      const twist = r * 0.58 + (arm * Math.PI) / 2;
      const spread = (rand() - 0.5) * (0.45 + r * 0.16);
      const x = Math.cos(twist) * r + spread;
      const z = Math.sin(twist) * r * 0.72 + (rand() - 0.5) * 1.4;
      const y = (rand() - 0.5) * (2.6 / (1 + r * 0.22)) - 0.35 + Math.sin(r * 0.55) * 0.35;
      const core = Math.exp(-r * 0.28);
      const emerald = arm % 2 === 1 && rand() < 0.65;
      put(
        i, x, y, z,
        emerald ? 0.18 + core * 0.76 : 0.65 + core * 0.35,
        emerald ? 0.68 + core * 0.28 : 0.48 + core * 0.44,
        emerald ? 0.48 + core * 0.24 : 0.16 + core * 0.42,
        0.78 + core * 1.15 + Math.pow(rand(), 2.2) * 1.5,
        rand(), 0,
        P, C, S, Ph, T,
      );
    } else if (pick < 0.76) {
      // Soft organic glowing nebula core halo (no harsh X/hourglass cone!)
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 1.6 + Math.pow(rand(), 0.6) * 4.4;
      put(
        i,
        Math.sin(phi) * Math.cos(theta) * r * 1.35,
        Math.cos(phi) * r * 0.58 - 0.15,
        Math.sin(phi) * Math.sin(theta) * r * 0.78,
        0.96, 0.78 + rand() * 0.18, 0.34 + rand() * 0.22,
        0.88 + Math.pow(rand(), 1.9) * 1.35,
        rand(), 1,
        P, C, S, Ph, T,
      );
    } else {
      // Full-frame deep cosmic starfield & foreground organic dust covering every corner
      const x = (rand() - 0.5) * 26.0;
      const y = (rand() - 0.5) * 13.0;
      const z = -12.0 + rand() * 18.0;
      const hue = rand();
      put(
        i, x, y, z,
        hue < 0.4 ? 0.98 : hue < 0.75 ? 0.38 : 0.74,
        hue < 0.4 ? 0.82 : hue < 0.75 ? 0.84 : 0.64,
        hue < 0.4 ? 0.46 : hue < 0.75 ? 0.66 : 0.96,
        0.72 + Math.pow(rand(), 2.4) * 2.0,
        rand(), 2,
        P, C, S, Ph, T,
      );
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** 01 — THE LOST WORLD: Full-viewport dense prehistoric jungle (240K / 96K). */
export function sampleLostWorld(count: number): CosmosCloud {
  const rand = createSeededRandom(22002);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  const trees: ReadonlyArray<[number, number, number, number]> = [
    [-6.2, -1.2, 6.2, 2.35],
    [-4.5, -2.8, 5.6, 2.05],
    [-7.8, 0.5, 5.2, 2.0],
    [-3.1, -4.6, 4.9, 1.75],
    [-9.0, -2.4, 5.4, 2.1],
    [-5.4, 1.8, 4.2, 1.55],
    [-2.1, -6.2, 5.2, 1.8],
    [-7.0, -4.8, 5.8, 2.2],
    [6.2, -1.2, 6.3, 2.4],
    [4.6, -2.9, 5.5, 2.05],
    [7.9, 0.4, 5.1, 1.95],
    [3.2, -4.5, 4.9, 1.75],
    [9.1, -2.3, 5.4, 2.15],
    [5.5, 1.7, 4.3, 1.6],
    [2.2, -6.0, 5.1, 1.8],
    [7.2, -4.9, 5.9, 2.2],
  ];

  for (let i = 0; i < count; i += 1) {
    const pick = rand();
    if (pick < 0.45) {
      const [tx, tz, h, rMax] = trees[Math.floor(rand() * trees.length)];
      if (rand() < 0.25) {
        const y = rand() * h * 0.82;
        const bend = Math.sin(y * 0.78) * 0.16 * (tx < 0 ? 1 : -1);
        const a = rand() * Math.PI * 2;
        const r = (0.14 + (1 - y / h) * 0.26) * (0.8 + rand() * 0.25);
        const lit = Math.cos(a - (tx < 0 ? 0.3 : 2.8)) * 0.5 + 0.5;
        put(
          i, tx + bend + Math.cos(a) * r, -1.45 + y, tz + Math.sin(a) * r,
          0.32 + lit * 0.48, 0.26 + lit * 0.32, 0.16 + lit * 0.14,
          1.05 + rand() * 0.9, rand(), 0,
          P, C, S, Ph, T,
        );
      } else {
        const tier = Math.floor(rand() * 5);
        const yBase = h * (0.42 + tier * 0.125);
        const a = rand() * Math.PI * 2;
        const r = Math.pow(rand(), 0.56) * rMax * (1.16 - tier * 0.16);
        const droop = Math.pow(Math.max(0, r / rMax), 1.48) * 0.68;
        const shade = (tier / 4) * 0.52 + rand() * 0.42;
        const warmRim = r / rMax > 0.72 && rand() < 0.36;
        const cyanTip = !warmRim && tier >= 3 && rand() < 0.3;
        put(
          i,
          tx + Math.cos(a) * r,
          -1.45 + yBase - droop + (rand() - 0.5) * 0.2,
          tz + Math.sin(a) * r * 0.9,
          warmRim ? 0.98 : cyanTip ? 0.28 : 0.16 + shade * 0.4,
          warmRim ? 0.84 : cyanTip ? 0.94 : 0.64 + shade * 0.36,
          warmRim ? 0.4 : cyanTip ? 0.9 : 0.34 + shade * 0.32,
          0.92 + Math.pow(rand(), 1.7) * 1.65,
          rand(), 0,
          P, C, S, Ph, T,
        );
      }
    } else if (pick < 0.72) {
      // 32 lush foreground ferns, cycads & mossy undulating forest floor filling bottom edge 100%
      if (rand() < 0.56) {
        const cluster = Math.floor(rand() * 32);
        const cx = -9.6 + (cluster / 31) * 19.2 + (rand() - 0.5) * 0.55;
        const cz = -1.6 + rand() * 6.2;
        const frond = Math.floor(rand() * 8);
        const a = (frond / 8) * Math.PI * 2 + cluster * 0.37;
        const t = rand();
        const leaf = (rand() - 0.5) * 0.26 * (1 - t);
        const fx = cx + Math.cos(a) * t * 1.5 - Math.sin(a) * leaf;
        const fz = cz + Math.sin(a) * t * 1.15 + Math.cos(a) * leaf;
        const fy = -1.48 + Math.sin(t * Math.PI * 0.88) * 0.95;
        const violet = Math.abs(cx) < 4.5 && rand() < 0.28;
        put(
          i, fx, fy, fz,
          violet ? 0.8 + t * 0.18 : 0.18 + t * 0.62,
          violet ? 0.3 + t * 0.24 : 0.64 + t * 0.34,
          violet ? 0.82 + t * 0.16 : 0.24 + t * 0.28,
          0.88 + rand() * 1.25, rand(), 1,
          P, C, S, Ph, T,
        );
      } else {
        const x = (rand() - 0.5) * 22.0;
        const z = -7.2 + rand() * 12.6;
        const mound =
          Math.sin(x * 0.5) * 0.28 +
          Math.cos(z * 0.68) * 0.22 +
          Math.max(0, Math.abs(x) - 2.8) * 0.16;
        const warm = Math.max(0, Math.min(1, 0.36 + mound * 1.1));
        put(
          i, x, -1.56 + mound + (rand() - 0.5) * 0.06, z,
          0.16 + warm * 0.44, 0.36 + warm * 0.42, 0.24 + warm * 0.26,
          0.85 + rand() * 1.18, rand(), 1,
          P, C, S, Ph, T,
        );
      }
    } else if (pick < 0.82) {
      // Distant misty mountain range & waterfall cliff terraces
      if (rand() < 0.55) {
        const x = (rand() - 0.5) * 26.0;
        const z = -9.2 + (rand() - 0.5) * 1.4;
        const peak = Math.abs(Math.sin(x * 0.26)) * 3.8 + Math.cos(x * 0.62) * 0.9 + 0.9;
        const y = -1.4 + Math.pow(rand(), 0.68) * peak;
        put(
          i, x, y, z,
          0.22 + (y / 4.4) * 0.34,
          0.4 + (y / 4.4) * 0.28,
          0.48 + (y / 4.4) * 0.36,
          0.95 + rand() * 1.1, rand(), 2,
          P, C, S, Ph, T,
        );
      } else {
        const side = rand() < 0.5 ? -1 : 1;
        const u = rand();
        const v = rand();
        const x = side * (1.2 + u * 3.8);
        const z = -4.2 + (rand() - 0.5) * 1.4;
        const y = -1.4 + v * (3.0 - u * 0.65) + Math.sin(x * 1.5) * 0.22;
        const rim = v > 0.86 || u < 0.12;
        put(
          i, x, y, z,
          rim ? 0.8 : 0.32 + v * 0.18,
          rim ? 0.64 : 0.3 + v * 0.22,
          rim ? 0.76 : 0.4 + v * 0.24,
          0.95 + rand() * 1.05, rand(), 2,
          P, C, S, Ph, T,
        );
      }
    } else if (pick < 0.85) {
      // 3 soaring pterosaurs
      const bird = Math.floor(rand() * 3);
      const bx = bird === 0 ? 1.4 : bird === 1 ? 3.2 : -2.6;
      const by = bird === 0 ? 3.7 : bird === 1 ? 2.95 : 3.45;
      const bz = bird === 0 ? -3.4 : bird === 1 ? -4.2 : -3.8;
      const w = (rand() - 0.5) * 1.65;
      const wy = Math.sin(Math.abs(w) * 2.2) * 0.2 - Math.abs(w) * 0.08;
      const bzOff = (rand() - 0.5) * (0.28 - Math.abs(w) * 0.12);
      put(i, bx + w, by + wy, bz + bzOff, 1.0, 0.82, 0.5, 1.2 + rand() * 0.85, rand(), 3, P, C, S, Ph, T);
    } else if (pick < 0.9) {
      // True sunlit crescent moon arc (upper-right sky)
      const a = Math.PI * 0.55 + rand() * (Math.PI * 0.9);
      const thick = Math.sin(((a - Math.PI * 0.55) / (Math.PI * 0.9)) * Math.PI);
      const r = 1.95 - rand() * thick * 0.65;
      const edge = 0.55 + (1 - (1.95 - r) / 0.65) * 0.45;
      put(
        i,
        3.85 + Math.cos(a) * r,
        3.25 + Math.sin(a) * r,
        -7.0 + (rand() - 0.5) * 0.14,
        0.74 * edge + 0.24, 0.66 * edge + 0.24, 0.96 * edge + 0.04,
        1.1 + edge * 1.15, rand(), 4,
        P, C, S, Ph, T,
      );
    } else {
      // Dense starry upper atmosphere & floating spores
      const x = (rand() - 0.5) * 28.0;
      const y = -0.8 + rand() * 10.5;
      const z = -12.0 + rand() * 14.0;
      const warm = rand() > 0.5;
      put(
        i, x, y, z,
        warm ? 0.98 : 0.64, warm ? 0.86 : 0.86, warm ? 0.54 : 0.98,
        0.7 + Math.pow(rand(), 2.5) * 1.95, rand(), 5,
        P, C, S, Ph, T,
      );
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** Natural multi-stream curved waterfall pouring into a wide meandering mirror river (60K / 24K). */
export function sampleWaterfallAndRiver(count: number): CosmosCloud {
  const rand = createSeededRandom(33003);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    if (rand() < 0.44) {
      // Organic split multi-ribbon cascade (NOT a rigid rectangle!)
      const ribbon = rand() < 0.35 ? -0.95 : rand() < 0.72 ? 0.0 : 0.92;
      const x = ribbon + (rand() - 0.5) * (0.58 + rand() * 0.22);
      const y = 1.95 - Math.abs(ribbon) * 0.28 + (rand() - 0.5) * 0.14;
      const z = -3.7 + Math.abs(ribbon) * 0.18 + (rand() - 0.5) * 0.25;
      const foam = Math.abs(x - ribbon) > 0.2 || rand() < 0.26;
      put(
        i, x, y, z,
        foam ? 0.9 : 0.42 + rand() * 0.38,
        foam ? 0.86 : 0.86 + rand() * 0.14,
        1.0,
        1.05 + rand() * 1.45, rand(), 1,
        P, C, S, Ph, T,
      );
    } else {
      // Wide meandering mirror river across bottom foreground with amber sunlit shimmer
      const z = -3.8 + rand() * 9.8;
      const bend = Math.sin(z * 0.48) * 1.45;
      const width = 2.8 + (z + 3.8) * 0.58;
      const x = bend + (rand() - 0.5) * width * 2.0;
      const glint = Math.exp(-(x - bend) * (x - bend) * 0.25) * 0.95;
      put(
        i, x, -1.42 + (rand() - 0.5) * 0.025, z,
        0.24 + glint * 0.76,
        0.54 + glint * 0.36,
        0.88 + glint * 0.1,
        0.95 + rand() * 1.35 + glint * 0.95, rand(), 2,
        P, C, S, Ph, T,
      );
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** 02 — FOOTPRINTS: Sculpted bronze/ochre canyon floor with 3 organic theropod tracks (140K / 56K). */
export function sampleFootprintLandscape(count: number): CosmosCloud {
  const rand = createSeededRandom(44004);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  const tracks: ReadonlyArray<[number, number, number, number]> = [
    [-2.4, 1.85, -0.24, 1.08],
    [0.55, -0.05, 0.16, 1.2],
    [-1.2, -2.55, -0.18, 0.96],
  ];

  for (let i = 0; i < count; i += 1) {
    if (i < count * 0.36) {
      // Organic tapered toes + claw tips + raised mud displacement rims
      const [px, pz, rot, sc] = tracks[i % tracks.length];
      const part = rand();
      let lx = 0;
      let lz = 0;
      let isRim = false;
      if (part < 0.34) {
        const t = rand();
        const halfW = (0.34 - Math.pow(t, 1.3) * 0.32) * (0.75 + Math.sin(t * Math.PI) * 0.35);
        isRim = rand() < 0.45;
        lx = isRim ? (rand() < 0.5 ? -1 : 1) * halfW : (rand() - 0.5) * 2 * halfW;
        lz = -0.05 + t * 1.55;
      } else if (part < 0.58) {
        const t = rand();
        const halfW = (0.26 - Math.pow(t, 1.35) * 0.24);
        isRim = rand() < 0.45;
        lx = -0.28 - t * 0.78 + (isRim ? (rand() < 0.5 ? -1 : 1) * halfW : (rand() - 0.5) * 2 * halfW);
        lz = 0.08 + t * 1.08;
      } else if (part < 0.82) {
        const t = rand();
        const halfW = (0.26 - Math.pow(t, 1.35) * 0.24);
        isRim = rand() < 0.45;
        lx = 0.28 + t * 0.78 + (isRim ? (rand() < 0.5 ? -1 : 1) * halfW : (rand() - 0.5) * 2 * halfW);
        lz = 0.08 + t * 1.08;
      } else {
        const a = rand() * Math.PI * 2;
        const r = Math.pow(rand(), 0.45) * 0.52;
        isRim = r > 0.4;
        lx = Math.cos(a) * r;
        lz = -0.46 + Math.sin(a) * r * 0.82;
      }
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      put(
        i,
        px + (lx * c - lz * s) * sc,
        (isRim ? -0.92 : -1.16) + (rand() - 0.5) * 0.05,
        pz + (lx * s + lz * c) * sc,
        isRim ? 1.0 : 0.72,
        isRim ? 0.76 + rand() * 0.2 : 0.36 + rand() * 0.16,
        isRim ? 0.26 + rand() * 0.18 : 0.12,
        isRim ? 1.35 + rand() * 1.25 : 0.85 + rand() * 0.9,
        rand(), 1,
        P, C, S, Ph, T,
      );
    } else if (i < count * 0.88) {
      const x = (rand() - 0.5) * 22.0;
      const z = (rand() - 0.5) * 15.0;
      const ridge =
        Math.sin(x * 0.62) * 0.3 +
        Math.cos(z * 0.52) * 0.24 +
        Math.sin((x + z) * 0.34) * 0.18;
      const warm = Math.max(0, Math.min(1, 0.5 + ridge * 1.6));
      put(
        i, x, -1.12 + ridge, z,
        0.54 + warm * 0.44, 0.28 + warm * 0.28, 0.09 + warm * 0.14,
        0.82 + rand() * 1.22, rand(), 0,
        P, C, S, Ph, T,
      );
    } else {
      // Atmospheric amber dust clouds drifting across upper sky
      put(
        i,
        (rand() - 0.5) * 20.0,
        -0.5 + rand() * 6.5,
        (rand() - 0.5) * 12.0,
        0.96, 0.68, 0.28,
        0.85 + Math.pow(rand(), 2.1) * 1.85, rand(), 0,
        P, C, S, Ph, T,
      );
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** 03/04 — Ultra-dense 240K volumetric rim-lit particle T-Rex sampled purely from GLB. */
export function sampleTRexVolume(root: THREE.Object3D, count: number): CosmosCloud {
  const rand = createSeededRandom(55005);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  const triangles: Array<{
    a: THREE.Vector3;
    b: THREE.Vector3;
    c: THREE.Vector3;
    normal: THREE.Vector3;
    area: number;
    tag: number;
  }> = [];

  root.updateMatrixWorld(true);
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const cosY = Math.cos(0.24);
  const sinY = Math.sin(0.24);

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
      const tag = isEye
        ? 2
        : isTooth
          ? 5
          : midZ > 2.7 && midY > 1.72
            ? 1
            : midZ > -0.35 && midY > 1.05
              ? 3
              : 4;

      for (const v of [vA, vB, vC]) {
        const rx = v.x * cosY + v.z * sinY;
        const rz = -v.x * sinY + v.z * cosY;
        v.set(rx, v.y - 1.32, rz + 0.2);
      }

      ab.subVectors(vB, vA);
      ac.subVectors(vC, vA);
      const normal = new THREE.Vector3().crossVectors(ab, ac);
      const area = normal.length() * 0.5;
      if (area < 1e-6) continue;
      normal.normalize();
      triangles.push({
        a: vA.clone(), b: vB.clone(), c: vC.clone(), normal,
        area: isEye ? area * 60 : isTooth ? area * 9.0 : area,
        tag,
      });
    }
  });

  if (triangles.length === 0) return { geometry: makeGeo(P, C, S, Ph, T), count: 0 };

  let totalArea = 0;
  const cdf = new Float32Array(triangles.length);
  for (let i = 0; i < triangles.length; i += 1) {
    totalArea += triangles[i].area;
    cdf[i] = totalArea;
  }

  const keyDir = new THREE.Vector3(0.42, 0.88, 0.4).normalize();
  const sideDir = new THREE.Vector3(0.95, 0.12, 0.18).normalize();
  const bodyCount = Math.floor(count * 0.86);

  for (let i = 0; i < count; i += 1) {
    if (i < bodyCount) {
      const target = rand() * totalArea;
      let lo = 0;
      let hi = triangles.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cdf[mid] < target) lo = mid + 1;
        else hi = mid;
      }
      const tri = triangles[lo];
      let u = rand();
      let v = rand();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const w = 1 - u - v;
      // Subtle volumetric interior sampling for solid sculptural mass (never thin wireframe!)
      const vol = tri.tag === 2 || tri.tag === 5 ? 0 : rand() < 0.22 ? -rand() * 0.14 : 0;
      const x = tri.a.x * w + tri.b.x * u + tri.c.x * v + tri.normal.x * vol;
      const y = tri.a.y * w + tri.b.y * u + tri.c.y * v + tri.normal.y * vol;
      const z = tri.a.z * w + tri.b.z * u + tri.c.z * v + tri.normal.z * vol;

      if (tri.tag === 2) {
        put(i, x, y, z, 1.0, 0.82, 0.22, 1.55 + rand() * 0.75, rand(), 2, P, C, S, Ph, T);
      } else if (tri.tag === 5) {
        put(i, x, y, z, 1.0, 0.96, 0.86, 1.2 + rand() * 0.45, rand(), 5, P, C, S, Ph, T);
      } else {
        const rim = Math.pow(Math.max(0, 1 - Math.abs(tri.normal.dot(sideDir))), 1.72);
        const top = Math.max(0, tri.normal.dot(keyDir));
        const lit = Math.min(1, rim * 0.98 + top * 0.65);
        put(
          i, x, y, z,
          0.22 + lit * 0.78,
          0.05 + Math.pow(lit, 1.35) * 0.74,
          0.05 + Math.pow(lit, 2.2) * 0.34,
          0.74 + lit * 0.84 + Math.pow(rand(), 2.3) * 0.82,
          rand(), tri.tag,
          P, C, S, Ph, T,
        );
      }
    } else {
      const a = rand() * Math.PI * 2;
      const rad = 0.8 + rand() * 5.8;
      put(
        i,
        Math.cos(a) * rad * 0.72, -1.25 + rand() * 3.2, Math.sin(a) * rad,
        1.0, 0.56 + rand() * 0.34, 0.14 + rand() * 0.14,
        0.92 + Math.pow(rand(), 1.9) * 1.8, rand(), 6,
        P, C, S, Ph, T,
      );
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** 05 — EXTINCTION: Jagged cratered meteor, blazing tail, shockwave ring & ash storm (110K / 44K). */
export function sampleExtinctionStorm(count: number): CosmosCloud {
  const rand = createSeededRandom(66006);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const pick = rand();
    if (pick < 0.22) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const crag =
        Math.sin(phi * 5.0 + theta * 3.0) * 0.16 +
        Math.cos(phi * 8.0 - theta * 6.0) * 0.1 +
        Math.sin(theta * 11.0) * 0.06;
      const r = Math.max(0.42, 0.86 + crag) * Math.pow(rand(), 0.22);
      const x = 1.65 + Math.sin(phi) * Math.cos(theta) * r;
      const y = 2.65 + Math.cos(phi) * r * 0.9;
      const z = -3.4 + Math.sin(phi) * Math.sin(theta) * r;
      const hot = Math.max(0, -Math.cos(phi) * 0.65 - Math.cos(theta) * 0.35);
      put(
        i, x, y, z,
        0.96 + hot * 0.04, 0.36 + hot * 0.6, 0.12 + hot * 0.56,
        1.12 + rand() * 1.15, rand(), 0,
        P, C, S, Ph, T,
      );
    } else if (pick < 0.56) {
      const t = Math.pow(rand(), 0.82);
      const spread = 0.26 + t * 2.25;
      put(
        i,
        1.85 + t * 6.5 + (rand() - 0.5) * spread,
        2.8 + t * 4.4 + (rand() - 0.5) * spread,
        -3.5 - t * 2.4 + (rand() - 0.5) * spread,
        1.0, 0.84 - t * 0.54, 0.44 - t * 0.3,
        0.9 + (1 - t) * 1.35 + rand() * 0.7, rand(), 1,
        P, C, S, Ph, T,
      );
    } else if (pick < 0.66) {
      // Concentric glowing violet/magenta atmospheric shockwave ring
      const a = rand() * Math.PI * 2;
      const r = 2.8 + (rand() - 0.5) * 0.48;
      put(
        i,
        1.6 + Math.cos(a) * r,
        2.6 + Math.sin(a) * r * 0.65,
        -3.8 + (rand() - 0.5) * 0.6,
        0.86, 0.32, 0.76,
        1.0 + rand() * 1.1, rand(), 2,
        P, C, S, Ph, T,
      );
    } else {
      // Dense billowing crimson/violet ash clouds & volcanic ground glow across entire viewport
      const x = (rand() - 0.5) * 22.0;
      const y = -2.2 + Math.pow(rand(), 0.75) * 9.0;
      const z = -6.5 + rand() * 11.0;
      const violet = rand() > 0.45;
      put(
        i, x, y, z,
        violet ? 0.66 + rand() * 0.24 : 0.98,
        violet ? 0.2 + rand() * 0.14 : 0.3 + rand() * 0.3,
        violet ? 0.76 + rand() * 0.22 : 0.12 + rand() * 0.12,
        0.82 + Math.pow(rand(), 2.0) * 1.68, rand(), 1,
        P, C, S, Ph, T,
      );
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** 06 — WHAT REMAINS: Full GLB skull + segmented vertebrae + 11 ribs + ammonites + strata (90K / 36K). */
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
        const vx = posAttr.getX(v);
        const vy = posAttr.getY(v);
        const vz = posAttr.getZ(v);
        if (isTooth || (vz > 1.72 && vy > 1.12)) {
          skullVerts.push(vx, vy, vz);
        }
      }
    });
  }
  const numSkullV = Math.floor(skullVerts.length / 3);

  for (let i = 0; i < count; i += 1) {
    const band = rand();
    if (band < 0.28) {
      // 26 distinct segmented vertebrae with neural spines
      const seg = Math.floor(rand() * 26);
      const t = (seg + (rand() - 0.5) * 0.6) / 25;
      const x = -5.0 + t * 7.8;
      const isNeural = rand() < 0.3;
      const y = -0.35 + Math.sin(t * Math.PI) * 1.12 + (isNeural ? rand() * 0.3 : (rand() - 0.5) * 0.14);
      const z = Math.sin(t * 2.4) * 0.4 + (rand() - 0.5) * 0.14;
      put(i, x, y, z, 0.98, 0.94, 0.84, 1.05 + rand() * 0.9, rand(), 0, P, C, S, Ph, T);
    } else if (band < 0.54) {
      // 11 anatomical curved rib arches
      const rib = Math.floor(rand() * 11);
      const t = rand();
      const arch = t * Math.PI;
      const side = rand() > 0.5 ? 1 : -1;
      const rHeight = 1.62 - Math.abs(rib - 5) * 0.13;
      put(
        i,
        -2.1 + rib * 0.42 + (rand() - 0.5) * 0.06,
        -1.08 + Math.sin(arch) * rHeight,
        Math.cos(arch) * 0.98 * side + (rand() - 0.5) * 0.06,
        0.92 + rand() * 0.08, 0.88 + rand() * 0.06, 0.76 + rand() * 0.08,
        1.0 + rand() * 0.85, rand(), 0,
        P, C, S, Ph, T,
      );
    } else if (band < 0.74 && numSkullV > 0) {
      const vi = Math.floor(rand() * numSkullV) * 3;
      const sx = skullVerts[vi] * 1.54;
      const sy = skullVerts[vi + 1] * 1.54;
      const sz = skullVerts[vi + 2] * 1.54;
      put(
        i, sz + 0.05, sy - 2.85, -sx + (rand() - 0.5) * 0.04,
        1.0, 0.96, 0.86, 1.25 + rand() * 0.8, rand(), 0,
        P, C, S, Ph, T,
      );
    } else if (band < 0.8) {
      const a = rand() * Math.PI * 5.5;
      const r = 0.08 + a * 0.06;
      const left = rand() < 0.5;
      put(
        i,
        (left ? -4.2 : 4.6) + Math.cos(a) * r,
        -1.15 + (rand() - 0.5) * 0.04,
        (left ? 1.6 : -1.2) + Math.sin(a) * r,
        0.96, 0.82, 0.52, 1.28 + rand() * 0.72, rand(), 0,
        P, C, S, Ph, T,
      );
    } else {
      const skyDust = rand() < 0.34;
      put(
        i,
        (rand() - 0.5) * 22.0,
        skyDust ? -0.4 + rand() * 6.8 : -1.2 + (rand() - 0.5) * 0.16,
        (rand() - 0.5) * 12.0,
        rand() > 0.68 ? 0.88 : 0.48,
        rand() > 0.68 ? 0.78 : 0.46,
        rand() > 0.68 ? 0.54 : 0.44,
        0.82 + rand() * 1.18, rand(), 0,
        P, C, S, Ph, T,
      );
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** 07 — REFLECTION: Serene circular starlight arena, horizontal mirror pool & 5 3D particle stars (60K / 24K). */
export function sampleReflectionCosmos(count: number): CosmosCloud {
  const rand = createSeededRandom(88008);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  let idx = 0;

  // 5 sculpted glowing 3D particle stars arching cleanly above the integrated reflection UI
  const starsBudget = Math.floor(count * 0.18);
  const perStar = Math.floor(starsBudget / 5);
  for (let s = 0; s < 5; s += 1) {
    const sx = -1.6 + s * 0.8;
    const sy = 2.62 + (s === 2 ? 0.1 : 0);
    for (let k = 0; k < perStar && idx < count; k += 1) {
      const arm = Math.floor(rand() * 5);
      const a0 = -Math.PI / 2 + (arm * Math.PI * 2) / 5;
      const a1 = a0 + Math.PI / 5;
      const edge = rand();
      const rOut = 0.28;
      const rIn = 0.12;
      const t = rand();
      const px =
        edge < 0.5
          ? Math.cos(a0) * rOut * (1 - t) + Math.cos(a1) * rIn * t
          : Math.cos(a1) * rIn * (1 - t) + Math.cos(a0 + (Math.PI * 2) / 5) * rOut * t;
      const py =
        edge < 0.5
          ? Math.sin(a0) * rOut * (1 - t) + Math.sin(a1) * rIn * t
          : Math.sin(a1) * rIn * (1 - t) + Math.sin(a0 + (Math.PI * 2) / 5) * rOut * t;
      const fill = rand() < 0.45 ? rand() : 1.0;
      put(
        idx, sx + px * fill, sy + py * fill, 0.25 + (rand() - 0.5) * 0.03,
        1.0, 0.86, 0.44, 1.3 + rand() * 0.85, rand(), 11 + s,
        P, C, S, Ph, T,
      );
      idx += 1;
    }
  }

  // Serene horizontal mirror pool across the entire bottom edge + glowing golden orbital halo
  while (idx < count) {
    const pick = rand();
    if (pick < 0.46) {
      const x = (rand() - 0.5) * 20.0;
      const z = -4.0 + rand() * 9.5;
      const glint = Math.exp(-x * x * 0.08) * 0.82;
      put(
        idx, x, -2.0 + (rand() - 0.5) * 0.03, z,
        0.38 + glint * 0.62,
        0.36 + glint * 0.46,
        0.54 + glint * 0.08,
        0.88 + rand() * 1.35 + glint * 0.7, rand(), 2,
        P, C, S, Ph, T,
      );
    } else if (pick < 0.78) {
      const a = rand() * Math.PI * 2;
      const r = 3.2 + Math.pow(rand(), 0.55) * 5.8;
      put(
        idx,
        Math.cos(a) * r,
        Math.sin(a) * r * 0.56 + 0.15,
        -2.2 + (rand() - 0.5) * 2.8,
        0.94, 0.76 + rand() * 0.2, 0.36 + rand() * 0.24,
        0.78 + Math.pow(rand(), 2.0) * 1.55, rand(), 0,
        P, C, S, Ph, T,
      );
    } else {
      put(
        idx,
        (rand() - 0.5) * 24.0,
        (rand() - 0.5) * 11.0,
        -8.0 + rand() * 10.0,
        0.98, 0.88, 0.62,
        0.72 + Math.pow(rand(), 2.4) * 1.85, rand(), 0,
        P, C, S, Ph, T,
      );
    }
    idx += 1;
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}
