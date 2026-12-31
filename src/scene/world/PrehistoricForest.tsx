"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { smoothstep, type StoryControlState } from "@/lib/storyChapters";
import {
  createForestFloorTexture,
  createSeededRandom,
} from "@/scene/materials/storybookTextures";

interface PrehistoricForestProps {
  stateRef: RefObject<StoryControlState>;
}

const TREE_COUNT = 26;
const FERN_COUNT = 84;
const ROCK_COUNT = 22;

const GODRAY_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GODRAY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    float edgeFade = sin(vUv.x * 3.14159265);
    edgeFade = pow(max(edgeFade, 0.0), 1.8);
    float verticalFade = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
    float shimmer = 0.85 + 0.15 * sin(uTime * 0.45 + vUv.x * 8.0);
    float alpha = edgeFade * verticalFade * shimmer * uIntensity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

/** Creates a tridactyl (three-toed) footprint impression shape on the ground. */
function createFootprintShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, -0.58);
  s.quadraticCurveTo(0.32, -0.45, 0.26, -0.05);
  s.lineTo(0.56, 0.54);
  s.quadraticCurveTo(0.5, 0.72, 0.36, 0.58);
  s.lineTo(0.14, 0.16);
  s.lineTo(0.06, 0.76);
  s.quadraticCurveTo(0, 0.94, -0.06, 0.76);
  s.lineTo(-0.14, 0.16);
  s.lineTo(-0.36, 0.58);
  s.quadraticCurveTo(-0.5, 0.72, -0.56, 0.54);
  s.lineTo(-0.26, -0.05);
  s.quadraticCurveTo(-0.32, -0.45, 0, -0.58);
  return s;
}

export function PrehistoricForest({ stateRef }: PrehistoricForestProps) {
  const worldGroupRef = useRef<THREE.Group>(null);
  const cometRef = useRef<THREE.Group>(null);
  const silhouetteRef = useRef<THREE.Group>(null);
  const rippleRingRef = useRef<THREE.Mesh>(null);
  const godrayMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const treeRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const fernRef = useRef<THREE.InstancedMesh>(null);
  const rockRef = useRef<THREE.InstancedMesh>(null);

  const assets = useMemo(() => {
    const floorTex = createForestFloorTexture();

    const groundGeo = new THREE.CircleGeometry(18, 48);
    groundGeo.rotateX(-Math.PI / 2);
    const gPos = groundGeo.attributes.position as THREE.BufferAttribute;
    const randGround = createSeededRandom(1203);
    for (let i = 0; i < gPos.count; i += 1) {
      const x = gPos.getX(i);
      const z = gPos.getZ(i);
      const dist = Math.hypot(x, z);
      const mound =
        Math.sin(x * 0.45) * 0.14 +
        Math.cos(z * 0.4) * 0.14 +
        Math.max(0, (dist - 3.2) * 0.045) +
        (randGround() - 0.5) * 0.06;
      gPos.setY(i, mound * smoothstep(0.6, 4.5, dist));
    }
    groundGeo.computeVertexNormals();

    const groundMat = new THREE.MeshStandardMaterial({
      map: floorTex.map,
      bumpMap: floorTex.bumpMap,
      bumpScale: 0.09,
      roughness: 0.94,
      metalness: 0.04,
      color: "#6b7862",
    });

    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.42, 7.2, 9);
    trunkGeo.translate(0, 3.6, 0);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: "#221a12",
      roughness: 0.95,
      metalness: 0.02,
    });

    const canopyGeo = new THREE.ConeGeometry(2.2, 3.2, 8);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: "#1b2817",
      roughness: 0.88,
      metalness: 0.02,
    });

    // Multi-frond radiating prehistoric fern rosette cluster (7 arching fronds per instance)
    const buildFernFrondPositions = (): THREE.BufferGeometry => {
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      const frondCount = 7;
      const segY = 6;
      let vertOffset = 0;

      for (let f = 0; f < frondCount; f += 1) {
        const yaw = (f / frondCount) * Math.PI * 2 + (f % 2) * 0.16;
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        const bladeLen = 1.15 + (f % 3) * 0.24;
        const archAmount = 0.72 + (f % 2) * 0.18;

        for (let iy = 0; iy <= segY; iy += 1) {
          const t = Math.max(0, Math.min(1, iy / segY));
          const halfW = 0.16 * Math.sin(t * Math.PI * 0.92 + 0.12) * (1 - t * 0.65);
          const localY = t * bladeLen * (1 - t * 0.42);
          const localZ = Math.pow(t, 1.55) * archAmount;

          for (const side of [-1, 1]) {
            const lx = side * halfW;
            const wx = lx * cosY + localZ * sinY;
            const wz = -lx * sinY + localZ * cosY;
            positions.push(wx, localY, wz);
            uvs.push(side > 0 ? 1 : 0, t);
          }
        }

        for (let iy = 0; iy < segY; iy += 1) {
          const a = vertOffset + iy * 2;
          const b = a + 1;
          const c = a + 2;
          const d = a + 3;
          indices.push(a, b, c, b, d, c);
        }
        vertOffset += (segY + 1) * 2;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    const fernGeo = buildFernFrondPositions();
    const fernMat = new THREE.MeshStandardMaterial({
      color: "#3d5e2f",
      roughness: 0.72,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });

    const rockGeo = new THREE.DodecahedronGeometry(0.55, 1);
    const rockMat = new THREE.MeshStandardMaterial({
      color: "#2f3229",
      roughness: 0.9,
      metalness: 0.04,
    });

    const printGeo = new THREE.ShapeGeometry(createFootprintShape(), 14);
    printGeo.rotateX(-Math.PI / 2);
    const printMat = new THREE.MeshStandardMaterial({
      color: "#0b0e08",
      roughness: 0.14,
      metalness: 0.45,
      emissive: new THREE.Color("#2a1f10"),
      emissiveIntensity: 0.28,
    });

    const printRimGeo = new THREE.ShapeGeometry(createFootprintShape(), 14);
    printRimGeo.rotateX(-Math.PI / 2);
    printRimGeo.scale(1.16, 1, 1.16);
    const printRimMat = new THREE.MeshStandardMaterial({
      color: "#4a4332",
      roughness: 0.88,
      metalness: 0.04,
    });

    const rippleGeo = new THREE.RingGeometry(0.45, 0.56, 36);
    rippleGeo.rotateX(-Math.PI / 2);
    const rippleMat = new THREE.MeshBasicMaterial({
      color: "#e6b872",
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    const rayGeo = new THREE.PlaneGeometry(3.8, 12.5);
    const rayMat = new THREE.ShaderMaterial({
      vertexShader: GODRAY_VERTEX_SHADER,
      fragmentShader: GODRAY_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color("#f0be73") },
        uIntensity: { value: 0.12 },
        uTime: { value: 0 },
      },
    });

    const silMat = new THREE.MeshBasicMaterial({
      color: "#0b0e09",
      transparent: true,
      opacity: 0.72,
    });

    const cometCoreGeo = new THREE.SphereGeometry(0.58, 16, 16);
    const cometCoreMat = new THREE.MeshBasicMaterial({
      color: "#fff5df",
    });
    const cometTailGeo = new THREE.ConeGeometry(1.15, 9.2, 16, 1, true);
    cometTailGeo.rotateZ(Math.PI * 0.72);
    const cometTailMat = new THREE.MeshBasicMaterial({
      color: "#ff8c42",
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const rand = createSeededRandom(4409);
    const treeMatrices: THREE.Matrix4[] = [];
    const canopyMatrices: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();

    for (let i = 0; i < TREE_COUNT; i += 1) {
      const angle = (i / TREE_COUNT) * Math.PI * 2 + (rand() - 0.5) * 0.25;
      const dist = 5.4 + rand() * 8.2;
      const tx = Math.cos(angle) * dist;
      const tz = Math.sin(angle) * dist - 1.2;
      const scale = 0.85 + rand() * 0.95;

      // Keep central sightline corridor & CH.05 comet sky clear
      if (Math.abs(tx) < 3.4 && tz > -2.5 && tz < 8.5) continue;
      if (tx > 0.5 && tz > 1.5 && tz < 8.5) continue;

      dummy.position.set(tx, -0.32, tz);
      dummy.rotation.set((rand() - 0.5) * 0.08, rand() * Math.PI * 2, (rand() - 0.5) * 0.08);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      treeMatrices.push(dummy.matrix.clone());

      dummy.position.set(tx, -0.32 + 5.8 * scale, tz);
      dummy.scale.set(scale * 1.15, scale * 1.05, scale * 1.15);
      dummy.updateMatrix();
      canopyMatrices.push(dummy.matrix.clone());
    }

    // Keep central corridor clear so T-Rex and CH.03 title stay unobstructed
    const fernMatrices: THREE.Matrix4[] = [];
    for (let i = 0; i < FERN_COUNT; i += 1) {
      const angle = rand() * Math.PI * 2;
      const dist = 2.6 + rand() * 6.8;
      const fx = Math.cos(angle) * dist;
      const fz = Math.sin(angle) * dist - 0.5;
      if (Math.abs(fx) < 2.1 && fz > -0.6 && fz < 6.2) continue;

      const s = 0.62 + rand() * 0.88;
      dummy.position.set(fx, -0.32, fz);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      fernMatrices.push(dummy.matrix.clone());
    }

    const rockMatrices: THREE.Matrix4[] = [];
    for (let i = 0; i < ROCK_COUNT; i += 1) {
      const angle = rand() * Math.PI * 2;
      const dist = 2.8 + rand() * 6.8;
      const rx = Math.cos(angle) * dist;
      const rz = Math.sin(angle) * dist - 0.8;
      // Keep CH.02 tridactyl footprint clearing completely open
      if (Math.hypot(rx, rz - 2.35) < 2.45) continue;
      const sx = 0.5 + rand() * 1.1;
      const sy = 0.3 + rand() * 0.55;
      const sz = 0.5 + rand() * 1.1;
      dummy.position.set(rx, -0.25, rz);
      dummy.rotation.set(rand() * 0.6, rand() * Math.PI, rand() * 0.4);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      rockMatrices.push(dummy.matrix.clone());
    }

    return {
      floorTex,
      groundGeo,
      groundMat,
      trunkGeo,
      trunkMat,
      canopyGeo,
      canopyMat,
      fernGeo,
      fernMat,
      rockGeo,
      rockMat,
      printGeo,
      printMat,
      printRimGeo,
      printRimMat,
      rippleGeo,
      rippleMat,
      rayGeo,
      rayMat,
      silMat,
      cometCoreGeo,
      cometCoreMat,
      cometTailGeo,
      cometTailMat,
      treeMatrices,
      canopyMatrices,
      fernMatrices,
      rockMatrices,
    };
  }, []);

  useEffect(() => {
    godrayMatRef.current = assets.rayMat;

    if (treeRef.current) {
      assets.treeMatrices.forEach((m, i) => treeRef.current!.setMatrixAt(i, m));
      treeRef.current.instanceMatrix.needsUpdate = true;
    }
    if (canopyRef.current) {
      assets.canopyMatrices.forEach((m, i) => canopyRef.current!.setMatrixAt(i, m));
      canopyRef.current.instanceMatrix.needsUpdate = true;
    }
    if (fernRef.current) {
      assets.fernMatrices.forEach((m, i) => fernRef.current!.setMatrixAt(i, m));
      fernRef.current.instanceMatrix.needsUpdate = true;
    }
    if (rockRef.current) {
      assets.rockMatrices.forEach((m, i) => rockRef.current!.setMatrixAt(i, m));
      rockRef.current.instanceMatrix.needsUpdate = true;
    }

    return () => {
      assets.floorTex.map.dispose();
      assets.floorTex.bumpMap.dispose();
      assets.groundGeo.dispose();
      assets.groundMat.dispose();
      assets.trunkGeo.dispose();
      assets.trunkMat.dispose();
      assets.canopyGeo.dispose();
      assets.canopyMat.dispose();
      assets.fernGeo.dispose();
      assets.fernMat.dispose();
      assets.rockGeo.dispose();
      assets.rockMat.dispose();
      assets.printGeo.dispose();
      assets.printMat.dispose();
      assets.printRimGeo.dispose();
      assets.printRimMat.dispose();
      assets.rippleGeo.dispose();
      assets.rippleMat.dispose();
      assets.rayGeo.dispose();
      assets.rayMat.dispose();
      assets.silMat.dispose();
      assets.cometCoreGeo.dispose();
      assets.cometCoreMat.dispose();
      assets.cometTailGeo.dispose();
      assets.cometTailMat.dispose();
    };
  }, [assets]);

  const warmRay = useMemo(() => new THREE.Color("#f0be73"), []);
  const emberRay = useMemo(() => new THREE.Color("#e86332"), []);
  const ashRay = useMemo(() => new THREE.Color("#a8a69e"), []);

  useFrame(() => {
    const state = stateRef.current;
    const p = state.scrollCurrent;
    const t = state.elapsedTime;
    const calm = state.reducedMotion || state.motionPaused;

    const appear = smoothstep(0.11, 0.24, p);
    const vanish = smoothstep(0.87, 0.96, p);
    const presence = appear * (1 - vanish);

    if (worldGroupRef.current) {
      worldGroupRef.current.visible = presence > 0.01;
      worldGroupRef.current.scale.set(
        THREE.MathUtils.lerp(0.45, 1, appear),
        THREE.MathUtils.lerp(0.05, 1, presence),
        THREE.MathUtils.lerp(0.45, 1, appear),
      );
      worldGroupRef.current.position.y = THREE.MathUtils.lerp(-0.9, 0, presence);
    }

    if (fernRef.current && !calm) {
      fernRef.current.rotation.z = Math.sin(t * 0.72) * 0.016;
      fernRef.current.rotation.x = Math.cos(t * 0.56) * 0.012;
    }

    if (godrayMatRef.current) {
      const extinction = smoothstep(0.72, 0.84, p) * (1 - smoothstep(0.88, 0.95, p));
      const ash = smoothstep(0.85, 0.93, p);
      godrayMatRef.current.uniforms.uColor.value
        .copy(warmRay)
        .lerp(emberRay, extinction)
        .lerp(ashRay, ash);
      godrayMatRef.current.uniforms.uIntensity.value =
        presence * (0.28 + extinction * 0.18);
      godrayMatRef.current.uniforms.uTime.value = t;
    }

    if (rippleRingRef.current) {
      const rPulse = state.thumpPulse;
      const showRipple = p > 0.24 && p < 0.48 && rPulse > 0.01;
      rippleRingRef.current.visible = showRipple;
      if (showRipple) {
        const s = 1 + (1 - rPulse) * 2.2;
        rippleRingRef.current.scale.set(s, s, 1);
        (rippleRingRef.current.material as THREE.MeshBasicMaterial).opacity =
          rPulse * 0.42;
      }
    }

    if (silhouetteRef.current) {
      const silVis = smoothstep(0.28, 0.34, p) * (1 - smoothstep(0.42, 0.47, p));
      silhouetteRef.current.visible = silVis > 0.02;
      const glide = calm ? 0.5 : (p - 0.28) / 0.18;
      silhouetteRef.current.position.set(THREE.MathUtils.lerp(-5.2, 3.8, glide), 0.1, -9.2);
    }

    if (cometRef.current) {
      const cometVis = smoothstep(0.73, 0.77, p) * (1 - smoothstep(0.88, 0.92, p));
      cometRef.current.visible = cometVis > 0.01;
      const travel = smoothstep(0.73, 0.89, p);
      cometRef.current.position.set(
        THREE.MathUtils.lerp(-1.2, -5.2, travel),
        THREE.MathUtils.lerp(5.4, 2.8, travel),
        -10.5,
      );
    }
  });

  return (
    <group ref={worldGroupRef} name="entropy-prehistoric-forest">
      <mesh
        position={[0, -0.32, 0]}
        geometry={assets.groundGeo}
        material={assets.groundMat}
        receiveShadow
      />

      <instancedMesh
        ref={treeRef}
        args={[assets.trunkGeo, assets.trunkMat, assets.treeMatrices.length]}
        castShadow
      />
      <instancedMesh
        ref={canopyRef}
        args={[assets.canopyGeo, assets.canopyMat, assets.canopyMatrices.length]}
      />

      <instancedMesh
        ref={fernRef}
        args={[assets.fernGeo, assets.fernMat, assets.fernMatrices.length]}
      />

      <instancedMesh
        ref={rockRef}
        args={[assets.rockGeo, assets.rockMat, assets.rockMatrices.length]}
      />

      <group position={[0, -0.25, 2.15]} name="trex-footprints">
        {/* Left footprint with mud rim and recessed wet interior */}
        <mesh
          geometry={assets.printRimGeo}
          material={assets.printRimMat}
          position={[-0.78, 0.005, 0.95]}
          rotation={[0, -0.18, 0]}
          scale={0.86}
        />
        <mesh
          geometry={assets.printGeo}
          material={assets.printMat}
          position={[-0.78, 0.018, 0.95]}
          rotation={[0, -0.18, 0]}
          scale={0.82}
        />
        {/* Right footprint */}
        <mesh
          geometry={assets.printRimGeo}
          material={assets.printRimMat}
          position={[0.56, 0.005, -0.35]}
          rotation={[0, 0.14, 0]}
          scale={0.94}
        />
        <mesh
          geometry={assets.printGeo}
          material={assets.printMat}
          position={[0.56, 0.018, -0.35]}
          rotation={[0, 0.14, 0]}
          scale={0.9}
        />
        <mesh
          ref={rippleRingRef}
          geometry={assets.rippleGeo}
          material={assets.rippleMat}
          position={[0.56, 0.03, -0.35]}
        />
      </group>

      {[
        { pos: [-2.8, 3.8, -3.5] as [number, number, number], rotZ: -0.28 },
        { pos: [1.4, 4.2, -5.0] as [number, number, number], rotZ: -0.24 },
        { pos: [3.6, 3.5, -2.8] as [number, number, number], rotZ: -0.32 },
      ].map((ray, i) => (
        <mesh
          key={`godray-${i}`}
          geometry={assets.rayGeo}
          material={assets.rayMat}
          position={ray.pos}
          rotation={[0, 0.12, ray.rotZ]}
        />
      ))}

      <group ref={silhouetteRef} visible={false}>
        <mesh position={[0, 2.2, 0]} rotation={[0, 0, -0.22]} material={assets.silMat}>
          <boxGeometry args={[3.4, 1.3, 0.9]} />
        </mesh>
        <mesh position={[2.2, 3.0, 0]} rotation={[0, 0, 0.18]} material={assets.silMat}>
          <boxGeometry args={[1.5, 0.9, 0.8]} />
        </mesh>
        <mesh position={[-2.6, 1.9, 0]} rotation={[0, 0, 0.16]} material={assets.silMat}>
          <boxGeometry args={[2.6, 0.55, 0.6]} />
        </mesh>
        <mesh position={[-0.4, 1.0, 0]} material={assets.silMat}>
          <boxGeometry args={[0.5, 2.1, 0.55]} />
        </mesh>
      </group>

      <group ref={cometRef} visible={false} name="extinction-comet">
        <mesh geometry={assets.cometCoreGeo} material={assets.cometCoreMat} />
        <mesh
          geometry={assets.cometTailGeo}
          material={assets.cometTailMat}
          position={[2.4, 2.2, -0.4]}
        />
      </group>
    </group>
  );
}
