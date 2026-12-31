"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import {
  STORY_CHAPTERS,
  getChapterIndexForProgress,
  type AnatomyRegion,
} from "@/lib/storyChapters";
import { useStoryController } from "@/scene/interactions/useStoryController";
import { PrehistoricAudioEngine } from "@/audio/ambientAudio";

gsap.registerPlugin(ScrollTrigger);

const DynamicUniverseCanvas = dynamic(
  () => import("@/scene/JurassicCanvas").then((mod) => mod.JurassicCanvas),
  {
    ssr: false,
    loading: () => <div className="h-full w-full bg-[#030202]" />,
  },
);

const ANATOMY_OPTIONS: ReadonlyArray<{ id: AnatomyRegion; label: string; note: string }> = [
  { id: "all", label: "Full Form", note: "220,000 rim-lit volumetric particles." },
  { id: "skull", label: "Skull & Jaws", note: "50–60 serrated teeth and binocular orbits." },
  { id: "torso", label: "Spine & Ribcage", note: "Deep barrel chest balancing a ~12 m predator." },
  { id: "limbs", label: "Limbs & Tail", note: "Rigid tail counterbalancing heavy hind limbs." },
];

export function EntropyParticleExperience() {
  const containerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const reviewAnchorRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<PrehistoricAudioEngine | null>(null);

  const reducedMotion = usePrefersReducedMotion();
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);
  const [anatomy, setAnatomy] = useState<AnatomyRegion>("all");

  const [rating, setRating] = useState<number>(0);
  const [visitorName, setVisitorName] = useState("");
  const [favoriteChapter, setFavoriteChapter] = useState("CH.03 — The King Emerges");
  const [reviewMessage, setReviewMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const engine = new PrehistoricAudioEngine();
    audioRef.current = engine;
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
    stateRef.current.starBurstPulse = 1.1;
    setFormError("");
  };

  const handleReviewSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (rating === 0) {
      setFormError("Select a star rating on the particle page.");
      return;
    }
    if (!visitorName.trim()) {
      setFormError("Enter your name to sign the folio.");
      return;
    }
    if (reviewMessage.trim().length < 6) {
      setFormError("Write a brief impression (at least 6 characters).");
      return;
    }
    setFormError("");
    setSubmitted(true);
    stateRef.current.reviewSubmitted = true;
    stateRef.current.starBurstPulse = 1.65;
    audioRef.current?.playPageTurn();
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

  const chapter = STORY_CHAPTERS[activeChapter] ?? STORY_CHAPTERS[0];
  const isCover = activeChapter === 0;
  const isReviewPage = activeChapter === 7;
  const activeAnatomyNote = ANATOMY_OPTIONS.find((o) => o.id === anatomy)?.note ?? "";

  return (
    <div ref={containerRef} className="relative h-[860vh] w-full bg-[#030202]">
      {/* Minimal pure-cinema header */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-header)] flex items-center justify-between px-[var(--gutter-x)] pt-[calc(var(--gutter-y)+env(safe-area-inset-top))]">
        <span
          translate="no"
          className={`font-serif text-[16px] font-medium tracking-[0.28em] text-[var(--bone-ivory)]/80 uppercase transition-opacity duration-500 ${
            isCover ? "opacity-0" : "opacity-100"
          }`}
        >
          ENTROPY
        </span>

        <button
          type="button"
          onClick={handleSoundToggle}
          aria-pressed={soundEnabled}
          className="pointer-events-auto flex items-center gap-2 font-mono text-[10px] tracking-[0.24em] text-[var(--parchment-cream)]/75 uppercase transition-colors hover:text-[var(--amber-bright)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--amber-bright)]"
        >
          <span
            className="block h-1.5 w-1.5 rounded-full transition-colors"
            style={{ backgroundColor: soundEnabled ? chapter.accentHex : "rgba(255,255,255,0.28)" }}
            aria-hidden="true"
          />
          <span>{soundEnabled ? "Sound On" : "Sound Off"}</span>
        </button>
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
          <DynamicUniverseCanvas
            stateRef={stateRef}
            reviewAnchorRef={reviewAnchorRef}
            onDragStart={startDrag}
            onDragEnd={endDrag}
            onPointerLeave={handlePointerLeave}
            onFootstepThump={handleFootstepThump}
          />
        </div>

        {/* SCENE A — Monumental Centered Title over the Particle Book */}
        {isCover ? (
          <div className="pointer-events-none absolute inset-0 z-[var(--z-content)] flex flex-col items-center justify-between px-6 py-[clamp(3.2rem,11vh,5.8rem)] text-center">
            <div className="mt-4">
              <div className="mx-auto mb-5 h-10 w-px bg-gradient-to-b from-transparent to-[#e0ad58]/65" aria-hidden="true" />
              <h1 className="font-serif text-[clamp(2.8rem,7.2vw,6.2rem)] leading-[0.95] font-normal tracking-[0.28em] text-[#efe0bc] [text-shadow:0_0_32px_rgba(224,173,88,0.28)] uppercase">
                ENTROPY
              </h1>
              <p className="mt-3 font-mono text-[clamp(0.68rem,1.2vw,0.84rem)] tracking-[0.42em] text-[#e0ad58]/85 uppercase">
                The Lost Age
              </p>
            </div>

            <div className="flex flex-col items-center gap-3 pb-2">
              <p className="rounded-full bg-black/55 px-4 py-1 font-mono text-[10px] tracking-[0.34em] text-[#f2e2bc]/90 [text-shadow:0_1px_10px_rgba(0,0,0,0.95)] uppercase">
                Scroll to Begin
              </p>
              <div className="h-8 w-px bg-gradient-to-b from-[#e0ad58]/70 to-transparent" aria-hidden="true" />
            </div>
          </div>
        ) : null}

        {/* CH.01–CH.06 — Restrained Left-Editorial Storyline */}
        {!isCover && !isReviewPage ? (
          <>
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 z-[var(--z-scrim)] h-[42vh]"
              style={{
                background:
                  "linear-gradient(0deg, rgba(4,3,3,0.82) 0%, rgba(4,3,3,0.34) 48%, rgba(4,3,3,0) 100%)",
              }}
              aria-hidden="true"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[var(--z-content)] px-[var(--gutter-x)] pb-[calc(clamp(2rem,4.5vh,3.1rem)+env(safe-area-inset-bottom))]">
              <div className="max-w-[540px]">
                <p
                  className="mb-1.5 font-mono text-[10px] tracking-[0.26em] uppercase transition-colors duration-500"
                  style={{ color: chapter.accentHex }}
                >
                  {chapter.code}. — {chapter.eraNote}
                </p>
                <h1 className="font-serif text-[clamp(2.15rem,5.2vw,4.2rem)] leading-[0.95] font-normal tracking-[-0.015em] text-[#f0e7d5] [text-wrap:balance]">
                  {chapter.index === 6 ? <span className="italic">{chapter.title}</span> : chapter.title}
                </h1>
                <div
                  className="my-2.5 h-px w-10 transition-colors duration-500"
                  style={{ backgroundColor: chapter.accentHex }}
                  aria-hidden="true"
                />
                <p className="max-w-[44ch] text-[clamp(0.82rem,1.08vw,0.94rem)] leading-[1.58] font-light text-[#e5dac2]/82">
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
                              ? "border-[#f4bc5a] bg-[#f4bc5a]/15 text-[#f4bc5a]"
                              : "border-white/20 bg-black/25 text-[#e5dac2]/78 hover:border-white/40"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="font-mono text-[10px] tracking-[0.1em] text-[#d6be92]/75">
                      {activeAnatomyNote}
                    </p>
                  </div>
                ) : null}
              </div>
            </div>
          </>
        ) : null}

        {/* SCENE D — Transparent Hairline Review Form PHYSICALLY EMBEDDED Inside the Particle Page */}
        <div
          ref={reviewAnchorRef}
          className={`fixed z-[var(--z-content)] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300 ${
            isReviewPage ? "pointer-events-auto" : "pointer-events-none opacity-0"
          }`}
          style={{
            left: "50%",
            top: "47%",
            width: "360px",
            opacity: isReviewPage ? 1 : 0,
            background: "radial-gradient(ellipse at center, rgba(6,4,2,0.58) 0%, rgba(6,4,2,0.22) 56%, rgba(6,4,2,0) 80%)",
          }}
          aria-hidden={!isReviewPage}
        >
          {submitted ? (
            <div className="py-6 text-center text-[#f2e2b8]">
              <p className="font-mono text-[10px] tracking-[0.3em] text-[#e5b55c] uppercase">
                Folio Inscribed · Preview Only
              </p>
              <h2 className="mt-2 font-serif text-[clamp(1.65rem,3.2vw,2.2rem)] leading-tight italic">
                Thank You, {visitorName}.
              </h2>
              <p className="mt-2 font-mono text-[10px] tracking-[0.2em] text-[#e5c886]/80 uppercase">
                {rating} / 5 Stars · {favoriteChapter}
              </p>
              <p className="mx-auto mt-3 max-w-[34ch] text-[12px] leading-[1.6] text-[#e8dcc0]/80">
                Your impression glows inside this particle page preview. No backend database is
                connected, so entries are not stored on a server.
              </p>
            </div>
          ) : (
            <form onSubmit={handleReviewSubmit} noValidate className="space-y-3.5 px-3 text-[#f2e4c2]">
              <div className="text-center">
                <h2 className="font-serif text-[clamp(1.15rem,2.1vw,1.55rem)] leading-[1.12] font-normal tracking-[0.14em] text-[#f5e6c4] [text-shadow:0_0_20px_rgba(224,173,88,0.3)] uppercase">
                  Your Impression
                  <br />
                  of the Lost Age
                </h2>
              </div>

              {/* Transparent hit-targets aligned with the glowing 3D particle stars directly above */}
              <fieldset className="flex justify-center gap-3 pt-1">
                <legend className="sr-only">Star rating</legend>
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
                    className={`h-8 w-8 text-xl leading-none transition-transform duration-150 hover:scale-125 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4c668] ${
                      rating >= star
                        ? "text-[#ffd873] [text-shadow:0_0_14px_rgba(255,204,85,0.85)]"
                        : "text-[#c8a96e]/55 hover:text-[#ffd873]/85"
                    }`}
                  >
                    ★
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
                    className="w-full border-b border-[#d6ab5a]/45 bg-transparent py-1.5 text-[13px] text-[#f5e8cb] placeholder:text-[#d6be8f]/55 focus:border-[#ffd873] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="sr-only">Write your thoughts</span>
                  <textarea
                    rows={2}
                    value={reviewMessage}
                    onChange={(e) => setReviewMessage(e.target.value)}
                    placeholder="Write your thoughts…"
                    className="w-full resize-none border-b border-[#d6ab5a]/45 bg-transparent py-1.5 text-[13px] text-[#f5e8cb] placeholder:text-[#d6be8f]/55 focus:border-[#ffd873] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="sr-only">Favourite Chapter</span>
                  <select
                    value={favoriteChapter}
                    onChange={(e) => setFavoriteChapter(e.target.value)}
                    className="w-full border-b border-[#d6ab5a]/45 bg-[#090603]/70 py-1.5 text-[12px] text-[#ebd9b3] focus:border-[#ffd873] focus:outline-none"
                  >
                    {STORY_CHAPTERS.slice(0, 7).map((ch) => (
                      <option key={ch.id} value={`CH.${ch.code} — ${ch.title}`} className="bg-[#090603]">
                        CH.{ch.code} — {ch.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {formError ? (
                <p role="alert" className="text-center font-mono text-[10px] text-[#ff8a6b]">
                  {formError}
                </p>
              ) : null}

              <div className="pt-1 text-center">
                <button
                  type="submit"
                  className="border border-[#e0b259]/75 bg-transparent px-8 py-2 font-mono text-[10px] tracking-[0.28em] text-[#f5e4be] uppercase transition-[background-color,color,transform] duration-150 hover:bg-[#e0b259]/20 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd873]"
                >
                  Submit
                </button>
                <p className="mt-1.5 font-mono text-[9px] tracking-[0.16em] text-[#e5d2a4]/85 [text-shadow:0_1px_6px_rgba(0,0,0,0.9)] uppercase">
                  Frontend preview · not stored remotely
                </p>
              </div>
            </form>
          )}
        </div>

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
