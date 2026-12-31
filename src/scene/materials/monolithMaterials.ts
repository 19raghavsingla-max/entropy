import * as THREE from "three";
import type { MaterialRole } from "@/scene/geometry/monolithGeometry";

export interface MonolithMaterialSet {
  materials: Record<MaterialRole, THREE.Material>;
  datumLineMaterial: THREE.LineBasicMaterial;
  edgeHighlightMaterial: THREE.LineBasicMaterial;
  dispose: () => void;
}

/** Deterministic PRNG for stable procedural surface grain across renders. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Procedural horizontal brushed-metal roughness/bump texture. */
function createBrushedMetalTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#8e8e8e";
    ctx.fillRect(0, 0, width, height);
    const rand = mulberry32(4217);

    for (let y = 0; y < height; y += 1) {
      const band = 112 + Math.floor((rand() - 0.5) * 68);
      ctx.fillStyle = `rgb(${band},${band},${band})`;
      ctx.fillRect(0, y, width, 1);

      if (rand() > 0.78) {
        const startX = Math.floor(rand() * width * 0.6);
        const streakLen = Math.floor(60 + rand() * 220);
        const brightness = rand() > 0.5 ? 190 : 72;
        ctx.fillStyle = `rgba(${brightness},${brightness},${brightness},0.36)`;
        ctx.fillRect(startX, y, streakLen, 1);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.anisotropy = 4;
  texture.colorSpace = THREE.NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Procedural micro-bead blasted matte graphite texture. */
function createGraphiteGrainTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const imageData = ctx.createImageData(size, size);
    const data = imageData.data;
    const rand = mulberry32(9001);

    for (let i = 0; i < data.length; i += 4) {
      const value = Math.floor(158 + (rand() - 0.5) * 52);
      data[i] = value;
      data[i + 1] = value;
      data[i + 2] = value;
      data[i + 3] = 255;
    }
    ctx.putImageData(imageData, 0, 0);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.colorSpace = THREE.NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createMonolithMaterials(): MonolithMaterialSet {
  const brushedMap = createBrushedMetalTexture();
  const graphiteMap = createGraphiteGrainTexture();

  const chrome = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#e8ecf2"),
    metalness: 1.0,
    roughness: 0.11,
    clearcoat: 0.55,
    clearcoatRoughness: 0.06,
    reflectivity: 1.0,
    envMapIntensity: 1.85,
  });

  const brushed = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#c2c8d1"),
    metalness: 0.92,
    roughness: 0.34,
    roughnessMap: brushedMap,
    bumpMap: brushedMap,
    bumpScale: 0.008,
    anisotropy: 0.65,
    envMapIntensity: 1.5,
  });

  const graphite = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#2a2f37"),
    metalness: 0.45,
    roughness: 0.58,
    roughnessMap: graphiteMap,
    bumpMap: graphiteMap,
    bumpScale: 0.006,
    envMapIntensity: 1.0,
  });

  const steel = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#5c6470"),
    metalness: 0.86,
    roughness: 0.32,
    roughnessMap: brushedMap,
    envMapIntensity: 1.25,
  });

  const datumLineMaterial = new THREE.LineBasicMaterial({
    color: new THREE.Color("#dce2ec"),
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });

  const edgeHighlightMaterial = new THREE.LineBasicMaterial({
    color: new THREE.Color("#e8edf5"),
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });

  const materials: Record<MaterialRole, THREE.Material> = {
    chrome,
    brushed,
    graphite,
    steel,
  };

  const dispose = () => {
    brushedMap.dispose();
    graphiteMap.dispose();
    chrome.dispose();
    brushed.dispose();
    graphite.dispose();
    steel.dispose();
    datumLineMaterial.dispose();
    edgeHighlightMaterial.dispose();
  };

  return { materials, datumLineMaterial, edgeHighlightMaterial, dispose };
}
