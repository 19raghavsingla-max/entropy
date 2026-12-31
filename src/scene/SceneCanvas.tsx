"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EntropySculpture } from "@/scene/EntropySculpture";
import { StudioLights } from "@/scene/lighting/StudioLights";
import { attachStudioEnvironment } from "@/scene/lighting/studioEnvironment";
import { SceneErrorBoundary } from "@/scene/SceneErrorBoundary";
import { StaticVoidFallback } from "@/scene/StaticVoidFallback";
import { getInitialMaxDpr, isWebGLAvailable } from "@/lib/webglSupport";
import type { SculptureControlState } from "@/scene/interactions/sculptureState";

interface SceneCanvasProps {
  stateRef: RefObject<SculptureControlState>;
  onDragStart: (clientX: number, clientY: number) => void;
  onDragEnd: () => void;
  onPointerLeave: () => void;
}

/** Attaches procedural PMREM studio environment to scene and disposes cleanly. */
function ProceduralEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    return attachStudioEnvironment(gl, scene);
  }, [gl, scene]);

  return null;
}

/** Lightweight adaptive DPR guard for integrated-graphics smoothness. */
function AdaptiveResolutionGuard({
  maxDpr,
  onDprChange,
}: {
  maxDpr: number;
  onDprChange: (nextDpr: number) => void;
}) {
  const slowedFramesRef = useRef(0);
  const droppedRef = useRef(false);

  useEffect(() => {
    if (maxDpr <= 1) return;

    let rafId = 0;
    let lastTime = performance.now();

    const sample = (now: number) => {
      const elapsed = now - lastTime;
      lastTime = now;

      if (elapsed > 44) {
        slowedFramesRef.current += 1;
        if (slowedFramesRef.current > 24 && !droppedRef.current) {
          droppedRef.current = true;
          onDprChange(1);
          return;
        }
      } else {
        slowedFramesRef.current = Math.max(0, slowedFramesRef.current - 1);
      }

      rafId = requestAnimationFrame(sample);
    };

    rafId = requestAnimationFrame(sample);
    return () => cancelAnimationFrame(rafId);
  }, [maxDpr, onDprChange]);

  return null;
}

export function SceneCanvas({
  stateRef,
  onDragStart,
  onDragEnd,
  onPointerLeave,
}: SceneCanvasProps) {
  const [webglAvailable] = useState<boolean>(() => isWebGLAvailable());
  const [contextLost, setContextLost] = useState(false);
  const [dpr, setDpr] = useState<number>(() => getInitialMaxDpr());
  const canvasCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      canvasCleanupRef.current?.();
      canvasCleanupRef.current = null;
    };
  }, []);

  if (!webglAvailable || contextLost) {
    return <StaticVoidFallback />;
  }

  return (
    <SceneErrorBoundary fallback={<StaticVoidFallback />}>
      <div
        className="relative h-full w-full cursor-grab touch-pan-y select-none active:cursor-grabbing"
        role="img"
        aria-label="Interactive 3D geometric monolith sculpture constructed from interlocking chrome, brushed silver, and matte graphite forms suspended in darkness. Drag or use arrow keys to rotate."
        onPointerDown={(event) => {
          if (event.pointerType === "mouse" && event.button !== 0) return;
          onDragStart(event.clientX, event.clientY);
        }}
        onPointerUp={onDragEnd}
        onPointerCancel={onDragEnd}
        onPointerLeave={onPointerLeave}
      >
        <Canvas
          dpr={[1, dpr]}
          camera={{ fov: 34, near: 0.1, far: 45, position: [0, 0.12, 7.35] }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: "high-performance",
            stencil: false,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.18,
          }}
          fallback={<StaticVoidFallback />}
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
            canvasCleanupRef.current = () => {
              canvas.removeEventListener("webglcontextlost", onLost, false);
              canvas.removeEventListener("webglcontextrestored", onRestored, false);
            };
          }}
        >
          <color attach="background" args={["#050506"]} />
          <fog attach="fog" args={["#050506", 11, 22]} />
          <ProceduralEnvironment />
          <StudioLights />
          <EntropySculpture stateRef={stateRef} />
        </Canvas>

        <AdaptiveResolutionGuard maxDpr={dpr} onDprChange={setDpr} />
      </div>
    </SceneErrorBoundary>
  );
}
