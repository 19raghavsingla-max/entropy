"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { smoothstep, type StoryControlState } from "@/lib/storyChapters";
import { createFossilBoneTexture } from "@/scene/materials/storybookTextures";

interface FossilRemainsProps {
  stateRef: RefObject<StoryControlState>;
}

export function FossilRemains({ stateRef }: FossilRemainsProps) {
  const groupRef = useRef<THREE.Group>(null);

  const assets = useMemo(() => {
    const boneTex = createFossilBoneTexture();

    const boneMat = new THREE.MeshStandardMaterial({
      map: boneTex,
      color: "#dfd4bc",
      roughness: 0.84,
      metalness: 0.04,
    });

    const rockBedMat = new THREE.MeshStandardMaterial({
      color: "#2a2722",
      roughness: 0.96,
      metalness: 0.02,
    });

    // Articulated curved ribcage arcs rising from sediment
    const ribGeometries: THREE.TubeGeometry[] = [];
    for (let i = 0; i < 6; i += 1) {
      const z = -1.2 + i * 0.42;
      const spread = 0.82 + Math.sin((i / 5) * Math.PI) * 0.34;
      const height = 0.72 + Math.sin((i / 5) * Math.PI) * 0.38;

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.08, 0.14, z),
        new THREE.Vector3(spread * 0.55, height, z + 0.08),
        new THREE.Vector3(spread, height * 0.38, z + 0.14),
        new THREE.Vector3(spread * 0.82, -0.1, z + 0.12),
      ]);
      ribGeometries.push(new THREE.TubeGeometry(curve, 18, 0.055 - i * 0.003, 7, false));
    }

    // Half-buried curved fossil jaw arc
    const jawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.55, 0.02, 1.35),
      new THREE.Vector3(-0.22, 0.16, 1.62),
      new THREE.Vector3(0.28, 0.22, 1.72),
      new THREE.Vector3(0.75, 0.12, 1.56),
    ]);
    const jawGeo = new THREE.TubeGeometry(jawCurve, 22, 0.095, 8, false);

    // Fossil teeth stubs
    const toothGeo = new THREE.ConeGeometry(0.036, 0.2, 6);

    // Spine vertebrae
    const vertebraGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.24, 8);
    vertebraGeo.rotateX(Math.PI / 2);

    const bedGeo = new THREE.CylinderGeometry(2.6, 3.1, 0.42, 24);

    return {
      boneTex,
      boneMat,
      rockBedMat,
      ribGeometries,
      jawGeo,
      toothGeo,
      vertebraGeo,
      bedGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      assets.boneTex.dispose();
      assets.boneMat.dispose();
      assets.rockBedMat.dispose();
      assets.ribGeometries.forEach((g) => g.dispose());
      assets.jawGeo.dispose();
      assets.toothGeo.dispose();
      assets.vertebraGeo.dispose();
      assets.bedGeo.dispose();
    };
  }, [assets]);

  useFrame(() => {
    const p = stateRef.current.scrollCurrent;
    const appear = smoothstep(0.84, 0.91, p);
    const closeFade = smoothstep(0.955, 0.995, p);
    const visibility = appear * (1 - closeFade * 0.92);

    if (groupRef.current) {
      groupRef.current.visible = visibility > 0.015;
      groupRef.current.position.y = THREE.MathUtils.lerp(-0.68, -0.26, appear);
      groupRef.current.scale.setScalar(THREE.MathUtils.lerp(0.82, 1.0, appear));
    }
  });

  return (
    <group ref={groupRef} name="entropy-fossil-remains" visible={false}>
      {/* Ancient sedimentary mound */}
      <mesh
        position={[0, -0.18, 0.2]}
        geometry={assets.bedGeo}
        material={assets.rockBedMat}
        receiveShadow
      />

      {/* Spine vertebrae curving prominently above ash bed */}
      {[-1.5, -1.16, -0.82, -0.48, -0.14, 0.2, 0.54, 0.88].map((vz, idx) => (
        <mesh
          key={`vertebra-${idx}`}
          geometry={assets.vertebraGeo}
          material={assets.boneMat}
          position={[-0.08 + Math.sin(idx * 0.4) * 0.08, 0.22, vz]}
          rotation={[0.08, Math.sin(idx * 0.35) * 0.2, 0]}
        />
      ))}

      {/* Ribcage arcs */}
      {assets.ribGeometries.map((geo, idx) => (
        <mesh key={`rib-${idx}`} geometry={geo} material={assets.boneMat} castShadow />
      ))}

      {/* Weathered jawbone with serrated fossil teeth */}
      <mesh geometry={assets.jawGeo} material={assets.boneMat} castShadow />
      {[-0.25, -0.05, 0.16, 0.38, 0.56].map((tx, idx) => (
        <mesh
          key={`fossil-tooth-${idx}`}
          geometry={assets.toothGeo}
          material={assets.boneMat}
          position={[tx, 0.31, 1.66 - Math.abs(tx) * 0.22]}
          rotation={[0.12, 0, -0.08 * tx]}
        />
      ))}
    </group>
  );
}
