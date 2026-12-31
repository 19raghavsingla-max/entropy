"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { smoothstep, type StoryControlState } from "@/lib/storyChapters";

interface TRexCreatureProps {
  stateRef: RefObject<StoryControlState>;
  onModelLoaded?: (root: THREE.Object3D) => void;
}

interface SharedShaderUniforms {
  uTime: { value: number };
  uRoar: { value: number };
  uCalm: { value: number };
}

/**
 * Injects organic vertex deformation (ribcage breathing, tail wave, head stalking sway,
 * and hinged lower-jaw gape) directly into the loaded T-Rex PBR material while preserving
 * native lighting, normal shading, shadows, and embedded textures.
 */
function patchLivingTRexMaterial(
  material: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  shared: SharedShaderUniforms,
): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = shared.uTime;
    shader.uniforms.uRoar = shared.uRoar;
    shader.uniforms.uCalm = shared.uCalm;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `
        #include <common>
        uniform float uTime;
        uniform float uRoar;
        uniform float uCalm;
        `,
      )
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `
        #include <begin_vertex>
        float alive = 1.0 - uCalm;

        float chestMask = exp(-pow((position.z - 1.1) / 0.85, 2.0)) * smoothstep(0.95, 1.8, position.y);
        float breath = sin(uTime * 1.18) * 0.036 * alive;
        transformed.x *= 1.0 + breath * chestMask * 1.4;
        transformed.y += breath * chestMask * 0.65;

        float tailMask = smoothstep(0.1, -3.2, position.z);
        transformed.x += sin(uTime * 0.88 - position.z * 0.95) * 0.22 * tailMask * alive;
        transformed.y += cos(uTime * 0.62 - position.z * 0.7) * 0.04 * tailMask * alive;

        float headMask = smoothstep(1.3, 2.65, position.z) * smoothstep(1.3, 1.9, position.y);
        transformed.x += sin(uTime * 0.54) * 0.095 * headMask * alive;
        transformed.y += sin(uTime * 1.08 + 0.6) * 0.025 * headMask * alive;

        float jawMask = smoothstep(2.15, 2.62, position.z) * (1.0 - smoothstep(1.88, 2.08, position.y));
        float gape = (0.04 + 0.035 * max(0.0, sin(uTime * 1.18 - 0.5)) + uRoar * 0.28) * jawMask;
        float dz = position.z - 2.15;
        float dy = position.y - 2.02;
        transformed.y -= dz * gape * 0.95;
        transformed.z -= abs(dy) * gape * 0.18;
        `,
      );
  };
  material.customProgramCacheKey = () => "entropy-living-trex-v1";
  material.needsUpdate = true;
}

function applyTRexOpacity(materials: THREE.Material[], opacity: number): void {
  const depthWrite = opacity > 0.55;
  for (let i = 0; i < materials.length; i += 1) {
    const mat = materials[i] as THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
    mat.opacity = opacity;
    mat.depthWrite = depthWrite;
  }
}

export function TRexCreature({ stateRef, onModelLoaded }: TRexCreatureProps) {
  const rootRef = useRef<THREE.Group>(null);
  const modelHolderRef = useRef<THREE.Group>(null);
  const loadedRootRef = useRef<THREE.Object3D | null>(null);
  const meshesRef = useRef<THREE.Mesh[]>([]);
  const materialsRef = useRef<THREE.Material[]>([]);
  const onLoadedRef = useRef(onModelLoaded);

  useEffect(() => {
    onLoadedRef.current = onModelLoaded;
  }, [onModelLoaded]);

  const sharedUniformsRef = useRef<SharedShaderUniforms>({
    uTime: { value: 0 },
    uRoar: { value: 0 },
    uCalm: { value: 0 },
  });

  useEffect(() => {
    let disposed = false;
    const holder = modelHolderRef.current;
    const sharedUniforms = sharedUniformsRef.current;
    const loader = new GLTFLoader();

    loader.load(
      "/models/trex-glb-viewer.glb",
      (gltf) => {
        if (disposed || !holder) {
          gltf.scene.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              (child as THREE.Mesh).geometry.dispose();
            }
          });
          return;
        }

        const root = gltf.scene;
        const trackedMeshes: THREE.Mesh[] = [];
        const trackedMaterials: THREE.Material[] = [];

        root.traverse((obj) => {
          if (!(obj as THREE.Mesh).isMesh) return;
          const mesh = obj as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          trackedMeshes.push(mesh);

          const isEye =
            mesh.name.toLowerCase().includes("eye") ||
            mesh.name.toLowerCase().includes("sphere");

          if (isEye) {
            const eyeMat = new THREE.MeshPhysicalMaterial({
              color: new THREE.Color("#e89c3a"),
              roughness: 0.06,
              metalness: 0.12,
              clearcoat: 1.0,
              clearcoatRoughness: 0.03,
              reflectivity: 1.0,
              emissive: new THREE.Color("#8a460f"),
              emissiveIntensity: 0.72,
              transparent: true,
              opacity: 0,
            });
            patchLivingTRexMaterial(eyeMat, sharedUniforms);
            mesh.material = eyeMat;
            trackedMaterials.push(eyeMat);
          } else {
            const sourceMat = mesh.material as THREE.MeshStandardMaterial;
            const cloned = sourceMat.clone();
            cloned.transparent = true;
            cloned.opacity = 0;
            if (mesh.name.toLowerCase().includes("tooth")) {
              cloned.roughness = 0.26;
              cloned.metalness = 0.04;
              cloned.color.multiplyScalar(1.12);
            } else {
              cloned.roughness = 0.56;
              cloned.metalness = 0.06;
              cloned.color.multiply(new THREE.Color("#d2d6c4"));
            }
            patchLivingTRexMaterial(cloned, sharedUniforms);
            mesh.material = cloned;
            trackedMaterials.push(cloned);
          }
        });

        loadedRootRef.current = root;
        meshesRef.current = trackedMeshes;
        materialsRef.current = trackedMaterials;
        holder.add(root);
        onLoadedRef.current?.(root);
      },
      undefined,
      () => {
        // Graceful degradation if GLB fails to load
      },
    );

    return () => {
      disposed = true;
      if (loadedRootRef.current && holder) {
        holder.remove(loadedRootRef.current);
      }
      for (const m of meshesRef.current) {
        m.geometry.dispose();
      }
      for (const mat of materialsRef.current) {
        mat.dispose();
      }
      meshesRef.current = [];
      materialsRef.current = [];
    };
  }, []);

  useFrame(() => {
    const state = stateRef.current;
    const p = state.scrollCurrent;
    const calm = state.reducedMotion || state.motionPaused;

    const sharedUniforms = sharedUniformsRef.current;
    sharedUniforms.uTime.value = state.elapsedTime;
    sharedUniforms.uRoar.value = state.roarPulse;
    sharedUniforms.uCalm.value = calm ? 1 : 0;

    if (!rootRef.current) return;

    // Materialize solid sculpted T-Rex smoothly right through the 28K-point stipple shell!
    const solidify = smoothstep(0.62, 0.8, p);
    rootRef.current.visible = solidify > 0.015;

    applyTRexOpacity(materialsRef.current, solidify);

    const breathY = calm ? 0 : Math.sin(state.elapsedTime * 1.18) * 0.02;
    rootRef.current.position.set(0, -0.85 + breathY, 0.35);
    rootRef.current.rotation.y = 0.24 + (calm ? 0 : state.smoothPointerX * 0.055);
    rootRef.current.scale.setScalar(1.42);
  });

  return (
    <group ref={rootRef} name="entropy-trex-creature" visible={false}>
      <group ref={modelHolderRef} />
    </group>
  );
}
