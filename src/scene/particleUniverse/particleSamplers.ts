import * as THREE from "three";
import { createSeededRandom } from "@/scene/materials/storybookTextures";

export interface ParticleCloudData {
  geometry: THREE.BufferGeometry;
  count: number;
}

function buildGeometry(
  positions: Float32Array,
  colors: Float32Array,
  sizes: Float32Array,
  phases: Float32Array,
  tags: Float32Array,
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  geo.setAttribute("aTag", new THREE.BufferAttribute(tags, 1));
  geo.computeBoundingSphere();
  return geo;
}

function writePt(
  i: number,
  x: number,
  y: number,
  z: number,
  r: number,
  g: number,
  b: number,
  size: number,
  phase: number,
  tag: number,
  P: Float32Array,
  C: Float32Array,
  S: Float32Array,
  Ph: Float32Array,
  T: Float32Array,
): void {
  const i3 = i * 3;
  P[i3] = x;
  P[i3 + 1] = y;
  P[i3 + 2] = z;
  C[i3] = r;
  C[i3 + 1] = g;
  C[i3 + 2] = b;
  S[i] = size;
  Ph[i] = phase;
  T[i] = tag;
}

/**
 * 1) Monumental 100% particle-built book (180K desktop / 72K mobile).
 * Thick cover boards, 12 fanned page-edge sheets, arched curved wings, glowing spine seam, rising gold dust.
 */
export function sampleParticleBook(count: number): ParticleCloudData {
  const rand = createSeededRandom(10101);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const pick = rand();
    const side = rand() < 0.5 ? -1 : 1;

    if (pick < 0.48) {
      // High-density curved wing pages with ornamental inner line filigree
      const u = rand();
      const v = (rand() - 0.5) * 2.0;
      const x = side * (0.06 + u * 6.0);
      const z = v * 3.35;
      const border = Math.abs(u - 0.89) < 0.02 || Math.abs(Math.abs(v) - 0.86) < 0.02;
      const wave = Math.sin(u * 16.0 + Math.abs(v) * 4.5) * 0.04;
      const y = -0.18 + wave + (rand() - 0.5) * 0.04;
      const lum = border ? 1.0 : 0.34 + u * 0.44 + (1 - Math.abs(v)) * 0.2;
      writePt(
        i,
        x, y, z,
        0.5 + lum * 0.5,
        0.34 + lum * 0.48,
        0.1 + lum * 0.28,
        border ? 1.85 + rand() * 0.9 : 0.72 + Math.pow(rand(), 2.2) * 1.45,
        rand(), 0,
        P, C, S, Ph, T,
      );
    } else if (pick < 0.67) {
      // 12 fanned layered page-edge sheets for sculptural book thickness
      const layer = Math.floor(rand() * 12);
      const lt = layer / 11;
      const u = 0.05 + rand() * 0.95;
      const isFront = rand() < 0.74;
      const z = isFront ? 3.35 - lt * 0.08 : (rand() - 0.5) * 6.7;
      const x = isFront ? side * (0.06 + u * (6.0 - lt * 0.22)) : side * (6.06 - lt * 0.24);
      const y = -0.22 - lt * 0.68 + (rand() - 0.5) * 0.02;
      const gold = 0.5 + (1 - lt) * 0.48;
      writePt(
        i,
        x, y, z,
        0.6 + gold * 0.4,
        0.42 + gold * 0.4,
        0.16 + gold * 0.2,
        0.95 + rand() * 0.9,
        rand(), 2,
        P, C, S, Ph, T,
      );
    } else if (pick < 0.76) {
      // Concentrated glowing gold perimeter edge lines
      const seg = rand();
      let x = 0;
      let z = 0;
      if (seg < 0.46) {
        x = side * (0.05 + rand() * 6.02);
        z = rand() < 0.5 ? 3.36 : -3.36;
      } else {
        x = side * 6.08;
        z = (rand() - 0.5) * 6.72;
      }
      writePt(
        i,
        x, -0.16 + (rand() - 0.5) * 0.04, z,
        1.0, 0.86 + rand() * 0.12, 0.46 + rand() * 0.22,
        1.55 + rand() * 1.1,
        rand(), 4,
        P, C, S, Ph, T,
      );
    } else if (pick < 0.83) {
      // Glowing spine binding & raised embossed bands
      const z = (rand() - 0.5) * 6.8;
      const band = Math.abs(Math.sin(z * 1.85)) > 0.91;
      const x = (rand() - 0.5) * (band ? 0.48 : 0.24);
      const y = -0.18 - rand() * 0.74;
      writePt(
        i,
        x, y, z,
        1.0, band ? 0.9 : 0.76, band ? 0.54 : 0.34,
        band ? 1.9 + rand() * 0.9 : 1.1 + rand() * 0.85,
        rand(), 1,
        P, C, S, Ph, T,
      );
    } else {
      // Rich cosmic gold stardust pool filling upper & lower margins of CH.00!
      const isFloorDust = rand() < 0.48;
      const x = (rand() - 0.5) * 18.0;
      const z = (rand() - 0.5) * 9.0;
      const y = isFloorDust ? -2.2 + rand() * 2.0 : -0.3 + rand() * 2.2;
      const bright = rand() > 0.4;
      writePt(
        i,
        x, y, z,
        bright ? 1.0 : 0.78,
        bright ? 0.82 : 0.54,
        bright ? 0.44 : 0.22,
        0.78 + Math.pow(rand(), 1.9) * 1.75,
        rand(), 3,
        P, C, S, Ph, T,
      );
    }
  }

  return { geometry: buildGeometry(P, C, S, Ph, T), count };
}

/**
 * 2) Full-frame prehistoric particle ecosystem (220K desktop / 88K mobile).
 * 12 conifers, 22 foreground fern clusters, distant mountains, cliffs, pterosaurs, visible crescent moon, cosmic starfield.
 */
export function sampleAncientWorld(count: number): ParticleCloudData {
  const rand = createSeededRandom(20202);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  const trees: ReadonlyArray<[number, number, number, number]> = [
    [-5.8, -1.5, 5.9, 2.25],
    [-4.2, -2.9, 5.3, 1.95],
    [-7.3, 0.4, 4.9, 1.9],
    [-2.9, -4.6, 4.6, 1.65],
    [-8.4, -2.2, 5.1, 2.0],
    [-5.1, 1.4, 4.0, 1.5],
    [5.9, -1.5, 6.0, 2.3],
    [4.3, -3.0, 5.2, 1.95],
    [7.4, 0.3, 4.8, 1.85],
    [3.0, -4.5, 4.7, 1.7],
    [8.5, -2.1, 5.1, 2.05],
    [5.2, 1.3, 4.1, 1.5],
  ];

  for (let i = 0; i < count; i += 1) {
    const pick = rand();

    if (pick < 0.46) {
      // Sculptural ancient conifers (twisted trunks + radiating limbs + vibrant emerald/cyan/gold canopies)
      const [tx, tz, h, rMax] = trees[Math.floor(rand() * trees.length)];
      if (rand() < 0.27) {
        const y = rand() * h * 0.8;
        const bend = Math.sin(y * 0.8) * 0.16 * (tx < 0 ? 1 : -1);
        const a = rand() * Math.PI * 2;
        const r = (0.14 + (1 - y / h) * 0.24) * (0.78 + rand() * 0.26);
        const lit = Math.cos(a - (tx < 0 ? 0.35 : 2.8)) * 0.5 + 0.5;
        writePt(
          i,
          tx + bend + Math.cos(a) * r,
          -1.25 + y,
          tz + Math.sin(a) * r,
          0.32 + lit * 0.46,
          0.26 + lit * 0.3,
          0.16 + lit * 0.14,
          1.05 + rand() * 0.9,
          rand(), 0,
          P, C, S, Ph, T,
        );
      } else {
        const tier = Math.floor(rand() * 5);
        const yBase = h * (0.44 + tier * 0.12);
        const a = rand() * Math.PI * 2;
        const r = Math.pow(rand(), 0.56) * rMax * (1.14 - tier * 0.16);
        const droop = Math.pow(Math.max(0, r / rMax), 1.5) * 0.65;
        const shade = (tier / 4) * 0.5 + rand() * 0.45;
        const warmRim = r / rMax > 0.72 && rand() < 0.38;
        const cyanTip = !warmRim && tier >= 3 && rand() < 0.28;
        writePt(
          i,
          tx + Math.cos(a) * r,
          -1.25 + yBase - droop + (rand() - 0.5) * 0.18,
          tz + Math.sin(a) * r * 0.9,
          warmRim ? 0.98 : cyanTip ? 0.32 : 0.18 + shade * 0.42,
          warmRim ? 0.84 : cyanTip ? 0.92 : 0.64 + shade * 0.36,
          warmRim ? 0.4 : cyanTip ? 0.88 : 0.36 + shade * 0.32,
          0.95 + Math.pow(rand(), 1.7) * 1.65,
          rand(), 0,
          P, C, S, Ph, T,
        );
      }
    } else if (pick < 0.7) {
      // 22 foreground fern clusters + mossy undulating terrain filling 100% of the bottom edge!
      if (rand() < 0.58) {
        const cluster = Math.floor(rand() * 22);
        const cx = -8.2 + (cluster / 21) * 16.4 + (rand() - 0.5) * 0.55;
        const cz = -1.2 + rand() * 4.8;
        const frond = Math.floor(rand() * 8);
        const a = (frond / 8) * Math.PI * 2 + cluster * 0.31;
        const t = rand();
        const leaf = (rand() - 0.5) * 0.24 * (1 - t);
        const fx = cx + Math.cos(a) * t * 1.45 - Math.sin(a) * leaf;
        const fz = cz + Math.sin(a) * t * 1.1 + Math.cos(a) * leaf;
        const fy = -1.32 + Math.sin(t * Math.PI * 0.88) * 0.88;
        const violetAccent = Math.abs(cx) < 4.2 && rand() < 0.3;
        writePt(
          i,
          fx, fy, fz,
          violetAccent ? 0.78 + t * 0.2 : 0.2 + t * 0.62,
          violetAccent ? 0.3 + t * 0.24 : 0.62 + t * 0.34,
          violetAccent ? 0.78 + t * 0.22 : 0.26 + t * 0.26,
          0.9 + rand() * 1.25,
          rand(), 1,
          P, C, S, Ph, T,
        );
      } else {
        const x = (rand() - 0.5) * 18.0;
        const z = -6.0 + rand() * 10.0;
        const mound =
          Math.sin(x * 0.52) * 0.26 +
          Math.cos(z * 0.72) * 0.2 +
          Math.max(0, Math.abs(x) - 2.6) * 0.16;
        const warm = Math.max(0, Math.min(1, 0.36 + mound * 1.15));
        writePt(
          i,
          x, -1.42 + mound + (rand() - 0.5) * 0.06, z,
          0.18 + warm * 0.48,
          0.34 + warm * 0.42,
          0.26 + warm * 0.24,
          0.85 + rand() * 1.15,
          rand(), 1,
          P, C, S, Ph, T,
        );
      }
    } else if (pick < 0.79) {
      // Distant cliff terraces & prehistoric mountain ridge silhouettes
      const isMountain = rand() < 0.48;
      if (isMountain) {
        const x = (rand() - 0.5) * 22.0;
        const z = -8.5 + (rand() - 0.5) * 1.2;
        const peak =
          Math.abs(Math.sin(x * 0.28)) * 3.4 +
          Math.cos(x * 0.65) * 0.9 +
          0.8;
        const y = -1.2 + Math.pow(rand(), 0.7) * peak;
        writePt(
          i,
          x, y, z,
          0.22 + (y / 4.2) * 0.36,
          0.36 + (y / 4.2) * 0.28,
          0.46 + (y / 4.2) * 0.34,
          0.95 + rand() * 1.05,
          rand(), 2,
          P, C, S, Ph, T,
        );
      } else {
        const side = rand() < 0.5 ? -1 : 1;
        const u = rand();
        const v = rand();
        const x = side * (1.2 + u * 3.6);
        const z = -4.2 + (rand() - 0.5) * 1.3;
        const y = -1.2 + v * (2.8 - u * 0.6) + Math.sin(x * 1.5) * 0.22;
        const rim = v > 0.85 || u < 0.12;
        writePt(
          i,
          x, y, z,
          rim ? 0.78 : 0.34 + v * 0.18,
          rim ? 0.62 : 0.3 + v * 0.2,
          rim ? 0.74 : 0.38 + v * 0.22,
          0.95 + rand() * 1.05,
          rand(), 2,
          P, C, S, Ph, T,
        );
      }
    } else if (pick < 0.82) {
      // Soaring particle pterosaurs
      const bird = Math.floor(rand() * 3);
      const bx = bird === 0 ? 1.8 : bird === 1 ? 3.5 : -2.2;
      const by = bird === 0 ? 3.85 : bird === 1 ? 3.15 : 3.55;
      const bz = bird === 0 ? -3.4 : bird === 1 ? -4.2 : -3.8;
      const w = (rand() - 0.5) * 1.55;
      const wy = Math.sin(Math.abs(w) * 2.2) * 0.18 - Math.abs(w) * 0.08;
      const bzOff = (rand() - 0.5) * (0.28 - Math.abs(w) * 0.12);
      writePt(
        i,
        bx + w, by + wy, bz + bzOff,
        1.0, 0.78, 0.48,
        1.2 + rand() * 0.85,
        rand(), 3,
        P, C, S, Ph, T,
      );
    } else if (pick < 0.88) {
      // Crisp lit crescent moon arc (only the sunlit western crescent — never a hollow ring!)
      const a = (Math.PI * 0.55) + rand() * (Math.PI * 0.9);
      const thick = Math.sin(((a - Math.PI * 0.55) / (Math.PI * 0.9)) * Math.PI);
      const r = 1.92 - rand() * thick * 0.62;
      const edge = 0.55 + (1 - (1.92 - r) / 0.62) * 0.45;
      writePt(
        i,
        3.65 + Math.cos(a) * r,
        3.15 + Math.sin(a) * r,
        -6.8 + (rand() - 0.5) * 0.16,
        0.72 * edge + 0.24,
        0.64 * edge + 0.24,
        0.96 * edge + 0.04,
        1.1 + edge * 1.15,
        rand(), 4,
        P, C, S, Ph, T,
      );
    } else {
      // Dense cosmic starfield & atmospheric micro-mist across the entire sky
      const x = (rand() - 0.5) * 26.0;
      const y = -0.8 + rand() * 9.5;
      const z = -11.5 + rand() * 12.0;
      const warm = rand() > 0.52;
      writePt(
        i,
        x, y, z,
        warm ? 0.98 : 0.66,
        warm ? 0.86 : 0.82,
        warm ? 0.58 : 0.98,
        0.72 + Math.pow(rand(), 2.6) * 1.9,
        rand(), 5,
        P, C, S, Ph, T,
      );
    }
  }

  return { geometry: buildGeometry(P, C, S, Ph, T), count };
}

/**
 * 3) Cascading cyan/lavender particle waterfall & mirror river reflection (60K desktop / 24K mobile).
 */
export function sampleWaterfallAndRiver(count: number): ParticleCloudData {
  const rand = createSeededRandom(30303);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    if (rand() < 0.48) {
      const x = -1.15 + rand() * 2.3 + (rand() - 0.5) * 0.14;
      const y = 1.75 - rand() * 0.18;
      const z = -3.8 + rand() * 0.36;
      const mist = Math.abs(x) > 0.78 || rand() < 0.28;
      writePt(
        i,
        x, y, z,
        mist ? 0.86 : 0.48 + rand() * 0.36,
        mist ? 0.84 : 0.86 + rand() * 0.14,
        1.0,
        1.1 + rand() * 1.4,
        rand(), 1,
        P, C, S, Ph, T,
      );
    } else {
      const x = (rand() - 0.5) * 10.5;
      const z = -3.8 + rand() * 7.6;
      const y = -1.26 + (rand() - 0.5) * 0.025;
      const glint = Math.exp(-x * x * 0.32) * 0.95;
      writePt(
        i,
        x, y, z,
        0.34 + glint * 0.66,
        0.58 + glint * 0.34,
        0.88 + glint * 0.1,
        1.05 + rand() * 1.35 + glint * 0.95,
        rand(), 2,
        P, C, S, Ph, T,
      );
    }
  }

  return { geometry: buildGeometry(P, C, S, Ph, T), count };
}

/**
 * 4) CH.02 — Bronze, ochre & burnt-orange geological terrain with 3 recessed footprints (120K / 48K).
 */
export function sampleFootprintTerrain(count: number): ParticleCloudData {
  const rand = createSeededRandom(40404);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  const tracks: ReadonlyArray<[number, number, number, number]> = [
    [-2.5, 1.6, -0.22, 1.02],
    [0.25, -0.1, 0.14, 1.15],
    [-1.4, -2.25, -0.18, 0.92],
  ];

  for (let i = 0; i < count; i += 1) {
    if (i < count * 0.36) {
      const [px, pz, rot, sc] = tracks[i % tracks.length];
      const toe = Math.floor(rand() * 4);
      let lx = 0;
      let lz = 0;
      if (toe === 0) {
        const t = rand();
        lx = (rand() - 0.5) * (0.36 - t * 0.22);
        lz = -0.15 + t * 1.4;
      } else if (toe === 1) {
        const t = rand();
        lx = -0.24 - t * 0.72 + (rand() - 0.5) * 0.16;
        lz = 0.05 + t * 0.98;
      } else if (toe === 2) {
        const t = rand();
        lx = 0.24 + t * 0.72 + (rand() - 0.5) * 0.16;
        lz = 0.05 + t * 0.98;
      } else {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * 0.5;
        lx = Math.cos(a) * r;
        lz = -0.5 + Math.sin(a) * r * 0.82;
      }
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      writePt(
        i,
        px + (lx * c - lz * s) * sc,
        -0.78 + (rand() - 0.5) * 0.06,
        pz + (lx * s + lz * c) * sc,
        1.0, 0.78 + rand() * 0.18, 0.28 + rand() * 0.18,
        1.35 + rand() * 1.35,
        rand(), 1,
        P, C, S, Ph, T,
      );
    } else if (i < count * 0.9) {
      const x = (rand() - 0.5) * 18.0;
      const z = (rand() - 0.5) * 12.0;
      const ridge =
        Math.sin(x * 0.68) * 0.24 +
        Math.cos(z * 0.55) * 0.2 +
        Math.sin((x + z) * 0.35) * 0.14;
      const warm = Math.max(0, Math.min(1, 0.5 + ridge * 1.9));
      writePt(
        i,
        x, -1.06 + ridge, z,
        0.58 + warm * 0.4,
        0.3 + warm * 0.28,
        0.1 + warm * 0.14,
        0.82 + rand() * 1.2,
        rand(), 0,
        P, C, S, Ph, T,
      );
    } else {
      // Drifting ochre dust motes filling upper atmosphere of CH.02
      writePt(
        i,
        (rand() - 0.5) * 16.0,
        -0.6 + rand() * 5.2,
        (rand() - 0.5) * 10.0,
        0.96, 0.66, 0.28,
        0.9 + Math.pow(rand(), 2.0) * 1.8,
        rand(), 0,
        P, C, S, Ph, T,
      );
    }
  }

  return { geometry: buildGeometry(P, C, S, Ph, T), count };
}

/**
 * 5) Ultra-dense 220K volumetric rim-lit particle T-Rex sampled purely from GLB geometry.
 */
export function sampleTRexCreature(root: THREE.Object3D, count: number): ParticleCloudData {
  const rand = createSeededRandom(50505);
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
    const geo = mesh.geometry;
    const posAttr = geo.attributes.position as THREE.BufferAttribute | undefined;
    if (!posAttr) return;

    const name = mesh.name.toLowerCase();
    const isEye = name.includes("eye") || name.includes("sphere");
    const isTooth = name.includes("tooth");
    const idx = geo.index;
    const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(posAttr.count / 3);

    for (let t = 0; t < triCount; t += 1) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;

      vA.fromBufferAttribute(posAttr, i0).multiplyScalar(1.52);
      vB.fromBufferAttribute(posAttr, i1).multiplyScalar(1.52);
      vC.fromBufferAttribute(posAttr, i2).multiplyScalar(1.52);

      const midZ = (vA.z + vB.z + vC.z) / 3;
      const midY = (vA.y + vB.y + vC.y) / 3;

      const tag = isEye
        ? 2
        : isTooth
          ? 5
          : midZ > 2.65 && midY > 1.7
            ? 1
            : midZ > -0.35 && midY > 1.05
              ? 3
              : 4;

      for (const v of [vA, vB, vC]) {
        const rx = v.x * cosY + v.z * sinY;
        const rz = -v.x * sinY + v.z * cosY;
        v.set(rx, v.y - 1.08, rz + 0.25);
      }

      ab.subVectors(vB, vA);
      ac.subVectors(vC, vA);
      const normal = new THREE.Vector3().crossVectors(ab, ac);
      const area = normal.length() * 0.5;
      if (area < 1e-6) continue;
      normal.normalize();

      triangles.push({
        a: vA.clone(),
        b: vB.clone(),
        c: vC.clone(),
        normal,
        area: isEye ? area * 55 : isTooth ? area * 8.5 : area,
        tag,
      });
    }
  });

  if (triangles.length === 0) {
    return { geometry: buildGeometry(P, C, S, Ph, T), count: 0 };
  }

  let totalArea = 0;
  const cdf = new Float32Array(triangles.length);
  for (let i = 0; i < triangles.length; i += 1) {
    totalArea += triangles[i].area;
    cdf[i] = totalArea;
  }

  const keyDir = new THREE.Vector3(0.42, 0.88, 0.4).normalize();
  const sideDir = new THREE.Vector3(0.95, 0.12, 0.18).normalize();
  const bodyCount = Math.floor(count * 0.88);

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
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      const w = 1 - u - v;

      const x = tri.a.x * w + tri.b.x * u + tri.c.x * v;
      const y = tri.a.y * w + tri.b.y * u + tri.c.y * v;
      const z = tri.a.z * w + tri.b.z * u + tri.c.z * v;

      if (tri.tag === 2) {
        writePt(i, x, y, z, 1.0, 0.82, 0.22, 1.55 + rand() * 0.75, rand(), 2, P, C, S, Ph, T);
      } else if (tri.tag === 5) {
        writePt(i, x, y, z, 1.0, 0.96, 0.86, 1.2 + rand() * 0.45, rand(), 5, P, C, S, Ph, T);
      } else {
        const rim = Math.pow(Math.max(0, 1 - Math.abs(tri.normal.dot(sideDir))), 1.72);
        const top = Math.max(0, tri.normal.dot(keyDir));
        const lit = Math.min(1, rim * 0.98 + top * 0.65);
        const r = 0.22 + lit * 0.78;
        const g = 0.05 + Math.pow(lit, 1.35) * 0.74;
        const b = 0.05 + Math.pow(lit, 2.2) * 0.34;
        writePt(
          i, x, y, z, r, g, b,
          0.76 + lit * 0.82 + Math.pow(rand(), 2.3) * 0.8,
          rand(), tri.tag,
          P, C, S, Ph, T,
        );
      }
    } else {
      const a = rand() * Math.PI * 2;
      const rad = 0.8 + rand() * 5.2;
      writePt(
        i,
        Math.cos(a) * rad * 0.68,
        -1.08 + rand() * 3.0,
        Math.sin(a) * rad,
        1.0, 0.56 + rand() * 0.34, 0.14 + rand() * 0.14,
        0.95 + Math.pow(rand(), 1.9) * 1.75,
        rand(), 6,
        P, C, S, Ph, T,
      );
    }
  }

  return { geometry: buildGeometry(P, C, S, Ph, T), count };
}

/**
 * 6) CH.05 — Jagged displaced rocky meteor head + fiery diagonal plume + ash storm (100K / 40K).
 */
export function sampleExtinctionMeteor(count: number): ParticleCloudData {
  const rand = createSeededRandom(60606);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const pick = rand();
    if (pick < 0.24) {
      // Jagged cratered asteroid core (multi-frequency ridge displacement!)
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const crag =
        Math.sin(phi * 5.0 + theta * 3.0) * 0.14 +
        Math.cos(phi * 8.0 - theta * 6.0) * 0.08 +
        Math.sin(theta * 11.0) * 0.05;
      const r = Math.max(0.45, 0.78 + crag) * Math.pow(rand(), 0.24);
      const x = 1.65 + Math.sin(phi) * Math.cos(theta) * r;
      const y = 2.65 + Math.cos(phi) * r * 0.92;
      const z = -3.4 + Math.sin(phi) * Math.sin(theta) * r;
      const hot = Math.max(0, -Math.cos(phi) * 0.65 - Math.cos(theta) * 0.35);
      writePt(
        i, x, y, z,
        0.95 + hot * 0.05,
        0.38 + hot * 0.58,
        0.12 + hot * 0.54,
        1.1 + rand() * 1.15,
        rand(), 0,
        P, C, S, Ph, T,
      );
    } else if (pick < 0.64) {
      // Blazing fiery particle shockwave plume streaking diagonally
      const t = Math.pow(rand(), 0.85);
      const spread = 0.24 + t * 2.1;
      writePt(
        i,
        1.85 + t * 6.2 + (rand() - 0.5) * spread,
        2.8 + t * 4.2 + (rand() - 0.5) * spread,
        -3.5 - t * 2.4 + (rand() - 0.5) * spread,
        1.0, 0.84 - t * 0.54, 0.44 - t * 0.3,
        0.9 + (1 - t) * 1.3 + rand() * 0.7,
        rand(), 1,
        P, C, S, Ph, T,
      );
    } else {
      // Volcanic red, ember orange & violet ash storm filling the full viewport
      const x = (rand() - 0.5) * 20.0;
      const y = -1.4 + Math.pow(rand(), 0.75) * 7.6;
      const z = -6.0 + rand() * 9.0;
      const violet = rand() > 0.46;
      writePt(
        i, x, y, z,
        violet ? 0.62 + rand() * 0.24 : 0.98,
        violet ? 0.2 + rand() * 0.14 : 0.3 + rand() * 0.3,
        violet ? 0.72 + rand() * 0.26 : 0.12 + rand() * 0.12,
        0.85 + Math.pow(rand(), 2.0) * 1.65,
        rand(), 1,
        P, C, S, Ph, T,
      );
    }
  }

  return { geometry: buildGeometry(P, C, S, Ph, T), count };
}

/**
 * 7) CH.06 — Anatomically detailed bone-white/pale-gold fossil skeleton (uses actual GLB skull!) (80K / 36K).
 */
export function sampleFossilSkeleton(
  trexRoot: THREE.Object3D | null,
  count: number,
): ParticleCloudData {
  const rand = createSeededRandom(70707);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  // Extract real skull vertex list from GLB when available so CH.06 cranium is razor-sharp!
  const skullVerts: number[] = [];
  if (trexRoot) {
    trexRoot.traverse((obj) => {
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
        if (isTooth || (vz > 1.75 && vy > 1.15)) {
          skullVerts.push(vx, vy, vz);
        }
      }
    });
  }
  const numSkullV = Math.floor(skullVerts.length / 3);

  for (let i = 0; i < count; i += 1) {
    const band = rand();
    if (band < 0.28) {
      // Segmented articulated vertebral spine (distinct individual vertebrae + neural spines!)
      const seg = Math.floor(rand() * 24);
      const t = (seg + (rand() - 0.5) * 0.62) / 23;
      const x = -4.6 + t * 7.5;
      const isNeural = rand() < 0.28;
      const y =
        -0.32 +
        Math.sin(t * Math.PI) * 1.05 +
        (isNeural ? rand() * 0.28 : (rand() - 0.5) * 0.14);
      const z = Math.sin(t * 2.4) * 0.42 + (rand() - 0.5) * 0.14;
      writePt(i, x, y, z, 0.98, 0.94, 0.84, 1.05 + rand() * 0.9, rand(), 0, P, C, S, Ph, T);
    } else if (band < 0.54) {
      // 11 sweeping bone rib arches
      const rib = Math.floor(rand() * 11);
      const t = rand();
      const arch = t * Math.PI;
      const side = rand() > 0.5 ? 1 : -1;
      const rHeight = 1.56 - Math.abs(rib - 5) * 0.13;
      writePt(
        i,
        -1.9 + rib * 0.4 + (rand() - 0.5) * 0.06,
        -0.98 + Math.sin(arch) * rHeight,
        Math.cos(arch) * 0.96 * side + (rand() - 0.5) * 0.06,
        0.92 + rand() * 0.08,
        0.88 + rand() * 0.06,
        0.76 + rand() * 0.08,
        1.0 + rand() * 0.85,
        rand(), 0,
        P, C, S, Ph, T,
      );
    } else if (band < 0.74 && numSkullV > 0) {
      // Real GLB skull & serrated teeth scaled larger & brighter at right end of the spine
      const vi = Math.floor(rand() * numSkullV) * 3;
      const sx = skullVerts[vi] * 1.48;
      const sy = skullVerts[vi + 1] * 1.48;
      const sz = skullVerts[vi + 2] * 1.48;
      writePt(
        i,
        sz + 0.15,
        sy - 2.65,
        -sx + (rand() - 0.5) * 0.04,
        1.0, 0.96, 0.86,
        1.25 + rand() * 0.8,
        rand(), 0,
        P, C, S, Ph, T,
      );
    } else if (band < 0.8) {
      // Fossil ammonite spiral impressions
      const a = rand() * Math.PI * 5.5;
      const r = 0.08 + a * 0.055;
      const which = rand() < 0.5 ? 0 : 1;
      const cx = which === 0 ? -3.8 : 4.2;
      const cz = which === 0 ? 1.5 : -1.2;
      writePt(
        i,
        cx + Math.cos(a) * r,
        -1.02 + (rand() - 0.5) * 0.04,
        cz + Math.sin(a) * r,
        0.94, 0.82, 0.54,
        1.25 + rand() * 0.7,
        rand(), 0,
        P, C, S, Ph, T,
      );
    } else {
      // Layered stone strata & pale-gold dust filling upper & lower frame
      const skyDust = rand() < 0.3;
      const x = (rand() - 0.5) * 18.0;
      const y = skyDust ? -0.4 + rand() * 5.4 : -1.08 + (rand() - 0.5) * 0.14;
      const z = (rand() - 0.5) * 10.0;
      writePt(
        i, x, y, z,
        rand() > 0.68 ? 0.88 : 0.48,
        rand() > 0.68 ? 0.78 : 0.46,
        rand() > 0.68 ? 0.54 : 0.44,
        0.82 + rand() * 1.15,
        rand(), 0,
        P, C, S, Ph, T,
      );
    }
  }

  return { geometry: buildGeometry(P, C, S, Ph, T), count };
}

/**
 * 8) Final upright particle review page (60K desktop / 24K mobile).
 */
export function sampleReviewPageSculpture(
  trexRoot: THREE.Object3D | null,
  count: number,
): ParticleCloudData {
  const rand = createSeededRandom(80808);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  let idx = 0;

  // 5 sculpted glowing 3D particle stars crowning the top above the title (tags 11..15)
  const starsBudget = Math.floor(count * 0.15);
  const perStar = Math.floor(starsBudget / 5);
  for (let s = 0; s < 5; s += 1) {
    const sx = -1.6 + s * 0.8;
    const sy = 2.22 + (s === 2 ? 0.08 : 0);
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
      writePt(
        idx,
        sx + px * fill,
        sy + py * fill,
        0.34 + (rand() - 0.5) * 0.03,
        1.0, 0.84, 0.4,
        1.3 + rand() * 0.85,
        rand(), 11 + s,
        P, C, S, Ph, T,
      );
      idx += 1;
    }
  }

  // Left flanking golden particle ferns
  const fernsBudget = Math.floor(count * 0.2);
  for (let k = 0; k < fernsBudget && idx < count; k += 1) {
    const stem = Math.floor(rand() * 6);
    const t = rand();
    const bx = -4.2 - stem * 0.44 + Math.sin(t * 2.2) * 0.55;
    const by = -1.3 + t * (2.8 + (stem % 3) * 0.7);
    const side = rand() > 0.5 ? 1 : -1;
    const leaflet = rand() * 0.58 * (1 - t * 0.45);
    writePt(
      idx,
      bx + side * leaflet,
      by + leaflet * 0.28,
      0.1 + (rand() - 0.5) * 0.6,
      0.86 + t * 0.14,
      0.66 + t * 0.22,
      0.24 + t * 0.18,
      1.0 + rand() * 1.1,
      rand(), 2,
      P, C, S, Ph, T,
    );
    idx += 1;
  }

  // Right flanking golden particle T-Rex silhouette (cleared cleanly outside inputs!)
  const rexBudget = Math.floor(count * 0.25);
  if (trexRoot) {
    const verts: number[] = [];
    trexRoot.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const posAttr = (obj as THREE.Mesh).geometry.attributes.position as
        | THREE.BufferAttribute
        | undefined;
      if (!posAttr) return;
      for (let v = 0; v < posAttr.count; v += 1) {
        verts.push(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v));
      }
    });
    const numV = Math.floor(verts.length / 3);
    if (numV > 0) {
      const cosR = Math.cos(-1.32);
      const sinR = Math.sin(-1.32);
      for (let k = 0; k < rexBudget && idx < count; k += 1) {
        const vi = Math.floor(rand() * numV) * 3;
        const vx = verts[vi] * 0.92;
        const vy = verts[vi + 1] * 0.92;
        const vz = verts[vi + 2] * 0.92;
        const rx = vx * cosR + vz * sinR + 5.65;
        const rz = -vx * sinR + vz * cosR + 0.15;
        writePt(
          idx,
          rx, -1.1 + vy, rz,
          1.0, 0.78 + rand() * 0.18, 0.32 + rand() * 0.2,
          0.95 + rand() * 1.05,
          rand(), 3,
          P, C, S, Ph, T,
        );
        idx += 1;
      }
    }
  }

  // Sculpted curved upright golden particle page leaf
  while (idx < count) {
    const u = (rand() - 0.5) * 2.0;
    const v = (rand() - 0.5) * 2.0;
    const w = 3.2;
    const h = 2.7;
    const archTop = v > 0 ? Math.cos(u * 1.1) * 0.28 * v : 0;
    const curveZ = -Math.pow(u, 2) * 0.36 + 0.22;
    const nearEdge = Math.abs(Math.abs(u) - 0.96) < 0.032 || Math.abs(Math.abs(v) - 0.95) < 0.036;
    const bright = nearEdge ? 1.0 : 0.24 + Math.pow(Math.abs(u), 1.65) * 0.42 + rand() * 0.14;
    writePt(
      idx,
      u * w,
      v * h + 0.18 + archTop,
      curveZ + (rand() - 0.5) * 0.04,
      0.56 + bright * 0.44,
      0.42 + bright * 0.42,
      0.16 + bright * 0.24,
      nearEdge ? 1.45 + rand() * 0.85 : 0.72 + Math.pow(rand(), 2.2) * 1.25,
      rand(), 1,
      P, C, S, Ph, T,
    );
    idx += 1;
  }

  return { geometry: buildGeometry(P, C, S, Ph, T), count };
}
