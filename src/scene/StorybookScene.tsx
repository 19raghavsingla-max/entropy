"use client";

import { useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { damp, smoothstep, type StoryControlState } from "@/lib/storyChapters";
import { AncientBook } from "@/scene/book/AncientBook";
import { ParticleField } from "@/scene/particles/ParticleField";
import { PrehistoricForest } from "@/scene/world/PrehistoricForest";
import { TRexCreature } from "@/scene/creature/TRexCreature";
import { FossilRemains } from "@/scene/world/FossilRemains";

interface StorybookSceneProps {
  stateRef: RefObject<StoryControlState>;
  onFootstepThump: () => void;
}

interface CameraWaypoint {
  p: number;
  pos: THREE.Vector3;
  look: THREE.Vector3;
}

const WAYPOINTS: ReadonlyArray<CameraWaypoint> = [
  // CH.00 — Entire ancient folio hovering with breathing room inside darkness
  { p: 0.0, pos: new THREE.Vector3(0.45, 0.25, 10.2), look: new THREE.Vector3(-0.08, 0.1, 0) },
  // CH.00 -> CH.01 — Dive into opening spread as mossy forest rises
  { p: 0.16, pos: new THREE.Vector3(-0.2, 2.2, 8.8), look: new THREE.Vector3(0, 0.55, -1.2) },
  // CH.01 — Inside the lush prehistoric fern forest
  { p: 0.24, pos: new THREE.Vector3(1.2, 1.35, 6.8), look: new THREE.Vector3(-0.2, 0.9, -2.0) },
  // CH.02 — Low angle hovering cleanly over wet tridactyl footprints
  { p: 0.37, pos: new THREE.Vector3(0.55, 1.35, 5.25), look: new THREE.Vector3(-0.05, -0.25, 2.15) },
  // CH.03 — Regal hero reveal of full Tyrannosaurus rex emerging from mist
  { p: 0.53, pos: new THREE.Vector3(4.2, 2.15, 8.85), look: new THREE.Vector3(0.2, 1.65, 0.5) },
  // CH.04 — Dramatic side-profile close-up locked onto the glossy amber right eye
  { p: 0.69, pos: new THREE.Vector3(3.65, 3.16, 4.35), look: new THREE.Vector3(1.02, 3.06, 3.72) },
  // CH.05 — Pull back to frame T-Rex silhouette + blazing extinction comet
  { p: 0.82, pos: new THREE.Vector3(2.8, 2.35, 9.8), look: new THREE.Vector3(-0.2, 2.0, -2.6) },
  // CH.06 — Unobstructed overhead look at fossilized ribcage & jawbone
  { p: 0.91, pos: new THREE.Vector3(0.8, 3.1, 4.9), look: new THREE.Vector3(0.0, -0.08, 0.35) },
  // Closing cover
  { p: 1.0, pos: new THREE.Vector3(0.35, 0.25, 10.2), look: new THREE.Vector3(0, 0.12, 0) },
];

export function StorybookScene({ stateRef, onFootstepThump }: StorybookSceneProps) {
  const { camera, size } = useThree();
  const bgRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);

  const scratchRef = useRef({
    pos: new THREE.Vector3(),
    look: new THREE.Vector3(),
    bgDark: new THREE.Color("#090b08"),
    bgForest: new THREE.Color("#131a11"),
    bgExtinction: new THREE.Color("#2b150e"),
    bgAsh: new THREE.Color("#141513"),
    keyWarm: new THREE.Color("#f0be73"),
    keyEmber: new THREE.Color("#ef723c"),
    keyAsh: new THREE.Color("#cbc8be"),
    rimCool: new THREE.Color("#8da38b"),
    rimEmber: new THREE.Color("#c8582e"),
  });

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const state = stateRef.current;
    const calm = state.reducedMotion || state.motionPaused;

    if (!calm) {
      state.elapsedTime += dt;
    }

    state.scrollCurrent = damp(state.scrollCurrent, state.scrollTarget, 4.6, dt);
    state.smoothPointerX = damp(state.smoothPointerX, state.pointerX, 4.2, dt);
    state.smoothPointerY = damp(state.smoothPointerY, state.pointerY, 4.2, dt);
    state.lookCurrentX = damp(state.lookCurrentX, state.lookTargetX, 4.5, dt);
    state.lookCurrentY = damp(state.lookCurrentY, state.lookTargetY, 4.5, dt);
    state.pointerVelocity = damp(state.pointerVelocity, 0, 3.0, dt);
    state.roarPulse = damp(state.roarPulse, 0, 2.2, dt);
    state.thumpPulse = damp(state.thumpPulse, 0, 1.4, dt);

    const p = state.scrollCurrent;

    if (!calm && p > 0.28 && p < 0.44 && state.elapsedTime >= state.nextThumpTime) {
      state.thumpPulse = 1;
      state.nextThumpTime = state.elapsedTime + 2.8;
      onFootstepThump();
    }

    let a = WAYPOINTS[0];
    let b = WAYPOINTS[WAYPOINTS.length - 1];
    for (let i = 0; i < WAYPOINTS.length - 1; i += 1) {
      if (p >= WAYPOINTS[i].p && p <= WAYPOINTS[i + 1].p) {
        a = WAYPOINTS[i];
        b = WAYPOINTS[i + 1];
        break;
      }
    }
    const scratch = scratchRef.current;
    const localT = b.p > a.p ? smoothstep(a.p, b.p, p) : 0;
    scratch.pos.lerpVectors(a.pos, b.pos, localT);
    scratch.look.lerpVectors(a.look, b.look, localT);

    const aspect = size.height > 0 ? size.width / size.height : 1.6;
    if (aspect < 0.85) {
      scratch.pos.z += 2.2;
      scratch.pos.y += 0.35;
    }

    const shake = calm ? 0 : state.thumpPulse * Math.sin(state.elapsedTime * 38) * 0.08;
    const parallaxScale = calm ? 0 : 0.35;

    camera.position.set(
      scratch.pos.x + state.smoothPointerX * parallaxScale + state.lookCurrentX * 1.1,
      scratch.pos.y - state.smoothPointerY * parallaxScale * 0.65 - state.lookCurrentY * 0.6 + shake,
      scratch.pos.z,
    );
    camera.lookAt(
      scratch.look.x + state.lookCurrentX * 0.45,
      scratch.look.y - state.lookCurrentY * 0.25,
      scratch.look.z,
    );

    const forestMix = smoothstep(0.14, 0.28, p) * (1 - smoothstep(0.84, 0.94, p));
    const extinctionMix = smoothstep(0.73, 0.83, p) * (1 - smoothstep(0.88, 0.95, p));
    const ashMix = smoothstep(0.86, 0.95, p);

    if (bgRef.current) {
      bgRef.current
        .copy(scratch.bgDark)
        .lerp(scratch.bgForest, forestMix)
        .lerp(scratch.bgExtinction, extinctionMix)
        .lerp(scratch.bgAsh, ashMix);
    }

    if (fogRef.current && bgRef.current) {
      fogRef.current.color.copy(bgRef.current);
      fogRef.current.near = THREE.MathUtils.lerp(11, 5.5, forestMix);
      fogRef.current.far = THREE.MathUtils.lerp(24, 17, forestMix);
    }

    if (keyLightRef.current) {
      keyLightRef.current.color
        .copy(scratch.keyWarm)
        .lerp(scratch.keyEmber, extinctionMix)
        .lerp(scratch.keyAsh, ashMix);
      keyLightRef.current.intensity =
        THREE.MathUtils.lerp(3.5, 4.2, extinctionMix) * (1 - ashMix * 0.3);
    }

    if (rimLightRef.current) {
      rimLightRef.current.color
        .copy(scratch.rimCool)
        .lerp(scratch.rimEmber, extinctionMix);
      rimLightRef.current.intensity = 2.2 + extinctionMix * 1.6;
    }

    if (hemiLightRef.current) {
      hemiLightRef.current.intensity = 0.92 + forestMix * 0.3 - ashMix * 0.22;
    }
  });

  return (
    <>
      <color ref={bgRef} attach="background" args={["#090b08"]} />
      <fog ref={fogRef} attach="fog" args={["#090b08", 11, 24]} />

      <hemisphereLight ref={hemiLightRef} args={["#c8d4be", "#1c1810", 0.95]} />
      <directionalLight
        ref={keyLightRef}
        position={[7.2, 7.8, 7.6]}
        intensity={3.6}
        color="#f3c57a"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-bias={-0.0005}
      />
      <directionalLight
        ref={rimLightRef}
        position={[-7.5, 4.8, -5.0]}
        intensity={2.4}
        color="#a4baa0"
      />
      {/* Warm sculptural fill positioned safely clear of T-Rex chest (no hotspot!) */}
      <directionalLight
        position={[5.5, 3.2, 6.5]}
        intensity={1.5}
        color="#e6b872"
      />

      <AncientBook stateRef={stateRef} />
      <PrehistoricForest stateRef={stateRef} />
      <TRexCreature stateRef={stateRef} />
      <FossilRemains stateRef={stateRef} />
      <ParticleField stateRef={stateRef} />
    </>
  );
}
