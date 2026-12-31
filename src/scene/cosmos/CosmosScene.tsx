"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { damp, smoothstep, type StoryControlState } from "@/lib/storyChapters";
import {
  sampleExtinctionStorm,
  sampleFootprintLandscape,
  sampleFossilStrata,
  sampleGenesisUniverse,
  sampleLostWorld,
  sampleReflectionCosmos,
  sampleTRexVolume,
  sampleWaterfallAndRiver,
} from "@/scene/cosmos/cosmosSamplers";
import { createCosmosMaterial } from "@/scene/cosmos/cosmosShaders";

interface CosmosSceneProps {
  stateRef: RefObject<StoryControlState>;
  onFootstepThump: () => void;
}

interface CameraStop {
  p: number;
  pos: THREE.Vector3;
  look: THREE.Vector3;
}

interface EntropyTelemetry {
  pooledPoints: number;
  renderedPoints: number;
  drawCalls: number;
  fps: number;
  tier: string;
  chapter: number;
  progress: number;
}

declare global {
  interface Window {
    __ENTROPY_TELEMETRY__?: EntropyTelemetry;
  }
}

const STOPS: ReadonlyArray<CameraStop> = [
  // 00 — GENESIS: Vast spiral particle cosmos filling full viewport
  { p: 0.0, pos: new THREE.Vector3(0.0, 2.2, 11.4), look: new THREE.Vector3(0.0, 0.0, 0.0) },
  // 01 — THE LOST WORLD: Full-viewport prehistoric forest, waterfall, river, mountains, moon
  { p: 0.19, pos: new THREE.Vector3(0.0, 1.35, 11.2), look: new THREE.Vector3(0.0, 0.9, -0.8) },
  // 02 — FOOTPRINTS: Dramatic canyon floor with 3 organic theropod footprints
  { p: 0.33, pos: new THREE.Vector3(0.65, 4.4, 7.6), look: new THREE.Vector3(-0.3, -0.85, -0.25) },
  // 03 — THE GIANTS: Iconic side-profile 240K volumetric rim-lit T-Rex in full living world
  { p: 0.48, pos: new THREE.Vector3(12.2, 1.85, -0.5), look: new THREE.Vector3(0.0, 0.38, -0.05) },
  // 04 — INSIDE THE PREDATOR: Dramatic anatomical peel with violet/amber/ivory rim lighting
  { p: 0.63, pos: new THREE.Vector3(9.8, 1.95, 1.9), look: new THREE.Vector3(0.3, 1.25, 2.0) },
  // 05 — EXTINCTION: Volcanic burgundy-violet storm + jagged meteor + shockwave ring
  { p: 0.76, pos: new THREE.Vector3(-0.6, 1.5, 12.0), look: new THREE.Vector3(0.4, 1.25, -1.8) },
  // 06 — WHAT REMAINS: Full GLB skull + segmented vertebrae + 11 ribs + ammonite strata
  { p: 0.87, pos: new THREE.Vector3(0.0, 1.75, 8.8), look: new THREE.Vector3(0.0, -0.25, 0.0) },
  // 07 — REFLECTION: Serene horizontal mirror pool, golden halo & 5 3D particle stars
  { p: 0.98, pos: new THREE.Vector3(0.0, 0.25, 9.2), look: new THREE.Vector3(0.0, 0.2, 0.0) },
];

function updateMat(
  mat: THREE.ShaderMaterial,
  time: number,
  calm: number,
  px: number,
  py: number,
  opacity: number,
): void {
  mat.uniforms.uTime.value = time;
  mat.uniforms.uCalm.value = calm;
  mat.uniforms.uPointer.value.set(px, py);
  mat.uniforms.uOpacity.value = opacity;
}

export function CosmosScene({ stateRef, onFootstepThump }: CosmosSceneProps) {
  const { camera, gl, size } = useThree();
  const bgRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const matsRef = useRef<Record<string, THREE.ShaderMaterial> | null>(null);
  const ptsRef = useRef<{
    genesis: THREE.Object3D | null;
    world: THREE.Object3D | null;
    water: THREE.Object3D | null;
    tracks: THREE.Object3D | null;
    trex: THREE.Object3D | null;
    meteor: THREE.Object3D | null;
    fossil: THREE.Object3D | null;
    reflection: THREE.Object3D | null;
  }>({
    genesis: null,
    world: null,
    water: null,
    tracks: null,
    trex: null,
    meteor: null,
    fossil: null,
    reflection: null,
  });
  const fpsRef = useRef({ frames: 0, acc: 0, value: 60 });

  const [trexGeo, setTrexGeo] = useState<THREE.BufferGeometry | null>(null);
  const [fossilGlbGeo, setFossilGlbGeo] = useState<THREE.BufferGeometry | null>(null);

  // Zero-book 1.10-million-point GPU pool desktop / 440,000 mobile
  const layers = useMemo(() => {
    const mobile = typeof window !== "undefined" && window.innerWidth < 768;
    const g = mobile ? 64000 : 160000;
    const w = mobile ? 96000 : 240000;
    const wf = mobile ? 24000 : 60000;
    const tr = mobile ? 56000 : 140000;
    const tx = mobile ? 96000 : 240000;
    const mt = mobile ? 44000 : 110000;
    const fs = mobile ? 36000 : 90000;
    const rf = mobile ? 24000 : 60000;
    return {
      mobile,
      pooledTotal: g + w + wf + tr + tx + mt + fs + rf,
      genesis: sampleGenesisUniverse(g),
      world: sampleLostWorld(w),
      water: sampleWaterfallAndRiver(wf),
      tracks: sampleFootprintLandscape(tr),
      meteor: sampleExtinctionStorm(mt),
      fossilFallback: sampleFossilStrata(null, fs),
      reflection: sampleReflectionCosmos(rf),
      trexTargetCount: tx,
      fossilTargetCount: fs,
    };
  }, []);

  const mats = useMemo(
    () => ({
      genesis: createCosmosMaterial({
        isGenesis: true,
        blending: THREE.AdditiveBlending,
        baseOpacity: 0.85,
        minPointSize: 1.05,
        maxPointSize: 3.8,
        sizeScale: 12.2,
        glow: 0.36,
      }),
      world: createCosmosMaterial({
        isWorld: true,
        blending: THREE.NormalBlending,
        baseOpacity: 0.94,
        minPointSize: 1.05,
        maxPointSize: 3.4,
        sizeScale: 11.6,
        glow: 0.2,
      }),
      water: createCosmosMaterial({
        isWaterfall: true,
        blending: THREE.AdditiveBlending,
        baseOpacity: 0.78,
        minPointSize: 1.05,
        maxPointSize: 3.5,
        sizeScale: 11.8,
        glow: 0.44,
      }),
      tracks: createCosmosMaterial({
        blending: THREE.NormalBlending,
        baseOpacity: 0.95,
        minPointSize: 1.08,
        maxPointSize: 3.6,
        sizeScale: 12.0,
        glow: 0.24,
      }),
      trex: createCosmosMaterial({
        isCreature: true,
        blending: THREE.NormalBlending,
        baseOpacity: 0.98,
        minPointSize: 1.05,
        maxPointSize: 3.2,
        sizeScale: 11.4,
        glow: 0.26,
      }),
      meteor: createCosmosMaterial({
        isMeteor: true,
        blending: THREE.AdditiveBlending,
        baseOpacity: 0.78,
        minPointSize: 1.08,
        maxPointSize: 4.0,
        sizeScale: 12.6,
        glow: 0.46,
      }),
      fossil: createCosmosMaterial({
        blending: THREE.NormalBlending,
        baseOpacity: 0.96,
        minPointSize: 1.05,
        maxPointSize: 3.4,
        sizeScale: 11.6,
        glow: 0.22,
      }),
      reflection: createCosmosMaterial({
        isReflection: true,
        blending: THREE.AdditiveBlending,
        baseOpacity: 0.84,
        minPointSize: 1.05,
        maxPointSize: 3.8,
        sizeScale: 12.2,
        glow: 0.4,
      }),
    }),
    [],
  );

  useEffect(() => {
    let disposed = false;
    const loader = new GLTFLoader();
    loader.load(
      "/models/trex-glb-viewer.glb",
      (gltf) => {
        if (!disposed) {
          setTrexGeo(sampleTRexVolume(gltf.scene, layers.trexTargetCount).geometry);
          setFossilGlbGeo(sampleFossilStrata(gltf.scene, layers.fossilTargetCount).geometry);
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
    };
  }, [layers.trexTargetCount, layers.fossilTargetCount]);

  useEffect(() => {
    matsRef.current = mats;
    return () => {
      matsRef.current = null;
      layers.genesis.geometry.dispose();
      layers.world.geometry.dispose();
      layers.water.geometry.dispose();
      layers.tracks.geometry.dispose();
      layers.meteor.geometry.dispose();
      layers.fossilFallback.geometry.dispose();
      layers.reflection.geometry.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [layers, mats]);

  useEffect(() => () => { trexGeo?.dispose(); }, [trexGeo]);
  useEffect(() => () => { fossilGlbGeo?.dispose(); }, [fossilGlbGeo]);

  const scratchRef = useRef({
    pos: new THREE.Vector3(),
    look: new THREE.Vector3(),
    anatPos: new THREE.Vector3(),
    anatLook: new THREE.Vector3(),
    curAnatPos: new THREE.Vector3(9.8, 1.95, 1.9),
    curAnatLook: new THREE.Vector3(0.3, 1.25, 2.0),
    offset: new THREE.Vector3(),
    c0: new THREE.Color("#030204"),
    c1: new THREE.Color("#040e09"),
    c2: new THREE.Color("#0f0703"),
    c3: new THREE.Color("#0d0303"),
    c4: new THREE.Color("#110615"),
    c5: new THREE.Color("#2b0b1f"),
    c6: new THREE.Color("#0c0f12"),
    c7: new THREE.Color("#06050a"),
    tintCrimson: new THREE.Color("#c84224"),
    tintViolet: new THREE.Color("#9e2c7c"),
  });

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const state = stateRef.current;
    const calm = state.reducedMotion || state.motionPaused;
    const calmVal = calm ? 1 : 0;

    const fpsState = fpsRef.current;
    fpsState.frames += 1;
    fpsState.acc += rawDelta;
    if (fpsState.acc >= 0.4) {
      fpsState.value = Math.round(fpsState.frames / fpsState.acc);
      fpsState.frames = 0;
      fpsState.acc = 0;
    }

    if (!calm) state.elapsedTime += dt;

    state.scrollCurrent = damp(state.scrollCurrent, state.scrollTarget, 4.4, dt);
    state.smoothPointerX = damp(state.smoothPointerX, state.pointerX, 4.0, dt);
    state.smoothPointerY = damp(state.smoothPointerY, state.pointerY, 4.0, dt);
    state.lookCurrentX = damp(state.lookCurrentX, state.lookTargetX, 4.5, dt);
    state.lookCurrentY = damp(state.lookCurrentY, state.lookTargetY, 4.5, dt);
    state.pointerVelocity = damp(state.pointerVelocity, 0, 3.0, dt);
    state.roarPulse = damp(state.roarPulse, 0, 2.1, dt);
    state.starBurstPulse = damp(state.starBurstPulse, 0, 1.5, dt);
    state.thumpPulse = damp(state.thumpPulse, 0, 1.4, dt);

    const p = state.scrollCurrent;
    const t = state.elapsedTime;
    const px = state.smoothPointerX;
    const py = state.smoothPointerY;

    if (!calm && p > 0.25 && p < 0.4 && t >= state.nextThumpTime) {
      state.thumpPulse = 1;
      state.nextThumpTime = t + 2.8;
      onFootstepThump();
    }

    let a = STOPS[0];
    let b = STOPS[STOPS.length - 1];
    for (let i = 0; i < STOPS.length - 1; i += 1) {
      if (p >= STOPS[i].p && p <= STOPS[i + 1].p) {
        a = STOPS[i];
        b = STOPS[i + 1];
        break;
      }
    }
    const s = scratchRef.current;
    const lt = b.p > a.p ? smoothstep(a.p, b.p, p) : 0;
    s.pos.lerpVectors(a.pos, b.pos, lt);
    s.look.lerpVectors(a.look, b.look, lt);

    const anatMix = smoothstep(0.54, 0.61, p) * (1 - smoothstep(0.68, 0.74, p));
    if (state.anatomyFocus === "skull") {
      s.anatPos.set(7.5, 1.85, 2.85);
      s.anatLook.set(0.88, 1.35, 4.1);
    } else if (state.anatomyFocus === "torso") {
      s.anatPos.set(9.6, 1.75, 0.35);
      s.anatLook.set(0.25, 0.85, 0.65);
    } else if (state.anatomyFocus === "limbs") {
      s.anatPos.set(11.8, 1.45, -2.0);
      s.anatLook.set(-0.25, 0.35, -1.6);
    } else {
      s.anatPos.set(12.2, 2.0, -0.35);
      s.anatLook.set(0.1, 0.45, 0.15);
    }
    s.curAnatPos.lerp(s.anatPos, 1 - Math.exp(-4.0 * dt));
    s.curAnatLook.lerp(s.anatLook, 1 - Math.exp(-4.0 * dt));
    if (anatMix > 0.01) {
      s.pos.lerp(s.curAnatPos, anatMix);
      s.look.lerp(s.curAnatLook, anatMix);
    }

    const aspect = size.height > 0 ? size.width / size.height : 1.6;
    if (aspect < 1.38) {
      const fit = Math.min(1.85, 1.38 / Math.max(aspect, 0.62));
      s.offset.subVectors(s.pos, s.look).multiplyScalar(fit);
      s.pos.copy(s.look).add(s.offset);
      s.pos.y += (fit - 1) * 0.2;
    }

    const shake = calm ? 0 : state.thumpPulse * Math.sin(t * 36) * 0.06;
    const parallax = calm ? 0 : p > 0.9 ? 0.1 : 0.36;

    camera.position.set(
      s.pos.x + px * parallax + state.lookCurrentX * 1.4,
      s.pos.y - py * parallax * 0.55 - state.lookCurrentY * 0.65 + shake,
      s.pos.z,
    );
    camera.lookAt(s.look.x + state.lookCurrentX * 0.38, s.look.y - state.lookCurrentY * 0.22, s.look.z);

    if (bgRef.current) {
      bgRef.current
        .copy(s.c0)
        .lerp(s.c1, smoothstep(0.1, 0.2, p))
        .lerp(s.c2, smoothstep(0.24, 0.34, p))
        .lerp(s.c3, smoothstep(0.38, 0.48, p))
        .lerp(s.c4, smoothstep(0.54, 0.63, p))
        .lerp(s.c5, smoothstep(0.68, 0.76, p))
        .lerp(s.c6, smoothstep(0.81, 0.88, p))
        .lerp(s.c7, smoothstep(0.91, 0.97, p));
    }
    if (fogRef.current && bgRef.current) fogRef.current.color.copy(bgRef.current);

    const M = matsRef.current;
    if (!M) return;

    // 00 — GENESIS
    const genOp = 1 - smoothstep(0.08, 0.17, p);
    updateMat(M.genesis, t, calmVal, px, py, genOp * 0.88);
    M.genesis.uniforms.uTransMode.value = 0.0;
    M.genesis.uniforms.uDisperse.value = smoothstep(0.08, 0.17, p) * 0.85;

    // 01 — THE LOST WORLD (+ framing in 03 & dissolving in 05)
    const wIn = smoothstep(0.08, 0.17, p);
    const wOutTracks = 1 - smoothstep(0.24, 0.31, p);
    const wKingFrame = smoothstep(0.38, 0.46, p) * (1 - smoothstep(0.54, 0.6, p)) * 0.74;
    const wExtinct = smoothstep(0.69, 0.76, p) * (1 - smoothstep(0.8, 0.85, p)) * 0.82;
    const wFadeFinal = 1 - smoothstep(0.8, 0.85, p);
    const worldOp = wIn * Math.max(wOutTracks, wKingFrame, wExtinct) * wFadeFinal;
    updateMat(M.world, t, calmVal, px, py, Math.min(1.0, worldOp * 1.05));
    M.world.uniforms.uTransMode.value = p > 0.65 ? 3.0 : 1.0;
    M.world.uniforms.uDisperse.value =
      p > 0.65
        ? smoothstep(0.73, 0.83, p) * 0.88
        : smoothstep(0.23, 0.31, p) * 0.75 * (1 - smoothstep(0.35, 0.4, p));
    M.world.uniforms.uTint.value.copy(wExtinct > 0.2 ? s.tintViolet : s.tintCrimson);
    M.world.uniforms.uTintMix.value = wKingFrame * 0.38 + smoothstep(0.68, 0.77, p) * 0.7;

    // Waterfall & Meandering Reflective River
    const waterOp =
      smoothstep(0.1, 0.19, p) * (1 - smoothstep(0.25, 0.31, p)) +
      smoothstep(0.4, 0.47, p) * (1 - smoothstep(0.55, 0.61, p)) * 0.65;
    updateMat(M.water, t, calmVal, px, py, Math.min(0.88, waterOp * 0.82));

    // 02 — FOOTPRINTS
    const trackOp = smoothstep(0.24, 0.32, p) * (1 - smoothstep(0.39, 0.45, p));
    updateMat(M.tracks, t, calmVal, px, py, trackOp * 0.96);
    M.tracks.uniforms.uTransMode.value = 2.0;
    M.tracks.uniforms.uDisperse.value = smoothstep(0.38, 0.46, p) * 0.82;

    // 03 & 04 — THE GIANTS / INSIDE THE PREDATOR
    const rexOp = smoothstep(0.36, 0.42, p) * (1 - smoothstep(0.71, 0.79, p));
    const anatNum =
      state.anatomyFocus === "skull"
        ? 1
        : state.anatomyFocus === "torso"
          ? 2
          : state.anatomyFocus === "limbs"
            ? 3
            : 0;
    updateMat(M.trex, t, calmVal, px, py, rexOp * 1.0);
    M.trex.uniforms.uTransMode.value = 3.0;
    M.trex.uniforms.uRoar.value = state.roarPulse;
    M.trex.uniforms.uEyeReveal.value = smoothstep(0.36, 0.42, p);
    M.trex.uniforms.uBodyReveal.value = smoothstep(0.4, 0.48, p);
    M.trex.uniforms.uAnatomyMix.value = anatMix;
    M.trex.uniforms.uAnatomyMode.value = anatNum;
    M.trex.uniforms.uDisperse.value = smoothstep(0.69, 0.8, p) * 0.92;

    // 05 — EXTINCTION
    const meteorOp = smoothstep(0.68, 0.75, p) * (1 - smoothstep(0.79, 0.84, p));
    updateMat(M.meteor, t, calmVal, px, py, meteorOp * 0.82);
    M.meteor.uniforms.uTransMode.value = 4.0;
    M.meteor.uniforms.uDisperse.value = smoothstep(0.79, 0.85, p) * 0.75;

    // 06 — WHAT REMAINS (clears cleanly before 07 Reflection UI enters!)
    const fossilOp = smoothstep(0.81, 0.86, p) * (1 - smoothstep(0.89, 0.925, p));
    updateMat(M.fossil, t, calmVal, px, py, fossilOp * 0.98);
    M.fossil.uniforms.uTransMode.value = 4.0;
    M.fossil.uniforms.uDisperse.value = smoothstep(0.89, 0.93, p) * 0.72;

    // 07 — REFLECTION
    const refOp = smoothstep(0.9, 0.96, p);
    updateMat(M.reflection, t, calmVal, px, py, refOp * 0.88);
    M.reflection.uniforms.uStarBurst.value = state.starBurstPulse;
    M.reflection.uniforms.uSelectedRating.value = state.selectedRating;
    M.reflection.uniforms.uHoveredRating.value = state.hoveredRating;

    const P = ptsRef.current;
    if (P.genesis) P.genesis.visible = genOp > 0.005;
    if (P.world) P.world.visible = worldOp > 0.005;
    if (P.water) P.water.visible = waterOp > 0.005;
    if (P.tracks) P.tracks.visible = trackOp > 0.005;
    if (P.trex) P.trex.visible = rexOp > 0.005;
    if (P.meteor) P.meteor.visible = meteorOp > 0.005;
    if (P.fossil) P.fossil.visible = fossilOp > 0.005;
    if (P.reflection) P.reflection.visible = refOp > 0.005;

    if (typeof window !== "undefined") {
      window.__ENTROPY_TELEMETRY__ = {
        pooledPoints: layers.pooledTotal,
        renderedPoints: gl.info.render.points,
        drawCalls: gl.info.render.calls,
        fps: fpsState.value,
        tier: layers.mobile ? "mobile-440k" : "desktop-1.10M",
        chapter: state.activeChapter,
        progress: Number(p.toFixed(3)),
      };
    }
  });

  const activeFossilGeo = fossilGlbGeo ?? layers.fossilFallback.geometry;

  return (
    <>
      <color ref={bgRef} attach="background" args={["#030204"]} />
      <fog ref={fogRef} attach="fog" args={["#030204", 16, 44]} />

      {/* 100% pure book-free GPU particle universe — ZERO solid meshes! */}
      <points ref={(el) => { ptsRef.current.genesis = el; }} geometry={layers.genesis.geometry} material={mats.genesis} frustumCulled={false} />
      <points ref={(el) => { ptsRef.current.world = el; }} geometry={layers.world.geometry} material={mats.world} frustumCulled={false} />
      <points ref={(el) => { ptsRef.current.water = el; }} geometry={layers.water.geometry} material={mats.water} frustumCulled={false} />
      <points ref={(el) => { ptsRef.current.tracks = el; }} geometry={layers.tracks.geometry} material={mats.tracks} frustumCulled={false} />
      {trexGeo ? (
        <points ref={(el) => { ptsRef.current.trex = el; }} geometry={trexGeo} material={mats.trex} frustumCulled={false} />
      ) : null}
      <points ref={(el) => { ptsRef.current.meteor = el; }} geometry={layers.meteor.geometry} material={mats.meteor} frustumCulled={false} />
      <points ref={(el) => { ptsRef.current.fossil = el; }} geometry={activeFossilGeo} material={mats.fossil} frustumCulled={false} />
      <points ref={(el) => { ptsRef.current.reflection = el; }} geometry={layers.reflection.geometry} material={mats.reflection} frustumCulled={false} />
    </>
  );
}
