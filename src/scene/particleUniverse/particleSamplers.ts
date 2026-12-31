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
 * SCENE A — Monumental 100% particle-built book (cover, spine, arched pages, fanned edges, sparks).
 * Tags: 0=curved page surfaces, 1=glowing spine seam, 2=fanned edge sheets, 3=rising dust, 4=bright rim edges.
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

    if (pick < 0.52) {
      // Dense arched wing page surfaces with decorative contour lines
      const u = rand(); // 0=spine -> 1=fore-edge
      const v = (rand() - 0.5) * 2.0; // -1=back -> +1=front
      const x = side * (0.06 + u * 5.25);
      const z = v * 2.95;
      // Subtle filigree stipple density along ornamental inner frame
      const nearBorder = Math.abs(u - 0.88) < 0.025 || Math.abs(Math.abs(v) - 0.86) < 0.025;
      const wave = Math.sin(u * 14.0 + Math.abs(v) * 4.0) * 0.035;
      const y = -0.18 + wave + (rand() - 0.5) * 0.04;
      const bright = nearBorder ? 1.0 : 0.42 + u * 0.42 + (1 - Math.abs(v)) * 0.16;
      writePt(
        i,
        x,
        y,
        z,
        0.52 + bright * 0.48,
        0.34 + bright * 0.44,
        0.12 + bright * 0.24,
        nearBorder ? 1.85 + rand() * 0.9 : 0.9 + Math.pow(rand(), 2.0) * 1.65,
        rand(),
        0,
        P, C, S, Ph, T,
      );
    } else if (pick < 0.67) {
      // 9 fanned layered page-edge sheets underneath each wing for sculptural thickness
      const layer = Math.floor(rand() * 9);
      const lt = layer / 8;
      const u = 0.08 + rand() * 0.92;
      const isFront = rand() < 0.72;
      const z = isFront ? 2.95 - lt * 0.06 : (rand() - 0.5) * 5.9;
      const x = isFront ? side * (0.06 + u * (5.25 - lt * 0.18)) : side * (5.31 - lt * 0.2);
      const y = -0.22 - lt * 0.52 + (rand() - 0.5) * 0.02;
      const gold = 0.58 + (1 - lt) * 0.4;
      writePt(
        i,
        x,
        y,
        z,
        0.65 + gold * 0.35,
        0.46 + gold * 0.36,
        0.18 + gold * 0.18,
        1.15 + rand() * 0.95,
        rand(),
        2,
        P, C, S, Ph, T,
      );
    } else if (pick < 0.76) {
      // Concentrated blazing gold rim outline along page perimeter
      const seg = rand();
      let x = 0;
      let z = 0;
      if (seg < 0.45) {
        x = side * (0.05 + rand() * 5.28);
        z = rand() < 0.5 ? 2.96 : -2.96;
      } else {
        x = side * 5.32;
        z = (rand() - 0.5) * 5.92;
      }
      const y = -0.16 + (rand() - 0.5) * 0.04;
      writePt(
        i,
        x,
        y,
        z,
        1.0,
        0.84 + rand() * 0.14,
        0.44 + rand() * 0.22,
        1.75 + rand() * 1.1,
        rand(),
        4,
        P, C, S, Ph, T,
      );
    } else if (pick < 0.84) {
      // Glowing architectural spine binding & center gutter seam
      const z = (rand() - 0.5) * 6.0;
      const band = Math.abs(Math.sin(z * 1.9)) > 0.92;
      const x = (rand() - 0.5) * (band ? 0.45 : 0.22);
      const y = -0.2 - rand() * 0.58;
      writePt(
        i,
        x,
        y,
        z,
        1.0,
        band ? 0.88 : 0.74,
        band ? 0.52 : 0.32,
        band ? 2.1 + rand() * 0.8 : 1.3 + rand() * 0.9,
        rand(),
        1,
        P, C, S, Ph, T,
      );
    } else {
      // Rising luminous golden stardust & cover filigree haze filling the frame
      const x = (rand() - 0.5) * 12.2;
      const z = (rand() - 0.5) * 6.4;
      const y = -0.2 + rand() * 1.4;
      const bright = rand() > 0.35;
      writePt(
        i,
        x,
        y,
        z,
        bright ? 1.0 : 0.82,
        bright ? 0.82 : 0.56,
        bright ? 0.42 : 0.22,
        0.95 + Math.pow(rand(), 1.8) * 1.85,
        rand(),
        3,
        P, C, S, Ph, T,
      );
    }
  }

  return { geometry: buildGeometry(P, C, S, Ph, T), count };
}

/**
 * SCENE B — Full-frame particle prehistoric ecosystem (framing trees, ferns, rock ledges,
 * soaring pterosaurs, distant crescent planet, ambient starry depth).
 */
export function sampleAncientWorld(count: number): ParticleCloudData {
  const rand = createSeededRandom(20202);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  const trees: ReadonlyArray<[number, number, number, number]> = [
    [-5.6, -1.8, 5.4, 2.05],
    [-4.1, -2.8, 4.9, 1.85],
    [-6.9, 0.2, 4.6, 1.75],
    [5.7, -1.7, 5.5, 2.1],
    [4.2, -3.1, 4.8, 1.8],
    [7.0, 0.3, 4.5, 1.7],
    [-2.6, -4.6, 4.2, 1.55],
    [2.8, -4.5, 4.3, 1.6],
  ];

  for (let i = 0; i < count; i += 1) {
    const pick = rand();

    if (pick < 0.44) {
      // Sculptural ancient trees (twisted trunk + limbs + layered lush canopy!)
      const [tx, tz, h, rMax] = trees[Math.floor(rand() * trees.length)];
      const part = rand();
      if (part < 0.28) {
        const y = rand() * h * 0.78;
        const bend = Math.sin(y * 0.85) * 0.14 * (tx < 0 ? 1 : -1);
        const a = rand() * Math.PI * 2;
        const r = (0.14 + (1 - y / h) * 0.22) * (0.8 + rand() * 0.25);
        const lit = Math.cos(a - (tx < 0 ? 0.3 : 2.8)) * 0.5 + 0.5;
        writePt(
          i,
          tx + bend + Math.cos(a) * r,
          -1.2 + y,
          tz + Math.sin(a) * r,
          0.32 + lit * 0.42,
          0.26 + lit * 0.28,
          0.16 + lit * 0.14,
          1.15 + rand() * 0.9,
          rand(),
          0,
          P, C, S, Ph, T,
        );
      } else {
        const tier = Math.floor(rand() * 4);
        const yBase = h * (0.48 + tier * 0.14);
        const a = rand() * Math.PI * 2;
        const r = Math.pow(rand(), 0.58) * rMax * (1.12 - tier * 0.18);
        const droop = Math.pow(Math.max(0, r / rMax), 1.55) * 0.62;
        const shade = tier / 3 * 0.45 + rand() * 0.45;
        const warmRim = r / rMax > 0.7 && rand() < 0.42;
        writePt(
          i,
          tx + Math.cos(a) * r,
          -1.2 + yBase - droop + (rand() - 0.5) * 0.18,
          tz + Math.sin(a) * r * 0.9,
          warmRim ? 0.96 : 0.2 + shade * 0.42,
          warmRim ? 0.84 : 0.66 + shade * 0.34,
          warmRim ? 0.42 : 0.38 + shade * 0.34,
          1.35 + Math.pow(rand(), 1.6) * 1.65,
          rand(),
          0,
          P, C, S, Ph, T,
        );
      }
    } else if (pick < 0.68) {
      // Lush foreground ferns, cycads & undulating mossy terrain filling bottom left-to-right!
      if (rand() < 0.55) {
        const cluster = Math.floor(rand() * 14);
        const cx = -6.8 + (cluster / 13) * 13.6 + (rand() - 0.5) * 0.6;
        const cz = -0.8 + (rand() - 0.2) * 3.8;
        const frond = Math.floor(rand() * 7);
        const a = (frond / 7) * Math.PI * 2 + cluster * 0.3;
        const t = rand();
        const leaf = (rand() - 0.5) * 0.22 * (1 - t);
        const fx = cx + Math.cos(a) * t * 1.35 + -Math.sin(a) * leaf;
        const fz = cz + Math.sin(a) * t * 1.05 + Math.cos(a) * leaf;
        const fy = -1.25 + Math.sin(t * Math.PI * 0.85) * 0.78;
        const purpleAccent = Math.abs(cx) < 3.6 && rand() < 0.28;
        writePt(
          i,
          fx,
          fy,
          fz,
          purpleAccent ? 0.68 + t * 0.24 : 0.18 + t * 0.58,
          purpleAccent ? 0.28 + t * 0.2 : 0.52 + t * 0.4,
          purpleAccent ? 0.68 + t * 0.24 : 0.22 + t * 0.26,
          1.05 + rand() * 1.15,
          rand(),
          1,
          P, C, S, Ph, T,
        );
      } else {
        const x = (rand() - 0.5) * 15.2;
        const z = -5.4 + rand() * 8.6;
        const mound =
          Math.sin(x * 0.55) * 0.24 +
          Math.cos(z * 0.75) * 0.18 +
          Math.max(0, Math.abs(x) - 2.4) * 0.16;
        const warm = Math.max(0, Math.min(1, 0.35 + mound * 1.1));
        writePt(
          i,
          x,
          -1.35 + mound + (rand() - 0.5) * 0.06,
          z,
          0.16 + warm * 0.46,
          0.26 + warm * 0.42,
          0.22 + warm * 0.24,
          0.95 + rand() * 1.2,
          rand(),
          1,
          P, C, S, Ph, T,
        );
      }
    } else if (pick < 0.77) {
      // Dramatic cliff rock terraces flanking the waterfall
      const side = rand() < 0.5 ? -1 : 1;
      const u = rand();
      const v = rand();
      const x = side * (1.2 + u * 3.4);
      const z = -4.2 + (rand() - 0.5) * 1.4;
      const y = -1.2 + v * (2.6 - u * 0.6) + Math.sin(x * 1.6) * 0.2;
      const rim = v > 0.85 || u < 0.12;
      writePt(
        i,
        x,
        y,
        z,
        rim ? 0.72 : 0.32 + v * 0.16,
        rim ? 0.56 : 0.28 + v * 0.18,
        rim ? 0.68 : 0.34 + v * 0.2,
        1.05 + rand() * 1.0,
        rand(),
        2,
        P, C, S, Ph, T,
      );
    } else if (pick < 0.81) {
      // Soaring particle pterosaurs high in the sky
      const bird = Math.floor(rand() * 3);
      const bx = bird === 0 ? 1.8 : bird === 1 ? 3.5 : -2.2;
      const by = bird === 0 ? 3.8 : bird === 1 ? 3.1 : 3.5;
      const bz = bird === 0 ? -3.4 : bird === 1 ? -4.2 : -3.8;
      const w = (rand() - 0.5) * 1.5;
      const wy = Math.sin(Math.abs(w) * 2.2) * 0.18 - Math.abs(w) * 0.08;
      const bzOff = (rand() - 0.5) * (0.28 - Math.abs(w) * 0.12);
      writePt(
        i,
        bx + w,
        by + wy,
        bz + bzOff,
        0.96,
        0.74,
        0.48,
        1.25 + rand() * 0.8,
        rand(),
        3,
        P, C, S, Ph, T,
      );
    } else if (pick < 0.89) {
      // Distant crescent planet / moon rim framed visibly in upper-right sky
      const a = rand() * Math.PI * 2;
      const r = Math.pow(rand(), 0.22) * 2.25;
      const x = 3.7 + Math.cos(a) * r;
      const y = 3.05 + Math.sin(a) * r;
      const crescent = Math.max(0, -Math.cos(a - 0.55));
      writePt(
        i,
        x,
        y,
        -7.2 + (rand() - 0.5) * 0.25,
        0.5 + crescent * 0.42,
        0.44 + crescent * 0.36,
        0.74 + crescent * 0.26,
        1.05 + rand() * 1.25,
        rand(),
        4,
        P, C, S, Ph, T,
      );
    } else {
      // Starry sky & drifting atmospheric depth motes filling the top half
      const x = (rand() - 0.5) * 22.0;
      const y = -0.8 + rand() * 8.5;
      const z = -10.5 + rand() * 11.0;
      const warm = rand() > 0.55;
      writePt(
        i,
        x,
        y,
        z,
        warm ? 0.96 : 0.62,
        warm ? 0.82 : 0.78,
        warm ? 0.52 : 0.92,
        0.85 + Math.pow(rand(), 2.4) * 1.9,
        rand(),
        5,
        P, C, S, Ph, T,
      );
    }
  }

  return { geometry: buildGeometry(P, C, S, Ph, T), count };
}

/**
 * Cascading cyan/lavender particle waterfall & shimmering reflective river surface.
 * Tags: 1=falling stream, 2=reflective river pool.
 */
export function sampleWaterfallAndRiver(count: number): ParticleCloudData {
  const rand = createSeededRandom(30303);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    if (rand() < 0.52) {
      // Vertical cascading waterfall ribbon
      const x = -0.95 + rand() * 1.9 + (rand() - 0.5) * 0.14;
      const y = 1.65 - rand() * 0.15;
      const z = -3.85 + rand() * 0.35;
      const mist = Math.abs(x) > 0.65 || rand() < 0.25;
      writePt(
        i,
        x,
        y,
        z,
        mist ? 0.88 : 0.64 + rand() * 0.32,
        mist ? 0.78 : 0.82 + rand() * 0.16,
        1.0,
        1.15 + rand() * 1.45,
        rand(),
        1,
        P, C, S, Ph, T,
      );
    } else {
      // Shimmering foreground river pool with golden amber reflections down the center
      const x = (rand() - 0.5) * 8.4;
      const z = -3.6 + rand() * 6.8;
      const y = -1.24 + (rand() - 0.5) * 0.02;
      const glint = Math.exp(-x * x * 0.38) * 0.95;
      writePt(
        i,
        x,
        y,
        z,
        0.42 + glint * 0.58,
        0.48 + glint * 0.44,
        0.72 + glint * 0.14,
        1.3 + rand() * 1.45 + glint * 0.95,
        rand(),
        2,
        P, C, S, Ph, T,
      );
    }
  }

  return { geometry: buildGeometry(P, C, S, Ph, T), count };
}

/**
 * CH.02 — Bronze, ochre & earthy orange particle terrain with 3 monumental tridactyl footprints.
 */
export function sampleFootprintTerrain(count: number): ParticleCloudData {
  const rand = createSeededRandom(40404);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  const tracks: ReadonlyArray<[number, number, number, number]> = [
    [-2.4, 1.5, -0.22, 0.96],
    [0.2, -0.1, 0.14, 1.08],
    [-1.4, -2.1, -0.18, 0.88],
  ];

  for (let i = 0; i < count; i += 1) {
    if (i < count * 0.42) {
      const [px, pz, rot, sc] = tracks[i % tracks.length];
      const toe = Math.floor(rand() * 4);
      let lx = 0;
      let lz = 0;
      if (toe === 0) {
        const t = rand();
        lx = (rand() - 0.5) * (0.34 - t * 0.22);
        lz = -0.15 + t * 1.35;
      } else if (toe === 1) {
        const t = rand();
        lx = -0.24 - t * 0.68 + (rand() - 0.5) * 0.16;
        lz = 0.05 + t * 0.95;
      } else if (toe === 2) {
        const t = rand();
        lx = 0.24 + t * 0.68 + (rand() - 0.5) * 0.16;
        lz = 0.05 + t * 0.95;
      } else {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * 0.48;
        lx = Math.cos(a) * r;
        lz = -0.48 + Math.sin(a) * r * 0.82;
      }
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      const x = px + (lx * c - lz * s) * sc;
      const z = pz + (lx * s + lz * c) * sc;
      writePt(
        i,
        x,
        -0.82 + (rand() - 0.5) * 0.06,
        z,
        1.0,
        0.74 + rand() * 0.2,
        0.24 + rand() * 0.16,
        1.55 + rand() * 1.3,
        rand(),
        1,
        P, C, S, Ph, T,
      );
    } else {
      const x = (rand() - 0.5) * 14.5;
      const z = (rand() - 0.5) * 9.5;
      const ridge = Math.sin(x * 0.72) * 0.18 + Math.cos(z * 0.6) * 0.14;
      const warm = Math.max(0, Math.min(1, 0.5 + ridge * 2.1));
      writePt(
        i,
        x,
        -1.08 + ridge,
        z,
        0.54 + warm * 0.42,
        0.3 + warm * 0.26,
        0.1 + warm * 0.12,
        0.95 + rand() * 1.25,
        rand(),
        0,
        P, C, S, Ph, T,
      );
    }
  }

  return { geometry: buildGeometry(P, C, S, Ph, T), count };
}

/**
 * SCENE C — Ultra-dense rim-lit volumetric particle T-Rex sampled purely from GLB geometry.
 * Tags: 1=skull, 2=eye, 3=torso, 4=limbs/tail, 5=teeth, 6=rising embers.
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

  // Rim-light directions matching Concept Board (blazing amber crest/jaw + deep crimson core!)
  const keyDir = new THREE.Vector3(0.45, 0.85, 0.4).normalize();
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
        // Fiery molten amber eye
        writePt(i, x, y, z, 1.0, 0.82, 0.22, 1.65 + rand() * 0.7, rand(), 2, P, C, S, Ph, T);
      } else if (tri.tag === 5) {
        // Razor-sharp gleaming warm ivory teeth
        writePt(i, x, y, z, 1.0, 0.95, 0.84, 1.35 + rand() * 0.5, rand(), 5, P, C, S, Ph, T);
      } else {
        // Grazing-angle silhouette rim light! Turns dorsal ridge, jaw, thighs & belly fiery gold
        const rim = Math.pow(Math.max(0, 1 - Math.abs(tri.normal.dot(sideDir))), 1.75);
        const top = Math.max(0, tri.normal.dot(keyDir));
        const lit = Math.min(1, rim * 0.95 + top * 0.65);
        // Deep moody crimson-mahogany core -> copper -> blazing amber-gold rim
        const r = 0.24 + lit * 0.76;
        const g = 0.06 + Math.pow(lit, 1.35) * 0.72;
        const b = 0.05 + Math.pow(lit, 2.2) * 0.34;
        writePt(
          i,
          x,
          y,
          z,
          r,
          g,
          b,
          0.95 + lit * 0.95 + Math.pow(rand(), 2.2) * 0.95,
          rand(),
          tri.tag,
          P, C, S, Ph, T,
        );
      }
    } else {
      // Swirling ember sparks rising around the predator
      const a = rand() * Math.PI * 2;
      const rad = 0.8 + rand() * 4.8;
      writePt(
        i,
        Math.cos(a) * rad * 0.65,
        -1.05 + rand() * 2.8,
        Math.sin(a) * rad,
        1.0,
        0.52 + rand() * 0.34,
        0.14 + rand() * 0.14,
        1.15 + Math.pow(rand(), 1.8) * 1.9,
        rand(),
        6,
        P, C, S, Ph, T,
      );
    }
  }

  return { geometry: buildGeometry(P, C, S, Ph, T), count };
}

/**
 * CH.05 — Volcanic meteor plunging diagonally across crimson-violet storm sky.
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
      // Rocky glowing cratered meteor sphere head
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 0.72 + Math.pow(rand(), 0.35) * 0.22;
      const x = 1.6 + Math.sin(phi) * Math.cos(theta) * r;
      const y = 2.6 + Math.cos(phi) * r;
      const z = -3.4 + Math.sin(phi) * Math.sin(theta) * r;
      const hot = Math.max(0, -Math.cos(phi) * 0.6 + -Math.cos(theta) * 0.4);
      writePt(
        i,
        x,
        y,
        z,
        0.92 + hot * 0.08,
        0.42 + hot * 0.54,
        0.14 + hot * 0.52,
        1.25 + rand() * 1.25,
        rand(),
        0,
        P, C, S, Ph, T,
      );
    } else if (pick < 0.64) {
      // Blazing fiery particle tail streaking up-right
      const t = Math.pow(rand(), 0.85);
      const spread = 0.2 + t * 1.65;
      writePt(
        i,
        1.8 + t * 5.8 + (rand() - 0.5) * spread,
        2.75 + t * 3.8 + (rand() - 0.5) * spread,
        -3.5 - t * 2.2 + (rand() - 0.5) * spread,
        1.0,
        0.82 - t * 0.52,
        0.44 - t * 0.28,
        1.05 + (1 - t) * 1.35 + rand() * 0.7,
        rand(),
        1,
        P, C, S, Ph, T,
      );
    } else {
      // Apocalyptic volcanic ash & violet-ember clouds spanning entire viewport
      const x = (rand() - 0.5) * 16.5;
      const y = -1.2 + Math.pow(rand(), 0.8) * 6.8;
      const z = -5.5 + rand() * 7.8;
      const violet = rand() > 0.48;
      writePt(
        i,
        x,
        y,
        z,
        violet ? 0.56 + rand() * 0.24 : 0.96,
        violet ? 0.2 + rand() * 0.14 : 0.28 + rand() * 0.28,
        violet ? 0.62 + rand() * 0.26 : 0.12 + rand() * 0.1,
        0.95 + Math.pow(rand(), 1.9) * 1.6,
        rand(),
        1,
        P, C, S, Ph, T,
      );
    }
  }

  return { geometry: buildGeometry(P, C, S, Ph, T), count };
}

/**
 * CH.06 — Bone-white & pale-gold particle fossil skeleton resting across the open particle book.
 */
export function sampleFossilSkeleton(count: number): ParticleCloudData {
  const rand = createSeededRandom(70707);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const band = rand();
    if (band < 0.32) {
      // Arched articulated vertebral spine & long curved tail
      const t = rand();
      const x = -4.2 + t * 7.6;
      const y = -0.3 + Math.sin(t * Math.PI) * 0.92 + (rand() - 0.5) * 0.14;
      const z = Math.sin(t * 2.4) * 0.42 + (rand() - 0.5) * 0.16;
      writePt(i, x, y, z, 0.96, 0.92, 0.82, 1.2 + rand() * 0.9, rand(), 0, P, C, S, Ph, T);
    } else if (band < 0.6) {
      // 9 sweeping rib arches
      const rib = Math.floor(rand() * 9);
      const t = rand();
      const arch = t * Math.PI;
      const side = rand() > 0.5 ? 1 : -1;
      const rHeight = 1.48 - Math.abs(rib - 4) * 0.14;
      writePt(
        i,
        -1.5 + rib * 0.44 + (rand() - 0.5) * 0.06,
        -0.96 + Math.sin(arch) * rHeight,
        Math.cos(arch) * 0.92 * side + (rand() - 0.5) * 0.06,
        0.92 + rand() * 0.08,
        0.88 + rand() * 0.06,
        0.76 + rand() * 0.08,
        1.15 + rand() * 0.85,
        rand(),
        0,
        P, C, S, Ph, T,
      );
    } else if (band < 0.78) {
      // Fossilized jawed cranium & empty orbit
      const upper = rand() < 0.65;
      const t = rand();
      const x = 3.1 + t * 1.65;
      const y = upper
        ? 0.28 + Math.sin(t * Math.PI) * 0.46 + (rand() - 0.5) * 0.22
        : -0.24 - Math.sin(t * Math.PI) * 0.16 + (rand() - 0.5) * 0.12;
      const z = (rand() - 0.5) * (0.68 - t * 0.28);
      writePt(i, x, y, z, 0.98, 0.94, 0.8, 1.3 + rand() * 0.85, rand(), 0, P, C, S, Ph, T);
    } else {
      // Pale-gold sediment strata & ammonite fossil dust covering the spread
      const x = (rand() - 0.5) * 13.5;
      const z = (rand() - 0.5) * 7.8;
      const spiral = rand() < 0.25;
      if (spiral) {
        const a = rand() * Math.PI * 5;
        const r = 0.08 + a * 0.048;
        writePt(
          i,
          -3.6 + Math.cos(a) * r,
          -1.02 + (rand() - 0.5) * 0.04,
          1.4 + Math.sin(a) * r,
          0.92,
          0.8,
          0.52,
          1.35 + rand() * 0.7,
          rand(),
          0,
          P, C, S, Ph, T,
        );
      } else {
        writePt(
          i,
          x,
          -1.08 + (rand() - 0.5) * 0.12,
          z,
          rand() > 0.7 ? 0.86 : 0.46,
          rand() > 0.7 ? 0.76 : 0.44,
          rand() > 0.7 ? 0.52 : 0.42,
          0.9 + rand() * 1.15,
          rand(),
          0,
          P, C, S, Ph, T,
        );
      }
    }
  }

  return { geometry: buildGeometry(P, C, S, Ph, T), count };
}

/**
 * SCENE D — Final upright particle review page (curved golden stipple sheet + 5 interactive
 * particle stars tagged 11..15 + flanking golden ferns on left + golden T-Rex outline on right!).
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

  // 1) 5 sculpted interactive 3D particle stars along upper arch (tags 11..15)
  const starsBudget = Math.floor(count * 0.16);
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
        1.0,
        0.84,
        0.4,
        1.45 + rand() * 0.9,
        rand(),
        11 + s,
        P, C, S, Ph, T,
      );
      idx += 1;
    }
  }

  // 2) Flanking golden particle ferns rising along the left margin
  const fernsBudget = Math.floor(count * 0.2);
  for (let k = 0; k < fernsBudget && idx < count; k += 1) {
    const stem = Math.floor(rand() * 5);
    const t = rand();
    const bx = -4.2 - stem * 0.42 + Math.sin(t * 2.2) * 0.55;
    const by = -1.25 + t * (2.6 + (stem % 3) * 0.65);
    const side = rand() > 0.5 ? 1 : -1;
    const leaflet = rand() * 0.55 * (1 - t * 0.45);
    writePt(
      idx,
      bx + side * leaflet,
      by + leaflet * 0.28,
      0.1 + (rand() - 0.5) * 0.6,
      0.86 + t * 0.14,
      0.66 + t * 0.22,
      0.24 + t * 0.18,
      1.1 + rand() * 1.15,
      rand(),
      2,
      P, C, S, Ph, T,
    );
    idx += 1;
  }

  // 3) Flanking golden particle T-Rex wireframe-stipple silhouette on the right (if GLB provided)
  const rexBudget = Math.floor(count * 0.24);
  if (trexRoot) {
    const verts: number[] = [];
    trexRoot.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const posAttr = (obj as THREE.Mesh).geometry.attributes.position as
        | THREE.BufferAttribute
        | undefined;
      if (!posAttr) return;
      const step = Math.max(1, Math.floor(posAttr.count / 5000));
      for (let v = 0; v < posAttr.count; v += step) {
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
        const rx = vx * cosR + vz * sinR + 5.55;
        const rz = -vx * sinR + vz * cosR + 0.15;
        writePt(
          idx,
          rx,
          -1.1 + vy,
          rz,
          1.0,
          0.78 + rand() * 0.18,
          0.32 + rand() * 0.2,
          1.05 + rand() * 1.15,
          rand(),
          3,
          P, C, S, Ph, T,
        );
        idx += 1;
      }
    }
  }

  // 4) Remaining points build the sculpted curved luminous golden upright particle page!
  while (idx < count) {
    const u = (rand() - 0.5) * 2.0; // -1..+1
    const v = (rand() - 0.5) * 2.0; // -1..+1
    const w = 3.15;
    const h = 2.65;
    const archTop = v > 0 ? Math.cos(u * 1.1) * 0.26 * v : 0;
    const curveZ = -Math.pow(u, 2) * 0.34 + 0.22;
    const nearEdge = Math.abs(Math.abs(u) - 0.96) < 0.035 || Math.abs(Math.abs(v) - 0.95) < 0.04;
    const bright = nearEdge ? 1.0 : 0.26 + Math.pow(Math.abs(u), 1.6) * 0.42 + rand() * 0.14;
    writePt(
      idx,
      u * w,
      v * h + 0.15 + archTop,
      curveZ + (rand() - 0.5) * 0.04,
      0.56 + bright * 0.44,
      0.42 + bright * 0.42,
      0.16 + bright * 0.24,
      nearEdge ? 1.65 + rand() * 0.85 : 0.85 + Math.pow(rand(), 2.2) * 1.35,
      rand(),
      1,
      P, C, S, Ph, T,
    );
    idx += 1;
  }

  return { geometry: buildGeometry(P, C, S, Ph, T), count };
}
