"use client";

import { useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { damp, smoothstep, type StoryControlState } from "@/lib/storyChapters";
import { AncientChronicleBook } from "@/scene/book/AncientChronicleBook";
import { JurassicParticleEngine } from "@/scene/particles/JurassicParticleEngine";

interface JurassicSceneProps {
  stateRef: RefObject<StoryControlState>;
  onFootstepThump: () => void;
}

interface CameraStop {
  p: number;
  pos: THREE.Vector3;
  look: THREE.Vector3;
}

const STOPS: ReadonlyArray<CameraStop> = [
  { p: 0.0, pos: new THREE.Vector3(0.45, 0.3, 10.2), look: new THREE.Vector3(0.0, 0.2, 0) },
  { p: 0.19, pos: new THREE.Vector3(0.5, 2.2, 9.8), look: new THREE.Vector3(0.0, 0.85, -0.4) },
  // 02: Ochre/bronze terraced footprints lifted crisply above open spread
  { p: 0.33, pos: new THREE.Vector3(0.4, 5.2, 6.2), look: new THREE.Vector3(-0.3, -0.65, 0.0) },
  // 03: Iconic full side-profile crimson volumetric particle T-Rex hero reveal
  { p: 0.48, pos: new THREE.Vector3(12.2, 2.35, -0.65), look: new THREE.Vector3(0.0, 0.45, -0.05) },
  // 04: Crisp side-profile electric amber interactive anatomical dissection
  { p: 0.63, pos: new THREE.Vector3(12.4, 2.35, -0.55), look: new THREE.Vector3(0.05, 0.55, 0.0) },
  { p: 0.76, pos: new THREE.Vector3(-1.8, 2.4, 11.4), look: new THREE.Vector3(0.4, 1.2, -1.6) },
  { p: 0.87, pos: new THREE.Vector3(0.4, 2.6, 8.8), look: new THREE.Vector3(0.0, -0.35, 0.0) },
  { p: 0.98, pos: new THREE.Vector3(0.0, 0.1, 8.6), look: new THREE.Vector3(0.0, 0.05, 0.0) },
];

export function JurassicScene({ stateRef, onFootstepThump }: JurassicSceneProps) {
  const { camera, size } = useThree();
  const bgRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);

  const scratchRef = useRef({
    pos: new THREE.Vector3(),
    look: new THREE.Vector3(),
    anatPos: new THREE.Vector3(),
    anatLook: new THREE.Vector3(),
    curAnatPos: new THREE.Vector3(12.4, 2.35, -0.55),
    curAnatLook: new THREE.Vector3(0.05, 0.55, 0.0),
    offset: new THREE.Vector3(),
    c0: new THREE.Color("#050403"),
    c1: new THREE.Color("#060e08"),
    c2: new THREE.Color("#140b05"),
    c3: new THREE.Color("#130505"),
    c4: new THREE.Color("#11090c"),
    c5: new THREE.Color("#1e0a16"),
    c6: new THREE.Color("#0c0d0e"),
    c7: new THREE.Color("#120e09"),
  });

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const state = stateRef.current;
    const calm = state.reducedMotion || state.motionPaused;

    if (!calm) state.elapsedTime += dt;

    state.scrollCurrent = damp(state.scrollCurrent, state.scrollTarget, 4.4, dt);
    state.smoothPointerX = damp(state.smoothPointerX, state.pointerX, 4.0, dt);
    state.smoothPointerY = damp(state.smoothPointerY, state.pointerY, 4.0, dt);
    state.lookCurrentX = damp(state.lookCurrentX, state.lookTargetX, 4.5, dt);
    state.lookCurrentY = damp(state.lookCurrentY, state.lookTargetY, 4.5, dt);
    state.pointerVelocity = damp(state.pointerVelocity, 0, 3.0, dt);
    state.roarPulse = damp(state.roarPulse, 0, 2.2, dt);
    state.starBurstPulse = damp(state.starBurstPulse, 0, 1.8, dt);
    state.thumpPulse = damp(state.thumpPulse, 0, 1.4, dt);

    const p = state.scrollCurrent;

    if (!calm && p > 0.25 && p < 0.4 && state.elapsedTime >= state.nextThumpTime) {
      state.thumpPulse = 1;
      state.nextThumpTime = state.elapsedTime + 2.8;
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

    // In CH.04, smoothly glide camera onto the selected anatomical region
    const anatWeight = smoothstep(0.54, 0.61, p) * (1 - smoothstep(0.68, 0.74, p));
    if (state.anatomyFocus === "skull") {
      s.anatPos.set(7.4, 2.05, 2.75);
      s.anatLook.set(0.88, 1.45, 4.1);
    } else if (state.anatomyFocus === "torso") {
      s.anatPos.set(9.4, 2.0, 0.15);
      s.anatLook.set(0.25, 0.95, 0.65);
    } else if (state.anatomyFocus === "limbs") {
      s.anatPos.set(11.6, 1.65, -2.0);
      s.anatLook.set(-0.25, 0.45, -1.6);
    } else {
      s.anatPos.set(12.4, 2.35, -0.55);
      s.anatLook.set(0.05, 0.55, 0.0);
    }
    s.curAnatPos.lerp(s.anatPos, 1 - Math.exp(-4.0 * dt));
    s.curAnatLook.lerp(s.anatLook, 1 - Math.exp(-4.0 * dt));
    if (anatWeight > 0.01) {
      s.pos.lerp(s.curAnatPos, anatWeight);
      s.look.lerp(s.curAnatLook, anatWeight);
    }

    // Pull back proportionally on narrower/square viewports so side-profile subjects never clip
    const aspect = size.height > 0 ? size.width / size.height : 1.6;
    if (aspect < 1.35) {
      const fit = Math.min(1.85, 1.35 / Math.max(aspect, 0.62));
      s.offset.subVectors(s.pos, s.look).multiplyScalar(fit);
      s.pos.copy(s.look).add(s.offset);
      s.pos.y += (fit - 1) * 0.25;
    }

    const shake = calm ? 0 : state.thumpPulse * Math.sin(state.elapsedTime * 36) * 0.06;
    const parallax = calm ? 0 : p > 0.9 ? 0.12 : 0.38;

    camera.position.set(
      s.pos.x + state.smoothPointerX * parallax + state.lookCurrentX * 1.4,
      s.pos.y - state.smoothPointerY * parallax * 0.6 - state.lookCurrentY * 0.7 + shake,
      s.pos.z,
    );
    camera.lookAt(
      s.look.x + state.lookCurrentX * 0.4,
      s.look.y - state.lookCurrentY * 0.25,
      s.look.z,
    );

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
    if (keyRef.current) {
      keyRef.current.intensity = p > 0.9 ? 3.2 : p < 0.12 ? 3.1 : 1.65;
    }
  });

  return (
    <>
      <color ref={bgRef} attach="background" args={["#050403"]} />
      <fog ref={fogRef} attach="fog" args={["#050403", 12, 32]} />

      <hemisphereLight args={["#d6c8a8", "#16110b", 0.75]} />
      <directionalLight ref={keyRef} position={[6.5, 7.5, 7.5]} intensity={3.1} color="#f2c478" />
      <directionalLight position={[-6.5, 4.0, -5.0]} intensity={1.35} color="#a08868" />

      <AncientChronicleBook stateRef={stateRef} />
      <JurassicParticleEngine stateRef={stateRef} />
    </>
  );
}
