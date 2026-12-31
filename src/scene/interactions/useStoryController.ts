"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  clamp,
  createInitialStoryState,
  type StoryControlState,
} from "@/lib/storyChapters";

interface UseStoryControllerOptions {
  reducedMotion: boolean;
  motionPaused: boolean;
  soundEnabled: boolean;
  onPauseToggle: () => void;
  onReset: () => void;
}

export function useStoryController({
  reducedMotion,
  motionPaused,
  soundEnabled,
  onPauseToggle,
  onReset,
}: UseStoryControllerOptions) {
  const stateRef = useRef<StoryControlState>(createInitialStoryState());

  useEffect(() => {
    stateRef.current.reducedMotion = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    stateRef.current.motionPaused = motionPaused;
  }, [motionPaused]);

  useEffect(() => {
    stateRef.current.soundEnabled = soundEnabled;
  }, [soundEnabled]);

  const startDrag = useCallback((clientX: number, clientY: number) => {
    const state = stateRef.current;
    state.isDragging = true;
    state.lastDragX = clientX;
    state.lastDragY = clientY;
  }, []);

  const endDrag = useCallback(() => {
    stateRef.current.isDragging = false;
  }, []);

  const handlePointerLeave = useCallback(() => {
    const state = stateRef.current;
    state.pointerX = 0;
    state.pointerY = 0;
    state.isDragging = false;
  }, []);

  const resetView = useCallback(() => {
    const state = stateRef.current;
    state.lookTargetX = 0;
    state.lookTargetY = 0;
    state.pointerX = 0;
    state.pointerY = 0;
    state.pointerVelocity = 0;
  }, []);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const state = stateRef.current;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = clamp((event.clientX / w) * 2 - 1, -1, 1);
      const ny = clamp((event.clientY / h) * 2 - 1, -1, 1);

      const speed = Math.hypot(nx - state.pointerX, ny - state.pointerY);
      state.pointerX = nx;
      state.pointerY = ny;
      state.pointerVelocity = clamp(state.pointerVelocity + speed * 2.2, 0, 1);

      if (state.isDragging) {
        const dx = event.clientX - state.lastDragX;
        const dy = event.clientY - state.lastDragY;
        state.lastDragX = event.clientX;
        state.lastDragY = event.clientY;
        state.lookTargetX = clamp(state.lookTargetX + dx * 0.0024, -0.55, 0.55);
        state.lookTargetY = clamp(state.lookTargetY + dy * 0.0018, -0.32, 0.32);
      }
    };

    const onUp = () => endDrag();
    const onBlur = () => handlePointerLeave();

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;

      const state = stateRef.current;
      switch (event.key) {
        case "ArrowLeft":
          event.preventDefault();
          state.lookTargetX = clamp(state.lookTargetX - 0.1, -0.55, 0.55);
          break;
        case "ArrowRight":
          event.preventDefault();
          state.lookTargetX = clamp(state.lookTargetX + 0.1, -0.55, 0.55);
          break;
        case "ArrowUp":
          event.preventDefault();
          state.lookTargetY = clamp(state.lookTargetY - 0.08, -0.32, 0.32);
          break;
        case "ArrowDown":
          event.preventDefault();
          state.lookTargetY = clamp(state.lookTargetY + 0.08, -0.32, 0.32);
          break;
        case "r":
        case "R":
          resetView();
          onReset();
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
    window.addEventListener("blur", onBlur);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [endDrag, handlePointerLeave, onPauseToggle, onReset, resetView]);

  return {
    stateRef,
    startDrag,
    endDrag,
    handlePointerLeave,
    resetView,
  };
}
