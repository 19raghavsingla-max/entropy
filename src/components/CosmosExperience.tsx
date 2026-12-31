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
    loading: () => <div className="h-full w-full bg-[#030504]" />,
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
      setFormError("Please select a rating from 1 to 5.");
      return;
    }
    if (!visitorName.trim()) {
      setFormError("Please enter your name.");
      return;
    }
    if (reviewMessage.trim().length < 6) {
      setFormError("Please write a brief reflection (at least 6 characters).");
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
  const isEye = activeChapter === 0;
  const isReflection = activeChapter === 7;

  return (
    <div ref={containerRef} className="relative h-[860vh] w-full bg-[#030504]">
      {/* Restrained editorial header */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-header)] flex items-center justify-between px-[var(--gutter-x)] pt-[calc(var(--gutter-y)+env(safe-area-inset-top))]">
        <span
          translate="no"
          className="font-serif text-[19px] font-semibold tracking-[0.2em] text-[#f4ecda] uppercase"
        >
          ENTROPY
        </span>

        <div className="flex items-center gap-6">
          <span className="hidden font-mono text-[11px] font-medium tracking-[0.16em] text-[#e8dcc2]/75 uppercase sm:inline">
            {chapter.code} / 07
          </span>
          <button
            type="button"
            onClick={handleSoundToggle}
            aria-pressed={soundEnabled}
            className="pointer-events-auto flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.16em] text-[#f0e5ce]/90 uppercase transition-colors hover:text-[#f5cf72] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f5cf72]"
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

        {/* Protective editorial gradient scrim ensuring WCAG AAA text contrast across EVERY chapter */}
        {!isReflection ? (
          <>
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 z-[var(--z-scrim)] h-[52vh]"
              style={{
                background:
                  "linear-gradient(0deg, rgba(3,5,4,0.92) 0%, rgba(3,5,4,0.68) 42%, rgba(3,5,4,0.22) 74%, rgba(3,5,4,0) 100%)",
              }}
              aria-hidden="true"
            />
            <div
              key={chapter.id}
              className="pointer-events-none absolute inset-x-0 bottom-0 z-[var(--z-content)] px-[var(--gutter-x)] pb-[calc(clamp(2.2rem,5vh,3.8rem)+env(safe-area-inset-bottom))]"
            >
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                {/* Monumental readable display title with intentional line breaks */}
                <div className="max-w-[660px]">
                  <p
                    className="mb-3 font-mono text-[12px] font-medium tracking-[0.18em] uppercase"
                    style={{ color: chapter.accentHex }}
                  >
                    {chapter.code} — {chapter.meta}
                  </p>
                  <h1 className="font-serif text-[clamp(2.75rem,6.2vw,5.4rem)] leading-[0.94] font-medium tracking-[-0.02em] text-[#f5eedd]">
                    {chapter.titleLines.map((line, i) => (
                      <span
                        key={line}
                        className={`block ${i === 1 ? "italic text-[#efe2c2]" : ""}`}
                      >
                        {line}
                      </span>
                    ))}
                  </h1>
                </div>

                {/* High-contrast comfortable reading block (15–17px, generous line-height!) */}
                <div className="max-w-[42ch] border-l border-[#f5eedd]/25 pl-5 md:mb-2">
                  <p className="text-[clamp(0.95rem,1.2vw,1.08rem)] leading-[1.65] font-normal text-[#f2ead8]">
                    {chapter.subtitle}
                  </p>
                  {isEye ? (
                    <p className="mt-3 font-mono text-[11px] font-medium tracking-[0.16em] text-[#e6a945] uppercase">
                      Move pointer to shift gaze · Scroll to enter
                    </p>
                  ) : activeChapter === 3 || activeChapter === 4 ? (
                    <p className="mt-3 font-mono text-[11px] font-medium tracking-[0.16em] text-[#e6a945] uppercase">
                      Click to provoke exhale
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </>
        ) : (
          /* 07 — REFLECTION (Calm, readable, localStorage-persisted!) */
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
                  <h2 className="font-serif text-[clamp(2rem,4vw,2.7rem)] leading-tight font-medium italic">
                    Thank you, {submittedEntry.name}.
                  </h2>
                  <p className="font-mono text-[11px] tracking-[0.14em] text-[#ebd9ad] uppercase">
                    {submittedEntry.rating} / 5 Stars · {submittedEntry.favoriteChapter}
                  </p>
                  <p className="mx-auto max-w-[38ch] text-[15px] leading-[1.65] text-[#f2ead8]">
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
                    <p className="font-mono text-[11px] font-medium tracking-[0.2em] text-[#f5cf72] uppercase">
                      07 — Reflection
                    </p>
                    <h2 className="mt-1.5 font-serif text-[clamp(1.85rem,3.4vw,2.45rem)] leading-[1.08] font-medium text-[#f5eedd]">
                      Leave Your Mark.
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
                        className="w-full border-b border-[#e6b85c]/55 bg-transparent py-2 text-[15px] text-[#f5eedd] placeholder:text-[#c7b793]/60 focus:border-[#f5cf72] focus:outline-none"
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
                        className="w-full resize-none border-b border-[#e6b85c]/55 bg-transparent py-2 text-[15px] text-[#f5eedd] placeholder:text-[#c7b793]/60 focus:border-[#f5cf72] focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="mb-1 block font-mono text-[11px] tracking-[0.12em] text-[#e5d5b0] uppercase">
                        Favourite Chapter
                      </span>
                      <select
                        value={favoriteChapter}
                        onChange={(e) => setFavoriteChapter(e.target.value)}
                        className="w-full border-b border-[#e6b85c]/55 bg-[#08070a] py-2 text-[14px] text-[#f2e8d2] focus:border-[#f5cf72] focus:outline-none"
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
        )}

        {/* Hairline scroll progress thread */}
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
