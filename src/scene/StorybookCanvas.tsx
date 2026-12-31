"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { StorybookScene } from "@/scene/StorybookScene";
import { SceneErrorBoundary } from "@/scene/SceneErrorBoundary";
import { StaticStorybookFallback } from "@/scene/StaticStorybookFallback";
import { getInitialMaxDpr, isWebGLAvailable } from "@/lib/webglSupport";
import type { StoryControlState } from "@/lib/storyChapters";

interface StorybookCanvasProps {
  stateRef: RefObject<StoryControlState>;
  onDragStart: (clientX: number, clientY: number) => void;
  onDragEnd: () => void;
  onPointerLeave: () => void;
  onFootstepThump: () => void;
}

function AdaptiveResolutionGuard({
  maxDpr,
  onDprChange,
}: {
  maxDpr: number;
  onDprChange: (nextDpr: number) => void;
}) {
  const slowCountRef = useRef(0);
  const droppedRef = useRef(false);

  useEffect(() => {
    if (maxDpr <= 1) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = now - lastTime;
      lastTime = now;

      if (dt > 48) {
        slowCountRef.current += 1;
        if (slowCountRef.current > 24 && !droppedRef.current) {
          droppedRef.current = true;
          onDprChange(1);
          return;
        }
      } else {
        slowCountRef.current = Math.max(0, slowCountRef.current - 1);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [maxDpr, onDprChange]);

  return null;
}

export function StorybookCanvas({
  stateRef,
  onDragStart,
  onDragEnd,
  onPointerLeave,
  onFootstepThump,
}: StorybookCanvasProps) {
  const [webglAvailable] = useState<boolean>(() => isWebGLAvailable());
  const [contextLost, setContextLost] = useState(false);
  const [dpr, setDpr] = useState<number>(() => getInitialMaxDpr());
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  if (!webglAvailable || contextLost) {
    return <StaticStorybookFallback />;
  }

  return (
    <SceneErrorBoundary fallback={<StaticStorybookFallback />}>
      <div
        className="relative h-full w-full cursor-grab touch-pan-y select-none active:cursor-grabbing"
        role="img"
        aria-label="Interactive 3D prehistoric storybook featuring an ancient leather folio, misty Cretaceous fern forest, footprints, a living Tyrannosaurus rex, extinction comet, and fossilized remains. Scroll to progress through chapters or drag to look around."
        onPointerDown={(event) => {
          if (event.pointerType === "mouse" && event.button !== 0) return;
          onDragStart(event.clientX, event.clientY);
        }}
        onPointerUp={onDragEnd}
        onPointerCancel={onDragEnd}
        onPointerLeave={onPointerLeave}
      >
        <Canvas
          shadows
          dpr={[1, dpr]}
          camera={{ fov: 38, near: 0.1, far: 45, position: [0.4, 0.2, 8.2] }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: "high-performance",
            stencil: false,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.15,
          }}
          fallback={<StaticStorybookFallback />}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const onLost = (event: Event) => {
              event.preventDefault();
              setContextLost(true);
            };
            const onRestored = () => {
              setContextLost(false);
            };
            canvas.addEventListener("webglcontextlost", onLost, false);
            canvas.addEventListener("webglcontextrestored", onRestored, false);
            cleanupRef.current = () => {
              canvas.removeEventListener("webglcontextlost", onLost, false);
              canvas.removeEventListener("webglcontextrestored", onRestored, false);
            };
          }}
        >
          <StorybookScene stateRef={stateRef} onFootstepThump={onFootstepThump} />
        </Canvas>

        <AdaptiveResolutionGuard maxDpr={dpr} onDprChange={setDpr} />
      </div>
    </SceneErrorBoundary>
  );
}
