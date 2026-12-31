"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  SCULPTURE_LIMITS,
  clamp,
  createInitialSculptureState,
  type SculptureControlState,
  type SculptureMode,
} from "@/scene/interactions/sculptureState";

interface UseSculptureControllerOptions {
  reducedMotion: boolean;
  mode: SculptureMode;
  motionPaused: boolean;
  onModeToggle: () => void;
  onPauseToggle: () => void;
  onReset: () => void;
}

export function useSculptureController({
  reducedMotion,
  mode,
  motionPaused,
  onModeToggle,
  onPauseToggle,
  onReset,
}: UseSculptureControllerOptions) {
  const stateRef = useRef<SculptureControlState>(createInitialSculptureState());

  // Sync discrete React controls into mutable ref without triggering canvas re-renders
  useEffect(() => {
    stateRef.current.reducedMotion = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    stateRef.current.fractureTarget = mode === "dissected" ? 1 : 0;
  }, [mode]);

  useEffect(() => {
    stateRef.current.motionPaused = motionPaused;
  }, [motionPaused]);

  const handlePointerMove = useCallback((clientX: number, clientY: number) => {
    const state = stateRef.current;
    const width = window.innerWidth || 1;
    const height = window.innerHeight || 1;

    const nx = clamp((clientX / width) * 2 - 1, -1, 1);
    const ny = clamp((clientY / height) * 2 - 1, -1, 1);

    const dx = nx - state.pointerX;
    const dy = ny - state.pointerY;
    const speed = Math.hypot(dx, dy);

    state.pointerX = nx;
    state.pointerY = ny;
    state.pointerActive = true;
    state.pointerEnergy = clamp(state.pointerEnergy + speed * 1.85, 0, 1);

    if (state.isDragging) {
      const dragDeltaX = clientX - state.lastDragX;
      const dragDeltaY = clientY - state.lastDragY;
      state.lastDragX = clientX;
      state.lastDragY = clientY;

      state.dragTargetY += dragDeltaX * 0.0052;
      state.dragTargetX = clamp(
        state.dragTargetX + dragDeltaY * 0.0042,
        -SCULPTURE_LIMITS.maxDragX,
        SCULPTURE_LIMITS.maxDragX,
      );
    }
  }, []);

  const handlePointerLeave = useCallback(() => {
    const state = stateRef.current;
    state.pointerActive = false;
    state.pointerX = 0;
    state.pointerY = 0;
    state.isDragging = false;
  }, []);

  const startDrag = useCallback((clientX: number, clientY: number) => {
    const state = stateRef.current;
    state.isDragging = true;
    state.lastDragX = clientX;
    state.lastDragY = clientY;
  }, []);

  const endDrag = useCallback(() => {
    stateRef.current.isDragging = false;
  }, []);

  const resetTransform = useCallback(() => {
    const state = stateRef.current;
    state.dragTargetX = 0;
    state.dragTargetY = 0;
    state.pointerX = 0;
    state.pointerY = 0;
    state.pointerEnergy = 0;
    state.fractureTarget = 0;
  }, []);

  // Global passive pointer tracking + window blur reset + keyboard controls
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      handlePointerMove(event.clientX, event.clientY);
    };

    const onUp = () => {
      endDrag();
    };

    const onWindowBlur = () => {
      handlePointerLeave();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      // Do not hijack typing inside inputs or buttons with Space
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") {
        return;
      }

      const state = stateRef.current;
      switch (event.key) {
        case "ArrowLeft":
          event.preventDefault();
          state.dragTargetY -= SCULPTURE_LIMITS.keyboardStep;
          break;
        case "ArrowRight":
          event.preventDefault();
          state.dragTargetY += SCULPTURE_LIMITS.keyboardStep;
          break;
        case "ArrowUp":
          event.preventDefault();
          state.dragTargetX = clamp(
            state.dragTargetX - SCULPTURE_LIMITS.keyboardStep * 0.8,
            -SCULPTURE_LIMITS.maxDragX,
            SCULPTURE_LIMITS.maxDragX,
          );
          break;
        case "ArrowDown":
          event.preventDefault();
          state.dragTargetX = clamp(
            state.dragTargetX + SCULPTURE_LIMITS.keyboardStep * 0.8,
            -SCULPTURE_LIMITS.maxDragX,
            SCULPTURE_LIMITS.maxDragX,
          );
          break;
        case "r":
        case "R":
          resetTransform();
          onReset();
          break;
        case "d":
        case "D":
          onModeToggle();
          break;
        case " ":
          if (tag === "button" || tag === "a") return;
          event.preventDefault();
          onPauseToggle();
          break;
        default:
          break;
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [
    endDrag,
    handlePointerLeave,
    handlePointerMove,
    onModeToggle,
    onPauseToggle,
    onReset,
    resetTransform,
  ]);

  return {
    stateRef,
    startDrag,
    endDrag,
    handlePointerLeave,
    resetTransform,
  };
}
