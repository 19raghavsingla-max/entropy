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
  sampleKingSurround,
  sampleLostWorld,
  samplePredatorEye,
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

const STOPS: ReadonlyArray<CameraStop> = [
  // 00 — THE EYE: Aggressive asymmetric close-up staring straight at the visitor
  { p: 0.0, pos: new THREE.Vector3(0.15, 0.08, 7.6), look: new THREE.Vector3(0.38, 0.14, 0.0) },
  // 01 — THE LOST WORLD: Symmetrical conifer colonnade & central corridor
  { p: 0.2, pos: new THREE.Vector3(0.0, 1.35, 10.6), look: new THREE.Vector3(0.0, 0.8, -0.9) },
  // 02 — FOOTPRINTS: Dense topographic contour engraving + 3 crisp theropod tracks
  { p: 0.33, pos: new THREE.Vector3(0.45, 4.3, 7.6), look: new THREE.Vector3(-0.35, -0.85, -0.2) },
  // 03 — THE KING: Full Ultra 260K crisp volumetric T-Rex in hero profile
  { p: 0.47, pos: new THREE.Vector3(12.2, 1.65, -0.45), look: new THREE.Vector3(0.0, 0.25, -0.05) },
  // 04 — THE HUNT: Tight side-profile close-up keeping a single fierce amber eye in view
  { p: 0.62, pos: new THREE.Vector3(7.4, 1.42, 2.05), look: new THREE.Vector3(0.75, 1.15, 3.6) },
  // 05 — EXTINCTION: Precision meteor trajectory & 4 concentric shockwave rings
  { p: 0.75, pos: new THREE.Vector3(-0.4, 1.4, 11.4), look: new THREE.Vector3(0.4, 1.1, -1.8) },
  // 06 — WHAT REMAINS: Museum-specimen fossil skeleton & sediment strata
  { p: 0.87, pos: new THREE.Vector3(0.0, 1.55, 8.9), look: new THREE.Vector3(0.0, -0.25, 0.0) },
  // 07 — REFLECTION: Calm symmetrical concentric ripples & 5 interactive 3D stars
  { p: 0.98, pos: new THREE.Vector3(0.0, 0.25, 9.2), look: new THREE.Vector3(0.0, 0.2, 0.0) },
];

function updateMat(
  mat: THREE.ShaderMaterial,
  time: number,
  liveMotion: number,
  px: number,
  py: number,
  opacity: number,
): void {
  mat.uniforms.uTime.value = time;
  mat.uniforms.uLiveMotion.value = liveMotion;
  mat.uniforms.uPointer.value.set(px, py);
  mat.uniforms.uOpacity.value = opacity;
}

export function CosmosScene({ stateRef, onFootstepThump }: CosmosSceneProps) {
  const { camera, gl, size } = useThree();
  const bgRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const matsRef = useRef<Record<string, THREE.ShaderMaterial> | null>(null);
  const ptsRef = useRef<{
    eye: THREE.Object3D | null;
    world: THREE.Object3D | null;
    water: THREE.Object3D | null;
    tracks: THREE.Object3D | null;
    kingSurround: THREE.Object3D | null;
    trex: THREE.Object3D | null;
    meteor: THREE.Object3D | null;
    fossil: THREE.Object3D | null;
    reflection: THREE.Object3D | null;
  }>({
    eye: null,
    world: null,
    water: null,
    tracks: null,
    kingSurround: null,
    trex: null,
    meteor: null,
    fossil: null,
    reflection: null,
  });
  const fpsRef = useRef({ frames: 0, acc: 0, value: 60 });

  const [trexGeo, setTrexGeo] = useState<THREE.BufferGeometry | null>(null);
  const [fossilGlbGeo, setFossilGlbGeo] = useState<THREE.BufferGeometry | null>(null);

  // Full Ultra density (1,340,000 pooled GPU points desktop / 614,000 mobile including king surround!)
  const layers = useMemo(() => {
    const mobile = typeof window !== "undefined" && window.innerWidth < 768;
    const eyeC = mobile ? 110000 : 240000;
    const worldC = mobile ? 100000 : 220000;
    const waterC = mobile ? 24000 : 60000;
    const trackC = mobile ? 60000 : 140000;
    const kingSC = mobile ? 48000 : 110000;
    const trexC = mobile ? 120000 : 260000;
    const meteorC = mobile ? 56000 : 120000;
    const fossilC = mobile ? 50000 : 110000;
    const refC = mobile ? 40000 : 80000;
    return {
      mobile,
      pooledTotal: eyeC + worldC + waterC + trackC + kingSC + trexC + meteorC + fossilC + refC,
      eye: samplePredatorEye(eyeC),
      world: sampleLostWorld(worldC),
      water: sampleWaterfallAndRiver(waterC),
      tracks: sampleFootprintLandscape(trackC),
      kingSurround: sampleKingSurround(kingSC),
      meteor: sampleExtinctionStorm(meteorC),
      fossilFallback: sampleFossilStrata(null, fossilC),
      reflection: sampleReflectionCosmos(refC),
      trexTargetCount: trexC,
      fossilTargetCount: fossilC,
    };
  }, []);

  const mats = useMemo(
    () => ({
      eye: createCosmosMaterial({
        isEye: true,
        blending: THREE.NormalBlending,
        baseOpacity: 0.99,
        minPointSize: 1.35,
        maxPointSize: 4.0,
        sizeScale: 11.4,
        glow: 0.14,
      }),
      world: createCosmosMaterial({
        isWorld: true,
        blending: THREE.NormalBlending,
        baseOpacity: 0.96,
        minPointSize: 1.1,
        maxPointSize: 3.2,
        sizeScale: 11.0,
        glow: 0.12,
      }),
      water: createCosmosMaterial({
        isWaterfall: true,
        blending: THREE.NormalBlending,
        baseOpacity: 0.72,
        minPointSize: 1.05,
        maxPointSize: 2.8,
        sizeScale: 10.2,
        glow: 0.18,
      }),
      tracks: createCosmosMaterial({
        blending: THREE.NormalBlending,
        baseOpacity: 0.96,
        minPointSize: 1.1,
        maxPointSize: 3.2,
        sizeScale: 11.2,
        glow: 0.14,
      }),
      kingSurround: createCosmosMaterial({
        blending: THREE.NormalBlending,
        baseOpacity: 0.88,
        minPointSize: 1.05,
        maxPointSize: 3.1,
        sizeScale: 11.0,
        glow: 0.12,
      }),
      trex: createCosmosMaterial({
        isCreature: true,
        blending: THREE.NormalBlending,
        baseOpacity: 0.98,
        minPointSize: 1.0,
        maxPointSize: 2.8,
        sizeScale: 10.4,
        glow: 0.12,
      }),
      meteor: createCosmosMaterial({
        isMeteor: true,
        blending: THREE.AdditiveBlending,
        baseOpacity: 0.74,
        minPointSize: 1.05,
        maxPointSize: 3.4,
        sizeScale: 11.4,
        glow: 0.28,
      }),
      fossil: createCosmosMaterial({
        blending: THREE.NormalBlending,
        baseOpacity: 0.96,
        minPointSize: 1.05,
        maxPointSize: 3.0,
        sizeScale: 10.8,
        glow: 0.12,
      }),
      reflection: createCosmosMaterial({
        isReflection: true,
        blending: THREE.NormalBlending,
        baseOpacity: 0.92,
        minPointSize: 1.05,
        maxPointSize: 3.4,
        sizeScale: 11.4,
        glow: 0.22,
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
          if ((child as THREE.Mesh).isMesh) (child as THREE.Mesh).geometry.dispose();
        });
      },
      undefined,
      () => {},
    );
    return () => { disposed = true; };
  }, [layers.trexTargetCount, layers.fossilTargetCount]);

  useEffect(() => {
    matsRef.current = mats;
    return () => {
      matsRef.current = null;
      layers.eye.geometry.dispose();
      layers.world.geometry.dispose();
      layers.water.geometry.dispose();
      layers.tracks.geometry.dispose();
      layers.kingSurround.geometry.dispose();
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
    offset: new THREE.Vector3(),
    c0: new THREE.Color("#030403"),
    c1: new THREE.Color("#040b07"),
    c2: new THREE.Color("#0d0703"),
    c3: new THREE.Color("#090404"),
    c4: new THREE.Color("#060705"),
    c5: new THREE.Color("#1f0816"),
    c6: new THREE.Color("#0a0c0e"),
    c7: new THREE.Color("#050406"),
  });

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const state = stateRef.current;
    // STILL by default! Only live when user explicitly enables Motion: Alive (and not reducedMotion).
    const liveMotion = state.reducedMotion || state.motionPaused ? 0 : 1;

    const fpsState = fpsRef.current;
    fpsState.frames += 1;
    fpsState.acc += rawDelta;
    if (fpsState.acc >= 0.4) {
      fpsState.value = Math.round(fpsState.frames / fpsState.acc);
      fpsState.frames = 0;
      fpsState.acc = 0;
    }

    if (liveMotion > 0) state.elapsedTime += dt;

    state.scrollCurrent = damp(state.scrollCurrent, state.scrollTarget, 4.2, dt);
    state.smoothPointerX = damp(state.smoothPointerX, state.pointerX, 3.6, dt);
    state.smoothPointerY = damp(state.smoothPointerY, state.pointerY, 3.6, dt);
    state.lookCurrentX = damp(state.lookCurrentX, state.lookTargetX, 4.0, dt);
    state.lookCurrentY = damp(state.lookCurrentY, state.lookTargetY, 4.0, dt);
    state.roarPulse = damp(state.roarPulse, 0, 1.8, dt);
    state.starBurstPulse = damp(state.starBurstPulse, 0, 1.6, dt);
    state.thumpPulse = damp(state.thumpPulse, 0, 1.4, dt);

    const p = state.scrollCurrent;
    const t = state.elapsedTime;
    const px = state.smoothPointerX;
    const py = state.smoothPointerY;

    if (liveMotion > 0 && p > 0.27 && p < 0.4 && t >= state.nextThumpTime) {
      state.thumpPulse = 1;
      state.nextThumpTime = t + 3.2;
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

    const aspect = size.height > 0 ? size.width / size.height : 1.6;
    if (aspect < 1.38) {
      const fit = Math.min(1.8, 1.38 / Math.max(aspect, 0.62));
      s.offset.subVectors(s.pos, s.look).multiplyScalar(fit);
      s.pos.copy(s.look).add(s.offset);
    }

    // Rock-solid camera at rest (zero unwanted idle drift!)
    const parallax = p < 0.13 ? 0.08 : 0.14;
    const shake = liveMotion > 0 ? state.thumpPulse * Math.sin(t * 28) * 0.04 : 0;

    camera.position.set(
      s.pos.x + px * parallax + state.lookCurrentX * 0.9,
      s.pos.y - py * parallax * 0.45 - state.lookCurrentY * 0.45 + shake,
      s.pos.z,
    );
    camera.lookAt(s.look.x + state.lookCurrentX * 0.25, s.look.y - state.lookCurrentY * 0.16, s.look.z);

    if (bgRef.current) {
      bgRef.current
        .copy(s.c0)
        .lerp(s.c1, smoothstep(0.1, 0.2, p))
        .lerp(s.c2, smoothstep(0.24, 0.34, p))
        .lerp(s.c3, smoothstep(0.38, 0.48, p))
        .lerp(s.c4, smoothstep(0.53, 0.62, p))
        .lerp(s.c5, smoothstep(0.67, 0.75, p))
        .lerp(s.c6, smoothstep(0.8, 0.87, p))
        .lerp(s.c7, smoothstep(0.91, 0.96, p));
    }
    if (fogRef.current && bgRef.current) fogRef.current.color.copy(bgRef.current);

    const M = matsRef.current;
    if (!M) return;

    const eyeOp = 1 - smoothstep(0.08, 0.15, p);
    const worldOp = smoothstep(0.11, 0.18, p) * (1 - smoothstep(0.24, 0.29, p));
    const waterOp = worldOp * 0.86;
    const trackOp = smoothstep(0.26, 0.31, p) * (1 - smoothstep(0.38, 0.43, p));
    // Surround strictly visible on Chapter 03 ("THE KING") so it frames without touching 04 close-up!
    const kingSurroundOp = smoothstep(0.39, 0.44, p) * (1 - smoothstep(0.52, 0.58, p));
    // Clean fade-out well before Chapter 05 midpoint so T-Rex never bleeds onto the meteor!
    const rexOp = smoothstep(0.39, 0.44, p) * (1 - smoothstep(0.645, 0.695, p));
    const meteorOp = smoothstep(0.685, 0.725, p) * (1 - smoothstep(0.785, 0.825, p));
    const fossilOp = smoothstep(0.815, 0.855, p) * (1 - smoothstep(0.895, 0.93, p));
    const refOp = smoothstep(0.92, 0.96, p);

    updateMat(M.eye, t, liveMotion, px, py, eyeOp * 0.99);
    updateMat(M.world, t, liveMotion, px, py, worldOp * 0.96);
    updateMat(M.water, t, liveMotion, px, py, waterOp);
    updateMat(M.tracks, t, liveMotion, px, py, trackOp * 0.96);
    updateMat(M.kingSurround, t, liveMotion, px, py, kingSurroundOp * 0.9);
    updateMat(M.trex, t, liveMotion, px, py, rexOp * 0.98);
    M.trex.uniforms.uRoar.value = 0; // Provoke feature removed per user request
    updateMat(M.meteor, t, liveMotion, px, py, meteorOp * 0.84);
    updateMat(M.fossil, t, liveMotion, px, py, fossilOp * 0.98);
    updateMat(M.reflection, t, liveMotion, px, py, refOp * 0.92);
    M.reflection.uniforms.uStarBurst.value = state.starBurstPulse;
    M.reflection.uniforms.uSelectedRating.value = state.selectedRating;
    M.reflection.uniforms.uHoveredRating.value = state.hoveredRating;

    const P = ptsRef.current;
    if (P.eye) P.eye.visible = eyeOp > 0.005;
    if (P.world) P.world.visible = worldOp > 0.005;
    if (P.water) P.water.visible = waterOp > 0.005;
    if (P.tracks) P.tracks.visible = trackOp > 0.005;
    if (P.kingSurround) P.kingSurround.visible = kingSurroundOp > 0.005;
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
        tier: layers.mobile ? "ultra-still-mobile" : "ultra-still-1.34M",
        chapter: state.activeChapter,
        progress: Number(p.toFixed(3)),
      };
    }
  });

  const activeFossilGeo = fossilGlbGeo ?? layers.fossilFallback.geometry;

  return (
    <>
      <color ref={bgRef} attach="background" args={["#030403"]} />
      <fog ref={fogRef} attach="fog" args={["#030403", 16, 44]} />

      <points ref={(el) => { ptsRef.current.eye = el; }} geometry={layers.eye.geometry} material={mats.eye} frustumCulled={false} />
      <points ref={(el) => { ptsRef.current.world = el; }} geometry={layers.world.geometry} material={mats.world} frustumCulled={false} />
      <points ref={(el) => { ptsRef.current.water = el; }} geometry={layers.water.geometry} material={mats.water} frustumCulled={false} />
      <points ref={(el) => { ptsRef.current.tracks = el; }} geometry={layers.tracks.geometry} material={mats.tracks} frustumCulled={false} />
      <points ref={(el) => { ptsRef.current.kingSurround = el; }} geometry={layers.kingSurround.geometry} material={mats.kingSurround} frustumCulled={false} />
      {trexGeo ? (
        <points ref={(el) => { ptsRef.current.trex = el; }} geometry={trexGeo} material={mats.trex} frustumCulled={false} />
      ) : null}
      <points ref={(el) => { ptsRef.current.meteor = el; }} geometry={layers.meteor.geometry} material={mats.meteor} frustumCulled={false} />
      <points ref={(el) => { ptsRef.current.fossil = el; }} geometry={activeFossilGeo} material={mats.fossil} frustumCulled={false} />
      <points ref={(el) => { ptsRef.current.reflection = el; }} geometry={layers.reflection.geometry} material={mats.reflection} frustumCulled={false} />
    </>
  );
}
