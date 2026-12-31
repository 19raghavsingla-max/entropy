"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import {
  sampleLostWorld,
  sampleTRexVolume,
  sampleWaterfallAndRiver,
} from "@/scene/cosmos/cosmosSamplers";
import {
  createEngineStippleMaterial,
  createGodRayMaterial,
} from "@/scene/engine/engineShaders";
import { createSeededRandom } from "@/scene/materials/storybookTextures";

type QualityTier = "ultra" | "balanced" | "eco";

interface TierConfig {
  label: string;
  trex: number;
  world: number;
  water: number;
  dust: number;
  dprCap: number;
  bloomStrength: number;
}

const TIERS: Record<QualityTier, TierConfig> = {
  ultra: { label: "Ultra", trex: 320000, world: 260000, water: 65000, dust: 120000, dprCap: 1.5, bloomStrength: 0.24 },
  balanced: { label: "Balanced", trex: 180000, world: 160000, water: 40000, dust: 70000, dprCap: 1.25, bloomStrength: 0.2 },
  eco: { label: "Eco", trex: 90000, world: 80000, water: 22000, dust: 38000, dprCap: 1.0, bloomStrength: 0.16 },
};

interface LiveMetrics {
  backend: string;
  webgpuProbe: string;
  fps: number;
  renderedPoints: number;
  drawCalls: number;
  vramMb: number;
}

declare global {
  interface Window {
    __ENTROPY_ENGINE_METRICS__?: LiveMetrics & { tier: QualityTier; dispersed: boolean };
  }
}

function sampleAtmosphericDust(count: number): THREE.BufferGeometry {
  const rand = createSeededRandom(99009);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    const isHorizon = rand() < 0.42;
    P[i3] = (rand() - 0.5) * 26.0;
    P[i3 + 1] = isHorizon ? -1.4 + rand() * 3.2 : -1.0 + rand() * 10.5;
    P[i3 + 2] = (rand() - 0.5) * 18.0 - 2.0;

    const p = rand();
    if (p < 0.35) {
      C[i3] = 1.35; C[i3 + 1] = 0.78; C[i3 + 2] = 0.24;
    } else if (p < 0.68) {
      C[i3] = 0.68; C[i3 + 1] = 0.32; C[i3 + 2] = 1.05;
    } else {
      C[i3] = 0.32; C[i3 + 1] = 0.88; C[i3 + 2] = 1.02;
    }
    S[i] = 0.62 + Math.pow(rand(), 2.2) * 1.95;
    Ph[i] = rand();
    T[i] = 0;
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  g.setAttribute("aColor", new THREE.BufferAttribute(C, 3));
  g.setAttribute("aSize", new THREE.BufferAttribute(S, 1));
  g.setAttribute("aPhase", new THREE.BufferAttribute(Ph, 1));
  g.setAttribute("aTag", new THREE.BufferAttribute(T, 1));
  g.computeBoundingSphere();
  return g;
}

export function EnginePrototype() {
  const mountRef = useRef<HTMLDivElement>(null);
  const dispersedRef = useRef(false);
  const attractRef = useRef(0.5);

  const [tier, setTier] = useState<QualityTier>("ultra");
  const [dispersed, setDispersed] = useState(false);
  const [repelMode, setRepelMode] = useState(true);
  const [metrics, setMetrics] = useState<LiveMetrics>({
    backend: "WebGL2 · HDR HalfFloat + ACES",
    webgpuProbe: "Probing…",
    fps: 0,
    renderedPoints: 0,
    drawCalls: 0,
    vramMb: 0,
  });

  useEffect(() => {
    dispersedRef.current = dispersed;
  }, [dispersed]);

  useEffect(() => {
    attractRef.current = repelMode ? 0.65 : -0.75;
  }, [repelMode]);

  useEffect(() => {
    let active = true;
    const nav = navigator as Navigator & {
      gpu?: { requestAdapter?: () => Promise<unknown | null> };
    };
    if (!nav.gpu || typeof nav.gpu.requestAdapter !== "function") {
      queueMicrotask(() => {
        if (active) setMetrics((m) => ({ ...m, webgpuProbe: "WebGPU Unavailable (WebGL2 Active)" }));
      });
      return () => { active = false; };
    }
    nav.gpu
      .requestAdapter()
      .then((adapter) => {
        if (!active) return;
        setMetrics((m) => ({
          ...m,
          webgpuProbe: adapter
            ? "WebGPU Adapter Ready (WebGL2 HDR Fallback Active)"
            : "No WebGPU Adapter (WebGL2 Active)",
        }));
      })
      .catch(() => {
        if (active) setMetrics((m) => ({ ...m, webgpuProbe: "WebGPU Rejected (WebGL2 Active)" }));
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const cfg = TIERS[tier];

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, cfg.dprCap);

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
      stencil: false,
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.info.autoReset = false;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#050308");
    scene.fog = new THREE.FogExp2("#050308", 0.032);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 70);
    camera.position.set(11.6, 1.95, 2.2);
    camera.lookAt(0.0, 0.45, -0.3);

    const hdrTarget = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      samples: 0,
    });
    const composer = new EffectComposer(renderer, hdrTarget);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      cfg.bloomStrength,
      0.28,
      1.15,
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    const worldCloud = sampleLostWorld(cfg.world);
    const waterCloud = sampleWaterfallAndRiver(cfg.water);
    const dustGeo = sampleAtmosphericDust(cfg.dust);

    const worldMat = createEngineStippleMaterial({
      isWorld: true,
      blending: THREE.NormalBlending,
      opacity: 0.96,
      hdrGain: 1.06,
      minPointSize: 1.05,
      maxPointSize: 3.4,
      sizeScale: 11.4,
    });
    const waterMat = createEngineStippleMaterial({
      isWaterfall: true,
      blending: THREE.AdditiveBlending,
      opacity: 0.38,
      hdrGain: 0.72,
      minPointSize: 1.0,
      maxPointSize: 3.0,
      sizeScale: 10.6,
    });
    const dustMat = createEngineStippleMaterial({
      blending: THREE.AdditiveBlending,
      opacity: 0.65,
      hdrGain: 1.15,
      minPointSize: 0.95,
      maxPointSize: 3.2,
      sizeScale: 10.6,
    });
    const trexMat = createEngineStippleMaterial({
      isCreature: true,
      blending: THREE.NormalBlending,
      opacity: 0.99,
      hdrGain: 1.18,
      minPointSize: 1.05,
      maxPointSize: 3.1,
      sizeScale: 11.2,
    });

    const worldPts = new THREE.Points(worldCloud.geometry, worldMat);
    const waterPts = new THREE.Points(waterCloud.geometry, waterMat);
    waterPts.position.set(-1.8, 0.0, 1.4);
    const dustPts = new THREE.Points(dustGeo, dustMat);
    worldPts.frustumCulled = false;
    waterPts.frustumCulled = false;
    dustPts.frustumCulled = false;
    scene.add(worldPts, waterPts, dustPts);

    const rayGeo = new THREE.PlaneGeometry(8.5, 13.0);
    const rayAmberMat = createGodRayMaterial("#ff9e3d", 0.28);
    const rayCyanMat = createGodRayMaterial("#52d1ff", 0.22);
    const rayVioletMat = createGodRayMaterial("#b45cff", 0.22);
    const rayAmber = new THREE.Mesh(rayGeo, rayAmberMat);
    rayAmber.position.set(-1.8, 2.8, 0.2);
    rayAmber.rotation.set(0, Math.PI * 0.48, 0.28);
    const rayCyan = new THREE.Mesh(rayGeo, rayCyanMat);
    rayCyan.position.set(-2.6, 2.6, 2.4);
    rayCyan.rotation.set(0, Math.PI * 0.48, -0.18);
    const rayViolet = new THREE.Mesh(rayGeo, rayVioletMat);
    rayViolet.position.set(-2.2, 3.8, -2.6);
    rayViolet.rotation.set(0, Math.PI * 0.48, 0.34);
    scene.add(rayAmber, rayCyan, rayViolet);

    let trexPts: THREE.Points | null = null;
    let trexGeo: THREE.BufferGeometry | null = null;
    let disposed = false;

    const loader = new GLTFLoader();
    loader.load(
      "/models/trex-glb-viewer.glb",
      (gltf) => {
        if (!disposed) {
          trexGeo = sampleTRexVolume(gltf.scene, cfg.trex).geometry;
          trexPts = new THREE.Points(trexGeo, trexMat);
          trexPts.frustumCulled = false;
          scene.add(trexPts);
        }
        gltf.scene.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) (child as THREE.Mesh).geometry.dispose();
        });
      },
      undefined,
      () => {},
    );

    const pointer = new THREE.Vector2(0, 0);
    const smoothPointer = new THREE.Vector2(0, 0);
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
    };
    window.addEventListener("resize", onResize);

    const vramEstimate = ((cfg.trex + cfg.world + cfg.water + cfg.dust) * 36) / (1024 * 1024);
    let disperseCur = 0;
    let rafId = 0;
    let last = performance.now();
    let fpsFrames = 0;
    let fpsAcc = 0;
    let elapsed = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;

      smoothPointer.lerp(pointer, 1 - Math.exp(-4.5 * dt));
      const targetDisperse = dispersedRef.current ? 1.0 : 0.0;
      disperseCur += (targetDisperse - disperseCur) * (1 - Math.exp(-2.8 * dt));

      const camAngle = -0.14 + Math.sin(elapsed * 0.14) * 0.16 + smoothPointer.x * 0.14;
      const radius = camera.aspect < 1.25 ? 14.8 : 12.2;
      camera.position.set(
        Math.cos(camAngle) * radius,
        1.85 - smoothPointer.y * 0.45 + Math.sin(elapsed * 0.22) * 0.15,
        Math.sin(camAngle) * radius + 0.6,
      );
      camera.lookAt(0.0, 0.4, -0.35);

      const allMats = [worldMat, waterMat, dustMat, trexMat];
      for (const m of allMats) {
        m.uniforms.uTime.value = elapsed;
        m.uniforms.uDisperse.value = disperseCur;
        m.uniforms.uAttract.value = attractRef.current;
        m.uniforms.uPointer.value.copy(smoothPointer);
      }
      rayAmberMat.uniforms.uTime.value = elapsed;
      rayCyanMat.uniforms.uTime.value = elapsed;
      rayVioletMat.uniforms.uTime.value = elapsed;

      renderer.info.reset();
      composer.render();

      fpsFrames += 1;
      fpsAcc += dt;
      if (fpsAcc >= 0.45) {
        const fps = Math.round(fpsFrames / fpsAcc);
        const pts = renderer.info.render.points;
        const calls = renderer.info.render.calls;
        fpsFrames = 0;
        fpsAcc = 0;
        setMetrics((prev) => {
          const next = {
            ...prev,
            fps,
            renderedPoints: pts,
            drawCalls: calls,
            vramMb: Number(vramEstimate.toFixed(1)),
          };
          window.__ENTROPY_ENGINE_METRICS__ = {
            ...next,
            tier,
            dispersed: dispersedRef.current,
          };
          return next;
        });
      }
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      worldCloud.geometry.dispose();
      waterCloud.geometry.dispose();
      dustGeo.dispose();
      trexGeo?.dispose();
      rayGeo.dispose();
      worldMat.dispose();
      waterMat.dispose();
      dustMat.dispose();
      trexMat.dispose();
      rayAmberMat.dispose();
      rayCyanMat.dispose();
      rayVioletMat.dispose();
      hdrTarget.dispose();
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [tier]);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#050308] text-[#f3ead8]">
      <div ref={mountRef} className="absolute inset-0" />

      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-4 px-6 py-5">
        <div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="pointer-events-auto font-mono text-[10px] tracking-[0.22em] text-[#e6b85c]/80 uppercase hover:text-[#ffd875]"
            >
              ← Experience
            </Link>
            <span className="h-3 w-px bg-white/20" aria-hidden="true" />
            <span className="font-mono text-[10px] tracking-[0.24em] text-[#f3ead8]/70 uppercase">
              HDR Particle Engine Prototype
            </span>
          </div>
          <h1 className="mt-1 font-serif text-[clamp(1.6rem,3vw,2.35rem)] leading-none tracking-[0.14em] uppercase">
            ENTROPY <span className="text-[#e6b85c]">/lab</span>
          </h1>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDispersed((v) => !v)}
            className={`border px-3.5 py-1.5 font-mono text-[10px] tracking-[0.22em] uppercase transition-colors ${
              dispersed
                ? "border-[#e64b2e] bg-[#e64b2e]/20 text-[#ffb09a]"
                : "border-[#ffd875]/70 bg-black/45 text-[#ffd875] hover:bg-[#ffd875]/15"
            }`}
          >
            {dispersed ? "Cluster" : "Disperse"}
          </button>

          <button
            type="button"
            onClick={() => setRepelMode((v) => !v)}
            className="border border-white/25 bg-black/45 px-3 py-1.5 font-mono text-[10px] tracking-[0.2em] text-[#e5dac2]/85 uppercase transition-colors hover:border-white/50"
          >
            Pointer: {repelMode ? "Repel" : "Attract"}
          </button>

          <div className="flex border border-white/20 bg-black/45" role="group" aria-label="Quality tier">
            {(["ultra", "balanced", "eco"] as QualityTier[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTier(t)}
                aria-pressed={tier === t}
                className={`px-2.5 py-1.5 font-mono text-[10px] tracking-[0.16em] uppercase transition-colors ${
                  tier === t ? "bg-[#e6b85c]/25 text-[#ffd875]" : "text-[#d9cfb8]/65 hover:text-white"
                }`}
              >
                {TIERS[t].label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-6 pt-8 pb-4 font-mono text-[10px] tracking-[0.16em] text-[#e5dac2]/80 uppercase">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className="text-[#ffd875]">{metrics.backend}</span>
          <span>{metrics.webgpuProbe}</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 tabular-nums">
          <span>{metrics.fps || "—"} FPS</span>
          <span>{metrics.renderedPoints.toLocaleString()} pts</span>
          <span>{metrics.drawCalls} calls</span>
          <span>~{metrics.vramMb} MB VRAM</span>
        </div>
      </footer>
    </div>
  );
}
