"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildMonolithAssembly } from "@/scene/geometry/monolithGeometry";
import { createMonolithMaterials } from "@/scene/materials/monolithMaterials";
import { updateSculptureFrame } from "@/scene/animation/updateSculpture";
import type { SculptureControlState } from "@/scene/interactions/sculptureState";

interface EntropySculptureProps {
  stateRef: RefObject<SculptureControlState>;
}

export function EntropySculpture({ stateRef }: EntropySculptureProps) {
  const rootGroupRef = useRef<THREE.Group>(null);
  const datumGroupRef = useRef<THREE.Group>(null);
  const partRefs = useRef<Array<THREE.Object3D | null>>([]);
  const { camera, size } = useThree();

  const assembly = useMemo(() => buildMonolithAssembly(), []);
  const materialSet = useMemo(() => createMonolithMaterials(), []);

  const edgeGeometries = useMemo(() => {
    return assembly.parts.map((part) => new THREE.EdgesGeometry(part.geometry, 36));
  }, [assembly.parts]);

  const datumLines = useMemo(() => {
    return assembly.datumArcs.map(
      (arcGeo) => new THREE.Line(arcGeo, materialSet.datumLineMaterial),
    );
  }, [assembly.datumArcs, materialSet.datumLineMaterial]);

  useEffect(() => {
    return () => {
      for (const edgeGeo of edgeGeometries) {
        edgeGeo.dispose();
      }
      assembly.dispose();
      materialSet.dispose();
    };
  }, [assembly, edgeGeometries, materialSet]);

  useFrame((_, delta) => {
    const aspect = size.height > 0 ? size.width / size.height : 1.6;
    updateSculptureFrame(
      stateRef.current,
      {
        rootGroup: rootGroupRef.current,
        datumGroup: datumGroupRef.current,
        partObjects: partRefs.current,
        parts: assembly.parts,
        camera,
        viewportAspect: aspect,
      },
      delta,
    );
  });

  return (
    <group ref={rootGroupRef} name="entropy-impossible-monolith">
      {assembly.parts.map((part, index) => (
        <mesh
          key={part.id}
          name={part.id}
          geometry={part.geometry}
          material={materialSet.materials[part.material]}
          position={part.basePosition}
          rotation={part.baseRotation}
          ref={(node) => {
            partRefs.current[index] = node;
          }}
        >
          {part.tier !== "louver" ? (
            <lineSegments
              geometry={edgeGeometries[index]}
              material={materialSet.edgeHighlightMaterial}
            />
          ) : null}
        </mesh>
      ))}

      <group ref={datumGroupRef} name="entropy-datum-arcs">
        {datumLines.map((line, index) => (
          <primitive key={`datum-arc-${index}`} object={line} />
        ))}
      </group>
    </group>
  );
}
