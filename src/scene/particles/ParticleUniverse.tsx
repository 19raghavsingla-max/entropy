"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { StoryControlState } from "@/lib/storyChapters";
import {
  createSeededRandom,
  sampleWordmarkPoints,
} from "@/scene/materials/storybookTextures";

interface ParticleUniverseProps {
  stateRef: RefObject<StoryControlState>;
  trexObject: THREE.Object3D | null;
}

const TOTAL_POINTS = 28000;

const UNIVERSE_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aPosCover;
  attribute vec3 aPosForest;
  attribute vec3 aPosTRex;
  attribute vec3 aColCover;
  attribute vec3 aColForest;
  attribute vec3 aColTRex;
  attribute float aSize;
  attribute float aPhase;
  attribute float aIsTRex;

  uniform float uTime;
  uniform float uProgress;
  uniform float uRoar;
  uniform float uCalm;
  uniform float uPixelRatio;
  uniform vec2 uPointer;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float alive = 1.0 - uCalm;

    float toForest = smoothstep(0.11, 0.28, uProgress);
    float toTRex = smoothstep(0.42, 0.62, uProgress);
    float toAura = smoothstep(0.70, 0.88, uProgress);

    float swirlF = sin(toForest * 3.14159265) * 0.65;
    float swirlT = sin(toTRex * 3.14159265) * 1.15;
    float ang = aPhase * 6.28318 + uTime * 0.35 * alive;
    vec3 arcOffset = vec3(cos(ang), sin(ang * 1.3) * 0.6, sin(ang)) * (swirlF + swirlT) * 0.55;

    vec3 pos = mix(aPosCover, aPosForest, toForest);
    pos = mix(pos, aPosTRex, toTRex);
    pos += arcOffset;

    if (toTRex > 0.05 && aIsTRex > 0.5) {
      vec3 local = aPosTRex;
      float chest = exp(-pow((local.z - 1.55) / 1.2, 2.0)) * smoothstep(1.0, 2.2, local.y);
      float breath = sin(uTime * 1.18) * 0.042 * alive;
      pos.x *= 1.0 + breath * chest * toTRex;
      pos.y += breath * chest * 0.55 * toTRex;

      float tail = smoothstep(0.15, -4.4, local.z);
      pos.x += sin(uTime * 0.88 - local.z * 0.72) * 0.28 * tail * alive * toTRex;

      float head = smoothstep(1.8, 3.6, local.z) * smoothstep(1.5, 2.4, local.y);
      pos.x += sin(uTime * 0.54) * 0.11 * head * alive * toTRex;

      vec3 expandDir = normalize(vec3(local.x, local.y - 1.4, local.z) + vec3(0.001));
      pos += expandDir * toAura * (0.28 + 0.18 * sin(uTime * 0.9 + aPhase * 12.0));
    }

    pos.x += sin(uTime * 0.36 + aPhase * 14.0) * 0.05 * alive;
    pos.y += cos(uTime * 0.3 + aPhase * 11.0) * 0.04 * alive;

    pos.xy += uPointer * (0.14 + 0.08 * sin(aPhase * 10.0)) * (1.0 - toTRex * 0.5);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depthScale = 12.2 / max(1.6, -mvPos.z);
    float twinkle = 0.86 + 0.14 * sin(uTime * 2.1 + aPhase * 28.0);
    gl_PointSize = clamp(aSize * depthScale * twinkle * uPixelRatio, 1.85, 5.4);

    vec3 col = mix(aColCover, aColForest, toForest);
    col = mix(col, aColTRex, toTRex);
    col = mix(col, vec3(1.0, 0.72, 0.32), uRoar * 0.35 * aIsTRex);

    float distFade = smoothstep(34.0, 7.5, -mvPos.z);
    vColor = col * (0.95 + 0.28 * twinkle);
    vAlpha = distFade * mix(0.96, 0.45, toAura * aIsTRex);
  }
`;

const UNIVERSE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float dotMask = smoothstep(0.5, 0.14, d);
    gl_FragColor = vec4(vColor, dotMask * vAlpha);
  }
`;

function buildCoverState(
  posOut: Float32Array,
  colOut: Float32Array,
  rand: () => number,
): void {
  const wordCount = 5200;
  const wordPts = sampleWordmarkPoints("ENTROPY", wordCount, 4.4, 1.0);

  for (let i = 0; i < TOTAL_POINTS; i += 1) {
    const i3 = i * 3;
    if (i < wordCount) {
      posOut[i3] = wordPts[i3];
      posOut[i3 + 1] = wordPts[i3 + 1] + 2.45;
      posOut[i3 + 2] = wordPts[i3 + 2] + 0.65;
      colOut[i3] = 0.96;
      colOut[i3 + 1] = 0.78 + rand() * 0.16;
      colOut[i3 + 2] = 0.44 + rand() * 0.22;
    } else if (i < 16000) {
      const side = rand();
      const x = (rand() - 0.5) * 14.0;
      const y = side < 0.7 ? 2.4 + Math.pow(rand(), 1.4) * 2.4 : (rand() - 0.5) * 6.4;
      const z = -1.5 - rand() * 5.0;
      posOut[i3] = x;
      posOut[i3 + 1] = y;
      posOut[i3 + 2] = z;

      const tint = rand();
      if (tint < 0.55) {
        colOut[i3] = 0.24 + rand() * 0.16;
        colOut[i3 + 1] = 0.48 + rand() * 0.22;
        colOut[i3 + 2] = 0.28 + rand() * 0.14;
      } else if (tint < 0.85) {
        colOut[i3] = 0.68 + rand() * 0.18;
        colOut[i3 + 1] = 0.46 + rand() * 0.16;
        colOut[i3 + 2] = 0.52 + rand() * 0.14;
      } else {
        colOut[i3] = 0.95;
        colOut[i3 + 1] = 0.74;
        colOut[i3 + 2] = 0.36;
      }
    } else {
      const theta = rand() * Math.PI * 2;
      const r = 2.6 + rand() * 2.2;
      posOut[i3] = Math.cos(theta) * r;
      posOut[i3 + 1] = (rand() - 0.5) * 4.8;
      posOut[i3 + 2] = Math.sin(theta) * 1.6 - 0.6;
      colOut[i3] = 0.82 + rand() * 0.16;
      colOut[i3 + 1] = 0.62 + rand() * 0.18;
      colOut[i3 + 2] = 0.32 + rand() * 0.16;
    }
  }
}

function buildForestState(
  posOut: Float32Array,
  colOut: Float32Array,
  rand: () => number,
): void {
  const trees: Array<[number, number, number, number]> = [
    [-4.1, 0.6, 4.4, 1.35],
    [-2.4, -0.8, 5.1, 1.55],
    [2.5, -0.7, 5.0, 1.5],
    [4.2, 0.8, 4.5, 1.35],
    [-5.0, 2.2, 3.8, 1.2],
    [5.0, 2.1, 3.9, 1.25],
    [0.0, -1.6, 5.6, 1.85],
  ];

  for (let i = 0; i < TOTAL_POINTS; i += 1) {
    const i3 = i * 3;
    if (i < 9500) {
      const tree = trees[i % trees.length];
      const [tx, tz, height, radius] = tree;
      const isTrunk = rand() < 0.34;
      if (isTrunk) {
        const y = rand() * height * 0.82;
        const a = rand() * Math.PI * 2;
        const r = (0.16 + (1 - y / height) * 0.16) * (0.75 + rand() * 0.35);
        posOut[i3] = tx + Math.cos(a) * r;
        posOut[i3 + 1] = y - 0.85;
        posOut[i3 + 2] = tz + Math.sin(a) * r;
        const lit = Math.cos(a - 0.8) * 0.5 + 0.5;
        colOut[i3] = 0.36 + lit * 0.38;
        colOut[i3 + 1] = 0.24 + lit * 0.24;
        colOut[i3 + 2] = 0.14 + lit * 0.1;
      } else {
        const tier = Math.floor(rand() * 3);
        const yBase = height * (0.52 + tier * 0.17);
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * radius * (1.12 - tier * 0.22);
        posOut[i3] = tx + Math.cos(a) * r;
        posOut[i3 + 1] =
          yBase - Math.pow(Math.max(0, r / radius), 1.5) * 0.55 - 0.85 + (rand() - 0.5) * 0.14;
        posOut[i3 + 2] = tz + Math.sin(a) * r;

        const shade = (tier / 2) * 0.45 + rand() * 0.45;
        colOut[i3] = 0.18 + shade * 0.36;
        colOut[i3 + 1] = 0.42 + shade * 0.46;
        colOut[i3 + 2] = 0.22 + shade * 0.2;
      }
    } else if (i < 16000) {
      const x = (rand() - 0.5) * 12.5;
      const y = 2.4 + Math.pow(rand(), 1.15) * 2.0 - Math.cos(x * 0.48) * 0.3;
      const z = 1.6 + (rand() - 0.5) * 3.8;
      posOut[i3] = x;
      posOut[i3 + 1] = y;
      posOut[i3 + 2] = z;

      const pick = rand();
      if (pick < 0.62) {
        colOut[i3] = 0.28 + rand() * 0.28;
        colOut[i3 + 1] = 0.64 + rand() * 0.32;
        colOut[i3 + 2] = 0.3 + rand() * 0.2;
      } else {
        colOut[i3] = 0.8 + rand() * 0.2;
        colOut[i3 + 1] = 0.46 + rand() * 0.22;
        colOut[i3 + 2] = 0.6 + rand() * 0.2;
      }
    } else if (i < 22500) {
      const z = -2.2 + rand() * 7.2;
      const width = 1.6 + (z + 2.2) * 0.36;
      const x = (rand() - 0.5) * width;
      posOut[i3] = x;
      posOut[i3 + 1] = -0.82 + (rand() - 0.5) * 0.06;
      posOut[i3 + 2] = z;

      const centerGlow = 1 - Math.min(1, Math.abs(x) / (width * 0.55));
      colOut[i3] = 0.55 + centerGlow * 0.44;
      colOut[i3 + 1] = 0.32 + centerGlow * 0.4;
      colOut[i3 + 2] = 0.14 + centerGlow * 0.24;
    } else {
      const isSpore = rand() < 0.28;
      if (isSpore) {
        posOut[i3] = (rand() - 0.5) * 12;
        posOut[i3 + 1] = -0.4 + rand() * 4.2;
        posOut[i3 + 2] = (rand() - 0.5) * 10;
        colOut[i3] = 0.38 + rand() * 0.3;
        colOut[i3 + 1] = 0.8 + rand() * 0.18;
        colOut[i3 + 2] = 0.72 + rand() * 0.22;
      } else {
        const a = rand() * Math.PI * 2;
        const dist = 2.0 + rand() * 3.8;
        const t = rand();
        posOut[i3] = Math.cos(a) * dist + Math.cos(a + 0.2) * t * 0.65;
        posOut[i3 + 1] = -0.84 + Math.sin(t * Math.PI) * 0.58;
        posOut[i3 + 2] = Math.sin(a) * dist + Math.sin(a + 0.2) * t * 0.65;
        colOut[i3] = 0.28 + t * 0.38;
        colOut[i3 + 1] = 0.56 + t * 0.36;
        colOut[i3 + 2] = 0.22 + t * 0.16;
      }
    }
  }
}

function buildTRexSurfacePoints(
  posOut: Float32Array,
  colOut: Float32Array,
  isTRexOut: Float32Array,
  trexRoot: THREE.Object3D | null,
  rand: () => number,
): void {
  const triangles: Array<{
    a: THREE.Vector3;
    b: THREE.Vector3;
    c: THREE.Vector3;
    normal: THREE.Vector3;
    area: number;
    kind: "body" | "tooth" | "eye";
  }> = [];

  if (trexRoot) {
    trexRoot.updateMatrixWorld(true);
    const vA = new THREE.Vector3();
    const vB = new THREE.Vector3();
    const vC = new THREE.Vector3();
    const ab = new THREE.Vector3();
    const ac = new THREE.Vector3();

    trexRoot.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      const geo = mesh.geometry;
      const posAttr = geo.attributes.position as THREE.BufferAttribute | undefined;
      if (!posAttr) return;

      const name = mesh.name.toLowerCase();
      const kind: "body" | "tooth" | "eye" =
        name.includes("eye") || name.includes("sphere")
          ? "eye"
          : name.includes("tooth")
            ? "tooth"
            : "body";

      const index = geo.index;
      const triCount = index ? Math.floor(index.count / 3) : Math.floor(posAttr.count / 3);
      const stride = triCount > 12000 ? 2 : 1;

      const cosY = Math.cos(0.24);
      const sinY = Math.sin(0.24);

      for (let t = 0; t < triCount; t += stride) {
        const i0 = index ? index.getX(t * 3) : t * 3;
        const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
        const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;

        vA.fromBufferAttribute(posAttr, i0).multiplyScalar(1.42);
        vB.fromBufferAttribute(posAttr, i1).multiplyScalar(1.42);
        vC.fromBufferAttribute(posAttr, i2).multiplyScalar(1.42);

        for (const v of [vA, vB, vC]) {
          const rx = v.x * cosY + v.z * sinY;
          const rz = -v.x * sinY + v.z * cosY;
          v.set(rx, v.y - 0.85, rz + 0.35);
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
          area: kind === "eye" ? area * 28 : kind === "tooth" ? area * 4.5 : area,
          kind,
        });
      }
    });
  }

  if (triangles.length > 0) {
    let totalArea = 0;
    const cdf = new Float32Array(triangles.length);
    for (let i = 0; i < triangles.length; i += 1) {
      totalArea += triangles[i].area;
      cdf[i] = totalArea;
    }

    const sunDir = new THREE.Vector3(0.55, 0.72, 0.42).normalize();
    const bodyReserve = 20500;

    for (let i = 0; i < TOTAL_POINTS; i += 1) {
      const i3 = i * 3;
      if (i < bodyReserve) {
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

        posOut[i3] = tri.a.x * w + tri.b.x * u + tri.c.x * v;
        posOut[i3 + 1] = tri.a.y * w + tri.b.y * u + tri.c.y * v;
        posOut[i3 + 2] = tri.a.z * w + tri.b.z * u + tri.c.z * v;
        isTRexOut[i] = 1.0;

        if (tri.kind === "eye") {
          colOut[i3] = 1.0;
          colOut[i3 + 1] = 0.72;
          colOut[i3 + 2] = 0.16;
        } else if (tri.kind === "tooth") {
          colOut[i3] = 0.98;
          colOut[i3 + 1] = 0.94;
          colOut[i3 + 2] = 0.82;
        } else {
          const ndl = Math.max(0, tri.normal.dot(sunDir));
          const rim = Math.pow(1 - Math.abs(tri.normal.z), 2.2) * 0.4;
          const lit = Math.min(1, ndl * 0.85 + rim);
          colOut[i3] = 0.22 + lit * 0.74;
          colOut[i3 + 1] = 0.34 + lit * 0.46;
          colOut[i3 + 2] = 0.2 + lit * 0.2;
        }
      } else if (i < 24500) {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * 4.4;
        posOut[i3] = Math.cos(a) * r;
        posOut[i3 + 1] = -0.84;
        posOut[i3 + 2] = Math.sin(a) * r + 0.6;
        isTRexOut[i] = 0.0;
        const glow = Math.max(0, 1 - r / 4.2);
        colOut[i3] = 0.62 * glow + 0.14;
        colOut[i3 + 1] = 0.44 * glow + 0.12;
        colOut[i3 + 2] = 0.22 * glow + 0.08;
      } else {
        const x = (rand() - 0.5) * 14.0;
        const y = 2.6 + Math.pow(rand(), 1.3) * 2.2;
        const z = -1.5 - rand() * 5.0;
        posOut[i3] = x;
        posOut[i3 + 1] = y;
        posOut[i3 + 2] = z;
        isTRexOut[i] = 0.0;
        colOut[i3] = 0.28 + rand() * 0.26;
        colOut[i3 + 1] = 0.58 + rand() * 0.26;
        colOut[i3 + 2] = 0.32 + rand() * 0.18;
      }
    }
    return;
  }

  for (let i = 0; i < TOTAL_POINTS; i += 1) {
    const i3 = i * 3;
    const a = rand() * Math.PI * 2;
    const r = 1.6 + rand() * 3.8;
    posOut[i3] = Math.cos(a) * r;
    posOut[i3 + 1] = (rand() - 0.3) * 4.0;
    posOut[i3 + 2] = Math.sin(a) * r - 1.0;
    isTRexOut[i] = 0.0;
    colOut[i3] = 0.42;
    colOut[i3 + 1] = 0.68;
    colOut[i3 + 2] = 0.44;
  }
}

function updateTRexSampleAttributes(
  geometry: THREE.BufferGeometry,
  trexObject: THREE.Object3D,
): void {
  const posAttr = geometry.attributes.aPosTRex as THREE.BufferAttribute;
  const colAttr = geometry.attributes.aColTRex as THREE.BufferAttribute;
  const isTRexAttr = geometry.attributes.aIsTRex as THREE.BufferAttribute;
  const rand = createSeededRandom(8842);

  buildTRexSurfacePoints(
    posAttr.array as Float32Array,
    colAttr.array as Float32Array,
    isTRexAttr.array as Float32Array,
    trexObject,
    rand,
  );
  posAttr.needsUpdate = true;
  colAttr.needsUpdate = true;
  isTRexAttr.needsUpdate = true;
}

export function ParticleUniverse({ stateRef, trexObject }: ParticleUniverseProps) {
  const matRef = useRef<THREE.ShaderMaterial | null>(null);

  const { geometry, material } = useMemo(() => {
    const rand = createSeededRandom(202601);
    const posCover = new Float32Array(TOTAL_POINTS * 3);
    const colCover = new Float32Array(TOTAL_POINTS * 3);
    const posForest = new Float32Array(TOTAL_POINTS * 3);
    const colForest = new Float32Array(TOTAL_POINTS * 3);
    const posTRex = new Float32Array(TOTAL_POINTS * 3);
    const colTRex = new Float32Array(TOTAL_POINTS * 3);
    const isTRex = new Float32Array(TOTAL_POINTS);
    const sizes = new Float32Array(TOTAL_POINTS);
    const phases = new Float32Array(TOTAL_POINTS);

    buildCoverState(posCover, colCover, rand);
    buildForestState(posForest, colForest, rand);
    buildTRexSurfacePoints(posTRex, colTRex, isTRex, null, rand);

    for (let i = 0; i < TOTAL_POINTS; i += 1) {
      sizes[i] = 1.15 + Math.pow(rand(), 2.1) * 2.2;
      phases[i] = rand();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(posCover, 3));
    geo.setAttribute("aPosCover", new THREE.BufferAttribute(posCover, 3));
    geo.setAttribute("aColCover", new THREE.BufferAttribute(colCover, 3));
    geo.setAttribute("aPosForest", new THREE.BufferAttribute(posForest, 3));
    geo.setAttribute("aColForest", new THREE.BufferAttribute(colForest, 3));
    geo.setAttribute("aPosTRex", new THREE.BufferAttribute(posTRex, 3));
    geo.setAttribute("aColTRex", new THREE.BufferAttribute(colTRex, 3));
    geo.setAttribute("aIsTRex", new THREE.BufferAttribute(isTRex, 1));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: UNIVERSE_VERTEX_SHADER,
      fragmentShader: UNIVERSE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uRoar: { value: 0 },
        uCalm: { value: 0 },
        uPixelRatio: {
          value: typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 1.5),
        },
        uPointer: { value: new THREE.Vector2(0, 0) },
      },
    });

    return { geometry: geo, material: mat };
  }, []);

  useEffect(() => {
    matRef.current = material;
    if (!trexObject) return;
    updateTRexSampleAttributes(geometry, trexObject);
  }, [geometry, material, trexObject]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(() => {
    const state = stateRef.current;
    const mat = matRef.current;
    if (!mat) return;

    mat.uniforms.uTime.value = state.elapsedTime;
    mat.uniforms.uProgress.value = state.scrollCurrent;
    mat.uniforms.uRoar.value = state.roarPulse;
    mat.uniforms.uCalm.value = state.reducedMotion || state.motionPaused ? 1 : 0;
    mat.uniforms.uPointer.value.set(state.smoothPointerX, state.smoothPointerY);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
