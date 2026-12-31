"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { smoothstep, type StoryControlState } from "@/lib/storyChapters";
import {
  createBookCoverTexture,
  createPageEdgeTexture,
  createParchmentTexture,
} from "@/scene/materials/storybookTextures";

interface AncientBookProps {
  stateRef: RefObject<StoryControlState>;
}

const BOOK_W = 4.2;
const BOOK_H = 5.6;
const COVER_THICKNESS = 0.12;
const BLOCK_THICKNESS = 0.42;

/** Builds a subdivided parchment leaf pivoted along the left spine edge (x = 0). */
function createCurvedLeafGeometry(): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(BOOK_W - 0.18, BOOK_H - 0.24, 18, 12);
  geo.translate((BOOK_W - 0.18) / 2, 0, 0);
  return geo;
}

export function AncientBook({ stateRef }: AncientBookProps) {
  const bookRootRef = useRef<THREE.Group>(null);
  const frontCoverHingeRef = useRef<THREE.Group>(null);
  const leafRefs = useRef<Array<THREE.Group | null>>([]);
  const leafGeometriesRef = useRef<THREE.PlaneGeometry[]>([]);
  const baseLeafPositionsRef = useRef<Float32Array[]>([]);

  const assets = useMemo(() => {
    const cover = createBookCoverTexture();
    const pageLeft = createParchmentTexture("left");
    const pageRight = createParchmentTexture("right");
    const edgeTex = createPageEdgeTexture();

    const leatherMat = new THREE.MeshStandardMaterial({
      color: "#231a13",
      roughness: 0.78,
      metalness: 0.08,
      bumpMap: cover.bumpMap,
      bumpScale: 0.025,
    });

    const endpaperMat = new THREE.MeshStandardMaterial({
      color: "#3b2c1d",
      roughness: 0.9,
      metalness: 0.04,
    });

    const frontFaceMat = new THREE.MeshStandardMaterial({
      map: cover.map,
      bumpMap: cover.bumpMap,
      bumpScale: 0.035,
      roughness: 0.62,
      metalness: 0.26,
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: "#c9964f",
      roughness: 0.34,
      metalness: 0.88,
    });

    const edgeMat = new THREE.MeshStandardMaterial({
      map: edgeTex,
      roughness: 0.85,
      metalness: 0.12,
    });

    const parchmentLeftMat = new THREE.MeshStandardMaterial({
      map: pageLeft,
      roughness: 0.92,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    const parchmentRightMat = new THREE.MeshStandardMaterial({
      map: pageRight,
      roughness: 0.92,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    // BoxGeometry face order: +x, -x, +y, -y, +z (outer cover), -z (inner pastedown)
    const coverBoxMats = [
      leatherMat,
      leatherMat,
      leatherMat,
      leatherMat,
      frontFaceMat,
      endpaperMat,
    ];

    const blockMats = [
      edgeMat,
      edgeMat,
      edgeMat,
      edgeMat,
      parchmentRightMat,
      parchmentLeftMat,
    ];

    const leafGeos = [0, 1, 2, 3].map(() => createCurvedLeafGeometry());
    const basePositions = leafGeos.map(
      (g) => new Float32Array((g.attributes.position as THREE.BufferAttribute).array),
    );

    return {
      cover,
      pageLeft,
      pageRight,
      edgeTex,
      leatherMat,
      endpaperMat,
      frontFaceMat,
      brassMat,
      edgeMat,
      parchmentLeftMat,
      parchmentRightMat,
      coverBoxMats,
      blockMats,
      leafGeos,
      basePositions,
    };
  }, []);

  useEffect(() => {
    leafGeometriesRef.current = assets.leafGeos;
    baseLeafPositionsRef.current = assets.basePositions;

    return () => {
      assets.cover.map.dispose();
      assets.cover.bumpMap.dispose();
      assets.pageLeft.dispose();
      assets.pageRight.dispose();
      assets.edgeTex.dispose();
      assets.leatherMat.dispose();
      assets.endpaperMat.dispose();
      assets.frontFaceMat.dispose();
      assets.brassMat.dispose();
      assets.edgeMat.dispose();
      assets.parchmentLeftMat.dispose();
      assets.parchmentRightMat.dispose();
      for (const g of assets.leafGeos) g.dispose();
    };
  }, [assets]);

  useFrame(() => {
    const state = stateRef.current;
    const p = state.scrollCurrent;
    const t = state.elapsedTime;
    const calm = state.reducedMotion || state.motionPaused;

    // Book opens smoothly 0.03 -> 0.16, rests BELOW forest floor through CH.05, closes cleanly 0.945 -> 0.995
    const openAmount = smoothstep(0.03, 0.16, p);
    const closeAmount = smoothstep(0.945, 0.995, p);
    const bookOpen = Math.max(0, openAmount * (1 - closeAmount));

    const inWorld = smoothstep(0.15, 0.26, p) * (1 - smoothstep(0.9, 0.96, p));

    if (bookRootRef.current) {
      const coverTiltX = -0.14 + (calm ? 0 : Math.sin(t * 0.45) * 0.02);
      const flatTiltX = -Math.PI * 0.5;
      const flatMix = smoothstep(0.06, 0.2, p) * (1 - smoothstep(0.92, 0.98, p));
      const targetRotX = THREE.MathUtils.lerp(coverTiltX, flatTiltX, flatMix);

      const targetRotY =
        (1 - inWorld) * (0.24 * (1 - bookOpen) + (calm ? 0 : state.smoothPointerX * 0.12));
      const targetRotZ = (1 - inWorld) * (-0.03 * (1 - bookOpen));

      const targetPosX = THREE.MathUtils.lerp(-0.12, 0, bookOpen);
      const targetPosY =
        THREE.MathUtils.lerp(0.12, -1.25, inWorld) +
        (calm ? 0 : (1 - inWorld) * Math.sin(t * 0.65) * 0.05);
      const targetPosZ = THREE.MathUtils.lerp(0, -1.1, inWorld);

      const targetScale = THREE.MathUtils.lerp(
        0.78,
        2.15,
        smoothstep(0.11, 0.25, p) * (1 - smoothstep(0.9, 0.97, p)),
      );

      bookRootRef.current.position.set(targetPosX, targetPosY, targetPosZ);
      bookRootRef.current.rotation.set(targetRotX, targetRotY, targetRotZ);
      bookRootRef.current.scale.setScalar(targetScale);
    }

    if (frontCoverHingeRef.current) {
      frontCoverHingeRef.current.rotation.y = -bookOpen * Math.PI * 0.94;
    }

    // 4 individual curved parchment leaves turning across story chapters
    const turnWindows: Array<[number, number]> = [
      [0.11, 0.24],
      [0.27, 0.39],
      [0.43, 0.56],
      [0.72, 0.84],
    ];

    const widthSpan = BOOK_W - 0.18;
    for (let i = 0; i < turnWindows.length; i += 1) {
      const hinge = leafRefs.current[i];
      const geo = leafGeometriesRef.current[i];
      const basePos = baseLeafPositionsRef.current[i];
      if (!hinge || !geo || !basePos) continue;

      const [start, end] = turnWindows[i];
      const localTurn = smoothstep(start, end, p) * (1 - closeAmount);
      hinge.rotation.y = -localTurn * Math.PI * 0.91;

      // Dynamic parchment arch peaking mid-turn, resting with slight natural spine curl
      const arch = Math.sin(localTurn * Math.PI) * 0.68 + 0.045;
      const posAttr = geo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const count = posAttr.count;

      for (let v = 0; v < count; v += 1) {
        const bx = basePos[v * 3];
        const by = basePos[v * 3 + 1];
        const u = Math.max(0, Math.min(1, bx / widthSpan));
        arr[v * 3] = bx;
        arr[v * 3 + 1] = by;
        arr[v * 3 + 2] = Math.sin(u * Math.PI) * arch * (0.35 + u * 0.65);
      }
      posAttr.needsUpdate = true;
      geo.computeVertexNormals();
    }
  });

  return (
    <group ref={bookRootRef} name="entropy-ancient-book">
      {/* Back cover board */}
      <mesh
        position={[0, 0, -BLOCK_THICKNESS * 0.5 - COVER_THICKNESS * 0.5]}
        material={assets.leatherMat}
        receiveShadow
      >
        <boxGeometry args={[BOOK_W + 0.24, BOOK_H + 0.24, COVER_THICKNESS]} />
      </mesh>

      {/* Rounded leather spine */}
      <mesh position={[-BOOK_W * 0.5 - 0.1, 0, 0]} material={assets.leatherMat}>
        <cylinderGeometry
          args={[BLOCK_THICKNESS * 0.72, BLOCK_THICKNESS * 0.72, BOOK_H + 0.24, 18]}
        />
      </mesh>

      {/* Gilded spine ribs */}
      {[-1.9, -0.7, 0.7, 1.9].map((ry) => (
        <mesh
          key={`spine-rib-${ry}`}
          position={[-BOOK_W * 0.5 - 0.12, ry, 0]}
          material={assets.brassMat}
        >
          <boxGeometry args={[0.18, 0.1, BLOCK_THICKNESS * 1.48]} />
        </mesh>
      ))}

      {/* Stacked page block thickness */}
      <mesh position={[0.02, 0, 0]} material={assets.blockMats} receiveShadow>
        <boxGeometry args={[BOOK_W, BOOK_H, BLOCK_THICKNESS]} />
      </mesh>

      {/* 4 hinged curved turning parchment leaves */}
      {[0, 1, 2, 3].map((idx) => (
        <group
          key={`leaf-hinge-${idx}`}
          position={[-BOOK_W * 0.5 + 0.06, 0, BLOCK_THICKNESS * 0.5 + 0.016 - idx * 0.008]}
          ref={(node) => {
            leafRefs.current[idx] = node;
          }}
        >
          <mesh
            geometry={assets.leafGeos[idx]}
            material={idx % 2 === 0 ? assets.parchmentRightMat : assets.parchmentLeftMat}
            castShadow
            receiveShadow
          />
        </group>
      ))}

      {/* Front leather cover hinged at the spine */}
      <group
        ref={frontCoverHingeRef}
        position={[-BOOK_W * 0.5 - 0.08, 0, BLOCK_THICKNESS * 0.5 + COVER_THICKNESS * 0.5 + 0.02]}
      >
        <mesh
          position={[(BOOK_W + 0.24) * 0.5, 0, 0]}
          material={assets.coverBoxMats}
          castShadow
        >
          <boxGeometry args={[BOOK_W + 0.24, BOOK_H + 0.24, COVER_THICKNESS]} />
        </mesh>

        {/* Brass corner clasps on front cover */}
        {[
          [BOOK_W + 0.04, BOOK_H * 0.5 - 0.06],
          [BOOK_W + 0.04, -BOOK_H * 0.5 + 0.06],
        ].map(([cx, cy], ci) => (
          <mesh
            key={`clasp-${ci}`}
            position={[cx, cy, COVER_THICKNESS * 0.52]}
            material={assets.brassMat}
          >
            <boxGeometry args={[0.38, 0.38, 0.05]} />
          </mesh>
        ))}

        {/* Side brass lock bar */}
        <mesh position={[BOOK_W + 0.24, 0, -0.14]} material={assets.brassMat}>
          <boxGeometry args={[0.1, 0.92, 0.34]} />
        </mesh>
      </group>
    </group>
  );
}
