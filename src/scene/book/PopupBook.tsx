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

interface PopupBookProps {
  stateRef: RefObject<StoryControlState>;
}

const BOARD_W = 3.6;
const BOARD_H = 4.6;
const BOARD_THICK = 0.1;
const PAGE_THICK = 0.24;

/** Extruded die-cut cardstock horizon arch with jagged prehistoric peaks & circular sun aperture. */
function createHorizonArchGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-2.8, 0);
  s.lineTo(-2.8, 1.35);
  s.lineTo(-2.35, 1.72);
  s.lineTo(-1.82, 1.48);
  s.lineTo(-1.25, 2.38);
  s.lineTo(-0.72, 1.92);
  s.lineTo(-0.18, 2.74);
  s.lineTo(0.42, 2.15);
  s.lineTo(1.05, 2.52);
  s.lineTo(1.62, 1.84);
  s.lineTo(2.2, 2.02);
  s.lineTo(2.8, 1.25);
  s.lineTo(2.8, 0);
  s.closePath();

  const hole = new THREE.Path();
  hole.absarc(0.05, 1.22, 0.46, 0, Math.PI * 2, true);
  s.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  geo.center();
  geo.computeBoundingBox();
  const minY = geo.boundingBox ? geo.boundingBox.min.y : 0;
  geo.translate(0, -minY, 0);
  geo.computeVertexNormals();
  return geo;
}

/** Extruded die-cut prehistoric araucaria/pine silhouette flat for V-fold tree stands. */
function createPaperTreeGeometry(variant: "tall" | "wide"): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  if (variant === "tall") {
    s.moveTo(-0.18, 0);
    s.lineTo(-0.14, 0.92);
    s.lineTo(-0.76, 1.02);
    s.lineTo(-0.42, 1.38);
    s.lineTo(-0.88, 1.54);
    s.lineTo(-0.34, 1.94);
    s.lineTo(-0.68, 2.14);
    s.lineTo(0.0, 2.75);
    s.lineTo(0.68, 2.14);
    s.lineTo(0.34, 1.94);
    s.lineTo(0.88, 1.54);
    s.lineTo(0.42, 1.38);
    s.lineTo(0.76, 1.02);
    s.lineTo(0.14, 0.92);
    s.lineTo(0.18, 0);
  } else {
    s.moveTo(-0.22, 0);
    s.lineTo(-0.16, 0.72);
    s.lineTo(-0.98, 0.88);
    s.lineTo(-0.52, 1.18);
    s.lineTo(-1.05, 1.38);
    s.lineTo(-0.4, 1.72);
    s.lineTo(0.0, 2.08);
    s.lineTo(0.4, 1.72);
    s.lineTo(1.05, 1.38);
    s.lineTo(0.52, 1.18);
    s.lineTo(0.98, 0.88);
    s.lineTo(0.16, 0.72);
    s.lineTo(0.22, 0);
  }
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
  geo.computeBoundingBox();
  const minY = geo.boundingBox ? geo.boundingBox.min.y : 0;
  geo.translate(0, -minY, -0.016);
  geo.computeVertexNormals();
  return geo;
}

/** Extruded paper-cut folding fern fan for foreground margins. */
function createPaperFernGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.08, 0);
  s.lineTo(-0.48, 0.34);
  s.lineTo(-0.24, 0.42);
  s.lineTo(-0.62, 0.78);
  s.lineTo(-0.22, 0.82);
  s.lineTo(-0.34, 1.18);
  s.lineTo(0, 0.96);
  s.lineTo(0.34, 1.18);
  s.lineTo(0.22, 0.82);
  s.lineTo(0.62, 0.78);
  s.lineTo(0.24, 0.42);
  s.lineTo(0.48, 0.34);
  s.lineTo(0.08, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.022,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -0.011);
  geo.computeVertexNormals();
  return geo;
}

/** Tridactyl footprint recess decal shape on the raised pop-up deck. */
function createDeckFootprintShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, -0.45);
  s.quadraticCurveTo(0.26, -0.35, 0.22, -0.02);
  s.lineTo(0.46, 0.42);
  s.quadraticCurveTo(0.4, 0.56, 0.28, 0.44);
  s.lineTo(0.11, 0.12);
  s.lineTo(0.05, 0.6);
  s.quadraticCurveTo(0, 0.74, -0.05, 0.6);
  s.lineTo(-0.11, 0.12);
  s.lineTo(-0.28, 0.44);
  s.quadraticCurveTo(-0.4, 0.56, -0.46, 0.42);
  s.lineTo(-0.22, -0.02);
  s.quadraticCurveTo(-0.26, -0.35, 0, -0.45);
  return s;
}

export function PopupBook({ stateRef }: PopupBookProps) {
  const bookRootRef = useRef<THREE.Group>(null);
  const leftBoardHingeRef = useRef<THREE.Group>(null);
  const rightBoardHingeRef = useRef<THREE.Group>(null);
  const horizonFoldRef = useRef<THREE.Group>(null);
  const treeFoldRefs = useRef<Array<THREE.Group | null>>([]);
  const fernFoldRefs = useRef<Array<THREE.Group | null>>([]);
  const terraceLiftRef = useRef<THREE.Group>(null);
  const turningLeafRef = useRef<THREE.Group>(null);
  const sunDiscRef = useRef<THREE.Mesh>(null);

  const assets = useMemo(() => {
    const cover = createBookCoverTexture();
    const pageLeft = createParchmentTexture("left");
    const pageRight = createParchmentTexture("right");
    const edgeTex = createPageEdgeTexture();

    const leatherMat = new THREE.MeshStandardMaterial({
      color: "#221810",
      roughness: 0.78,
      metalness: 0.08,
      bumpMap: cover.bumpMap,
      bumpScale: 0.028,
    });

    const frontCoverFaceMat = new THREE.MeshStandardMaterial({
      map: cover.map,
      bumpMap: cover.bumpMap,
      bumpScale: 0.036,
      roughness: 0.58,
      metalness: 0.3,
    });

    const endpaperMat = new THREE.MeshStandardMaterial({
      color: "#312419",
      roughness: 0.9,
      metalness: 0.04,
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: "#d4a056",
      roughness: 0.32,
      metalness: 0.88,
    });

    const edgeMat = new THREE.MeshStandardMaterial({
      map: edgeTex,
      roughness: 0.82,
      metalness: 0.14,
    });

    const parchmentLeftMat = new THREE.MeshStandardMaterial({
      map: pageLeft,
      roughness: 0.92,
      metalness: 0.02,
    });

    const parchmentRightMat = new THREE.MeshStandardMaterial({
      map: pageRight,
      roughness: 0.92,
      metalness: 0.02,
    });

    const paperEdgeMat = new THREE.MeshStandardMaterial({
      color: "#cbb893",
      roughness: 0.88,
      metalness: 0.02,
    });

    const horizonFaceMat = new THREE.MeshStandardMaterial({
      color: "#222921",
      roughness: 0.88,
      metalness: 0.06,
    });

    const treeDarkMat = new THREE.MeshStandardMaterial({
      color: "#1b281c",
      roughness: 0.86,
      metalness: 0.04,
    });

    const treeMidMat = new THREE.MeshStandardMaterial({
      color: "#2b3e28",
      roughness: 0.84,
      metalness: 0.04,
    });

    const fernCardMat = new THREE.MeshStandardMaterial({
      color: "#395230",
      roughness: 0.82,
      metalness: 0.04,
    });

    const terraceTopMat = new THREE.MeshStandardMaterial({
      color: "#242b1e",
      roughness: 0.9,
      metalness: 0.05,
    });

    const trackEmissiveMat = new THREE.MeshStandardMaterial({
      color: "#0e110c",
      roughness: 0.2,
      metalness: 0.4,
      emissive: new THREE.Color("#b57d32"),
      emissiveIntensity: 0.42,
    });

    const sunApertureMat = new THREE.MeshBasicMaterial({
      color: "#f4c26b",
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // BoxGeometry face order: +x, -x, +y, -y, +z (inner endpaper when open), -z (outer embossed leather cover facing viewer when closed!)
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

    const horizonGeo = createHorizonArchGeometry();
    const treeTallGeo = createPaperTreeGeometry("tall");
    const treeWideGeo = createPaperTreeGeometry("wide");
    const fernGeo = createPaperFernGeometry();
    const footprintGeo = new THREE.ShapeGeometry(createDeckFootprintShape(), 12);
    footprintGeo.rotateX(-Math.PI / 2);

    const treeMats = [treeDarkMat, paperEdgeMat];
    const treeAltMats = [treeMidMat, paperEdgeMat];
    const horizonMats = [horizonFaceMat, paperEdgeMat];
    const fernMats = [fernCardMat, paperEdgeMat];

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
      paperEdgeMat,
      horizonFaceMat,
      treeDarkMat,
      treeMidMat,
      fernCardMat,
      terraceTopMat,
      trackEmissiveMat,
      sunApertureMat,
      frontBoardMats,
      backBoardMats,
      leftBlockMats,
      rightBlockMats,
      horizonGeo,
      treeTallGeo,
      treeWideGeo,
      fernGeo,
      footprintGeo,
      treeMats,
      treeAltMats,
      horizonMats,
      fernMats,
    };
  }, []);

  useEffect(() => {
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
      assets.paperEdgeMat.dispose();
      assets.horizonFaceMat.dispose();
      assets.treeDarkMat.dispose();
      assets.treeMidMat.dispose();
      assets.fernCardMat.dispose();
      assets.terraceTopMat.dispose();
      assets.trackEmissiveMat.dispose();
      assets.sunApertureMat.dispose();
      assets.horizonGeo.dispose();
      assets.treeTallGeo.dispose();
      assets.treeWideGeo.dispose();
      assets.fernGeo.dispose();
      assets.footprintGeo.dispose();
    };
  }, [assets]);

  useFrame(() => {
    const state = stateRef.current;
    const p = state.scrollCurrent;
    const t = state.elapsedTime;
    const calm = state.reducedMotion || state.motionPaused;

    const open = smoothstep(0.03, 0.22, p);
    const unfoldMain = smoothstep(0.11, 0.3, p);
    const unfoldSecondary = smoothstep(0.17, 0.35, p);

    if (bookRootRef.current) {
      const closedRotX = -0.14 + (calm ? 0 : Math.sin(t * 0.45) * 0.02);
      const openRotX = -Math.PI * 0.5;
      bookRootRef.current.rotation.x = THREE.MathUtils.lerp(closedRotX, openRotX, open);
      bookRootRef.current.rotation.y =
        (1 - open) * (0.28 + (calm ? 0 : state.smoothPointerX * 0.14));
      bookRootRef.current.rotation.z = (1 - open) * -0.04;

      const hoverY = calm ? 0 : (1 - open) * Math.sin(t * 0.65) * 0.05;
      bookRootRef.current.position.set(
        THREE.MathUtils.lerp(0.15, 0, open),
        THREE.MathUtils.lerp(0.15, -1.25, open) + hoverY,
        THREE.MathUtils.lerp(0, -0.35, open),
      );
      bookRootRef.current.scale.setScalar(THREE.MathUtils.lerp(0.92, 1.38, open));
    }

    if (leftBoardHingeRef.current) {
      leftBoardHingeRef.current.rotation.y = THREE.MathUtils.lerp(-Math.PI + 0.04, 0, open);
      // Real hardcover stack offset: when closed, front board sits physically ABOVE the page block!
      leftBoardHingeRef.current.position.z = THREE.MathUtils.lerp(PAGE_THICK + BOARD_THICK + 0.02, 0, open);
    }
    if (rightBoardHingeRef.current) {
      rightBoardHingeRef.current.rotation.y = 0;
    }

    if (turningLeafRef.current) {
      const leafT = smoothstep(0.09, 0.25, p);
      turningLeafRef.current.rotation.y = THREE.MathUtils.lerp(0, -Math.PI * 0.96, leafT);
      turningLeafRef.current.visible = leafT > 0.01 && leafT < 0.99;
    }

    if (horizonFoldRef.current) {
      horizonFoldRef.current.rotation.x = THREE.MathUtils.lerp(0.02, Math.PI * 0.49, unfoldMain);
      horizonFoldRef.current.visible = open > 0.08;
    }

    const treeConfigs = [
      { targetAngle: Math.PI * 0.48, yawSpread: 0.28 },
      { targetAngle: Math.PI * 0.48, yawSpread: -0.28 },
      { targetAngle: Math.PI * 0.46, yawSpread: 0.44 },
      { targetAngle: Math.PI * 0.46, yawSpread: -0.44 },
    ];
    for (let i = 0; i < treeConfigs.length; i += 1) {
      const grp = treeFoldRefs.current[i];
      if (!grp) continue;
      grp.rotation.x = THREE.MathUtils.lerp(0.01, treeConfigs[i].targetAngle, unfoldSecondary);
      grp.rotation.z = THREE.MathUtils.lerp(0, treeConfigs[i].yawSpread * 0.08, unfoldSecondary);
      grp.visible = open > 0.1;
    }

    if (terraceLiftRef.current) {
      const liftZ = THREE.MathUtils.lerp(0.02, 0.18, unfoldSecondary);
      terraceLiftRef.current.position.z = PAGE_THICK + liftZ;
      terraceLiftRef.current.scale.set(
        THREE.MathUtils.lerp(0.92, 1.0, unfoldSecondary),
        THREE.MathUtils.lerp(0.92, 1.0, unfoldSecondary),
        THREE.MathUtils.lerp(0.12, 1.0, unfoldSecondary),
      );
      terraceLiftRef.current.visible = open > 0.12;
    }

    // Ensure front cover's outer embossed leather face stays clear of left page block when closed
    const leftBlockMatGroup = leftBoardHingeRef.current;
    if (leftBlockMatGroup) {
      const leftBlock = leftBlockMatGroup.getObjectByName("left-page-block");
      if (leftBlock) leftBlock.visible = open > 0.06;
    }

    for (let i = 0; i < 6; i += 1) {
      const fern = fernFoldRefs.current[i];
      if (!fern) continue;
      const delay = smoothstep(0.14 + (i % 3) * 0.025, 0.28 + (i % 3) * 0.025, p);
      fern.rotation.x = THREE.MathUtils.lerp(0.01, Math.PI * 0.46, delay);
      fern.visible = open > 0.1;
    }

    if (sunDiscRef.current) {
      (sunDiscRef.current.material as THREE.MeshBasicMaterial).opacity = unfoldMain * 0.56;
    }
  });

  const fernSpots: Array<{ pos: [number, number, number]; rotZ: number; s: number }> = [
    { pos: [-2.65, -1.25, 0.26], rotZ: -0.25, s: 0.72 },
    { pos: [-2.15, -0.35, 0.26], rotZ: -0.1, s: 0.85 },
    { pos: [-2.55, 0.85, 0.26], rotZ: 0.22, s: 0.78 },
    { pos: [2.65, -1.25, 0.26], rotZ: 0.25, s: 0.74 },
    { pos: [2.15, -0.35, 0.26], rotZ: 0.12, s: 0.88 },
    { pos: [2.55, 0.85, 0.26], rotZ: -0.2, s: 0.76 },
  ];

  return (
    <group ref={bookRootRef} name="entropy-popup-book">
      <mesh position={[0, 0, -BOARD_THICK * 0.4]} material={assets.leatherMat}>
        <cylinderGeometry args={[0.2, 0.2, BOARD_H + 0.24, 14]} />
      </mesh>
      {[-1.55, -0.5, 0.5, 1.55].map((sy) => (
        <mesh key={`spine-band-${sy}`} position={[0, sy, -0.05]} material={assets.brassMat}>
          <boxGeometry args={[0.42, 0.08, 0.36]} />
        </mesh>
      ))}

      {/* LEFT HALF (Front Cover Board + Left Page Block) */}
      <group ref={leftBoardHingeRef} position={[0, 0, 0]}>
        <mesh
          position={[-BOARD_W * 0.5, 0, -BOARD_THICK * 0.5]}
          material={assets.frontBoardMats}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[BOARD_W, BOARD_H, BOARD_THICK]} />
        </mesh>
        {[
          [-BOARD_W + 0.16, BOARD_H * 0.5 - 0.16],
          [-BOARD_W + 0.16, -BOARD_H * 0.5 + 0.16],
        ].map(([cx, cy], idx) => (
          <mesh key={`l-clasp-${idx}`} position={[cx, cy, 0.015]} material={assets.brassMat}>
            <boxGeometry args={[0.32, 0.32, 0.04]} />
          </mesh>
        ))}
        <mesh
          name="left-page-block"
          position={[-BOARD_W * 0.5 + 0.08, 0, PAGE_THICK * 0.5]}
          material={assets.leftBlockMats}
          receiveShadow
        >
          <boxGeometry args={[BOARD_W - 0.22, BOARD_H - 0.24, PAGE_THICK]} />
        </mesh>
      </group>

      {/* RIGHT HALF (Back Board + Right Page Block) */}
      <group ref={rightBoardHingeRef} position={[0, 0, 0]}>
        <mesh
          position={[BOARD_W * 0.5, 0, -BOARD_THICK * 0.5]}
          material={assets.backBoardMats}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[BOARD_W, BOARD_H, BOARD_THICK]} />
        </mesh>
        <mesh position={[BOARD_W, 0, 0.14]} material={assets.brassMat}>
          <boxGeometry args={[0.09, 0.72, 0.3]} />
        </mesh>
        <mesh
          position={[BOARD_W * 0.5 - 0.08, 0, PAGE_THICK * 0.5]}
          material={assets.rightBlockMats}
          receiveShadow
        >
          <boxGeometry args={[BOARD_W - 0.22, BOARD_H - 0.24, PAGE_THICK]} />
        </mesh>
      </group>

      {/* Dynamic turning accent sheet */}
      <group ref={turningLeafRef} position={[0, 0, PAGE_THICK + 0.02]}>
        <mesh position={[(BOARD_W - 0.28) * 0.5, 0, 0]} material={assets.parchmentRightMat}>
          <boxGeometry args={[BOARD_W - 0.28, BOARD_H - 0.3, 0.014]} />
        </mesh>
      </group>

      {/* LAYER 3: Horizon mountain silhouette arch with circular sun cutout */}
      <group ref={horizonFoldRef} position={[0, 1.52, PAGE_THICK + 0.02]} visible={false}>
        <mesh geometry={assets.horizonGeo} material={assets.horizonMats} castShadow receiveShadow />
        <mesh ref={sunDiscRef} position={[0.05, 1.22, -0.04]} material={assets.sunApertureMat}>
          <circleGeometry args={[0.52, 28]} />
        </mesh>
      </group>

      {/* LAYER 2: 4 hinged V-fold prehistoric tree flats */}
      {[
        { pos: [-2.18, 0.68, PAGE_THICK + 0.02] as [number, number, number], geo: assets.treeTallGeo, mats: assets.treeMats, s: 0.92 },
        { pos: [2.18, 0.68, PAGE_THICK + 0.02] as [number, number, number], geo: assets.treeTallGeo, mats: assets.treeMats, s: 0.95 },
        { pos: [-1.42, 0.12, PAGE_THICK + 0.02] as [number, number, number], geo: assets.treeWideGeo, mats: assets.treeAltMats, s: 0.8 },
        { pos: [1.42, 0.12, PAGE_THICK + 0.02] as [number, number, number], geo: assets.treeWideGeo, mats: assets.treeAltMats, s: 0.82 },
      ].map((tree, idx) => (
        <group
          key={`popup-tree-${idx}`}
          position={tree.pos}
          scale={tree.s}
          ref={(node) => {
            treeFoldRefs.current[idx] = node;
          }}
          visible={false}
        >
          <mesh geometry={tree.geo} material={tree.mats} castShadow receiveShadow />
        </group>
      ))}

      {/* LAYER 1: Parallel-bar lifted foreground terraced valley deck */}
      <group ref={terraceLiftRef} position={[0, -0.58, PAGE_THICK + 0.02]} visible={false}>
        <mesh material={assets.terraceTopMat} castShadow receiveShadow>
          <boxGeometry args={[3.9, 1.95, 0.18]} />
        </mesh>
        <mesh position={[-1.4, 0, -0.18]} material={assets.paperEdgeMat}>
          <boxGeometry args={[0.04, 1.4, 0.28]} />
        </mesh>
        <mesh position={[1.4, 0, -0.18]} material={assets.paperEdgeMat}>
          <boxGeometry args={[0.04, 1.4, 0.28]} />
        </mesh>
        <mesh
          geometry={assets.footprintGeo}
          material={assets.trackEmissiveMat}
          position={[-0.78, -0.25, 0.1]}
          rotation={[Math.PI * 0.5, -0.16, 0]}
          scale={0.76}
        />
        <mesh
          geometry={assets.footprintGeo}
          material={assets.trackEmissiveMat}
          position={[0.72, 0.18, 0.1]}
          rotation={[Math.PI * 0.5, 0.18, 0]}
          scale={0.82}
        />
      </group>

      {/* LAYER 0: 6 hinged folding paper fern fans */}
      {fernSpots.map((spot, idx) => (
        <group
          key={`popup-fern-${idx}`}
          position={spot.pos}
          rotation={[0, 0, spot.rotZ]}
          scale={spot.s}
          ref={(node) => {
            fernFoldRefs.current[idx] = node;
          }}
          visible={false}
        >
          <mesh geometry={assets.fernGeo} material={assets.fernMats} castShadow />
        </group>
      ))}
    </group>
  );
}
