"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import {
  COSMOS_CHAPTERS,
  getCosmosChapterIndex,
} from "@/lib/cosmosChapters";
import { useStoryController } from "@/scene/interactions/useStoryController";
import { PrehistoricAudioEngine } from "@/audio/ambientAudio";

gsap.registerPlugin(ScrollTrigger);

const DynamicCosmosCanvas = dynamic(
  () => import("@/scene/JurassicCanvas").then((mod) => mod.JurassicCanvas),
  {
    ssr: false,
    loading: () => <div className="h-full w-full bg-[#030403]" />,
  },
);

const PREDATOR_SPECS: ReadonlyArray<{ label: string; value: string }> = [
  { label: "Bite Force", value: "35–57 kN" },
  { label: "Stereo Vision", value: "55° Overlap" },
  { label: "Skull Length", value: "1.5 m" },
  { label: "Dentition", value: "~60 Replaceable" },
];

function ParticleStarIcon({ lit }: { lit: boolean }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={`h-6 w-6 transition-all duration-200 ${
        lit
          ? "drop-shadow-[0_0_8px_rgba(255,214,102,0.85)]"
          : "opacity-55 group-hover:opacity-95"
      }`}
      aria-hidden="true"
    >
      <path
        d="M14 2.5l3.2 6.8 7.5 1-5.5 5.2 1.4 7.4L14 19.3 7.4 22.9l1.4-7.4L3.3 10.3l7.5-1L14 2.5z"
        fill={lit ? "rgba(255, 214, 102, 0.34)" : "none"}
        stroke={lit ? "#ffd666" : "rgba(240, 229, 206, 0.65)"}
        strokeWidth="1.25"
        strokeDasharray={lit ? "1.6 1.2" : "1.2 2.1"}
        strokeLinecap="round"
      />
      <circle cx="14" cy="13.5" r={lit ? "2" : "1.1"} fill={lit ? "#fff1be" : "#e8d5a8"} />
    </svg>
  );
}

interface SentSummary {
  name: string;
  rating: number;
  favoriteChapter: string;
  message: string;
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
  const [isSending, setIsSending] = useState(false);
  const [sentSummary, setSentSummary] = useState<SentSummary | null>(null);

  useEffect(() => {
    const engine = new PrehistoricAudioEngine();
    audioRef.current = engine;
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

  const handleReflectionSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (rating === 0) {
      setFormError("Select a rating from 1 to 5 stars.");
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

    setIsSending(true);
    setFormError("");
    try {
      const res = await fetch("/api/reflection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: visitorName.trim(),
          rating,
          favoriteChapter,
          message: reviewMessage.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        sent?: boolean;
        error?: string;
      };

      if (!res.ok || !data.sent) {
        setFormError(data.error || "Unable to send reflection email right now.");
        return;
      }

      setSentSummary({
        name: visitorName.trim(),
        rating,
        favoriteChapter,
        message: reviewMessage.trim(),
      });
      stateRef.current.reviewSubmitted = true;
      stateRef.current.starBurstPulse = 1.4;
      audioRef.current?.playPageTurn();
    } catch {
      setFormError("Network error while sending reflection. Please try again.");
    } finally {
      setIsSending(false);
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

  // 8 completely distinct font systems, color palettes & display architectures!
  const renderChapterTypography = () => {
    switch (chapter.index) {
      case 0:
        // 00 — THE EYE: Carved obsidian monument (Cinzel) + amber dread whisper
        return (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[var(--z-content)] px-[var(--gutter-x)] pb-[calc(clamp(1.8rem,4vh,3.2rem)+env(safe-area-inset-bottom))]">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <h1 className="font-[family-name:var(--font-cinzel)] text-[clamp(3.2rem,8.8vw,8.2rem)] leading-[0.82] font-semibold tracking-[0.06em] text-[#f7efdb] [text-shadow:0_6px_38px_rgba(230,155,40,0.28),0_2px_24px_rgba(0,0,0,0.95)] uppercase">
                ENTROPY
              </h1>
              <div className="max-w-[44ch] text-left md:text-right">
                <p className="font-sans text-[clamp(1rem,1.45vw,1.24rem)] leading-[1.45] italic text-[#f8e7c4] md:whitespace-nowrap">
                  It saw you before you reached the clearing.
                </p>
                <p className="mt-2 font-mono text-[11px] tracking-[0.18em] text-[#f5b041] uppercase">
                  Move pointer · Scroll to enter
                </p>
              </div>
            </div>
          </div>
        );

      case 1:
        // 01 — THE LOST WORLD: Soft botanical italic (Fraunces) in sunlit jade -> mint gradient
        return (
          <div className="pointer-events-none absolute inset-x-0 bottom-[calc(clamp(1.8rem,4vh,3rem)+env(safe-area-inset-bottom))] z-[var(--z-content)] px-[var(--gutter-x)] text-center">
            <div className="mx-auto flex max-w-[360px] items-center justify-center gap-3">
              <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-[#6ee7b7]/70" />
              <p className="font-mono text-[11px] tracking-[0.26em] text-[#7cf2b4] uppercase">
                01 · Floodplain Valley
              </p>
              <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-[#6ee7b7]/70" />
            </div>
            <h1 className="mt-1.5 bg-gradient-to-b from-[#eafff2] via-[#8ef0b2] to-[#34c981] bg-clip-text font-[family-name:var(--font-fraunces)] text-[clamp(2.4rem,5.2vw,4.3rem)] leading-[0.98] font-semibold italic text-transparent [filter:drop-shadow(0_4px_22px_rgba(32,180,105,0.28))]">
              The Lost World
            </h1>
            <p className="mx-auto mt-2.5 max-w-[54ch] font-[family-name:var(--font-fraunces)] text-[15.5px] leading-[1.58] text-[#dff5e7]/92">
              {chapter.subtitle}
            </p>
          </div>
        );

      case 2:
        // 02 — FOOTPRINTS: Towering condensed survey display (Bebas Neue) in burnt ochre sandstone
        return (
          <div className="pointer-events-none absolute inset-x-0 bottom-[calc(clamp(2.1rem,4.6vh,3.4rem)+env(safe-area-inset-bottom))] z-[var(--z-content)] px-[var(--gutter-x)]">
            <div className="grid grid-cols-1 items-end gap-5 border-t border-[#f5a147]/55 pt-4 md:grid-cols-12">
              <div className="flex items-stretch gap-4 md:col-span-6">
                <span className="w-[4px] bg-gradient-to-b from-[#ffc266] to-[#b85a14]" aria-hidden="true" />
                <div>
                  <p className="font-mono text-[11px] tracking-[0.24em] text-[#ffb661] uppercase">
                    02 · Trackway · 66.8 Ma · &gt;80 cm Stride
                  </p>
                  <h1 className="mt-0.5 font-[family-name:var(--font-bebas-neue)] text-[clamp(3.2rem,6.8vw,5.8rem)] leading-[0.86] tracking-[0.04em] text-[#ffe8c2] uppercase [text-shadow:0_4px_28px_rgba(235,125,30,0.34)]">
                    Weight Upon Earth
                  </h1>
                </div>
              </div>
              <div className="md:col-span-6 md:pl-8">
                <p className="max-w-[44ch] font-sans text-[16px] leading-[1.6] text-[#f5e3c6]">
                  {chapter.subtitle}
                </p>
              </div>
            </div>
          </div>
        );

      case 3:
        // 03 — THE KING: Regal high-contrast serif (Playfair Display) in crimson -> molten gold gradient
        return (
          <div className="pointer-events-none absolute right-[var(--gutter-x)] bottom-[calc(clamp(2.2rem,5vh,3.6rem)+env(safe-area-inset-bottom))] z-[var(--z-content)] max-w-[490px] text-right">
            <p className="font-mono text-[11px] tracking-[0.28em] text-[#ff8657] uppercase">
              03 · Apex Monarch · 12 m
            </p>
            <h1 className="mt-1 bg-gradient-to-r from-[#ff613d] via-[#ffa947] to-[#ffe07d] bg-clip-text font-[family-name:var(--font-playfair)] text-[clamp(3.1rem,6.6vw,5.6rem)] leading-[0.88] font-bold italic text-transparent [filter:drop-shadow(0_6px_26px_rgba(255,95,45,0.28))]">
              The King
            </h1>
            <div className="ml-auto mt-2.5 h-[2px] w-28 bg-gradient-to-l from-[#ffd166] to-transparent" aria-hidden="true" />
            <p className="ml-auto mt-3 max-w-[40ch] font-[family-name:var(--font-playfair)] text-[15.5px] leading-[1.6] text-[#fcebd5]">
              {chapter.subtitle}
            </p>
          </div>
        );

      case 4:
        // 04 — THE HUNT: Blunt predatory grotesque (Archivo Black) + scientific dossier tucked cleanly left!
        return (
          <div className="pointer-events-none absolute left-[var(--gutter-x)] bottom-[calc(clamp(1.8rem,4vh,3rem)+env(safe-area-inset-bottom))] z-[var(--z-content)] max-w-[440px]">
            <dl className="mb-5 grid max-w-[360px] grid-cols-2 gap-x-5 gap-y-2.5 border-l-2 border-[#ff9447]/65 pl-4">
              {PREDATOR_SPECS.map((spec) => (
                <div key={spec.label}>
                  <dt className="font-mono text-[10px] tracking-[0.18em] text-[#ffb06e]/90 uppercase">
                    {spec.label}
                  </dt>
                  <dd className="mt-0.5 font-[family-name:var(--font-archivo-black)] text-[15px] tracking-[0.01em] text-[#fff5e2]">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="border-t border-[#ff9447]/50 pt-3.5">
              <p className="font-mono text-[11px] tracking-[0.24em] text-[#ff9447] uppercase">
                04 · Predator Profile · Close Range
              </p>
              <h1 className="mt-1 font-[family-name:var(--font-archivo-black)] text-[clamp(2rem,4.1vw,3.3rem)] leading-[0.94] tracking-[-0.02em] text-[#fff1d9] uppercase [text-shadow:0_4px_24px_rgba(255,115,35,0.3)]">
                Within Striking Distance
              </h1>
              <p className="mt-2.5 max-w-[42ch] font-sans text-[15px] leading-[1.55] text-[#f4e4cb]">
                Large olfactory bulbs let Tyrannosaurus track scent miles upwind. Reinforced
                maxillae absorbed crushing torsion while serrated crowns shattered solid bone.
              </p>
            </div>
          </div>
        );

      case 5:
        // 05 — EXTINCTION: Razor-sharp geometric grotesque (Space Grotesk) in incandescent coral -> magenta
        return (
          <div className="pointer-events-none absolute left-[var(--gutter-x)] bottom-[calc(clamp(2.2rem,5vh,3.6rem)+env(safe-area-inset-bottom))] z-[var(--z-content)] max-w-[510px] text-left">
            <p className="inline-block border border-[#ff6bb8]/55 bg-[#2a0b1d]/65 px-2.5 py-0.5 font-mono text-[11px] tracking-[0.24em] text-[#ff8ac8] uppercase">
              05 · K–Pg Boundary · 66.043 Ma
            </p>
            <h1 className="mt-3 bg-gradient-to-r from-[#ffcf70] via-[#ff8066] to-[#ff5cb0] bg-clip-text font-[family-name:var(--font-space-grotesk)] text-[clamp(2.4rem,5.2vw,4.35rem)] leading-[0.92] font-bold tracking-[-0.03em] text-transparent uppercase [filter:drop-shadow(0_4px_26px_rgba(255,75,160,0.3))]">
              The Sky Turns to Ash
            </h1>
            <p className="mt-3 max-w-[44ch] font-[family-name:var(--font-space-grotesk)] text-[15.5px] leading-[1.58] text-[#f8dfec]">
              {chapter.subtitle}
            </p>
          </div>
        );

      case 6:
        // 06 — WHAT REMAINS: Archival museum plate (Instrument Serif) in chalk ivory & mineral slate
        return (
          <div className="pointer-events-none absolute inset-x-0 bottom-[calc(clamp(2rem,4.5vh,3.2rem)+env(safe-area-inset-bottom))] z-[var(--z-content)] px-[var(--gutter-x)]">
            <div className="flex flex-col justify-between gap-4 border-t border-[#cbd5d3]/38 pt-4 md:flex-row md:items-end">
              <div>
                <p className="font-mono text-[11px] tracking-[0.22em] text-[#b4c4c2] uppercase">
                  Cat. No. ENT-06 · Hell Creek Formation
                </p>
                <h1 className="mt-0.5 font-[family-name:var(--font-instrument-serif)] text-[clamp(2.6rem,5.4vw,4.5rem)] leading-[0.92] italic text-[#f2ece0] [text-shadow:0_2px_20px_rgba(180,196,194,0.18)]">
                  Stone Keeps the Record
                </h1>
              </div>
              <p className="max-w-[44ch] border-l border-[#cbd5d3]/30 pl-5 font-[family-name:var(--font-instrument-serif)] text-[18px] leading-[1.45] text-[#e6e0d2]">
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
      {/* Restrained header tinted softly to active chapter accent */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-header)] flex items-center justify-between px-[var(--gutter-x)] pt-[calc(var(--gutter-y)+env(safe-area-inset-top))]">
        <span
          translate="no"
          className={`font-[family-name:var(--font-cinzel)] text-[16px] font-semibold tracking-[0.26em] uppercase transition-all duration-300 ${
            chapter.index === 0 ? "opacity-0" : "opacity-100"
          }`}
          style={{ color: chapter.index === 0 ? "#f4ecda" : chapter.accentHex }}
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
        <div className="absolute inset-0 z-[var(--z-scene)]">
          <DynamicCosmosCanvas
            stateRef={stateRef}
            onDragStart={startDrag}
            onDragEnd={endDrag}
            onPointerLeave={handlePointerLeave}
            onFootstepThump={handleFootstepThump}
          />
        </div>

        {/* Soft protective edge scrim for crisp typography legibility */}
        {!isReflection ? (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[var(--z-scrim)] h-[38vh]"
            style={{
              background:
                "linear-gradient(0deg, rgba(3,4,3,0.92) 0%, rgba(3,4,3,0.52) 52%, rgba(3,4,3,0) 100%)",
            }}
            aria-hidden="true"
          />
        ) : null}

        {renderChapterTypography()}

        {/* 07 — REFLECTION: Particle-styled form sending real email via Resend (/api/reflection) */}
        {isReflection ? (
          <div className="pointer-events-none absolute inset-0 z-[var(--z-content)] flex items-center justify-center px-5 pt-20 pb-8">
            <div className="particle-card pointer-events-auto relative w-full max-w-[492px] rounded-[2px] px-7 py-7 text-[#f5eedd]">
              {/* Particle corner reticle dots */}
              <span className="pointer-events-none absolute top-2 left-2 h-1.5 w-1.5 rounded-full bg-[#ffd666] shadow-[0_0_8px_#ffd666]" aria-hidden="true" />
              <span className="pointer-events-none absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-[#ffd666] shadow-[0_0_8px_#ffd666]" aria-hidden="true" />
              <span className="pointer-events-none absolute bottom-2 left-2 h-1.5 w-1.5 rounded-full bg-[#ffd666] shadow-[0_0_8px_#ffd666]" aria-hidden="true" />
              <span className="pointer-events-none absolute bottom-2 right-2 h-1.5 w-1.5 rounded-full bg-[#ffd666] shadow-[0_0_8px_#ffd666]" aria-hidden="true" />

              {sentSummary ? (
                <div className="space-y-4 py-4 text-center">
                  <p className="font-mono text-[11px] font-medium tracking-[0.26em] text-[#ffd666] uppercase">
                    Transmission Sent
                  </p>
                  <div className="particle-rule-x mx-auto w-32" aria-hidden="true" />
                  <h2 className="bg-gradient-to-r from-[#fff3cc] to-[#e6b34c] bg-clip-text font-[family-name:var(--font-syne)] text-[clamp(1.9rem,4vw,2.5rem)] leading-tight font-bold text-transparent">
                    Thank you, {sentSummary.name}.
                  </h2>
                  <p className="font-mono text-[11px] tracking-[0.18em] text-[#ebd9ad] uppercase">
                    {sentSummary.rating} / 5 Stars · {sentSummary.favoriteChapter}
                  </p>
                  <p className="mx-auto max-w-[38ch] font-sans text-[16px] leading-[1.6] italic text-[#f2ead8]">
                    “{sentSummary.message}”
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSentSummary(null);
                      setVisitorName("");
                      setReviewMessage("");
                      setRating(0);
                      stateRef.current.selectedRating = 0;
                    }}
                    className="mt-3 border border-dotted border-[#ffd666]/80 bg-[#ffd666]/10 px-7 py-2.5 font-mono text-[11px] font-medium tracking-[0.2em] text-[#fff1cc] uppercase transition-colors hover:bg-[#ffd666]/22 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd666]"
                  >
                    Write Another
                  </button>
                </div>
              ) : (
                <form onSubmit={handleReflectionSubmit} noValidate className="space-y-4">
                  <div className="text-center">
                    <p className="font-mono text-[11px] tracking-[0.28em] text-[#ffd666] uppercase">
                      07 · Transmission
                    </p>
                    <h2 className="mt-1.5 bg-gradient-to-b from-[#fff8e0] via-[#ffd978] to-[#c99536] bg-clip-text font-[family-name:var(--font-syne)] text-[clamp(1.9rem,3.8vw,2.55rem)] leading-[1.04] font-bold tracking-[-0.02em] text-transparent">
                      Leave Your Mark
                    </h2>
                    <div className="particle-rule-x mx-auto mt-3 w-40" aria-hidden="true" />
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
                        className={`group flex h-10 w-10 items-center justify-center rounded-full border border-dotted transition-all duration-150 hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd666] ${
                          rating >= star
                            ? "border-[#ffd666] bg-[#ffd666]/14 shadow-[0_0_16px_rgba(255,214,102,0.28)]"
                            : "border-[#f0e5ce]/30 hover:border-[#ffd666]/75"
                        }`}
                      >
                        <ParticleStarIcon lit={rating >= star} />
                      </button>
                    ))}
                  </fieldset>

                  <div className="space-y-3.5 pt-1">
                    <label className="block">
                      <span className="mb-1 block font-mono text-[10.5px] tracking-[0.2em] text-[#ffd978]/90 uppercase">
                        · Name
                      </span>
                      <input
                        type="text"
                        value={visitorName}
                        onChange={(e) => setVisitorName(e.target.value)}
                        autoComplete="name"
                        placeholder="Your name"
                        className="particle-input w-full px-1 py-2 font-[family-name:var(--font-syne)] text-[15px] text-[#fff6e0] placeholder:text-[#d6c294]/45 focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="mb-1 block font-mono text-[10.5px] tracking-[0.2em] text-[#ffd978]/90 uppercase">
                        · Reflection
                      </span>
                      <textarea
                        rows={2}
                        value={reviewMessage}
                        onChange={(e) => setReviewMessage(e.target.value)}
                        placeholder="What lingered from your passage?"
                        className="particle-input w-full resize-none px-1 py-2 font-sans text-[15.5px] text-[#fff6e0] placeholder:text-[#d6c294]/45 focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="mb-1 block font-mono text-[10.5px] tracking-[0.2em] text-[#ffd978]/90 uppercase">
                        · Favourite Chapter
                      </span>
                      <select
                        value={favoriteChapter}
                        onChange={(e) => setFavoriteChapter(e.target.value)}
                        className="particle-input w-full bg-[#090709]/85 px-1 py-2 font-[family-name:var(--font-syne)] text-[14px] text-[#fff0c8] focus:outline-none"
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
                    <p role="alert" className="text-center font-mono text-[11.5px] leading-relaxed text-[#ff9378]">
                      {formError}
                    </p>
                  ) : null}

                  <div className="pt-2 text-center">
                    <button
                      type="submit"
                      disabled={isSending}
                      className="relative inline-flex items-center justify-center gap-2 border border-dotted border-[#ffd666]/85 bg-[radial-gradient(circle_at_center,rgba(255,214,102,0.22),rgba(255,214,102,0.06)_70%)] px-10 py-2.5 font-[family-name:var(--font-syne)] text-[12px] font-semibold tracking-[0.22em] text-[#fff4d4] uppercase shadow-[0_0_24px_rgba(255,204,80,0.18)] transition-all hover:bg-[#ffd666]/24 hover:shadow-[0_0_28px_rgba(255,214,102,0.34)] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd666]"
                    >
                      <span className="h-1 w-1 rounded-full bg-[#ffe699]" aria-hidden="true" />
                      <span>{isSending ? "Sending…" : "Send Reflection"}</span>
                      <span className="h-1 w-1 rounded-full bg-[#ffe699]" aria-hidden="true" />
                    </button>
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
