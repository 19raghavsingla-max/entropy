"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { damp, smoothstep, type StoryControlState } from "@/lib/storyChapters";
import {
  sampleAncientWorld,
  sampleExtinctionMeteor,
  sampleFootprintTerrain,
  sampleFossilSkeleton,
  sampleParticleBook,
  sampleReviewPageSculpture,
  sampleTRexCreature,
  sampleWaterfallAndRiver,
} from "@/scene/particleUniverse/particleSamplers";
import { createStippleMaterial } from "@/scene/particleUniverse/particleShaders";

interface ParticleUniverseSceneProps {
  stateRef: RefObject<StoryControlState>;
  reviewAnchorRef?: RefObject<HTMLDivElement | null>;
  onFootstepThump: () => void;
}

interface CameraStop {
  p: number;
  pos: THREE.Vector3;
  look: THREE.Vector3;
}

const STOPS: ReadonlyArray<CameraStop> = [
  // 00: Monumental particle book emerging from darkness (title floats cleanly in dark sky above!)
  { p: 0.0, pos: new THREE.Vector3(0.0, 2.35, 11.8), look: new THREE.Vector3(0.0, 1.1, 0.0) },
  // 01: Full-frame Ancient World forest, waterfall, river, moon & pterosaurs above open book
  { p: 0.19, pos: new THREE.Vector3(0.0, 1.5, 11.6), look: new THREE.Vector3(0.0, 1.05, -0.8) },
  // 02: Elevated bronze/ochre particle terrain & giant footprints filling lower 70%
  { p: 0.33, pos: new THREE.Vector3(0.55, 4.4, 7.6), look: new THREE.Vector3(-0.25, -0.55, -0.25) },
  // 03: Iconic full side-profile Particle King roaring above book, river, trees & moon!
  { p: 0.48, pos: new THREE.Vector3(12.2, 2.0, -0.6), look: new THREE.Vector3(0.0, 0.5, -0.1) },
  // 04: Dramatic close-up Inside the Predator (amber/ivory/violet rim-lit T-Rex!)
  { p: 0.63, pos: new THREE.Vector3(9.6, 2.05, 1.85), look: new THREE.Vector3(0.3, 1.35, 2.05) },
  // 05: Apocalyptic Last Light — blazing diagonal meteor over dissolving ecosystem
  { p: 0.76, pos: new THREE.Vector3(-0.8, 1.8, 12.2), look: new THREE.Vector3(0.4, 1.25, -1.8) },
  // 06: Quiet bone-white & pale-gold particle fossil skeleton resting across book
  { p: 0.87, pos: new THREE.Vector3(0.0, 2.0, 8.8), look: new THREE.Vector3(0.0, -0.15, 0.0) },
  // 07: Upright curved golden final particle review page flanked by ferns & golden T-Rex
  { p: 0.98, pos: new THREE.Vector3(0.0, 0.35, 9.2), look: new THREE.Vector3(0.0, 0.25, 0.0) },
];

function setMatUniforms(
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

export function ParticleUniverseScene({
  stateRef,
  reviewAnchorRef,
  onFootstepThump,
}: ParticleUniverseSceneProps) {
  const { camera, size } = useThree();
  const bgRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const matsRef = useRef<Record<string, THREE.ShaderMaterial> | null>(null);

  const [trexGeo, setTrexGeo] = useState<THREE.BufferGeometry | null>(null);
  const [reviewRexGeo, setReviewRexGeo] = useState<THREE.BufferGeometry | null>(null);

  // Adaptive density budget (~248K pooled desktop / ~132K mobile; zero solid meshes!)
  const layers = useMemo(() => {
    const mobile = typeof window !== "undefined" && window.innerWidth < 768;
    return {
      book: sampleParticleBook(mobile ? 22000 : 42000),
      world: sampleAncientWorld(mobile ? 24000 : 48000),
      water: sampleWaterfallAndRiver(mobile ? 8000 : 14000),
      tracks: sampleFootprintTerrain(mobile ? 13000 : 24000),
      meteor: sampleExtinctionMeteor(mobile ? 11000 : 20000),
      fossil: sampleFossilSkeleton(mobile ? 12000 : 20000),
      reviewFallback: sampleReviewPageSculpture(null, mobile ? 14000 : 26000),
      trexTargetCount: mobile ? 28000 : 54000,
      reviewTargetCount: mobile ? 14000 : 26000,
    };
  }, []);

  const mats = useMemo(
    () => ({
      book: createStippleMaterial({
        isBook: true,
        blending: THREE.AdditiveBlending,
        baseOpacity: 0.92,
        minPointSize: 1.35,
        maxPointSize: 4.5,
        sizeScale: 15.0,
        glow: 0.48,
      }),
      world: createStippleMaterial({
        blending: THREE.NormalBlending,
        baseOpacity: 0.94,
        minPointSize: 1.35,
        maxPointSize: 4.1,
        sizeScale: 14.0,
        glow: 0.25,
      }),
      water: createStippleMaterial({
        isWaterfall: true,
        blending: THREE.AdditiveBlending,
        baseOpacity: 0.85,
        minPointSize: 1.3,
        maxPointSize: 4.2,
        sizeScale: 14.0,
        glow: 0.55,
      }),
      tracks: createStippleMaterial({
        blending: THREE.NormalBlending,
        baseOpacity: 0.95,
        minPointSize: 1.4,
        maxPointSize: 4.4,
        sizeScale: 14.5,
        glow: 0.28,
      }),
      trex: createStippleMaterial({
        isCreature: true,
        blending: THREE.NormalBlending,
        baseOpacity: 0.98,
        minPointSize: 1.45,
        maxPointSize: 3.9,
        sizeScale: 14.2,
        glow: 0.34,
      }),
      meteor: createStippleMaterial({
        isMeteor: true,
        blending: THREE.AdditiveBlending,
        baseOpacity: 0.94,
        minPointSize: 1.4,
        maxPointSize: 4.8,
        sizeScale: 15.5,
        glow: 0.58,
      }),
      fossil: createStippleMaterial({
        blending: THREE.NormalBlending,
        baseOpacity: 0.95,
        minPointSize: 1.35,
        maxPointSize: 4.1,
        sizeScale: 14.0,
        glow: 0.28,
      }),
      review: createStippleMaterial({
        isReview: true,
        blending: THREE.AdditiveBlending,
        baseOpacity: 0.92,
        minPointSize: 1.35,
        maxPointSize: 4.2,
        sizeScale: 14.5,
        glow: 0.45,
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
          const rexCloud = sampleTRexCreature(gltf.scene, layers.trexTargetCount);
          const revCloud = sampleReviewPageSculpture(gltf.scene, layers.reviewTargetCount);
          setTrexGeo(rexCloud.geometry);
          setReviewRexGeo(revCloud.geometry);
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
  }, [layers.trexTargetCount, layers.reviewTargetCount]);

  useEffect(() => {
    matsRef.current = mats;
    return () => {
      matsRef.current = null;
      layers.book.geometry.dispose();
      layers.world.geometry.dispose();
      layers.water.geometry.dispose();
      layers.tracks.geometry.dispose();
      layers.meteor.geometry.dispose();
      layers.fossil.geometry.dispose();
      layers.reviewFallback.geometry.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [layers, mats]);

  useEffect(() => {
    return () => {
      trexGeo?.dispose();
    };
  }, [trexGeo]);

  useEffect(() => {
    return () => {
      reviewRexGeo?.dispose();
    };
  }, [reviewRexGeo]);

  const scratchRef = useRef({
    pos: new THREE.Vector3(),
    look: new THREE.Vector3(),
    anatPos: new THREE.Vector3(),
    anatLook: new THREE.Vector3(),
    curAnatPos: new THREE.Vector3(9.6, 2.05, 1.85),
    curAnatLook: new THREE.Vector3(0.3, 1.35, 2.05),
    offset: new THREE.Vector3(),
    projA: new THREE.Vector3(),
    projB: new THREE.Vector3(),
    c0: new THREE.Color("#030202"),
    c1: new THREE.Color("#030906"),
    c2: new THREE.Color("#0d0703"),
    c3: new THREE.Color("#0b0303"),
    c4: new THREE.Color("#0e0610"),
    c5: new THREE.Color("#2a0b1d"),
    c6: new THREE.Color("#0e1012"),
    c7: new THREE.Color("#070502"),
    tintCrimson: new THREE.Color("#c84224"),
    tintViolet: new THREE.Color("#8a2b6e"),
    tintGold: new THREE.Color("#d9a44a"),
  });

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const state = stateRef.current;
    const calm = state.reducedMotion || state.motionPaused;
    const calmVal = calm ? 1 : 0;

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

    // Camera spline interpolation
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

    // CH.04 smooth anatomy region focus glide
    const anatMix = smoothstep(0.54, 0.61, p) * (1 - smoothstep(0.68, 0.74, p));
    if (state.anatomyFocus === "skull") {
      s.anatPos.set(7.5, 2.0, 2.85);
      s.anatLook.set(0.88, 1.45, 4.1);
    } else if (state.anatomyFocus === "torso") {
      s.anatPos.set(9.6, 1.9, 0.35);
      s.anatLook.set(0.25, 0.9, 0.65);
    } else if (state.anatomyFocus === "limbs") {
      s.anatPos.set(11.8, 1.6, -2.0);
      s.anatLook.set(-0.25, 0.4, -1.6);
    } else {
      s.anatPos.set(12.2, 2.15, -0.35);
      s.anatLook.set(0.1, 0.55, 0.15);
    }
    s.curAnatPos.lerp(s.anatPos, 1 - Math.exp(-4.0 * dt));
    s.curAnatLook.lerp(s.anatLook, 1 - Math.exp(-4.0 * dt));
    if (anatMix > 0.01) {
      s.pos.lerp(s.curAnatPos, anatMix);
      s.look.lerp(s.curAnatLook, anatMix);
    }

    // Aspect-aware pullback so full side profiles & book wings stay framed in any viewport ratio
    const aspect = size.height > 0 ? size.width / size.height : 1.6;
    if (aspect < 1.38) {
      const fit = Math.min(1.85, 1.38 / Math.max(aspect, 0.62));
      s.offset.subVectors(s.pos, s.look).multiplyScalar(fit);
      s.pos.copy(s.look).add(s.offset);
      s.pos.y += (fit - 1) * 0.2;
    }

    const shake = calm ? 0 : state.thumpPulse * Math.sin(t * 36) * 0.06;
    const parallax = calm ? 0 : p > 0.9 ? 0.08 : 0.36;

    camera.position.set(
      s.pos.x + px * parallax + state.lookCurrentX * 1.4,
      s.pos.y - py * parallax * 0.55 - state.lookCurrentY * 0.65 + shake,
      s.pos.z,
    );
    camera.lookAt(s.look.x + state.lookCurrentX * 0.38, s.look.y - state.lookCurrentY * 0.22, s.look.z);

    // Chapter sky color & fog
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
    if (fogRef.current && bgRef.current) {
      fogRef.current.color.copy(bgRef.current);
    }

    // ---- Coordinated GPU Uniform Updates (zero CPU particle loops!) ----
    const M = matsRef.current;
    if (!M) return;

    // 1) Persistent Particle Book cradle (monumental hero at CH.00 -> subtle base under CH.01–07)
    const bookOpen = smoothstep(0.04, 0.17, p);
    const bookDrop = smoothstep(0.05, 0.18, p) * 1.45 + smoothstep(0.9, 0.97, p) * 0.85;
    const bookOpacity =
      p < 0.12
        ? 0.98
        : p > 0.54 && p < 0.7
          ? 0.24
          : p > 0.9
            ? 0.5
            : 0.52;
    setMatUniforms(M.book, t, calmVal, px, py, bookOpacity);
    M.book.uniforms.uBookOpen.value = bookOpen;
    M.book.uniforms.uBookDrop.value = bookDrop;
    M.book.uniforms.uTint.value.copy(s.tintCrimson);
    M.book.uniforms.uTintMix.value =
      smoothstep(0.38, 0.48, p) * (1 - smoothstep(0.68, 0.78, p)) * 0.42;

    // 2) Prehistoric Forest World (dominant CH.01, atmospheric framing CH.03, dissolving CH.05!)
    const wIn = smoothstep(0.09, 0.18, p);
    const wOutTracks = 1 - smoothstep(0.24, 0.31, p);
    const wKingFrame = smoothstep(0.38, 0.46, p) * (1 - smoothstep(0.54, 0.6, p)) * 0.68;
    const wExtinct = smoothstep(0.69, 0.76, p) * (1 - smoothstep(0.8, 0.85, p)) * 0.78;
    const wFadeFinal = 1 - smoothstep(0.8, 0.85, p);
    const worldOp = wIn * Math.max(wOutTracks, wKingFrame, wExtinct) * wFadeFinal;
    setMatUniforms(M.world, t, calmVal, px, py, Math.min(1.0, worldOp * 1.15));
    M.world.uniforms.uDisperse.value = smoothstep(0.73, 0.83, p) * 0.85;
    M.world.uniforms.uTint.value.copy(wExtinct > 0.2 ? s.tintViolet : s.tintCrimson);
    M.world.uniforms.uTintMix.value =
      wKingFrame * 0.38 + smoothstep(0.68, 0.77, p) * 0.68;

    // 3) Waterfall & Reflective River (CH.01 & subtle glint beneath T-Rex in CH.03)
    const waterOp =
      smoothstep(0.11, 0.2, p) *
      (1 - smoothstep(0.26, 0.32, p)) +
      smoothstep(0.4, 0.48, p) * (1 - smoothstep(0.56, 0.62, p)) * 0.45;
    setMatUniforms(M.water, t, calmVal, px, py, Math.min(0.9, waterOp * 0.92));

    // 4) Bronze/Ochre Footprint Terrain (CH.02)
    const trackOp = smoothstep(0.24, 0.32, p) * (1 - smoothstep(0.39, 0.45, p));
    setMatUniforms(M.tracks, t, calmVal, px, py, trackOp * 0.98);
    M.tracks.uniforms.uDisperse.value = smoothstep(0.39, 0.46, p) * 0.5;

    // 5) Rim-lit Particle T-Rex (CH.03 eyes first -> body, CH.04 anatomy dissection, dissolves CH.05)
    const rexOp = smoothstep(0.36, 0.42, p) * (1 - smoothstep(0.71, 0.79, p));
    const eyeRev = smoothstep(0.36, 0.42, p);
    const bodyRev = smoothstep(0.4, 0.48, p);
    const anatNum =
      state.anatomyFocus === "skull"
        ? 1
        : state.anatomyFocus === "torso"
          ? 2
          : state.anatomyFocus === "limbs"
            ? 3
            : 0;
    setMatUniforms(M.trex, t, calmVal, px, py, rexOp * 1.0);
    M.trex.uniforms.uRoar.value = state.roarPulse;
    M.trex.uniforms.uEyeReveal.value = eyeRev;
    M.trex.uniforms.uBodyReveal.value = bodyRev;
    M.trex.uniforms.uAnatomyMix.value = anatMix;
    M.trex.uniforms.uAnatomyMode.value = anatNum;
    M.trex.uniforms.uDisperse.value = smoothstep(0.69, 0.8, p) * 0.9;

    // 6) Extinction Meteor (CH.05 — fades cleanly before CH.06 fossils)
    const meteorOp = smoothstep(0.68, 0.75, p) * (1 - smoothstep(0.79, 0.84, p));
    setMatUniforms(M.meteor, t, calmVal, px, py, meteorOp * 0.96);

    // 7) Bone-White Fossil Skeleton (CH.06)
    const fossilOp = smoothstep(0.81, 0.87, p) * (1 - smoothstep(0.91, 0.95, p));
    setMatUniforms(M.fossil, t, calmVal, px, py, fossilOp * 0.98);
    M.fossil.uniforms.uDisperse.value = smoothstep(0.91, 0.96, p) * 0.5;

    // 8) Final Upright Particle Review Page + 5 Interactive Particle Stars (CH.07)
    const reviewOp = smoothstep(0.9, 0.96, p);
    setMatUniforms(M.review, t, calmVal, px, py, reviewOp * 0.94);
    M.review.uniforms.uStarBurst.value = state.starBurstPulse;
    M.review.uniforms.uSelectedRating.value = state.selectedRating;
    M.review.uniforms.uHoveredRating.value = state.hoveredRating;

    // Anchor the transparent accessible DOM review inputs RIGHT INSIDE the particle page leaf!
    if (reviewAnchorRef?.current && reviewOp > 0.02) {
      s.projA.set(-2.4, 1.45, 0.24).project(camera);
      s.projB.set(2.4, -1.25, 0.24).project(camera);
      const x0 = (s.projA.x * 0.5 + 0.5) * size.width;
      const y0 = (-s.projA.y * 0.5 + 0.5) * size.height;
      const x1 = (s.projB.x * 0.5 + 0.5) * size.width;
      const y1 = (-s.projB.y * 0.5 + 0.5) * size.height;
      const w = Math.max(260, Math.abs(x1 - x0));
      const h = Math.max(220, Math.abs(y1 - y0));
      const cx = (x0 + x1) * 0.5;
      const cy = (y0 + y1) * 0.5;
      const el = reviewAnchorRef.current;
      el.style.left = `${cx.toFixed(1)}px`;
      el.style.top = `${cy.toFixed(1)}px`;
      el.style.width = `${Math.min(w, size.width - 32).toFixed(1)}px`;
      el.style.minHeight = `${Math.min(h, size.height * 0.62).toFixed(1)}px`;
      el.style.opacity = `${smoothstep(0.92, 0.97, p).toFixed(3)}`;
    }
  });

  const activeReviewGeo = reviewRexGeo ?? layers.reviewFallback.geometry;

  return (
    <>
      <color ref={bgRef} attach="background" args={["#030202"]} />
      <fog ref={fogRef} attach="fog" args={["#030202", 14, 38]} />

      {/* 100% pure particle layers — ZERO solid meshes! */}
      <points geometry={layers.book.geometry} material={mats.book} frustumCulled={false} />
      <points geometry={layers.world.geometry} material={mats.world} frustumCulled={false} />
      <points geometry={layers.water.geometry} material={mats.water} frustumCulled={false} />
      <points geometry={layers.tracks.geometry} material={mats.tracks} frustumCulled={false} />
      {trexGeo ? (
        <points geometry={trexGeo} material={mats.trex} frustumCulled={false} />
      ) : null}
      <points geometry={layers.meteor.geometry} material={mats.meteor} frustumCulled={false} />
      <points geometry={layers.fossil.geometry} material={mats.fossil} frustumCulled={false} />
      <points geometry={activeReviewGeo} material={mats.review} frustumCulled={false} />
    </>
  );
}
