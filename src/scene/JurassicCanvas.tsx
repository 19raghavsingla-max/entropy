"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { ParticleUniverseScene } from "@/scene/particleUniverse/ParticleUniverseScene";
import { SceneErrorBoundary } from "@/scene/SceneErrorBoundary";
import { StaticStorybookFallback } from "@/scene/StaticStorybookFallback";
import { getInitialMaxDpr, isWebGLAvailable } from "@/lib/webglSupport";
import type { StoryControlState } from "@/lib/storyChapters";

interface JurassicCanvasProps {
  stateRef: RefObject<StoryControlState>;
  reviewAnchorRef?: RefObject<HTMLDivElement | null>;
  onDragStart: (clientX: number, clientY: number) => void;
  onDragEnd: () => void;
  onPointerLeave: () => void;
  onFootstepThump: () => void;
}

export function JurassicCanvas({
  stateRef,
  reviewAnchorRef,
  onDragStart,
  onDragEnd,
  onPointerLeave,
  onFootstepThump,
}: JurassicCanvasProps) {
  const [webglOk] = useState<boolean>(() => isWebGLAvailable());
  const [contextLost, setContextLost] = useState(false);
  const [dpr] = useState<number>(() => getInitialMaxDpr());
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  if (!webglOk || contextLost) {
    return <StaticStorybookFallback />;
  }

  return (
    <SceneErrorBoundary fallback={<StaticStorybookFallback />}>
      <div
        className="relative h-full w-full cursor-grab touch-pan-y select-none active:cursor-grabbing"
        role="img"
        aria-label="Interactive particle-built prehistoric universe unfolding from a monumental particle book."
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          onDragStart(e.clientX, e.clientY);
        }}
        onPointerUp={onDragEnd}
        onPointerCancel={onDragEnd}
        onPointerLeave={onPointerLeave}
      >
        <Canvas
          dpr={[1, dpr]}
          camera={{ fov: 42, near: 0.1, far: 60, position: [0.0, 1.55, 11.4] }}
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
          <ParticleUniverseScene
            stateRef={stateRef}
            reviewAnchorRef={reviewAnchorRef}
            onFootstepThump={onFootstepThump}
          />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
