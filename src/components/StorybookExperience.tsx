"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { StorybookHeader } from "@/components/StorybookHeader";
import { ScrollIndicator } from "@/components/ScrollIndicator";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import {
  STORY_CHAPTERS,
  getChapterIndexForProgress,
} from "@/lib/storyChapters";
import { useStoryController } from "@/scene/interactions/useStoryController";
import { PrehistoricAudioEngine } from "@/audio/ambientAudio";

gsap.registerPlugin(ScrollTrigger);

const DynamicStorybookCanvas = dynamic(
  () => import("@/scene/StorybookCanvas").then((mod) => mod.StorybookCanvas),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex h-full w-full items-center justify-center bg-[var(--earth-abyss)]"
        aria-label="Opening prehistoric chronicle…"
      >
        <span className="font-mono text-[10px] tracking-[0.24em] text-[var(--amber-glow)] uppercase">
          Opening Folio…
        </span>
      </div>
    ),
  },
);

export function StorybookExperience() {
  const containerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const audioRef = useRef<PrehistoricAudioEngine | null>(null);

  const reducedMotion = usePrefersReducedMotion();
  const [motionPaused, setMotionPaused] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);
  const [atTop, setAtTop] = useState(true);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    const engine = new PrehistoricAudioEngine();
    audioRef.current = engine;
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  const handlePauseToggle = useCallback(() => {
    setMotionPaused((prev) => {
      const next = !prev;
      setAnnouncement(next ? "Motion paused." : "Motion resumed.");
      return next;
    });
  }, []);

  const handleReset = useCallback(() => {
    setAnnouncement("View reset.");
  }, []);

  const { stateRef, startDrag, endDrag, handlePointerLeave, resetView } =
    useStoryController({
      reducedMotion,
      motionPaused,
      soundEnabled,
      onPauseToggle: handlePauseToggle,
      onReset: handleReset,
    });

  const handleSoundToggle = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      audioRef.current?.setEnabled(next);
      setAnnouncement(next ? "Ambient sound enabled." : "Ambient sound muted.");
      return next;
    });
  }, []);

  const handleFootstepThump = useCallback(() => {
    audioRef.current?.playFootstepThud();
  }, []);

  const handleRoarTrigger = useCallback(() => {
    stateRef.current.roarPulse = 1;
    audioRef.current?.playPredatorBreath();
    setAnnouncement("Predator breath triggered.");
  }, [stateRef]);

  const handleJumpToChapter = useCallback((anchor: number) => {
    const container = containerRef.current;
    if (!container) return;
    const maxScroll = Math.max(0, container.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: maxScroll * anchor,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }, [reducedMotion]);

  // Continuous scroll progress synchronized via GSAP ScrollTrigger
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: container,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.35,
        onUpdate: (self) => {
          const p = self.progress;
          stateRef.current.scrollTarget = p;
          audioRef.current?.updateAmbience(p);

          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${Math.max(0.015, p)})`;
          }

          setAtTop(p < 0.04);

          const chIndex = getChapterIndexForProgress(p);
          if (chIndex !== stateRef.current.activeChapter) {
            stateRef.current.activeChapter = chIndex;
            setActiveChapter(chIndex);
            audioRef.current?.playPageTurn();
          }
        },
      });
    }, container);

    return () => ctx.revert();
  }, [stateRef]);

  const currentChapter = STORY_CHAPTERS[activeChapter] ?? STORY_CHAPTERS[0];
  const isEncounterChapter = activeChapter >= 3;

  return (
    <div
      ref={containerRef}
      className="relative h-[520vh] w-full bg-[var(--earth-abyss)]"
    >
      <a
        href="#story-controls"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[80] focus:bg-[var(--amber-bright)] focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:text-[var(--earth-abyss)]"
      >
        Skip to controls
      </a>

      <StorybookHeader
        activeChapter={activeChapter}
        soundEnabled={soundEnabled}
        onSoundToggle={handleSoundToggle}
        onJumpToChapter={handleJumpToChapter}
      />

      <main className="sticky top-0 h-dvh w-full overflow-hidden">
        {/* Layer 0: Living 3D Storybook World */}
        <div className="absolute inset-0 z-[var(--z-scene)]">
          <DynamicStorybookCanvas
            stateRef={stateRef}
            onDragStart={startDrag}
            onDragEnd={endDrag}
            onPointerLeave={handlePointerLeave}
            onFootstepThump={handleFootstepThump}
          />
        </div>

        {/* Layer 1: Warm earthy cinematic vignette */}
        <div
          className="pointer-events-none absolute inset-0 z-[var(--z-scrim)]"
          style={{
            background:
              "radial-gradient(ellipse 76% 74% at 50% 48%, rgba(9,11,8,0) 0%, rgba(9,11,8,0.34) 72%, rgba(9,11,8,0.82) 100%), linear-gradient(0deg, rgba(9,11,8,0.78) 0%, rgba(9,11,8,0.12) 34%, rgba(9,11,8,0) 58%)",
          }}
          aria-hidden="true"
        />

        {/* Layer 2B: Subtle Capsulepoint-inspired coordinate callout tags */}
        <div
          className="pointer-events-none absolute top-[34%] left-[12%] z-[var(--z-content)] hidden items-center gap-2 font-mono text-[9px] tracking-[0.2em] text-[var(--parchment-cream)]/65 uppercase transition-opacity duration-500 lg:flex"
          style={{ opacity: activeChapter === 2 || activeChapter === 3 ? 1 : 0 }}
          aria-hidden="true"
        >
          <span className="h-3 w-px bg-[var(--amber-glow)]/60" />
          <span>
            {activeChapter === 2 ? "CANOPY · 9500 PTS   X .14  Y .34" : "REX · 20500 PTS   X .51  Y .47"}
          </span>
        </div>
        {/* Layer 2: Right-side minimal chapter rail (desktop) */}
        <nav
          aria-label="Chapter progress"
          className="pointer-events-auto fixed top-1/2 right-[var(--gutter-x)] z-[var(--z-content)] hidden -translate-y-1/2 flex-col gap-3 md:flex"
        >
          {STORY_CHAPTERS.map((ch) => {
            const active = ch.index === activeChapter;
            return (
              <button
                key={ch.id}
                type="button"
                aria-label={`Jump to ${ch.code}: ${ch.title}`}
                aria-current={active ? "step" : undefined}
                onClick={() => handleJumpToChapter(ch.anchor)}
                className="group flex items-center justify-end gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--amber-bright)]"
              >
                <span
                  className={`font-mono text-[9px] tracking-[0.2em] uppercase transition-opacity duration-200 ${
                    active
                      ? "text-[var(--amber-bright)] opacity-100"
                      : "text-[var(--ink-muted)] opacity-0 group-hover:opacity-100"
                  }`}
                >
                  {ch.code}
                </span>
                <span
                  className={`block transition-all duration-300 ${
                    active
                      ? "h-px w-6 bg-[var(--amber-bright)]"
                      : "h-px w-2.5 bg-[var(--rule-hairline)] group-hover:w-4 group-hover:bg-[var(--parchment-aged)]"
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Layer 3: Editorial Serif Chapter Narrative Overlay */}
        <div className="pointer-events-none absolute inset-0 z-[var(--z-content)] flex flex-col justify-end px-[var(--gutter-x)] pb-[calc(clamp(5.6rem,12vh,7.2rem)+env(safe-area-inset-bottom))]">
          <div className="max-w-[680px]">
            <p className="mb-2.5 font-mono text-[10px] tracking-[0.24em] text-[var(--amber-glow)] uppercase">
              {currentChapter.code} — {currentChapter.eraNote}
            </p>
            <h1 className="font-serif text-[clamp(2.45rem,6.4vw,5.4rem)] leading-[0.94] font-normal tracking-[-0.02em] text-[var(--bone-ivory)] [text-wrap:balance]">
              {currentChapter.index === 0 || currentChapter.index === 6 ? (
                <span className="italic">{currentChapter.title}</span>
              ) : (
                currentChapter.title
              )}
            </h1>
            <p className="mt-3.5 max-w-[46ch] text-[clamp(0.88rem,1.25vw,1.02rem)] leading-[1.58] font-light text-[var(--parchment-cream)]/90">
              {currentChapter.subtitle}
            </p>

            {isEncounterChapter ? (
              <div className="pointer-events-auto mt-4">
                <button
                  type="button"
                  onClick={handleRoarTrigger}
                  className="h-9 border border-[var(--rule-strong)] bg-[var(--surface-control)] px-4 font-mono text-[10px] tracking-[0.2em] text-[var(--amber-bright)] uppercase backdrop-blur-sm transition-[border-color,background-color,transform] duration-150 ease-[var(--ease-press)] hover:bg-[var(--amber-glow)]/15 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--amber-bright)]"
                >
                  Hear Breath &amp; Jaw
                </button>
              </div>
            ) : null}
          </div>
        </div>

        {/* Bottom chrome bar */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[var(--z-content)] flex items-end justify-between gap-4 px-[var(--gutter-x)] pb-[calc(var(--gutter-y)+env(safe-area-inset-bottom))]">
          <ScrollIndicator visible={atTop} reducedMotion={reducedMotion} />

          <div
            id="story-controls"
            className="pointer-events-auto flex items-center gap-2"
            role="group"
            aria-label="Storybook controls"
          >
            <button
              type="button"
              onClick={handlePauseToggle}
              aria-pressed={motionPaused}
              className="h-9 border border-[var(--rule-hairline)] bg-[var(--surface-control)] px-3.5 font-mono text-[10px] tracking-[0.18em] text-[var(--parchment-cream)] uppercase backdrop-blur-sm transition-[border-color,color,transform] duration-150 ease-[var(--ease-press)] hover:border-[var(--rule-strong)] hover:text-[var(--amber-bright)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--amber-bright)]"
            >
              {motionPaused ? "Resume" : "Pause"}
            </button>
            <button
              type="button"
              onClick={() => {
                resetView();
                handleReset();
              }}
              className="h-9 border border-[var(--rule-hairline)] bg-[var(--surface-control)] px-3.5 font-mono text-[10px] tracking-[0.18em] text-[var(--parchment-cream)] uppercase backdrop-blur-sm transition-[border-color,color,transform] duration-150 ease-[var(--ease-press)] hover:border-[var(--rule-strong)] hover:text-[var(--amber-bright)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--amber-bright)]"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Hairline amber reading progress track */}
        <div
          className="pointer-events-none fixed inset-x-0 bottom-0 z-[var(--z-header)] h-[2px] bg-[var(--rule-hairline)]"
          aria-hidden="true"
        >
          <span
            ref={progressBarRef}
            className="block h-full w-full origin-left bg-[var(--amber-glow)]/85"
            style={{ transform: "scaleX(0.015)" }}
          />
        </div>

        <div role="status" aria-live="polite" className="sr-only">
          {announcement}
        </div>
      </main>
    </div>
  );
}
