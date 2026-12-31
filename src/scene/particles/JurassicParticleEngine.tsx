"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { StoryControlState } from "@/lib/storyChapters";
import {
  createSeededRandom,
  sampleWordmarkPoints,
} from "@/scene/materials/storybookTextures";

interface JurassicParticleEngineProps {
  stateRef: RefObject<StoryControlState>;
}

/** Packs RGB [0..1] into 7-bit-per-channel base-128 integer float (max 2,097,151 — exact in IEEE-754 float32 even after +0.5). */
function packRgb(r: number, g: number, b: number): number {
  const ri = Math.max(0, Math.min(127, Math.round(r * 127)));
  const gi = Math.max(0, Math.min(127, Math.round(g * 127)));
  const bi = Math.max(0, Math.min(127, Math.round(b * 127)));
  return ri + gi * 128 + bi * 16384;
}

// Total vertex attributes: 9 (well below WebGL's guaranteed minimum of 16!):
// position (cover), aPosForest, aPosTracks, aPosTRex, aPosExtinct, aPosFossil, aColA, aColB, aMeta
const VERTEX_SHADER = /* glsl */ `
  attribute vec3 aPosForest;
  attribute vec3 aPosTracks;
  attribute vec3 aPosTRex;
  attribute vec3 aPosExtinct;
  attribute vec3 aPosFossil;
  attribute vec3 aColA; // x=Cover, y=Forest, z=Tracks (24-bit packed RGB)
  attribute vec3 aColB; // x=TRex,  y=Extinct, z=Fossil (24-bit packed RGB)
  attribute vec3 aMeta; // x=size,  y=phase,   z=partTag (0=env,1=skull,2=eye,3=torso,4=limbs)

  uniform float uTime;
  uniform float uProgress;
  uniform float uRoar;
  uniform float uStarBurst;
  uniform float uAnatomyMode;
  uniform float uCalm;
  uniform float uPixelRatio;
  uniform vec2 uPointer;

  varying vec3 vColor;
  varying float vAlpha;

  vec3 unpackRgb(float packed) {
    float p = floor(packed + 0.5);
    float b = floor(p / 16384.0);
    float rem = p - b * 16384.0;
    float g = floor(rem / 128.0);
    float r = rem - g * 128.0;
    return vec3(r, g, b) / 127.0;
  }

  void main() {
    float alive = 1.0 - uCalm;
    float pSize = aMeta.x;
    float pPhase = aMeta.y;
    float pTag = aMeta.z;

    float mForest  = smoothstep(0.08, 0.18, uProgress);
    float mTracks  = smoothstep(0.22, 0.31, uProgress);
    float mTRex    = smoothstep(0.36, 0.47, uProgress);
    float mAnat    = smoothstep(0.54, 0.62, uProgress) * (1.0 - smoothstep(0.68, 0.74, uProgress));
    float mExtinct = smoothstep(0.68, 0.77, uProgress);
    float mFossil  = smoothstep(0.80, 0.88, uProgress);
    float mReview  = smoothstep(0.90, 0.96, uProgress);

    vec3 cCover   = unpackRgb(aColA.x);
    vec3 cForest  = unpackRgb(aColA.y);
    vec3 cTracks  = unpackRgb(aColA.z);
    vec3 cTRex    = unpackRgb(aColB.x);
    vec3 cExtinct = unpackRgb(aColB.y);
    vec3 cFossil  = unpackRgb(aColB.z);

    vec3 pos = mix(position, aPosForest, mForest);
    pos = mix(pos, aPosTracks, mTracks);
    pos = mix(pos, aPosTRex, mTRex);

    vec3 col = mix(cCover, cForest, mForest);
    col = mix(col, cTracks, mTracks);
    col = mix(col, cTRex, mTRex);

    float swirl = (
      sin(mForest * 3.14159) * 0.65 +
      sin(mTracks * 3.14159) * 0.55 +
      sin(mTRex * 3.14159) * 0.85 +
      sin(mExtinct * 3.14159) * 1.35 +
      sin(mFossil * 3.14159) * 0.55
    );
    float ang = pPhase * 6.28318 + uTime * 0.35 * alive;
    pos += vec3(cos(ang), sin(ang * 1.3) * 0.6, sin(ang)) * swirl * 0.42;

    float isCreature = step(0.5, pTag);
    if (mTRex > 0.05 && mExtinct < 0.95 && isCreature > 0.5) {
      vec3 lp = aPosTRex;
      float chest = exp(-pow((lp.z - 1.45) / 1.15, 2.0)) * smoothstep(0.9, 2.2, lp.y);
      float breath = sin(uTime * 1.2) * 0.045 * alive;
      pos.x *= 1.0 + breath * chest;
      pos.y += breath * chest * 0.6;

      float tail = smoothstep(0.15, -4.3, lp.z);
      pos.x += sin(uTime * 0.86 - lp.z * 0.72) * 0.28 * tail * alive;

      float head = smoothstep(2.4, 4.4, lp.z) * smoothstep(0.6, 2.2, lp.y);
      pos.x += sin(uTime * 0.55) * 0.08 * head * alive;

      float jaw = smoothstep(3.0, 4.4, lp.z) * (1.0 - smoothstep(1.3, 1.75, lp.y));
      pos.y -= (0.03 + uRoar * 0.38) * jaw;
    }

    float dimFactor = 1.0;
    if (mAnat > 0.02) {
      if (isCreature > 0.5) {
        vec3 sep = vec3(0.0);
        if (pTag < 2.5) sep = vec3(0.0, 0.14, 0.34);
        else if (pTag < 3.5) sep = vec3(0.0, 0.1, 0.0);
        else sep = vec3(0.0, -0.04, -0.28);
        pos += sep * mAnat;

        float lum = clamp(dot(cTRex, vec3(0.35, 0.45, 0.2)), 0.18, 1.0);
        vec3 anatCol = pTag < 1.5
          ? vec3(0.98, 0.94, 0.82) * (0.48 + lum * 0.82)
          : pTag < 2.5
            ? vec3(1.0, 0.72, 0.14)
            : vec3(0.94, 0.56, 0.2) * (0.42 + lum * 0.82);
        col = mix(col, anatCol, mAnat * 0.88);
      }

      if (uAnatomyMode > 0.5) {
        bool match = isCreature > 0.5 && (
          (uAnatomyMode < 1.5 && pTag < 2.5) ||
          (uAnatomyMode >= 1.5 && uAnatomyMode < 2.5 && pTag > 2.5 && pTag < 3.5) ||
          (uAnatomyMode >= 2.5 && pTag > 3.5)
        );
        dimFactor = mix(1.0, match ? 1.18 : 0.1, mAnat);
      }
    }

    pos = mix(pos, aPosExtinct, mExtinct);
    col = mix(col, cExtinct, mExtinct);

    pos = mix(pos, aPosFossil, mFossil);
    col = mix(col, cFossil, mFossil);

    if (mReview > 0.01) {
      float rx = cos(pPhase * 6.28318 * 3.0) * (3.4 + sin(pPhase * 17.0) * 1.4);
      float ry = sin(pPhase * 6.28318 * 3.0) * (2.3 + cos(pPhase * 13.0) * 0.8);
      float burst = uStarBurst * (0.4 + fract(pPhase * 7.0) * 1.2);
      vec3 haloPos = vec3(rx + cos(ang) * burst, ry + sin(ang) * burst, 0.8 + fract(pPhase * 5.0) * 0.8);
      pos = mix(pos, haloPos, mReview * 0.84);
      col = mix(col, mix(vec3(0.92, 0.76, 0.42), vec3(0.98, 0.94, 0.84), fract(pPhase * 9.0)), mReview);
    }

    // CH.03 eyes ignite FIRST out of crimson darkness -> skull & fangs -> full volumetric body
    float alphaReveal = 1.0;
    if (uProgress > 0.34 && uProgress < 0.50 && isCreature > 0.5) {
      if (pTag > 1.5 && pTag < 2.5) {
        alphaReveal = smoothstep(0.34, 0.40, uProgress);
      } else if (pTag < 1.5) {
        alphaReveal = smoothstep(0.39, 0.46, uProgress);
      } else {
        alphaReveal = smoothstep(0.42, 0.50, uProgress);
      }
    }

    pos.xy += uPointer * (0.14 + 0.06 * sin(pPhase * 12.0)) * (1.0 - mReview * 0.5);
    pos.x += sin(uTime * 0.34 + pPhase * 15.0) * 0.045 * alive;
    pos.y += cos(uTime * 0.28 + pPhase * 11.0) * 0.035 * alive;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depthScale = 13.2 / max(1.6, -mvPos.z);
    float twinkle = 0.86 + 0.14 * sin(uTime * 2.2 + pPhase * 30.0);
    float eyeBoost = (pTag > 1.5 && pTag < 2.5 && mTRex > 0.1 && mExtinct < 0.7)
      ? mix(1.45, 1.2, mAnat)
      : 1.0;
    float maxPt = mix(5.0, 3.6, mTRex * (1.0 - mExtinct));
    gl_PointSize = clamp(pSize * depthScale * twinkle * eyeBoost * uPixelRatio, 1.65, maxPt);

    float distFade = smoothstep(38.0, 6.0, -mvPos.z);
    vColor = col * (0.96 + 0.22 * twinkle) * (uRoar * 0.28 * isCreature + 1.0);
    vAlpha = distFade * alphaReveal * dimFactor * mix(0.96, 0.48, mReview * 0.5);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float mask = smoothstep(0.5, 0.14, d);
    gl_FragColor = vec4(vColor, mask * vAlpha);
  }
`;

function fillCoverState(pos: Float32Array, colA: Float32Array, count: number, rand: () => number) {
  const wordCount = Math.floor(count * 0.22);
  const words = sampleWordmarkPoints("ENTROPY", wordCount, 4.6, 1.05);
  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    if (i < wordCount) {
      pos[i3] = words[i3];
      pos[i3 + 1] = words[i3 + 1] + 2.55;
      pos[i3 + 2] = words[i3 + 2] + 0.6;
      colA[i3] = packRgb(0.98, 0.8 + rand() * 0.14, 0.42 + rand() * 0.2);
    } else if (i < count * 0.68) {
      const x = (rand() - 0.5) * 14.0;
      const y = rand() < 0.72 ? 2.4 + Math.pow(rand(), 1.3) * 2.4 : (rand() - 0.5) * 6.8;
      pos[i3] = x;
      pos[i3 + 1] = y;
      pos[i3 + 2] = -0.8 - rand() * 4.5;
      const g = rand() > 0.35;
      colA[i3] = g
        ? packRgb(0.28 + rand() * 0.18, 0.56 + rand() * 0.22, 0.3 + rand() * 0.14)
        : packRgb(0.88, 0.66, 0.34);
    } else {
      const a = rand() * Math.PI * 2;
      const r = 2.6 + rand() * 2.4;
      pos[i3] = Math.cos(a) * r;
      pos[i3 + 1] = (rand() - 0.5) * 4.8;
      pos[i3 + 2] = Math.sin(a) * 1.4 - 0.5;
      colA[i3] = packRgb(0.9, 0.68, 0.34);
    }
  }
}

function fillForestState(pos: Float32Array, colA: Float32Array, count: number, rand: () => number) {
  const trees: Array<[number, number, number, number]> = [
    [-4.6, -1.6, 4.9, 1.5],
    [-2.8, -0.4, 5.4, 1.65],
    [2.9, -0.3, 5.3, 1.6],
    [4.7, -1.5, 4.8, 1.45],
    [-5.8, 1.5, 4.1, 1.3],
    [5.8, 1.4, 4.2, 1.3],
    [-0.9, -3.2, 6.1, 2.0],
    [1.1, -3.4, 5.9, 1.9],
    [0.0, 1.8, 3.2, 1.0],
  ];
  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    if (i < count * 0.62) {
      const [tx, tz, h, rMax] = trees[i % trees.length];
      if (rand() < 0.32) {
        const y = rand() * h * 0.84;
        const a = rand() * Math.PI * 2;
        const r = (0.14 + (1 - y / h) * 0.18) * (0.75 + rand() * 0.35);
        pos[i3] = tx + Math.cos(a) * r;
        pos[i3 + 1] = y - 1.05;
        pos[i3 + 2] = tz + Math.sin(a) * r;
        const lit = Math.cos(a - 0.8) * 0.5 + 0.5;
        colA[i3 + 1] = packRgb(0.42 + lit * 0.42, 0.26 + lit * 0.26, 0.12 + lit * 0.12);
      } else {
        const tier = Math.floor(rand() * 3);
        const yBase = h * (0.5 + tier * 0.18);
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * rMax * (1.1 - tier * 0.22);
        pos[i3] = tx + Math.cos(a) * r;
        pos[i3 + 1] =
          yBase - Math.pow(Math.max(0, r / rMax), 1.45) * 0.55 - 1.05 + (rand() - 0.5) * 0.12;
        pos[i3 + 2] = tz + Math.sin(a) * r;
        const shade = (tier / 2) * 0.45 + rand() * 0.45;
        colA[i3 + 1] = packRgb(0.16 + shade * 0.42, 0.5 + shade * 0.46, 0.24 + shade * 0.18);
      }
    } else if (i < count * 0.84) {
      const a = rand() * Math.PI * 2;
      const d = 0.6 + rand() * 4.8;
      const t = rand();
      pos[i3] = Math.cos(a) * d + Math.cos(a + 0.15) * t * 0.8;
      pos[i3 + 1] = -1.02 + Math.sin(t * Math.PI) * 0.68;
      pos[i3 + 2] = Math.sin(a) * d * 0.72 + Math.sin(a + 0.15) * t * 0.8;
      colA[i3 + 1] = packRgb(0.24 + t * 0.48, 0.6 + t * 0.36, 0.24 + t * 0.16);
    } else {
      pos[i3] = (rand() - 0.5) * 13.0;
      pos[i3 + 1] = -0.2 + rand() * 4.8;
      pos[i3 + 2] = (rand() - 0.5) * 6.0;
      colA[i3 + 1] = rand() > 0.45 ? packRgb(0.98, 0.8, 0.42) : packRgb(0.32, 0.78, 0.5);
    }
  }
}

function fillTracksState(pos: Float32Array, colA: Float32Array, count: number, rand: () => number) {
  const prints: Array<[number, number, number, number]> = [
    [-1.4, 2.0, -0.22, 0.9],
    [0.5, 0.0, 0.14, 1.0],
    [-0.9, -2.2, -0.18, 0.82],
  ];
  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    if (i < count * 0.38) {
      const [px, pz, rot, sc] = prints[i % prints.length];
      const toe = Math.floor(rand() * 4);
      let lx = 0;
      let lz = 0;
      if (toe === 0) {
        const t = rand();
        lx = (rand() - 0.5) * (0.28 - t * 0.18);
        lz = -0.15 + t * 1.15;
      } else if (toe === 1) {
        const t = rand();
        lx = -0.22 - t * 0.58 + (rand() - 0.5) * 0.14;
        lz = 0.05 + t * 0.82;
      } else if (toe === 2) {
        const t = rand();
        lx = 0.22 + t * 0.58 + (rand() - 0.5) * 0.14;
        lz = 0.05 + t * 0.82;
      } else {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * 0.42;
        lx = Math.cos(a) * r;
        lz = -0.45 + Math.sin(a) * r * 0.8;
      }
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      pos[i3] = px + (lx * c - lz * s) * sc;
      pos[i3 + 1] = -0.58 + (rand() - 0.5) * 0.08;
      pos[i3 + 2] = pz + (lx * s + lz * c) * sc;
      colA[i3 + 2] = packRgb(1.0, 0.72 + rand() * 0.2, 0.22 + rand() * 0.14);
    } else {
      const x = (rand() - 0.5) * 12.5;
      const z = (rand() - 0.5) * 9.5;
      const ridge = Math.sin(x * 0.65) * 0.14 + Math.cos(z * 0.55) * 0.12;
      pos[i3] = x;
      pos[i3 + 1] = -0.78 + ridge;
      pos[i3 + 2] = z;
      const warm = Math.max(0, Math.min(1, 0.5 + ridge * 2.2));
      colA[i3 + 2] = packRgb(0.56 + warm * 0.34, 0.32 + warm * 0.22, 0.12 + warm * 0.1);
    }
  }
}

function fillExtinctState(pos: Float32Array, colB: Float32Array, count: number, rand: () => number) {
  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    if (i < count * 0.18) {
      const t = rand();
      const spread = 0.14 + t * 1.5;
      pos[i3] = 1.4 + t * 5.8 + (rand() - 0.5) * spread;
      pos[i3 + 1] = 2.6 + t * 3.1 + (rand() - 0.5) * spread;
      pos[i3 + 2] = -3.8 - t * 3.2 + (rand() - 0.5) * spread;
      colB[i3 + 1] = packRgb(1.0, 0.94 - t * 0.56, 0.74 - t * 0.6);
    } else {
      const a = rand() * Math.PI * 2;
      const r = 0.8 + Math.pow(rand(), 0.75) * 7.8;
      const y = -1.1 + Math.pow(rand(), 0.85) * 6.4;
      pos[i3] = Math.cos(a) * r;
      pos[i3 + 1] = y;
      pos[i3 + 2] = Math.sin(a) * r * 0.72 - 1.2;
      const pick = rand();
      colB[i3 + 1] =
        pick < 0.45
          ? packRgb(0.98, 0.26 + rand() * 0.34, 0.08 + rand() * 0.12)
          : pick < 0.8
            ? packRgb(0.5 + rand() * 0.24, 0.2 + rand() * 0.12, 0.54 + rand() * 0.24)
            : packRgb(1.0, 0.76, 0.32);
    }
  }
}

function fillFossilState(pos: Float32Array, colB: Float32Array, count: number, rand: () => number) {
  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    const band = rand();
    if (band < 0.36) {
      const t = rand();
      pos[i3] = -3.4 + t * 6.8;
      pos[i3 + 1] = -0.35 + Math.sin(t * Math.PI) * 0.72 + (rand() - 0.5) * 0.18;
      pos[i3 + 2] = Math.sin(t * 2.5) * 0.35 + (rand() - 0.5) * 0.18;
      colB[i3 + 2] = packRgb(0.95, 0.91, 0.8);
    } else if (band < 0.66) {
      const rib = Math.floor(rand() * 7);
      const t = rand();
      const archAngle = t * Math.PI;
      pos[i3] = -1.6 + rib * 0.52 + (rand() - 0.5) * 0.08;
      pos[i3 + 1] = -0.82 + Math.sin(archAngle) * (1.28 - Math.abs(rib - 3) * 0.14);
      pos[i3 + 2] =
        Math.cos(archAngle) * 0.85 * (rand() > 0.5 ? 1 : -1) + (rand() - 0.5) * 0.08;
      colB[i3 + 2] = packRgb(0.9 + rand() * 0.08, 0.86 + rand() * 0.08, 0.74 + rand() * 0.08);
    } else if (band < 0.82) {
      const a = rand() * Math.PI * 2;
      const r = 0.35 + rand() * 0.52;
      pos[i3] = 3.1 + Math.cos(a) * r * 1.35;
      pos[i3 + 1] = -0.05 + Math.sin(a) * r * 0.78;
      pos[i3 + 2] = (rand() - 0.5) * 0.52;
      colB[i3 + 2] = packRgb(0.96, 0.92, 0.78);
    } else {
      pos[i3] = (rand() - 0.5) * 11.5;
      pos[i3 + 1] = -1.02 + (rand() - 0.5) * 0.12;
      pos[i3 + 2] = (rand() - 0.5) * 7.5;
      colB[i3 + 2] = rand() > 0.75 ? packRgb(0.88, 0.78, 0.54) : packRgb(0.46, 0.45, 0.43);
    }
  }
}

function sampleTRexIntoBuffers(
  pos: Float32Array,
  colB: Float32Array,
  meta: Float32Array,
  count: number,
  root: THREE.Object3D,
  rand: () => number,
): void {
  const triangles: Array<{
    a: THREE.Vector3;
    b: THREE.Vector3;
    c: THREE.Vector3;
    normal: THREE.Vector3;
    area: number;
    kind: "skull" | "eye" | "torso" | "limbs";
    isTooth: boolean;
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
    const stride = triCount > 12000 ? 2 : 1;

    for (let t = 0; t < triCount; t += stride) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;

      vA.fromBufferAttribute(posAttr, i0).multiplyScalar(1.48);
      vB.fromBufferAttribute(posAttr, i1).multiplyScalar(1.48);
      vC.fromBufferAttribute(posAttr, i2).multiplyScalar(1.48);

      const midZ = (vA.z + vB.z + vC.z) / 3;
      const midY = (vA.y + vB.y + vC.y) / 3;

      const kind: "skull" | "eye" | "torso" | "limbs" = isEye
        ? "eye"
        : isTooth || (midZ > 2.6 && midY > 1.65)
          ? "skull"
          : midZ > -0.35 && midY > 1.05
            ? "torso"
            : "limbs";

      for (const v of [vA, vB, vC]) {
        const rx = v.x * cosY + v.z * sinY;
        const rz = -v.x * sinY + v.z * cosY;
        v.set(rx, v.y - 0.96, rz + 0.2);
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
        area: isEye ? area * 40 : isTooth ? area * 6.0 : area,
        kind,
        isTooth,
      });
    }
  });

  if (triangles.length === 0) return;
  let total = 0;
  const cdf = new Float32Array(triangles.length);
  for (let i = 0; i < triangles.length; i += 1) {
    total += triangles[i].area;
    cdf[i] = total;
  }

  const sunDir = new THREE.Vector3(0.84, 0.48, 0.22).normalize();
  const creatureCount = Math.floor(count * 0.88);

  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    if (i < creatureCount) {
      const target = rand() * total;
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

      const crispPart = tri.kind === "eye" || tri.kind === "skull" || tri.isTooth;
      const vol = crispPart ? 0 : rand() < 0.16 ? -rand() * 0.06 : 0;
      pos[i3] = tri.a.x * w + tri.b.x * u + tri.c.x * v + tri.normal.x * vol;
      pos[i3 + 1] = tri.a.y * w + tri.b.y * u + tri.c.y * v + tri.normal.y * vol;
      pos[i3 + 2] = tri.a.z * w + tri.b.z * u + tri.c.z * v + tri.normal.z * vol;

      if (tri.kind === "eye") {
        meta[i3 + 2] = 2.0;
        colB[i3] = packRgb(1.0, 0.78, 0.16);
      } else if (tri.isTooth) {
        meta[i3 + 2] = 1.0;
        colB[i3] = packRgb(1.0, 0.96, 0.86);
      } else if (tri.kind === "skull") {
        meta[i3 + 2] = 1.0;
        const ndl = Math.max(0, tri.normal.dot(sunDir));
        const rim = Math.pow(1 - Math.abs(tri.normal.x), 2.2) * 0.42;
        const lit = Math.min(1, ndl * 0.86 + rim);
        colB[i3] = packRgb(0.42 + lit * 0.56, 0.16 + lit * 0.44, 0.1 + lit * 0.18);
      } else {
        meta[i3 + 2] = tri.kind === "torso" ? 3.0 : 4.0;
        const ndl = Math.max(0, tri.normal.dot(sunDir));
        const rim = Math.pow(1 - Math.abs(tri.normal.x), 2.2) * 0.42;
        const lit = Math.min(1, ndl * 0.88 + rim);
        colB[i3] = packRgb(0.38 + lit * 0.6, 0.11 + lit * 0.38, 0.09 + lit * 0.14);
      }
    } else {
      const a = rand() * Math.PI * 2;
      const r = 1.2 + rand() * 4.4;
      pos[i3] = Math.cos(a) * r;
      pos[i3 + 1] = -0.96 + (rand() - 0.5) * 0.1;
      pos[i3 + 2] = Math.sin(a) * r * 0.8;
      meta[i3 + 2] = 0.0;
      colB[i3] = packRgb(0.76 + rand() * 0.2, 0.28 + rand() * 0.24, 0.1);
    }
  }
}

function applyTRexBuffers(geometry: THREE.BufferGeometry, root: THREE.Object3D): void {
  const posAttr = geometry.attributes.aPosTRex as THREE.BufferAttribute;
  const colBAttr = geometry.attributes.aColB as THREE.BufferAttribute;
  const metaAttr = geometry.attributes.aMeta as THREE.BufferAttribute;
  sampleTRexIntoBuffers(
    posAttr.array as Float32Array,
    colBAttr.array as Float32Array,
    metaAttr.array as Float32Array,
    posAttr.count,
    root,
    createSeededRandom(9421),
  );
  posAttr.needsUpdate = true;
  colBAttr.needsUpdate = true;
  metaAttr.needsUpdate = true;
}

export function JurassicParticleEngine({ stateRef }: JurassicParticleEngineProps) {
  const matRef = useRef<THREE.ShaderMaterial | null>(null);

  const { geometry, material } = useMemo(() => {
    const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
    const count = isMobile ? 24000 : 45000;
    const rand = createSeededRandom(202607);

    const posCover = new Float32Array(count * 3);
    const posForest = new Float32Array(count * 3);
    const posTracks = new Float32Array(count * 3);
    const posTRex = new Float32Array(count * 3);
    const posExtinct = new Float32Array(count * 3);
    const posFossil = new Float32Array(count * 3);
    const colA = new Float32Array(count * 3);
    const colB = new Float32Array(count * 3);
    const meta = new Float32Array(count * 3);

    fillCoverState(posCover, colA, count, rand);
    fillForestState(posForest, colA, count, rand);
    fillTracksState(posTracks, colA, count, rand);
    fillExtinctState(posExtinct, colB, count, rand);
    fillFossilState(posFossil, colB, count, rand);
    posTRex.set(posTracks);
    for (let i = 0; i < count; i += 1) {
      const i3 = i * 3;
      colB[i3] = colA[i3 + 2];
      meta[i3] = 1.05 + Math.pow(rand(), 2.1) * 1.95; // size
      meta[i3 + 1] = rand(); // phase
      meta[i3 + 2] = 0; // partTag
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(posCover, 3));
    geo.setAttribute("aPosForest", new THREE.BufferAttribute(posForest, 3));
    geo.setAttribute("aPosTracks", new THREE.BufferAttribute(posTracks, 3));
    geo.setAttribute("aPosTRex", new THREE.BufferAttribute(posTRex, 3));
    geo.setAttribute("aPosExtinct", new THREE.BufferAttribute(posExtinct, 3));
    geo.setAttribute("aPosFossil", new THREE.BufferAttribute(posFossil, 3));
    geo.setAttribute("aColA", new THREE.BufferAttribute(colA, 3));
    geo.setAttribute("aColB", new THREE.BufferAttribute(colB, 3));
    geo.setAttribute("aMeta", new THREE.BufferAttribute(meta, 3));

    const mat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uRoar: { value: 0 },
        uStarBurst: { value: 0 },
        uAnatomyMode: { value: 0 },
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
    let disposed = false;
    const loader = new GLTFLoader();

    loader.load(
      "/models/trex-glb-viewer.glb",
      (gltf) => {
        if (!disposed) {
          applyTRexBuffers(geometry, gltf.scene);
        }
        gltf.scene.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            (child as THREE.Mesh).geometry.dispose();
          }
        });
      },
      undefined,
      () => {},
    );

    return () => {
      disposed = true;
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(() => {
    const state = stateRef.current;
    const mat = matRef.current;
    if (!mat) return;

    const anatNum =
      state.anatomyFocus === "skull"
        ? 1
        : state.anatomyFocus === "torso"
          ? 2
          : state.anatomyFocus === "limbs"
            ? 3
            : 0;

    mat.uniforms.uTime.value = state.elapsedTime;
    mat.uniforms.uProgress.value = state.scrollCurrent;
    mat.uniforms.uRoar.value = state.roarPulse;
    mat.uniforms.uStarBurst.value = state.starBurstPulse;
    mat.uniforms.uAnatomyMode.value = anatNum;
    mat.uniforms.uCalm.value = state.reducedMotion || state.motionPaused ? 1 : 0;
    mat.uniforms.uPointer.value.set(state.smoothPointerX, state.smoothPointerY);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
