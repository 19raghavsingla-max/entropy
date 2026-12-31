"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SiteHeader } from "@/components/SiteHeader";
import { ScrollIndicator } from "@/components/ScrollIndicator";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { useSculptureController } from "@/scene/interactions/useSculptureController";
import type { SculptureMode } from "@/scene/interactions/sculptureState";

gsap.registerPlugin(ScrollTrigger);

const DynamicSceneCanvas = dynamic(
  () => import("@/scene/SceneCanvas").then((mod) => mod.SceneCanvas),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex h-full w-full items-center justify-center bg-[var(--void-obsidian)]"
        aria-label="Loading 3D scene…"
      >
        <span className="font-mono text-[10px] tracking-[0.24em] text-[var(--ink-muted)] uppercase">
          Initializing…
        </span>
      </div>
    ),
  },
);

export function HeroExperience() {
  const containerRef = useRef<HTMLDivElement>(null);
  const heroOverlayRef = useRef<HTMLDivElement>(null);
  const tensionOverlayRef = useRef<HTMLDivElement>(null);
  const equilibriumOverlayRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);

  const reducedMotion = usePrefersReducedMotion();
  const [mode, setMode] = useState<SculptureMode>("coherent");
  const [motionPaused, setMotionPaused] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const [announcement, setAnnouncement] = useState("");

  const handleModeToggle = useCallback(() => {
    setMode((prev) => {
      const next: SculptureMode = prev === "coherent" ? "dissected" : "coherent";
      setAnnouncement(
        next === "dissected"
          ? "Sculpture shifted to dissected state."
          : "Sculpture returned to coherent state.",
      );
      return next;
    });
  }, []);

  const handlePauseToggle = useCallback(() => {
    setMotionPaused((prev) => {
      const next = !prev;
      setAnnouncement(next ? "Idle motion paused." : "Idle motion resumed.");
      return next;
    });
  }, []);

  const handleReset = useCallback(() => {
    setMode("coherent");
    setAnnouncement("Sculpture view reset.");
  }, []);

  const { stateRef, startDrag, endDrag, handlePointerLeave, resetTransform } =
    useSculptureController({
      reducedMotion,
      mode,
      motionPaused,
      onModeToggle: handleModeToggle,
      onPauseToggle: handlePauseToggle,
      onReset: handleReset,
    });

  // GSAP ScrollTrigger linking vertical scroll strictly to sculpture transformation & overlay fades
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ctx = gsap.context(() => {
      if (!reducedMotion && heroOverlayRef.current) {
        gsap.from(heroOverlayRef.current.querySelectorAll("[data-hero-reveal]"), {
          y: 22,
          opacity: 0,
          duration: 0.9,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });
      }

      ScrollTrigger.create({
        trigger: container,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.25,
        onUpdate: (self) => {
          const p = self.progress;
          stateRef.current.scrollTarget = p;
          setAtTop(p < 0.06);

          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${Math.max(0.02, p)})`;
          }

          if (heroOverlayRef.current) {
            const heroOpacity = gsap.utils.clamp(0, 1, 1 - p * 3.4);
            const heroShift = reducedMotion ? 0 : -p * 72;
            heroOverlayRef.current.style.opacity = String(heroOpacity);
            heroOverlayRef.current.style.transform = `translate3d(0, ${heroShift}px, 0)`;
            heroOverlayRef.current.style.visibility = heroOpacity <= 0.01 ? "hidden" : "visible";
          }

          if (tensionOverlayRef.current) {
            const inPhase = gsap.utils.clamp(0, 1, (p - 0.28) / 0.14);
            const outPhase = gsap.utils.clamp(0, 1, 1 - (p - 0.56) / 0.14);
            const tensionOpacity = Math.min(inPhase, outPhase);
            tensionOverlayRef.current.style.opacity = String(tensionOpacity);
            tensionOverlayRef.current.style.visibility =
              tensionOpacity <= 0.01 ? "hidden" : "visible";
          }

          if (equilibriumOverlayRef.current) {
            const eqOpacity = gsap.utils.clamp(0, 1, (p - 0.72) / 0.18);
            equilibriumOverlayRef.current.style.opacity = String(eqOpacity);
            equilibriumOverlayRef.current.style.visibility =
              eqOpacity <= 0.01 ? "hidden" : "visible";
          }
        },
      });
    }, container);

    return () => {
      ctx.revert();
    };
  }, [reducedMotion, stateRef]);

  const onResetClick = () => {
    resetTransform();
    handleReset();
  };

  return (
    <div ref={containerRef} className="relative h-[280vh] w-full bg-[var(--void-obsidian)]">
      {/* Skip link for keyboard navigation */}
      <a
        href="#entropy-controls"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[80] focus:bg-[var(--ink-highlight)] focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:text-[var(--void-obsidian)]"
      >
        Skip to controls
      </a>

      <SiteHeader />

      {/* Semantic scroll anchor targets matching nav links */}
      <div id="void" className="absolute top-0 h-px w-px scroll-mt-0" aria-hidden="true" />
      <div id="tension" className="absolute top-[46%] h-px w-px" aria-hidden="true" />
      <div id="equilibrium" className="absolute bottom-0 h-px w-px" aria-hidden="true" />

      {/* Pinned full-viewport 3D void stage */}
      <main className="sticky top-0 h-dvh w-full overflow-hidden">
        {/* Layer 0: Interactive 3D Canvas */}
        <div className="absolute inset-0 z-[var(--z-scene)]">
          <DynamicSceneCanvas
            stateRef={stateRef}
            onDragStart={startDrag}
            onDragEnd={endDrag}
            onPointerLeave={handlePointerLeave}
          />
        </div>

        {/* Layer 1: Restrained obsidian vignette scrim ensuring crisp typographic legibility */}
        <div
          className="pointer-events-none absolute inset-0 z-[var(--z-scrim)]"
          style={{
            background:
              "radial-gradient(ellipse 68% 72% at 64% 48%, rgba(5,5,6,0) 0%, rgba(5,5,6,0.42) 68%, rgba(5,5,6,0.88) 100%), linear-gradient(90deg, rgba(5,5,6,0.78) 0%, rgba(5,5,6,0.28) 42%, rgba(5,5,6,0) 68%)",
          }}
          aria-hidden="true"
        />

        {/* Layer 2A: Opening Hero Editorial Composition */}
        <div
          ref={heroOverlayRef}
          className="pointer-events-none absolute inset-0 z-[var(--z-content)] flex flex-col justify-end px-[var(--gutter-x)] pb-[calc(clamp(6rem,12.5vh,7.6rem)+env(safe-area-inset-bottom))]"
        >
          <div className="max-w-[680px]">
            <p
              data-hero-reveal
              className="mb-3.5 font-mono text-[10px] tracking-[0.24em] text-[var(--ink-muted)] uppercase"
            >
              Prototype&nbsp;01 — The Geometric Void
            </p>
            <h1
              data-hero-reveal
              className="font-sans text-[clamp(2.85rem,7.8vw,7.2rem)] leading-[0.9] font-medium tracking-[-0.045em] text-[var(--ink-highlight)] [text-wrap:balance]"
            >
              ORDER IS
              <br />
              TEMPORARY.
            </h1>
            <p
              data-hero-reveal
              className="mt-5 max-w-[40ch] font-mono text-[11px] leading-[1.65] tracking-[0.15em] text-[var(--ink-silver)] uppercase"
            >
              An experiment in form, matter &amp;&nbsp;instability.
            </p>
          </div>
        </div>

        {/* Layer 2B: Mid-scroll structural tension note */}
        <div
          ref={tensionOverlayRef}
          style={{ opacity: 0, visibility: "hidden" }}
          className="pointer-events-none absolute inset-0 z-[var(--z-content)] flex items-end justify-start px-[var(--gutter-x)] pb-[calc(clamp(6rem,12.5vh,7.6rem)+env(safe-area-inset-bottom))] md:items-center md:pb-0"
        >
          <div className="max-w-[320px] border-l border-[var(--rule-strong)] pl-5">
            <p className="font-mono text-[10px] tracking-[0.22em] text-[var(--ink-muted)] uppercase">
              Phase&nbsp;02 / Displacement
            </p>
            <h2 className="mt-2.5 font-sans text-[clamp(1.6rem,3.2vw,2.6rem)] leading-[1.02] font-medium tracking-[-0.03em] text-[var(--ink-highlight)]">
              Shear &amp; Interlock
            </h2>
            <p className="mt-3 text-[14px] leading-[1.55] text-[var(--ink-silver)]">
              Cantilevered frames drift along opposing axes, exposing the hollow core held in
              temporary balance.
            </p>
          </div>
        </div>

        {/* Layer 2C: Final suspended equilibrium colophon */}
        <div
          ref={equilibriumOverlayRef}
          style={{ opacity: 0, visibility: "hidden" }}
          className="pointer-events-none absolute inset-0 z-[var(--z-content)] flex flex-col justify-end px-[var(--gutter-x)] pb-[calc(clamp(6rem,12.5vh,7.6rem)+env(safe-area-inset-bottom))]"
        >
          <div className="max-w-[540px]">
            <p className="font-mono text-[10px] tracking-[0.22em] text-[var(--ink-muted)] uppercase">
              Phase&nbsp;03 / Equilibrium
            </p>
            <h2 className="mt-2.5 font-sans text-[clamp(1.9rem,4.2vw,3.4rem)] leading-[0.98] font-medium tracking-[-0.035em] text-[var(--ink-highlight)]">
              Suspended Fracture
            </h2>
            <p className="mt-3 font-mono text-[10px] leading-[1.7] tracking-[0.18em] text-[var(--ink-muted)] uppercase">
              Drag to orbit · Arrow keys to tilt · End of Prototype&nbsp;01
            </p>
          </div>
        </div>

        {/* Bottom hairline chrome: Scroll cue + accessible controls */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[var(--z-content)] flex items-end justify-between gap-4 px-[var(--gutter-x)] pb-[calc(var(--gutter-y)+env(safe-area-inset-bottom))]">
          <ScrollIndicator visible={atTop} reducedMotion={reducedMotion} />

          <div
            id="entropy-controls"
            className="pointer-events-auto flex flex-wrap items-center justify-end gap-2"
            role="group"
            aria-label="Sculpture controls"
          >
            <button
              type="button"
              onClick={handleModeToggle}
              aria-pressed={mode === "dissected"}
              className="h-9 border border-[var(--rule-hairline)] bg-[var(--surface-control)] px-3 font-mono text-[10px] tracking-[0.16em] text-[var(--ink-silver)] uppercase backdrop-blur-sm transition-[border-color,color,transform] duration-150 ease-[var(--ease-press)] hover:border-[var(--rule-strong)] hover:text-[var(--ink-highlight)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-highlight)] sm:px-3.5 sm:tracking-[0.18em]"
            >
              {mode === "coherent" ? "Dissect" : "Cohere"}
            </button>
            <button
              type="button"
              onClick={handlePauseToggle}
              aria-pressed={motionPaused}
              className="h-9 border border-[var(--rule-hairline)] bg-[var(--surface-control)] px-3 font-mono text-[10px] tracking-[0.16em] text-[var(--ink-silver)] uppercase backdrop-blur-sm transition-[border-color,color,transform] duration-150 ease-[var(--ease-press)] hover:border-[var(--rule-strong)] hover:text-[var(--ink-highlight)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-highlight)] sm:px-3.5 sm:tracking-[0.18em]"
            >
              {motionPaused ? "Resume" : "Pause"}
            </button>
            <button
              type="button"
              onClick={onResetClick}
              className="h-9 border border-[var(--rule-hairline)] bg-[var(--surface-control)] px-3 font-mono text-[10px] tracking-[0.16em] text-[var(--ink-silver)] uppercase backdrop-blur-sm transition-[border-color,color,transform] duration-150 ease-[var(--ease-press)] hover:border-[var(--rule-strong)] hover:text-[var(--ink-highlight)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-highlight)] sm:px-3.5 sm:tracking-[0.18em]"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Hairline scroll progress track */}
        <div
          className="pointer-events-none fixed inset-x-0 bottom-0 z-[var(--z-header)] h-px bg-[var(--rule-hairline)]"
          aria-hidden="true"
        >
          <span
            ref={progressBarRef}
            className="block h-full w-full origin-left bg-[var(--ink-silver)]/70"
            style={{ transform: "scaleX(0.02)" }}
          />
        </div>

        <div role="status" aria-live="polite" className="sr-only">
          {announcement}
        </div>
      </main>
    </div>
  );
}
