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

const DynamicJurassicCanvas = dynamic(
  () => import("@/scene/JurassicCanvas").then((mod) => mod.JurassicCanvas),
  {
    ssr: false,
    loading: () => <div className="h-full w-full bg-[#050403]" />,
  },
);

const ANATOMY_OPTIONS: ReadonlyArray<{ id: AnatomyRegion; label: string; note: string }> = [
  { id: "all", label: "Full Form", note: "45,000 volumetric stipples forming complete T-Rex anatomy." },
  { id: "skull", label: "Skull & Jaws", note: "50–60 serrated teeth and deep binocular orbits for depth perception." },
  { id: "torso", label: "Spine & Ribcage", note: "Massive barrel chest anchored for balancing a ~12 m predator." },
  { id: "limbs", label: "Limbs & Tail", note: "Long rigid tail counterbalanced powerful hind legs and small two-fingered arms." },
];

export function JurassicExperience() {
  const containerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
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

  const handleStarSelect = (star: number) => {
    setRating(star);
    stateRef.current.starBurstPulse = 1.0;
    setFormError("");
  };

  const handleReviewSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (rating === 0) {
      setFormError("Select a star rating before inscribing the final page.");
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
    stateRef.current.starBurstPulse = 1.35;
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
            progressBarRef.current.style.transform = `scaleX(${Math.max(0.012, p)})`;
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
  const isReviewPage = activeChapter === 7;
  const activeAnatomyNote = ANATOMY_OPTIONS.find((o) => o.id === anatomy)?.note ?? "";

  return (
    <div ref={containerRef} className="relative h-[820vh] w-full bg-[#050403]">
      <header className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-header)] flex items-center justify-between px-[var(--gutter-x)] pt-[calc(var(--gutter-y)+env(safe-area-inset-top))]">
        <span
          translate="no"
          className="font-serif text-[17px] font-medium tracking-[0.26em] text-[var(--bone-ivory)]/85 uppercase"
        >
          ENTROPY
        </span>

        <button
          type="button"
          onClick={handleSoundToggle}
          aria-pressed={soundEnabled}
          className="pointer-events-auto flex items-center gap-2 font-mono text-[10px] tracking-[0.22em] text-[var(--parchment-cream)]/80 uppercase transition-colors hover:text-[var(--amber-bright)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--amber-bright)]"
        >
          <span
            className="block h-1.5 w-1.5 rounded-full transition-colors"
            style={{ backgroundColor: soundEnabled ? chapter.accentHex : "rgba(255,255,255,0.3)" }}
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
          <DynamicJurassicCanvas
            stateRef={stateRef}
            onDragStart={startDrag}
            onDragEnd={endDrag}
            onPointerLeave={handlePointerLeave}
            onFootstepThump={handleFootstepThump}
          />
        </div>

        {!isReviewPage ? (
          <>
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 z-[var(--z-scrim)] h-[46vh]"
              style={{
                background:
                  "linear-gradient(0deg, rgba(6,5,4,0.88) 0%, rgba(6,5,4,0.48) 44%, rgba(6,5,4,0) 100%)",
              }}
              aria-hidden="true"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[var(--z-content)] px-[var(--gutter-x)] pb-[calc(clamp(2.2rem,5vh,3.4rem)+env(safe-area-inset-bottom))]">
            <div className="max-w-[600px]">
              <p
                className="mb-2 font-mono text-[10px] tracking-[0.24em] uppercase transition-colors duration-500"
                style={{ color: chapter.accentHex }}
              >
                {chapter.code} — {chapter.eraNote}
              </p>
              <h1 className="font-serif text-[clamp(2.3rem,5.8vw,4.8rem)] leading-[0.95] font-normal tracking-[-0.02em] text-[var(--bone-ivory)] [text-wrap:balance]">
                {chapter.index === 0 || chapter.index === 6 ? (
                  <span className="italic">{chapter.title}</span>
                ) : (
                  chapter.title
                )}
              </h1>
              <p className="mt-3 max-w-[46ch] text-[clamp(0.84rem,1.15vw,0.96rem)] leading-[1.58] font-light text-[var(--parchment-cream)]/85">
                {chapter.subtitle}
              </p>

              {activeChapter === 4 ? (
                <div className="pointer-events-auto mt-4 space-y-2">
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Anatomical layer selector">
                    {ANATOMY_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleAnatomySelect(opt.id)}
                        aria-pressed={anatomy === opt.id}
                        className={`border px-3 py-1.5 font-mono text-[10px] tracking-[0.16em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--amber-bright)] ${
                          anatomy === opt.id
                            ? "border-[var(--amber-bright)] bg-[var(--amber-glow)]/20 text-[var(--amber-bright)]"
                            : "border-[var(--rule-hairline)] bg-black/30 text-[var(--parchment-cream)]/80 hover:border-[var(--rule-strong)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <p className="font-mono text-[10px] tracking-[0.12em] text-[var(--parchment-aged)]">
                    {activeAnatomyNote}
                  </p>
                </div>
              ) : null}
            </div>
          </div>
          </>
        ) : (
          <div className="absolute inset-0 z-[var(--z-content)] flex items-center justify-center px-5 py-16">
            <div
              className="w-full max-w-[480px] rounded-[2px] border border-[#9e7c44]/45 bg-[#d9c8a3]/95 p-6 text-[#231910] shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xs sm:p-8"
              style={{ transform: "perspective(1100px) rotateX(4deg)" }}
            >
              {submitted ? (
                <div className="py-6 text-center">
                  <div
                    className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#8e672b] font-serif text-2xl text-[#6e4c19]"
                    aria-hidden="true"
                  >
                    ✦
                  </div>
                  <h2 className="font-serif text-[clamp(1.75rem,3.6vw,2.35rem)] leading-tight italic text-[#1f150c]">
                    Thank You, {visitorName}.
                  </h2>
                  <p className="mt-2 font-mono text-[10px] tracking-[0.2em] text-[#6d5228] uppercase">
                    {rating} / 5 Stars · {favoriteChapter}
                  </p>
                  <p className="mt-4 text-[13px] leading-[1.6] text-[#3a2c1e]">
                    Your note has been composed inside this folio preview. Because no backend
                    database is connected, entries are not saved to a server.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} noValidate className="space-y-4">
                  <div className="border-b border-[#8d6d3b]/35 pb-3">
                    <p className="font-mono text-[9px] tracking-[0.24em] text-[#6f5328] uppercase">
                      Closing Leaf · Frontend Preview
                    </p>
                    <h2 className="mt-1 font-serif text-[clamp(1.45rem,3vw,2rem)] leading-[1.08] font-medium tracking-[-0.01em] text-[#1c130b] uppercase">
                      Your Impression of the Lost Age
                    </h2>
                  </div>

                  <fieldset>
                    <legend className="mb-1.5 font-mono text-[10px] tracking-[0.18em] text-[#5e4621] uppercase">
                      Rating
                    </legend>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => handleStarSelect(star)}
                          aria-label={`Rate ${star} out of 5 stars`}
                          aria-pressed={rating >= star}
                          className={`text-2xl leading-none transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6e4c19] ${
                            rating >= star ? "text-[#9a6318]" : "text-[#9f8a65]/65"
                          }`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <div>
                    <label
                      htmlFor="entropy-name"
                      className="mb-1 block font-mono text-[10px] tracking-[0.18em] text-[#5e4621] uppercase"
                    >
                      Name
                    </label>
                    <input
                      id="entropy-name"
                      type="text"
                      value={visitorName}
                      onChange={(e) => setVisitorName(e.target.value)}
                      autoComplete="name"
                      placeholder="Your name…"
                      className="w-full border-b border-[#8d6d3b]/55 bg-transparent py-1.5 text-[14px] text-[#1c130b] placeholder:text-[#7c6642]/70 focus:border-[#4b3311] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="entropy-fav"
                      className="mb-1 block font-mono text-[10px] tracking-[0.18em] text-[#5e4621] uppercase"
                    >
                      Favourite Chapter (Optional)
                    </label>
                    <select
                      id="entropy-fav"
                      value={favoriteChapter}
                      onChange={(e) => setFavoriteChapter(e.target.value)}
                      className="w-full border-b border-[#8d6d3b]/55 bg-[#d9c8a3] py-1.5 text-[13px] text-[#1c130b] focus:border-[#4b3311] focus:outline-none"
                    >
                      {STORY_CHAPTERS.slice(0, 7).map((ch) => (
                        <option key={ch.id} value={`CH.${ch.code} — ${ch.title}`}>
                          CH.{ch.code} — {ch.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="entropy-message"
                      className="mb-1 block font-mono text-[10px] tracking-[0.18em] text-[#5e4621] uppercase"
                    >
                      Impression
                    </label>
                    <textarea
                      id="entropy-message"
                      rows={3}
                      value={reviewMessage}
                      onChange={(e) => setReviewMessage(e.target.value)}
                      placeholder="What lingered after the last light…"
                      className="w-full resize-none border-b border-[#8d6d3b]/55 bg-transparent py-1.5 text-[14px] text-[#1c130b] placeholder:text-[#7c6642]/70 focus:border-[#4b3311] focus:outline-none"
                    />
                  </div>

                  {formError ? (
                    <p role="alert" className="font-mono text-[10px] text-[#8d2c1b]">
                      {formError}
                    </p>
                  ) : null}

                  <button
                    type="submit"
                    className="w-full border border-[#6e4c19] bg-[#2a1d11] py-2.5 font-mono text-[10px] tracking-[0.24em] text-[#efe2c4] uppercase transition-[background-color,transform] duration-150 hover:bg-[#3e2a17] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6e4c19]"
                  >
                    Inscribe Folio (Preview Only)
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        <div
          className="pointer-events-none fixed inset-x-0 bottom-0 z-[var(--z-header)] h-[2px] bg-white/10"
          aria-hidden="true"
        >
          <span
            ref={progressBarRef}
            className="block h-full w-full origin-left transition-colors duration-500"
            style={{ transform: "scaleX(0.012)", backgroundColor: chapter.accentHex }}
          />
        </div>
      </main>
    </div>
  );
}
