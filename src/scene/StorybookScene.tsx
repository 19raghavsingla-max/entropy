"use client";

import { useCallback, useRef, useState, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { damp, smoothstep, type StoryControlState } from "@/lib/storyChapters";
import { PopupBook } from "@/scene/book/PopupBook";
import { ParticleUniverse } from "@/scene/particles/ParticleUniverse";
import { TRexCreature } from "@/scene/creature/TRexCreature";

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
  // ACT I — Closed embossed leather folio suspended in pitch-black stipple night
  { p: 0.0, pos: new THREE.Vector3(0.45, 0.35, 9.6), look: new THREE.Vector3(0.0, 0.25, 0) },
  // ACT II — Elevated diorama view watching actual V-fold paper cutouts rise out of the spread
  { p: 0.23, pos: new THREE.Vector3(-0.3, 3.25, 8.8), look: new THREE.Vector3(0.0, 0.15, -0.3) },
  // ACT III — Dive forward into the 28K-point stipple-pointillist prehistoric forest + footprint path
  { p: 0.42, pos: new THREE.Vector3(0.35, 2.2, 8.6), look: new THREE.Vector3(0.0, 0.9, -0.4) },
  // ACT IV — Pulled-back three-quarter orbit framing ENTIRE 28K-point T-Rex silhouette cleanly
  { p: 0.62, pos: new THREE.Vector3(5.6, 2.6, 10.6), look: new THREE.Vector3(0.0, 1.05, 0.3) },
  // ACT V — Regal hero angle framing full solid living T-Rex atop the unfolded pop-up book
  { p: 0.88, pos: new THREE.Vector3(4.8, 2.35, 10.8), look: new THREE.Vector3(0.0, 1.05, 0.3) },
  { p: 1.0, pos: new THREE.Vector3(4.4, 2.3, 10.9), look: new THREE.Vector3(0.0, 1.05, 0.3) },
];

export function StorybookScene({ stateRef }: StorybookSceneProps) {
  const { camera, size } = useThree();
  const [trexObject, setTrexObject] = useState<THREE.Object3D | null>(null);
  const bgRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.Fog>(null);

  const scratchRef = useRef({
    pos: new THREE.Vector3(),
    look: new THREE.Vector3(),
    bgNight: new THREE.Color("#040504"),
    bgForest: new THREE.Color("#070b07"),
  });

  const handleModelLoaded = useCallback((root: THREE.Object3D) => {
    setTrexObject(root);
  }, []);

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

    const p = state.scrollCurrent;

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
      scratch.pos.z += 2.6;
      scratch.pos.y += 0.45;
    }

    const parallax = calm ? 0 : 0.4;
    camera.position.set(
      scratch.pos.x + state.smoothPointerX * parallax + state.lookCurrentX * 1.4,
      scratch.pos.y - state.smoothPointerY * parallax * 0.6 - state.lookCurrentY * 0.7,
      scratch.pos.z,
    );
    camera.lookAt(
      scratch.look.x + state.lookCurrentX * 0.45,
      scratch.look.y - state.lookCurrentY * 0.25,
      scratch.look.z,
    );

    const forestMix = smoothstep(0.18, 0.42, p);
    if (bgRef.current) {
      bgRef.current.copy(scratch.bgNight).lerp(scratch.bgForest, forestMix);
    }
    if (fogRef.current && bgRef.current) {
      fogRef.current.color.copy(bgRef.current);
    }
  });

  return (
    <>
      <color ref={bgRef} attach="background" args={["#040504"]} />
      <fog ref={fogRef} attach="fog" args={["#040504", 12, 28]} />

      <hemisphereLight args={["#c8d4be", "#1c1810", 0.92]} />
      <directionalLight
        position={[7.2, 8.2, 7.2]}
        intensity={3.4}
        color="#f3c57a"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={26}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-7.5, 4.8, -5.0]} intensity={2.2} color="#92b09c" />
      <directionalLight position={[5.5, 3.0, 6.2]} intensity={1.35} color="#e6b872" />

      <PopupBook stateRef={stateRef} />
      <ParticleUniverse stateRef={stateRef} trexObject={trexObject} />
      <TRexCreature stateRef={stateRef} onModelLoaded={handleModelLoaded} />
    </>
  );
}
