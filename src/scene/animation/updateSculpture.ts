import type * as THREE from "three";
import type { SculpturalPartSpec } from "@/scene/geometry/monolithGeometry";
import {
  SCULPTURE_LIMITS,
  clamp,
  damp,
  type SculptureControlState,
} from "@/scene/interactions/sculptureState";

export interface SculptureFrameTargets {
  rootGroup: THREE.Group | null;
  datumGroup: THREE.Group | null;
  partObjects: Array<THREE.Object3D | null>;
  parts: SculpturalPartSpec[];
  camera: THREE.Camera;
  viewportAspect: number;
}

/**
 * Pure per-frame kinematics and exponential damping solver.
 * Zero allocations and zero React state mutations per frame.
 */
export function updateSculptureFrame(
  state: SculptureControlState,
  targets: SculptureFrameTargets,
  rawDelta: number,
): void {
  const dt = Math.min(rawDelta, 0.05);
  const calmMode = state.reducedMotion || state.motionPaused;

  if (!calmMode) {
    state.elapsedTime += dt;
  }

  const pLambda = calmMode ? 8 : SCULPTURE_LIMITS.pointerDamping;
  state.smoothPointerX = damp(state.smoothPointerX, state.pointerX, pLambda, dt);
  state.smoothPointerY = damp(state.smoothPointerY, state.pointerY, pLambda, dt);
  state.pointerEnergy = damp(state.pointerEnergy, 0, SCULPTURE_LIMITS.energyDecay, dt);

  state.dragCurrentX = damp(
    state.dragCurrentX,
    state.dragTargetX,
    SCULPTURE_LIMITS.dragDamping,
    dt,
  );
  state.dragCurrentY = damp(
    state.dragCurrentY,
    state.dragTargetY,
    SCULPTURE_LIMITS.dragDamping,
    dt,
  );

  state.scrollCurrent = damp(
    state.scrollCurrent,
    state.scrollTarget,
    SCULPTURE_LIMITS.scrollDamping,
    dt,
  );
  state.fractureCurrent = damp(
    state.fractureCurrent,
    state.fractureTarget,
    SCULPTURE_LIMITS.fractureDamping,
    dt,
  );

  const t = state.elapsedTime;
  const scroll = clamp(state.scrollCurrent, 0, 1);

  const dissection = clamp(Math.max(scroll * 0.92, state.fractureCurrent), 0, 1.05);
  const easedDissection = dissection * dissection * (3 - 2 * Math.min(dissection, 1));

  const isPortrait = targets.viewportAspect < 0.88;
  const isCompactDesktop = targets.viewportAspect >= 0.88 && targets.viewportAspect < 1.25;

  const baseX = isPortrait ? 0 : isCompactDesktop ? 0.56 : 0.92;
  const baseY = isPortrait ? 0.82 : 0.14;
  const targetX = baseX * (1 - scroll * 0.92);
  const targetY =
    baseY * (1 - scroll * 0.65) +
    (calmMode ? 0 : Math.sin(t * SCULPTURE_LIMITS.idleBreathSpeed) * 0.04);

  const targetScale = isPortrait ? 0.56 : isCompactDesktop ? 0.72 : 0.88;

  if (targets.rootGroup) {
    targets.rootGroup.position.x = targetX;
    targets.rootGroup.position.y = targetY;
    targets.rootGroup.position.z = -scroll * 0.4;
    targets.rootGroup.scale.setScalar(targetScale * (1 - easedDissection * 0.14));

    const baseRotX = 0.24;
    const baseRotY = -0.58;
    const baseRotZ = 0.08;

    const idleYaw = calmMode
      ? 0
      : Math.sin(t * SCULPTURE_LIMITS.idleYawSpeed) * 0.22 + t * 0.018;
    const idlePitch = calmMode ? 0 : Math.cos(t * 0.14) * 0.032;

    const pointerTiltX = calmMode ? 0 : -state.smoothPointerY * SCULPTURE_LIMITS.maxTiltX;
    const pointerTiltY = calmMode ? 0 : state.smoothPointerX * SCULPTURE_LIMITS.maxTiltY;

    const scrollYaw = scroll * 1.18;
    const scrollPitch = -scroll * 0.26;
    const scrollRoll = scroll * 0.14;

    targets.rootGroup.rotation.x =
      baseRotX + idlePitch + pointerTiltX + state.dragCurrentX + scrollPitch;
    targets.rootGroup.rotation.y =
      baseRotY + idleYaw + pointerTiltY + state.dragCurrentY + scrollYaw;
    targets.rootGroup.rotation.z = baseRotZ + scrollRoll;
  }

  if (targets.datumGroup) {
    const arcYaw = calmMode ? 0 : t * 0.025;
    targets.datumGroup.rotation.z = arcYaw - scroll * 0.48;
    targets.datumGroup.rotation.x = 0.42 + state.smoothPointerY * 0.06;
    targets.datumGroup.rotation.y = -0.35 + state.smoothPointerX * 0.08 + scroll * 0.28;
    targets.datumGroup.scale.setScalar(1 + easedDissection * 0.14);
  }

  const baseCamZ = isPortrait ? 9.4 : isCompactDesktop ? 8.3 : 7.5;
  targets.camera.position.z = baseCamZ + easedDissection * 1.25;
  targets.camera.position.y = 0.1 - scroll * 0.12;

  const energy = calmMode ? 0 : state.pointerEnergy;
  const px = calmMode ? 0 : state.smoothPointerX;
  const py = calmMode ? 0 : state.smoothPointerY;

  for (let i = 0; i < targets.parts.length; i += 1) {
    const obj = targets.partObjects[i];
    if (!obj) continue;

    const spec = targets.parts[i];
    const phase = i * 0.73;

    const idleFloat = calmMode
      ? 0
      : spec.tier === "fragment"
        ? Math.sin(t * 0.65 + phase) * 0.032
        : spec.tier === "core"
          ? Math.sin(t * 0.52 + phase) * 0.014
          : 0;

    const pointerShift = (energy * 0.12 + 0.045) * spec.pointerFactor;
    const explodeFactor = easedDissection + energy * 0.09 * spec.pointerFactor;

    obj.position.set(
      spec.basePosition[0] + spec.explodeOffset[0] * explodeFactor + px * pointerShift,
      spec.basePosition[1] +
        spec.explodeOffset[1] * explodeFactor +
        py * pointerShift +
        idleFloat,
      spec.basePosition[2] + spec.explodeOffset[2] * explodeFactor,
    );

    const idleTwist = calmMode
      ? 0
      : spec.tier === "fragment"
        ? Math.cos(t * 0.4 + phase) * 0.04
        : 0;

    obj.rotation.set(
      spec.baseRotation[0] + spec.explodeRotation[0] * explodeFactor + idleTwist,
      spec.baseRotation[1] + spec.explodeRotation[1] * explodeFactor + px * pointerShift * 0.25,
      spec.baseRotation[2] + spec.explodeRotation[2] * explodeFactor,
    );
  }
}
