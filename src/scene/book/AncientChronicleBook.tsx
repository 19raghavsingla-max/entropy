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

interface AncientChronicleBookProps {
  stateRef: RefObject<StoryControlState>;
}

const BOARD_W = 4.0;
const BOARD_H = 5.2;
const BOARD_THICK = 0.12;
const PAGE_THICK = 0.3;

function createLeafGeometry(): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(BOARD_W - 0.24, BOARD_H - 0.28, 18, 10);
  geo.translate((BOARD_W - 0.24) / 2, 0, 0);
  return geo;
}

export function AncientChronicleBook({ stateRef }: AncientChronicleBookProps) {
  const bookRootRef = useRef<THREE.Group>(null);
  const leftBoardHingeRef = useRef<THREE.Group>(null);
  const leafRefs = useRef<Array<THREE.Group | null>>([]);
  const leafGeoRefs = useRef<THREE.PlaneGeometry[]>([]);
  const baseLeafPosRefs = useRef<Float32Array[]>([]);

  const assets = useMemo(() => {
    const cover = createBookCoverTexture();
    const pageLeft = createParchmentTexture("left");
    const pageRight = createParchmentTexture("right");
    const edgeTex = createPageEdgeTexture();

    const leatherMat = new THREE.MeshStandardMaterial({
      color: "#1e150e",
      roughness: 0.78,
      metalness: 0.08,
      bumpMap: cover.bumpMap,
      bumpScale: 0.03,
    });

    const frontCoverFaceMat = new THREE.MeshStandardMaterial({
      map: cover.map,
      bumpMap: cover.bumpMap,
      bumpScale: 0.04,
      roughness: 0.56,
      metalness: 0.34,
    });

    const endpaperMat = new THREE.MeshStandardMaterial({
      color: "#2b2016",
      roughness: 0.9,
      metalness: 0.04,
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: "#d49f52",
      roughness: 0.3,
      metalness: 0.9,
    });

    const edgeMat = new THREE.MeshStandardMaterial({
      map: edgeTex,
      roughness: 0.84,
      metalness: 0.14,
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

    const frontBoardMats = [
      leatherMat,
      leatherMat,
      leatherMat,
      leatherMat,
      endpaperMat,
      frontCoverFaceMat,
    ];

    const backBoardMats = [
      leatherMat,
      leatherMat,
      leatherMat,
      leatherMat,
      endpaperMat,
      leatherMat,
    ];

    const leftBlockMats = [edgeMat, edgeMat, edgeMat, edgeMat, parchmentLeftMat, edgeMat];
    const rightBlockMats = [edgeMat, edgeMat, edgeMat, edgeMat, parchmentRightMat, edgeMat];

    const leafGeos = [0, 1, 2, 3].map(() => createLeafGeometry());
    const basePositions = leafGeos.map(
      (g) => new Float32Array((g.attributes.position as THREE.BufferAttribute).array),
    );

    return {
      cover,
      pageLeft,
      pageRight,
      edgeTex,
      leatherMat,
      frontCoverFaceMat,
      endpaperMat,
      brassMat,
      edgeMat,
      parchmentLeftMat,
      parchmentRightMat,
      frontBoardMats,
      backBoardMats,
      leftBlockMats,
      rightBlockMats,
      leafGeos,
      basePositions,
    };
  }, []);

  useEffect(() => {
    leafGeoRefs.current = assets.leafGeos;
    baseLeafPosRefs.current = assets.basePositions;
    return () => {
      assets.cover.map.dispose();
      assets.cover.bumpMap.dispose();
      assets.pageLeft.dispose();
      assets.pageRight.dispose();
      assets.edgeTex.dispose();
      assets.leatherMat.dispose();
      assets.frontCoverFaceMat.dispose();
      assets.endpaperMat.dispose();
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

    const open = smoothstep(0.03, 0.16, p);
    const reviewMode = smoothstep(0.9, 0.96, p);

    if (bookRootRef.current) {
      const closedRotX = -0.14 + (calm ? 0 : Math.sin(t * 0.45) * 0.018);
      const flatRotX = -Math.PI * 0.5;
      const reviewRotX = -0.12;

      const baseRotX = THREE.MathUtils.lerp(closedRotX, flatRotX, open);
      bookRootRef.current.rotation.x = THREE.MathUtils.lerp(baseRotX, reviewRotX, reviewMode);
      bookRootRef.current.rotation.y = THREE.MathUtils.lerp(
        0.24 + (calm ? 0 : state.smoothPointerX * 0.1),
        0,
        Math.max(open, reviewMode),
      );
      bookRootRef.current.rotation.z = 0;

      const hoverY = calm ? 0 : (1 - open) * Math.sin(t * 0.65) * 0.04;
      const posY = THREE.MathUtils.lerp(0.12, -1.52, open);
      bookRootRef.current.position.set(
        0,
        THREE.MathUtils.lerp(posY, 0.05, reviewMode) + hoverY,
        THREE.MathUtils.lerp(0, -0.4, open * (1 - reviewMode)),
      );
      bookRootRef.current.scale.setScalar(
        THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.86, 1.48, open), 1.12, reviewMode),
      );
    }

    if (leftBoardHingeRef.current) {
      leftBoardHingeRef.current.rotation.y = THREE.MathUtils.lerp(-Math.PI + 0.03, 0, open);
      leftBoardHingeRef.current.position.z = THREE.MathUtils.lerp(
        PAGE_THICK + BOARD_THICK + 0.02,
        0,
        open,
      );
      const leftBlock = leftBoardHingeRef.current.getObjectByName("left-chronicle-block");
      if (leftBlock) leftBlock.visible = open > 0.08;
    }

    const turnWindows: Array<[number, number]> = [
      [0.11, 0.19],
      [0.25, 0.33],
      [0.39, 0.48],
      [0.68, 0.78],
    ];
    const widthSpan = BOARD_W - 0.24;

    for (let i = 0; i < turnWindows.length; i += 1) {
      const hinge = leafRefs.current[i];
      const geo = leafGeoRefs.current[i];
      const basePos = baseLeafPosRefs.current[i];
      if (!hinge || !geo || !basePos) continue;

      const [start, end] = turnWindows[i];
      const lt = smoothstep(start, end, p);
      hinge.rotation.y = -lt * Math.PI * 0.94;
      hinge.visible = open > 0.14 && reviewMode < 0.7;

      const arch = Math.sin(lt * Math.PI) * 0.62 + 0.04;
      const posAttr = geo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let v = 0; v < posAttr.count; v += 1) {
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
    <group ref={bookRootRef} name="entropy-chronicle-book">
      <mesh position={[0, 0, -BOARD_THICK * 0.35]} material={assets.leatherMat}>
        <cylinderGeometry args={[0.24, 0.24, BOARD_H + 0.24, 16]} />
      </mesh>
      {[-1.8, -0.6, 0.6, 1.8].map((sy) => (
        <mesh key={`band-${sy}`} position={[0, sy, -0.04]} material={assets.brassMat}>
          <boxGeometry args={[0.5, 0.09, 0.42]} />
        </mesh>
      ))}

      <group ref={leftBoardHingeRef} position={[0, 0, 0]}>
        <mesh
          position={[-BOARD_W * 0.5, 0, -BOARD_THICK * 0.5]}
          material={assets.frontBoardMats}
          receiveShadow
        >
          <boxGeometry args={[BOARD_W, BOARD_H, BOARD_THICK]} />
        </mesh>
        {[
          [-BOARD_W + 0.16, BOARD_H * 0.5 - 0.16],
          [-BOARD_W + 0.16, -BOARD_H * 0.5 + 0.16],
        ].map(([cx, cy], idx) => (
          <mesh
            key={`corner-${idx}`}
            position={[cx, cy, -BOARD_THICK - 0.01]}
            material={assets.brassMat}
          >
            <boxGeometry args={[0.34, 0.34, 0.04]} />
          </mesh>
        ))}
        <mesh
          name="left-chronicle-block"
          position={[-BOARD_W * 0.5 + 0.1, 0, PAGE_THICK * 0.5]}
          material={assets.leftBlockMats}
          receiveShadow
        >
          <boxGeometry args={[BOARD_W - 0.24, BOARD_H - 0.26, PAGE_THICK]} />
        </mesh>
      </group>

      <group position={[0, 0, 0]}>
        <mesh
          position={[BOARD_W * 0.5, 0, -BOARD_THICK * 0.5]}
          material={assets.backBoardMats}
          receiveShadow
        >
          <boxGeometry args={[BOARD_W, BOARD_H, BOARD_THICK]} />
        </mesh>
        <mesh position={[BOARD_W, 0, 0.16]} material={assets.brassMat}>
          <boxGeometry args={[0.1, 0.85, 0.34]} />
        </mesh>
        <mesh
          position={[BOARD_W * 0.5 - 0.1, 0, PAGE_THICK * 0.5]}
          material={assets.rightBlockMats}
          receiveShadow
        >
          <boxGeometry args={[BOARD_W - 0.24, BOARD_H - 0.26, PAGE_THICK]} />
        </mesh>
      </group>

      {[0, 1, 2, 3].map((idx) => (
        <group
          key={`leaf-${idx}`}
          position={[0.04, 0, PAGE_THICK + 0.015 - idx * 0.008]}
          ref={(node) => {
            leafRefs.current[idx] = node;
          }}
        >
          <mesh
            geometry={assets.leafGeos[idx]}
            material={idx % 2 === 0 ? assets.parchmentRightMat : assets.parchmentLeftMat}
          />
        </group>
      ))}
    </group>
  );
}
