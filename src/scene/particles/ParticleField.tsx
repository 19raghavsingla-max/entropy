"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { smoothstep, type StoryControlState } from "@/lib/storyChapters";
import {
  createSeededRandom,
  sampleWordmarkPoints,
} from "@/scene/materials/storybookTextures";

interface ParticleFieldProps {
  stateRef: RefObject<StoryControlState>;
}

const DUST_COUNT = 680;
const WORD_COUNT = 920;

const DUST_VERTEX_SHADER = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  uniform float uTime;
  uniform float uProgress;
  uniform float uPixelRatio;
  uniform float uPointerEnergy;
  uniform float uCalm;
  varying float vAlpha;
  varying float vHeat;

  void main() {
    vec3 pos = position;
    float calmFactor = 1.0 - uCalm;

    // Environmental motes accelerate upward as glowing embers in CH.05 (0.76 - 0.89)
    float extinction = smoothstep(0.70, 0.84, uProgress) * (1.0 - smoothstep(0.90, 0.98, uProgress));
    float epilogue = smoothstep(0.89, 0.97, uProgress);

    pos.x += sin(uTime * 0.42 + aPhase * 6.2831) * (0.28 + extinction * 0.55) * calmFactor;
    pos.y = mod(pos.y + 4.0 + uTime * (0.14 + extinction * 0.85) * calmFactor, 8.0) - 4.0;
    pos.z += cos(uTime * 0.35 + aPhase * 5.0) * 0.25 * calmFactor;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.65 + 0.35 * sin(uTime * (1.5 + extinction * 2.5) + aPhase * 20.0);
    float boost = 1.0 + uPointerEnergy * 0.45 + extinction * 0.65;
    gl_PointSize = clamp(
      aScale * boost * twinkle * uPixelRatio * (14.0 / max(1.0, -mvPosition.z)),
      1.5,
      22.0
    );

    vHeat = extinction;
    vAlpha = (0.36 + 0.4 * twinkle) * (1.0 - epilogue * 0.25);
  }
`;

const DUST_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorWarm;
  uniform vec3 uColorEmber;
  uniform vec3 uColorAsh;
  uniform float uProgress;
  varying float vAlpha;
  varying float vHeat;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    float glow = pow(1.0 - dist * 2.0, 2.2);

    float ashMix = smoothstep(0.88, 0.97, uProgress);
    vec3 color = mix(uColorWarm, uColorEmber, vHeat);
    color = mix(color, uColorAsh, ashMix);

    gl_FragColor = vec4(color, glow * vAlpha);
  }
`;

const WORD_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aScatter;
  attribute vec3 aTarget;
  attribute float aPhase;
  uniform float uTime;
  uniform float uGather;
  uniform float uPixelRatio;
  uniform float uCalm;
  varying float vAlpha;

  void main() {
    float calmFactor = 1.0 - uCalm;
    vec3 drift = vec3(
      sin(uTime * 0.55 + aPhase * 12.0) * 0.14,
      cos(uTime * 0.48 + aPhase * 9.0) * 0.1,
      sin(uTime * 0.32 + aPhase * 6.0) * 0.08
    ) * calmFactor;

    vec3 pos = mix(aScatter + drift * 2.4, aTarget + drift * 0.08, uGather);
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float shimmer = 0.72 + 0.28 * sin(uTime * 2.2 * calmFactor + aPhase * 18.0);
    gl_PointSize = clamp(
      (1.6 + uGather * 2.1) * shimmer * uPixelRatio * (12.0 / max(1.0, -mvPosition.z)),
      1.5,
      10.0
    );
    vAlpha = (0.15 + uGather * 0.78) * shimmer;
  }
`;

const WORD_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uTint;
  varying float vAlpha;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    float core = pow(1.0 - dist * 2.0, 1.8);
    gl_FragColor = vec4(uTint, core * vAlpha);
  }
`;

export function ParticleField({ stateRef }: ParticleFieldProps) {
  const dustMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const wordMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const wordPointsRef = useRef<THREE.Points>(null);

  const { dustGeo, dustMat, wordGeo, wordMat } = useMemo(() => {
    const pixelRatio =
      typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);

    // 1. Environmental spores / amber motes / extinction embers (deterministic distribution)
    const dustRand = createSeededRandom(5519);
    const dPos = new Float32Array(DUST_COUNT * 3);
    const dScale = new Float32Array(DUST_COUNT);
    const dPhase = new Float32Array(DUST_COUNT);
    for (let i = 0; i < DUST_COUNT; i += 1) {
      dPos[i * 3] = (dustRand() - 0.5) * 18;
      dPos[i * 3 + 1] = (dustRand() - 0.5) * 8;
      dPos[i * 3 + 2] = (dustRand() - 0.5) * 18;
      dScale[i] = 0.9 + dustRand() * 2.6;
      dPhase[i] = dustRand();
    }
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
    dustGeometry.setAttribute("aScale", new THREE.BufferAttribute(dScale, 1));
    dustGeometry.setAttribute("aPhase", new THREE.BufferAttribute(dPhase, 1));

    const dustMaterial = new THREE.ShaderMaterial({
      vertexShader: DUST_VERTEX_SHADER,
      fragmentShader: DUST_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uPointerEnergy: { value: 0 },
        uCalm: { value: 0 },
        uColorWarm: { value: new THREE.Color("#f0c06d") },
        uColorEmber: { value: new THREE.Color("#e86332") },
        uColorAsh: { value: new THREE.Color("#d5ccb8") },
      },
    });

    // 2. Light-writing ENTROPY typography swarm
    const scatterRand = createSeededRandom(7321);
    const targetCoords = sampleWordmarkPoints("ENTROPY", WORD_COUNT, 4.9, 1.15);
    const scatterCoords = new Float32Array(WORD_COUNT * 3);
    const wordPhase = new Float32Array(WORD_COUNT);
    for (let i = 0; i < WORD_COUNT; i += 1) {
      const theta = scatterRand() * Math.PI * 2;
      const radius = 2.8 + scatterRand() * 4.2;
      scatterCoords[i * 3] = Math.cos(theta) * radius;
      scatterCoords[i * 3 + 1] = (scatterRand() - 0.5) * 4.6;
      scatterCoords[i * 3 + 2] = (scatterRand() - 0.5) * 5.0;
      wordPhase[i] = scatterRand();
    }

    const wordGeometry = new THREE.BufferGeometry();
    wordGeometry.setAttribute("position", new THREE.BufferAttribute(targetCoords, 3));
    wordGeometry.setAttribute("aTarget", new THREE.BufferAttribute(targetCoords, 3));
    wordGeometry.setAttribute("aScatter", new THREE.BufferAttribute(scatterCoords, 3));
    wordGeometry.setAttribute("aPhase", new THREE.BufferAttribute(wordPhase, 1));

    const wordMaterial = new THREE.ShaderMaterial({
      vertexShader: WORD_VERTEX_SHADER,
      fragmentShader: WORD_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uGather: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uCalm: { value: 0 },
        uTint: { value: new THREE.Color("#f3cb7d") },
      },
    });

    return {
      dustGeo: dustGeometry,
      dustMat: dustMaterial,
      wordGeo: wordGeometry,
      wordMat: wordMaterial,
    };
  }, []);

  useEffect(() => {
    dustMatRef.current = dustMat;
    wordMatRef.current = wordMat;
    return () => {
      dustGeo.dispose();
      dustMat.dispose();
      wordGeo.dispose();
      wordMat.dispose();
    };
  }, [dustGeo, dustMat, wordGeo, wordMat]);

  useFrame(() => {
    const state = stateRef.current;
    const p = state.scrollCurrent;
    const calm = state.reducedMotion || state.motionPaused;

    if (dustMatRef.current) {
      dustMatRef.current.uniforms.uTime.value = state.elapsedTime;
      dustMatRef.current.uniforms.uProgress.value = p;
      dustMatRef.current.uniforms.uPointerEnergy.value = state.pointerVelocity;
      dustMatRef.current.uniforms.uCalm.value = calm ? 1 : 0;
    }

    if (wordMatRef.current && wordPointsRef.current) {
      const introGather = (1 - smoothstep(0.06, 0.16, p)) * 0.85;
      const outroGather = smoothstep(0.91, 0.98, p) * 0.9;
      const gather = Math.max(introGather, outroGather);

      wordMatRef.current.uniforms.uTime.value = state.elapsedTime;
      wordMatRef.current.uniforms.uGather.value = gather;
      wordMatRef.current.uniforms.uCalm.value = calm ? 1 : 0;
      wordPointsRef.current.visible = gather > 0.04;
      wordPointsRef.current.position.set(
        state.smoothPointerX * 0.18,
        p > 0.7 ? 2.15 : 2.65,
        p > 0.7 ? 0.8 : 0.9,
      );
      wordPointsRef.current.rotation.y = state.smoothPointerX * 0.08;
    }
  });

  return (
    <group name="entropy-particle-field">
      <points geometry={dustGeo} material={dustMat} frustumCulled={false} />
      <points
        ref={wordPointsRef}
        geometry={wordGeo}
        material={wordMat}
        frustumCulled={false}
      />
    </group>
  );
}
