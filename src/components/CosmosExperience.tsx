"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import {
  COSMOS_CHAPTERS,
  getCosmosChapterIndex,
  type AnatomyRegion,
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
    loading: () => <div className="h-full w-full bg-[#030204]" />,
  },
);

const ANATOMY_OPTIONS: ReadonlyArray<{ id: AnatomyRegion; label: string; note: string }> = [
  { id: "all", label: "Full Form", note: "240,000 volumetric rim-lit points." },
  { id: "skull", label: "Skull & Jaws", note: "50–60 serrated teeth and binocular orbits." },
  { id: "torso", label: "Spine & Ribcage", note: "Deep barrel chest balancing a ~12 m predator." },
  { id: "limbs", label: "Limbs & Tail", note: "Rigid tail counterbalancing powerful hind limbs." },
];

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
  const [activeChapter, setActiveChapter] = useState(0);
  const [anatomy, setAnatomy] = useState<AnatomyRegion>("all");

  const [rating, setRating] = useState<number>(0);
  const [visitorName, setVisitorName] = useState("");
  const [favoriteChapter, setFavoriteChapter] = useState("03 — The Giants");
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
  const { stateRef, startDrag, endDrag, handlePointerLeave } = useStoryController({
    reducedMotion,
    motionPaused: false,
    soundEnabled,
    onPauseToggle: noop,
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

  const handleAnatomySelect = (region: AnatomyRegion) => {
    setAnatomy(region);
    stateRef.current.anatomyFocus = region;
  };

  const handleStarHover = (star: number) => {
    stateRef.current.hoveredRating = star;
  };

  const handleStarSelect = (star: number) => {
    setRating(star);
    stateRef.current.selectedRating = star;
    stateRef.current.starBurstPulse = 1.15;
    setFormError("");
  };

  const handleReflectionSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (rating === 0) {
      setFormError("Select a star rating to record your reflection.");
      return;
    }
    if (!visitorName.trim()) {
      setFormError("Enter your name.");
      return;
    }
    if (reviewMessage.trim().length < 6) {
      setFormError("Write a brief reflection (at least 6 characters).");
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
      stateRef.current.starBurstPulse = 1.65;
      audioRef.current?.playPageTurn();
    } catch {
      setFormError("Unable to save to browser localStorage. Check storage permissions.");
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
        scrub: 0.35,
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
  const isGenesis = activeChapter === 0;
  const isReflection = activeChapter === 7;
  const activeAnatomyNote = ANATOMY_OPTIONS.find((o) => o.id === anatomy)?.note ?? "";

  return (
    <div ref={containerRef} className="relative h-[860vh] w-full bg-[#030204]">
      {/* Minimal pure-cinema header */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-header)] flex items-center justify-between px-[var(--gutter-x)] pt-[calc(var(--gutter-y)+env(safe-area-inset-top))]">
        <span
          translate="no"
          className={`font-serif text-[16px] font-medium tracking-[0.28em] text-[var(--bone-ivory)]/82 uppercase transition-opacity duration-500 ${
            isGenesis ? "opacity-0" : "opacity-100"
          }`}
        >
          ENTROPY
        </span>

        <div className="flex items-center gap-5">
          {!isGenesis ? (
            <span className="hidden font-mono text-[10px] tracking-[0.22em] text-[var(--parchment-cream)]/60 uppercase sm:inline">
              {chapter.code} / 07
            </span>
          ) : null}
          <button
            type="button"
            onClick={handleSoundToggle}
            aria-pressed={soundEnabled}
            className="pointer-events-auto flex items-center gap-2 font-mono text-[10px] tracking-[0.24em] text-[var(--parchment-cream)]/78 uppercase transition-colors hover:text-[var(--amber-bright)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--amber-bright)]"
          >
            <span
              className="block h-1.5 w-1.5 rounded-full transition-colors"
              style={{ backgroundColor: soundEnabled ? chapter.accentHex : "rgba(255,255,255,0.28)" }}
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
            if (activeChapter === 3) {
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

        {/* 00 — GENESIS */}
        {isGenesis ? (
          <div className="pointer-events-none absolute inset-0 z-[var(--z-content)] flex flex-col items-center justify-between px-6 py-[clamp(3.2rem,12vh,6rem)] text-center">
            <div className="mt-4">
              <p className="font-mono text-[10px] tracking-[0.38em] text-[#e6b85c]/80 uppercase">
                00 — {chapter.meta}
              </p>
              <h1 className="mt-3 font-serif text-[clamp(3.2rem,8.4vw,7rem)] leading-[0.92] font-normal tracking-[0.28em] text-[#f5ecd6] [text-shadow:0_0_40px_rgba(230,184,92,0.3)] uppercase">
                ENTROPY
              </h1>
              <p className="mx-auto mt-4 max-w-[44ch] text-[clamp(0.84rem,1.15vw,0.98rem)] leading-[1.6] font-light text-[#e8dcc2]/80">
                {chapter.subtitle}
              </p>
            </div>

            <div className="flex flex-col items-center gap-3 pb-2">
              <p className="rounded-full bg-black/55 px-4 py-1 font-mono text-[10px] tracking-[0.34em] text-[#f2e2bc]/90 uppercase">
                Scroll to Enter
              </p>
              <div className="h-8 w-px bg-gradient-to-b from-[#e6b85c]/75 to-transparent" aria-hidden="true" />
            </div>
          </div>
        ) : null}

        {/* 01–06 — Full-Viewport Chapter Typography */}
        {!isGenesis && !isReflection ? (
          <>
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 z-[var(--z-scrim)] h-[40vh]"
              style={{
                background:
                  "linear-gradient(0deg, rgba(3,2,4,0.84) 0%, rgba(3,2,4,0.36) 50%, rgba(3,2,4,0) 100%)",
              }}
              aria-hidden="true"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[var(--z-content)] px-[var(--gutter-x)] pb-[calc(clamp(2rem,4.5vh,3.1rem)+env(safe-area-inset-bottom))]">
              <div className="max-w-[540px]">
                <p
                  className="mb-1.5 font-mono text-[10px] tracking-[0.26em] uppercase transition-colors duration-500"
                  style={{ color: chapter.accentHex }}
                >
                  {chapter.code} — {chapter.meta}
                </p>
                <h1 className="font-serif text-[clamp(2.2rem,5.4vw,4.35rem)] leading-[0.95] font-normal tracking-[-0.015em] text-[#f3ead8] [text-wrap:balance]">
                  {chapter.index === 6 ? <span className="italic">{chapter.title}</span> : chapter.title}
                </h1>
                <div
                  className="my-2.5 h-px w-10 transition-colors duration-500"
                  style={{ backgroundColor: chapter.accentHex }}
                  aria-hidden="true"
                />
                <p className="max-w-[44ch] text-[clamp(0.84rem,1.08vw,0.94rem)] leading-[1.58] font-light text-[#e5dac2]/84">
                  {chapter.subtitle}
                </p>

                {activeChapter === 4 ? (
                  <div className="pointer-events-auto mt-3.5 space-y-1.5">
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Anatomical layer selector">
                      {ANATOMY_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleAnatomySelect(opt.id)}
                          aria-pressed={anatomy === opt.id}
                          className={`border px-2.5 py-1 font-mono text-[10px] tracking-[0.16em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--amber-bright)] ${
                            anatomy === opt.id
                              ? "border-[#ffc252] bg-[#ffc252]/18 text-[#ffc252]"
                              : "border-white/20 bg-black/30 text-[#e5dac2]/80 hover:border-white/40"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="font-mono text-[10px] tracking-[0.1em] text-[#d6be92]/80">
                      {activeAnatomyNote}
                    </p>
                  </div>
                ) : null}
              </div>
            </div>
          </>
        ) : null}

        {/* 07 — REFLECTION (Integrated into the serene starlight mirror arena; real localStorage persistence) */}
        {isReflection ? (
          <div className="pointer-events-none absolute inset-0 z-[var(--z-content)] flex items-center justify-center px-5 pt-24 pb-10">
            <div
              className="pointer-events-auto w-full max-w-[460px] px-4 py-5 text-[#f4ebd6]"
              style={{
                background:
                  "radial-gradient(ellipse at center, rgba(6,5,10,0.68) 0%, rgba(6,5,10,0.32) 60%, rgba(6,5,10,0) 85%)",
              }}
            >
              {submittedEntry ? (
                <div className="space-y-3 text-center">
                  <p className="font-mono text-[10px] tracking-[0.3em] text-[#ffd875] uppercase">
                    Saved in Browser · {savedEntries.length} Local{" "}
                    {savedEntries.length === 1 ? "Entry" : "Entries"}
                  </p>
                  <h2 className="font-serif text-[clamp(1.8rem,3.6vw,2.5rem)] leading-tight italic">
                    Thank You, {submittedEntry.name}.
                  </h2>
                  <p className="font-mono text-[10px] tracking-[0.2em] text-[#e6d09c]/85 uppercase">
                    {submittedEntry.rating} / 5 Stars · {submittedEntry.favoriteChapter}
                  </p>
                  <p className="mx-auto max-w-[36ch] text-[13px] leading-[1.6] text-[#ece2c8]/84">
                    “{submittedEntry.message}”
                  </p>
                  <p className="pt-1 font-mono text-[9px] tracking-[0.16em] text-[#cdb889]/65 uppercase">
                    Persisted in localStorage · no remote server connected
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
                    className="mt-2 border border-[#ffd875]/55 px-5 py-1.5 font-mono text-[10px] tracking-[0.22em] text-[#f5e6c4] uppercase transition-colors hover:bg-[#ffd875]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd875]"
                  >
                    Write Another
                  </button>
                </div>
              ) : (
                <form onSubmit={handleReflectionSubmit} noValidate className="space-y-3.5">
                  <div className="text-center">
                    <p className="font-mono text-[10px] tracking-[0.3em] text-[#ffd875]/85 uppercase">
                      07 — Reflection
                    </p>
                    <h2 className="mt-1 font-serif text-[clamp(1.5rem,3vw,2.15rem)] leading-[1.08] font-normal tracking-[0.1em] text-[#f5ecd6] uppercase">
                      What Lingers From Deep Time
                    </h2>
                  </div>

                  <fieldset className="flex items-center justify-center gap-3">
                    <legend className="sr-only">Five-star rating</legend>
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
                        className={`h-8 w-8 font-mono text-[12px] leading-none transition-transform duration-150 hover:scale-125 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd875] ${
                          rating >= star
                            ? "rounded-full border border-[#ffd875] bg-[#ffd875]/20 text-[#ffd875]"
                            : "rounded-full border border-[#e6d09c]/35 text-[#e6d09c]/65 hover:border-[#ffd875]/70"
                        }`}
                      >
                        {star}
                      </button>
                    ))}
                  </fieldset>

                  <div className="space-y-2.5">
                    <label className="block">
                      <span className="sr-only">Your Name</span>
                      <input
                        type="text"
                        value={visitorName}
                        onChange={(e) => setVisitorName(e.target.value)}
                        autoComplete="name"
                        placeholder="Your Name"
                        className="w-full border-b border-[#e6b85c]/45 bg-transparent py-1.5 text-[13px] text-[#f5ebd4] placeholder:text-[#d8c49a]/55 focus:border-[#ffd875] focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="sr-only">Written Review</span>
                      <textarea
                        rows={2}
                        value={reviewMessage}
                        onChange={(e) => setReviewMessage(e.target.value)}
                        placeholder="Write your reflection…"
                        className="w-full resize-none border-b border-[#e6b85c]/45 bg-transparent py-1.5 text-[13px] text-[#f5ebd4] placeholder:text-[#d8c49a]/55 focus:border-[#ffd875] focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="sr-only">Favourite Chapter</span>
                      <select
                        value={favoriteChapter}
                        onChange={(e) => setFavoriteChapter(e.target.value)}
                        className="w-full border-b border-[#e6b85c]/45 bg-[#08060c]/80 py-1.5 text-[12px] text-[#eddcb7] focus:border-[#ffd875] focus:outline-none"
                      >
                        {COSMOS_CHAPTERS.slice(0, 7).map((ch) => (
                          <option key={ch.id} value={`${ch.code} — ${ch.title}`} className="bg-[#08060c]">
                            {ch.code} — {ch.title}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {formError ? (
                    <p role="alert" className="text-center font-mono text-[10px] text-[#ff9174]">
                      {formError}
                    </p>
                  ) : null}

                  <div className="pt-1 text-center">
                    <button
                      type="submit"
                      className="border border-[#ffd875]/75 bg-transparent px-8 py-2 font-mono text-[10px] tracking-[0.28em] text-[#f5e6c4] uppercase transition-[background-color,transform] duration-150 hover:bg-[#ffd875]/20 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd875]"
                    >
                      Save Reflection
                    </button>
                    <p className="mt-2 font-mono text-[9px] tracking-[0.16em] text-[#e0cca0]/75 uppercase">
                      Saved locally in browser · no remote backend
                      {savedEntries.length > 0 ? ` · ${savedEntries.length} saved` : ""}
                    </p>
                  </div>
                </form>
              )}
            </div>
          </div>
        ) : null}

        {/* Hairline scroll progress thread */}
        <div
          className="pointer-events-none fixed inset-x-0 bottom-0 z-[var(--z-header)] h-[2px] bg-white/10"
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
