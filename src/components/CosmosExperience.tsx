"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import {
  COSMOS_CHAPTERS,
  getCosmosChapterIndex,
  type CosmosReflectionEntry,
} from "@/lib/cosmosChapters";
import { useStoryController } from "@/scene/interactions/useStoryController";
import { PrehistoricAudioEngine } from "@/audio/ambientAudio";

gsap.registerPlugin(ScrollTrigger);

const STORAGE_KEY = "entropy.reflections.v1";

const DynamicCosmosCanvas = dynamic(
  () => import("@/scene/JurassicCanvas").then((mod) => mod.JurassicCanvas),
  {
    ssr: false,
    loading: () => <div className="h-full w-full bg-[#030403]" />,
  },
);

function loadSavedReflections(): CosmosReflectionEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CosmosExperience() {
  const containerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const audioRef = useRef<PrehistoricAudioEngine | null>(null);

  const reducedMotion = usePrefersReducedMotion();
  const [soundEnabled, setSoundEnabled] = useState(false);
  // STILL BY DEFAULT — zero automatic particle motion, 100% Ultra density preserved!
  const [motionPaused, setMotionPaused] = useState(true);
  const [activeChapter, setActiveChapter] = useState(0);

  const [rating, setRating] = useState<number>(0);
  const [visitorName, setVisitorName] = useState("");
  const [favoriteChapter, setFavoriteChapter] = useState("00 — The Eye");
  const [reviewMessage, setReviewMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [savedEntries, setSavedEntries] = useState<CosmosReflectionEntry[]>([]);
  const [submittedEntry, setSubmittedEntry] = useState<CosmosReflectionEntry | null>(null);

  useEffect(() => {
    const engine = new PrehistoricAudioEngine();
    audioRef.current = engine;
    const loaded = loadSavedReflections();
    if (loaded.length > 0) {
      queueMicrotask(() => setSavedEntries(loaded));
    }
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  const noop = useCallback(() => {}, []);
  const handleMotionToggle = useCallback(() => {
    setMotionPaused((prev) => !prev);
  }, []);

  const { stateRef, startDrag, endDrag, handlePointerLeave } = useStoryController({
    reducedMotion,
    motionPaused,
    soundEnabled,
    onPauseToggle: handleMotionToggle,
    onReset: noop,
  });

  const handleSoundToggle = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      audioRef.current?.setEnabled(next);
      return next;
    });
  }, []);

  const handleFootstepThump = useCallback(() => {
    audioRef.current?.playFootstepThud();
  }, []);

  const handleStarHover = (star: number) => {
    stateRef.current.hoveredRating = star;
  };

  const handleStarSelect = (star: number) => {
    setRating(star);
    stateRef.current.selectedRating = star;
    stateRef.current.starBurstPulse = 1.0;
    setFormError("");
  };

  const handleReflectionSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (rating === 0) {
      setFormError("Select a rating from 1 to 5.");
      return;
    }
    if (!visitorName.trim()) {
      setFormError("Enter your name.");
      return;
    }
    if (reviewMessage.trim().length < 6) {
      setFormError("Write at least 6 characters.");
      return;
    }

    const entry: CosmosReflectionEntry = {
      id: `${Date.now()}`,
      name: visitorName.trim(),
      rating,
      favoriteChapter,
      message: reviewMessage.trim(),
      createdAt: new Date().toISOString(),
    };

    try {
      const nextEntries = [entry, ...savedEntries].slice(0, 25);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextEntries));
      setSavedEntries(nextEntries);
      setSubmittedEntry(entry);
      setFormError("");
      stateRef.current.reviewSubmitted = true;
      stateRef.current.starBurstPulse = 1.4;
      audioRef.current?.playPageTurn();
    } catch {
      setFormError("Unable to save to browser localStorage.");
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: container,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.4,
        onUpdate: (self) => {
          const p = self.progress;
          stateRef.current.scrollTarget = p;
          audioRef.current?.updateAmbience(p);

          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${Math.max(0.01, p)})`;
          }

          const chIndex = getCosmosChapterIndex(p);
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

  const chapter = COSMOS_CHAPTERS[activeChapter] ?? COSMOS_CHAPTERS[0];

  // Bespoke per-chapter editorial composition (ZERO recycled templates!)
  const renderChapterTypography = () => {
    switch (chapter.index) {
      case 0:
        // 00 — THE EYE: Monumental lower-left carved Cinzel mark + terse dread line bottom-right
        return (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[var(--z-content)] px-[var(--gutter-x)] pb-[calc(clamp(1.8rem,4vh,3.2rem)+env(safe-area-inset-bottom))]">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <h1 className="font-serif text-[clamp(3.2rem,8.8vw,8.2rem)] leading-[0.82] font-semibold tracking-[0.04em] text-[#f4ecda] [text-shadow:0_6px_36px_rgba(0,0,0,0.9)] uppercase">
                ENTROPY
              </h1>
              <div className="max-w-[44ch] text-left md:text-right">
                <p className="font-sans text-[clamp(1rem,1.4vw,1.22rem)] leading-[1.5] italic text-[#f2e8d0] md:whitespace-nowrap">
                  It saw you before you reached the clearing.
                </p>
                <p className="mt-2 font-mono text-[11px] tracking-[0.16em] text-[#e6a945] uppercase">
                  Move pointer · Scroll to enter
                </p>
              </div>
            </div>
          </div>
        );

      case 1:
        // 01 — THE LOST WORLD: Lower-center editorial band so BOTH conifer colonnades stay symmetric & unobstructed
        return (
          <div className="pointer-events-none absolute inset-x-0 bottom-[calc(clamp(1.8rem,4vh,3rem)+env(safe-area-inset-bottom))] z-[var(--z-content)] px-[var(--gutter-x)] text-center">
            <p className="font-mono text-[11px] tracking-[0.22em] text-[#44c97e] uppercase">
              01 · Floodplain Canopy
            </p>
            <h1 className="mt-1.5 font-serif text-[clamp(2rem,4.2vw,3.3rem)] leading-[1.0] font-medium text-[#f4ecda]">
              The Lost World
            </h1>
            <p className="mx-auto mt-2.5 max-w-[52ch] font-sans text-[16px] leading-[1.55] text-[#ebe3cf]">
              {chapter.subtitle}
            </p>
          </div>
        );

      case 2:
        // 02 — FOOTPRINTS: Split horizon baseline across topographic grid
        return (
          <div className="pointer-events-none absolute inset-x-0 bottom-[calc(clamp(2.2rem,5vh,3.8rem)+env(safe-area-inset-bottom))] z-[var(--z-content)] px-[var(--gutter-x)]">
            <div className="grid grid-cols-1 items-end gap-4 border-t border-[#e09242]/45 pt-4 md:grid-cols-12">
              <div className="md:col-span-6">
                <p className="font-mono text-[11px] tracking-[0.2em] text-[#e09242] uppercase">
                  02 · Trace Fossils
                </p>
                <h1 className="mt-1 font-serif text-[clamp(2.2rem,4.8vw,4rem)] leading-[0.95] font-medium text-[#f5eedd]">
                  Weight Upon Earth
                </h1>
              </div>
              <div className="md:col-span-6 md:pl-8">
                <p className="max-w-[44ch] font-sans text-[16px] leading-[1.6] text-[#f0e6d0]">
                  {chapter.subtitle}
                </p>
              </div>
            </div>
          </div>
        );

      case 3:
        // 03 — THE KING: Monumental bottom-right anchor flanking left-facing T-Rex
        return (
          <div className="pointer-events-none absolute right-[var(--gutter-x)] bottom-[calc(clamp(2.2rem,5vh,3.8rem)+env(safe-area-inset-bottom))] z-[var(--z-content)] max-w-[460px] text-right">
            <p className="font-mono text-[11px] tracking-[0.2em] text-[#e35c36] uppercase">
              03 · Tyrannosaurus Rex
            </p>
            <h1 className="mt-1.5 font-serif text-[clamp(2.6rem,5.6vw,4.8rem)] leading-[0.9] font-semibold tracking-[0.02em] text-[#f5eedd]">
              The King
            </h1>
            <p className="ml-auto mt-3 max-w-[40ch] font-sans text-[16px] leading-[1.6] text-[#efe5d0]">
              {chapter.subtitle}
            </p>
          </div>
        );

      case 4:
        // 04 — THE HUNT: Tight cinematic letterbox band beneath snarling close-up jaws
        return (
          <div className="pointer-events-none absolute inset-x-0 bottom-[calc(clamp(2rem,4.5vh,3.2rem)+env(safe-area-inset-bottom))] z-[var(--z-content)] px-[var(--gutter-x)]">
            <div className="flex flex-col gap-3 md:flex-row md:items-baseline md:justify-between">
              <h1 className="font-serif text-[clamp(2rem,4.4vw,3.6rem)] leading-[1.0] font-medium tracking-[0.02em] text-[#f5eedd]">
                Within Striking Distance
              </h1>
              <p className="max-w-[42ch] font-sans text-[16px] leading-[1.6] text-[#f2ead8]">
                {chapter.subtitle}{" "}
                <span className="font-mono text-[11px] text-[#f2ae42] uppercase">
                  [Click to provoke exhale]
                </span>
              </p>
            </div>
          </div>
        );

      case 5:
        // 05 — EXTINCTION: Lower-left editorial anchor opposite upper-right meteor trajectory
        return (
          <div className="pointer-events-none absolute left-[var(--gutter-x)] bottom-[calc(clamp(2.2rem,5vh,3.6rem)+env(safe-area-inset-bottom))] z-[var(--z-content)] max-w-[480px] text-left">
            <p className="font-mono text-[11px] tracking-[0.24em] text-[#e062a5] uppercase">
              05 · 66 Million Years Ago
            </p>
            <h1 className="mt-2 font-serif text-[clamp(2.2rem,4.6vw,3.9rem)] leading-[0.96] font-semibold text-[#f5eedd]">
              The Sky Turns to Ash
            </h1>
            <p className="mt-3 max-w-[42ch] font-sans text-[16px] leading-[1.6] text-[#efe3ce]">
              {chapter.subtitle}
            </p>
          </div>
        );

      case 6:
        // 06 — WHAT REMAINS: Museum-catalogue specimen placard across bottom strata
        return (
          <div className="pointer-events-none absolute inset-x-0 bottom-[calc(clamp(2rem,4.5vh,3.4rem)+env(safe-area-inset-bottom))] z-[var(--z-content)] px-[var(--gutter-x)]">
            <div className="flex flex-col justify-between gap-4 border-t border-[#efe5d1]/30 pt-4 md:flex-row md:items-end">
              <div>
                <p className="font-mono text-[11px] tracking-[0.2em] text-[#efe5d1]/75 uppercase">
                  Specimen Plate · Fossil Record
                </p>
                <h1 className="mt-1 font-serif text-[clamp(2rem,4.2vw,3.3rem)] leading-[1.0] font-medium text-[#f5eedd]">
                  Stone Keeps the Record
                </h1>
              </div>
              <p className="max-w-[44ch] font-sans text-[16px] leading-[1.6] text-[#ebe2ce]">
                {chapter.subtitle}
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const isReflection = chapter.index === 7;

  return (
    <div ref={containerRef} className="relative h-[860vh] w-full bg-[#030403]">
      {/* Restrained header with explicit Still / Alive particle motion toggle */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-header)] flex items-center justify-between px-[var(--gutter-x)] pt-[calc(var(--gutter-y)+env(safe-area-inset-top))]">
        <span
          translate="no"
          className={`font-serif text-[16px] font-semibold tracking-[0.24em] text-[#f4ecda] uppercase transition-opacity duration-300 ${
            chapter.index === 0 ? "opacity-0" : "opacity-100"
          }`}
        >
          ENTROPY
        </span>

        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={handleMotionToggle}
            aria-pressed={!motionPaused}
            className="pointer-events-auto font-mono text-[11px] tracking-[0.16em] text-[#f0e5ce]/85 uppercase transition-colors hover:text-[#f5cf72] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f5cf72]"
          >
            {motionPaused ? "Motion: Still" : "Motion: Live"}
          </button>

          <button
            type="button"
            onClick={handleSoundToggle}
            aria-pressed={soundEnabled}
            className="pointer-events-auto flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-[#f0e5ce]/90 uppercase transition-colors hover:text-[#f5cf72] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f5cf72]"
          >
            <span
              className="block h-1.5 w-1.5 rounded-full transition-colors"
              style={{ backgroundColor: soundEnabled ? chapter.accentHex : "rgba(255,255,255,0.35)" }}
              aria-hidden="true"
            />
            <span>{soundEnabled ? "Sound On" : "Sound Off"}</span>
          </button>
        </div>
      </header>

      <main className="sticky top-0 h-dvh w-full overflow-hidden">
        <div
          className="absolute inset-0 z-[var(--z-scene)]"
          onClick={() => {
            if (activeChapter === 3 || activeChapter === 4) {
              stateRef.current.roarPulse = 1.0;
              audioRef.current?.playPredatorBreath();
            }
          }}
        >
          <DynamicCosmosCanvas
            stateRef={stateRef}
            onDragStart={startDrag}
            onDragEnd={endDrag}
            onPointerLeave={handlePointerLeave}
            onFootstepThump={handleFootstepThump}
          />
        </div>

        {/* Soft protective edge scrim for readable narrative without hiding art */}
        {!isReflection ? (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[var(--z-scrim)] h-[36vh]"
            style={{
              background:
                "linear-gradient(0deg, rgba(3,4,3,0.9) 0%, rgba(3,4,3,0.48) 52%, rgba(3,4,3,0) 100%)",
            }}
            aria-hidden="true"
          />
        ) : null}

        {renderChapterTypography()}

        {/* 07 — REFLECTION (Calm centered archive with real localStorage persistence) */}
        {isReflection ? (
          <div className="pointer-events-none absolute inset-0 z-[var(--z-content)] flex items-center justify-center px-5 pt-24 pb-10">
            <div
              className="pointer-events-auto w-full max-w-[480px] rounded-[2px] px-6 py-7 text-[#f5eedd]"
              style={{
                background:
                  "radial-gradient(ellipse at center, rgba(6,5,8,0.88) 0%, rgba(6,5,8,0.68) 65%, rgba(6,5,8,0) 95%)",
              }}
            >
              {submittedEntry ? (
                <div className="space-y-4 text-center">
                  <p className="font-mono text-[11px] font-medium tracking-[0.2em] text-[#f5cf72] uppercase">
                    Saved in Browser · {savedEntries.length} Local{" "}
                    {savedEntries.length === 1 ? "Entry" : "Entries"}
                  </p>
                  <h2 className="font-serif text-[clamp(2rem,4vw,2.6rem)] leading-tight font-medium">
                    Thank you, {submittedEntry.name}.
                  </h2>
                  <p className="font-mono text-[11px] tracking-[0.14em] text-[#ebd9ad] uppercase">
                    {submittedEntry.rating} / 5 Stars · {submittedEntry.favoriteChapter}
                  </p>
                  <p className="mx-auto max-w-[38ch] font-sans text-[16px] leading-[1.6] italic text-[#f2ead8]">
                    “{submittedEntry.message}”
                  </p>
                  <p className="font-mono text-[11px] text-[#cbb88d]">
                    Stored locally in localStorage — no remote server connected.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedEntry(null);
                      setVisitorName("");
                      setReviewMessage("");
                      setRating(0);
                      stateRef.current.selectedRating = 0;
                    }}
                    className="mt-2 border border-[#f5cf72]/70 px-6 py-2 font-mono text-[11px] font-medium tracking-[0.18em] text-[#f5eedd] uppercase transition-colors hover:bg-[#f5cf72]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5cf72]"
                  >
                    Write Another
                  </button>
                </div>
              ) : (
                <form onSubmit={handleReflectionSubmit} noValidate className="space-y-4">
                  <div className="text-center">
                    <p className="font-mono text-[11px] tracking-[0.2em] text-[#f5cf72] uppercase">
                      07 · Archive
                    </p>
                    <h2 className="mt-1.5 font-serif text-[clamp(1.8rem,3.4vw,2.35rem)] leading-[1.08] font-medium text-[#f5eedd]">
                      Leave Your Mark
                    </h2>
                  </div>

                  <fieldset className="flex items-center justify-center gap-3 pt-1">
                    <legend className="sr-only">Rating from 1 to 5 stars</legend>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onMouseEnter={() => handleStarHover(star)}
                        onMouseLeave={() => handleStarHover(0)}
                        onFocus={() => handleStarHover(star)}
                        onBlur={() => handleStarHover(0)}
                        onClick={() => handleStarSelect(star)}
                        aria-label={`Rate ${star} out of 5 stars`}
                        aria-pressed={rating >= star}
                        className={`h-9 w-9 rounded-full border font-mono text-[13px] font-medium transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5cf72] ${
                          rating >= star
                            ? "border-[#f5cf72] bg-[#f5cf72]/25 text-[#f5cf72]"
                            : "border-[#f0e5ce]/35 text-[#f0e5ce]/75 hover:border-[#f5cf72]"
                        }`}
                      >
                        {star}
                      </button>
                    ))}
                  </fieldset>

                  <div className="space-y-3">
                    <label className="block">
                      <span className="mb-1 block font-mono text-[11px] tracking-[0.12em] text-[#e5d5b0] uppercase">
                        Name
                      </span>
                      <input
                        type="text"
                        value={visitorName}
                        onChange={(e) => setVisitorName(e.target.value)}
                        autoComplete="name"
                        placeholder="Your name"
                        className="w-full border-b border-[#e6b85c]/55 bg-transparent py-2 font-sans text-[16px] text-[#f5eedd] placeholder:text-[#c7b793]/60 focus:border-[#f5cf72] focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="mb-1 block font-mono text-[11px] tracking-[0.12em] text-[#e5d5b0] uppercase">
                        Reflection
                      </span>
                      <textarea
                        rows={2}
                        value={reviewMessage}
                        onChange={(e) => setReviewMessage(e.target.value)}
                        placeholder="What lingered from your passage?"
                        className="w-full resize-none border-b border-[#e6b85c]/55 bg-transparent py-2 font-sans text-[16px] text-[#f5eedd] placeholder:text-[#c7b793]/60 focus:border-[#f5cf72] focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="mb-1 block font-mono text-[11px] tracking-[0.12em] text-[#e5d5b0] uppercase">
                        Favourite Chapter
                      </span>
                      <select
                        value={favoriteChapter}
                        onChange={(e) => setFavoriteChapter(e.target.value)}
                        className="w-full border-b border-[#e6b85c]/55 bg-[#08070a] py-2 font-sans text-[15px] text-[#f2e8d2] focus:border-[#f5cf72] focus:outline-none"
                      >
                        {COSMOS_CHAPTERS.slice(0, 7).map((ch) => (
                          <option key={ch.id} value={`${ch.code} — ${ch.title}`} className="bg-[#08070a]">
                            {ch.code} — {ch.title}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {formError ? (
                    <p role="alert" className="text-center text-[13px] font-medium text-[#ff9174]">
                      {formError}
                    </p>
                  ) : null}

                  <div className="pt-2 text-center">
                    <button
                      type="submit"
                      className="border border-[#f5cf72]/80 bg-[#f5cf72]/12 px-9 py-2.5 font-mono text-[11px] font-medium tracking-[0.2em] text-[#f5eedd] uppercase transition-colors hover:bg-[#f5cf72]/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5cf72]"
                    >
                      Save Reflection
                    </button>
                    <p className="mt-2 font-mono text-[11px] text-[#d6c59e]">
                      Saved locally in browser · no remote backend
                      {savedEntries.length > 0 ? ` · ${savedEntries.length} saved` : ""}
                    </p>
                  </div>
                </form>
              )}
            </div>
          </div>
        ) : null}

        <div
          className="pointer-events-none fixed inset-x-0 bottom-0 z-[var(--z-header)] h-[2px] bg-white/12"
          aria-hidden="true"
        >
          <span
            ref={progressBarRef}
            className="block h-full w-full origin-left transition-colors duration-500"
            style={{ transform: "scaleX(0.01)", backgroundColor: chapter.accentHex }}
          />
        </div>
      </main>
    </div>
  );
}
