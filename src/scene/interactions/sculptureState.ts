export type SculptureMode = "coherent" | "dissected";

export interface SculptureControlState {
  pointerX: number;
  pointerY: number;
  smoothPointerX: number;
  smoothPointerY: number;
  pointerEnergy: number;
  pointerActive: boolean;

  dragTargetX: number;
  dragTargetY: number;
  dragCurrentX: number;
  dragCurrentY: number;
  isDragging: boolean;
  lastDragX: number;
  lastDragY: number;

  scrollTarget: number;
  scrollCurrent: number;

  fractureTarget: number;
  fractureCurrent: number;

  elapsedTime: number;

  motionPaused: boolean;
  reducedMotion: boolean;
}

export function createInitialSculptureState(): SculptureControlState {
  return {
    pointerX: 0,
    pointerY: 0,
    smoothPointerX: 0,
    smoothPointerY: 0,
    pointerEnergy: 0,
    pointerActive: false,

    dragTargetX: 0,
    dragTargetY: 0,
    dragCurrentX: 0,
    dragCurrentY: 0,
    isDragging: false,
    lastDragX: 0,
    lastDragY: 0,

    scrollTarget: 0,
    scrollCurrent: 0,

    fractureTarget: 0,
    fractureCurrent: 0,

    elapsedTime: 0,
    motionPaused: false,
    reducedMotion: false,
  };
}

export const SCULPTURE_LIMITS = {
  maxTiltX: 0.24,
  maxTiltY: 0.36,
  maxDragX: 0.85,
  keyboardStep: 0.22,
  pointerDamping: 4.8,
  dragDamping: 5.5,
  scrollDamping: 5.2,
  fractureDamping: 4.2,
  energyDecay: 3.4,
  idleYawSpeed: 0.055,
  idleBreathSpeed: 0.42,
} as const;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Frame-rate independent exponential damping helper. */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}
