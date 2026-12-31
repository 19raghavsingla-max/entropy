"use client";

import { useEffect, useRef, useState } from "react";
import { STORY_CHAPTERS } from "@/lib/storyChapters";

interface StorybookHeaderProps {
  activeChapter: number;
  soundEnabled: boolean;
  onSoundToggle: () => void;
  onJumpToChapter: (anchor: number) => void;
}

export function StorybookHeader({
  activeChapter,
  soundEnabled,
  onSoundToggle,
  onJumpToChapter,
}: StorybookHeaderProps) {
  const [indexOpen, setIndexOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!indexOpen) return;

    const firstBtn = drawerRef.current?.querySelector<HTMLButtonElement>("button[data-chapter]");
    firstBtn?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIndexOpen(false);
        toggleRef.current?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [indexOpen]);

  const current = STORY_CHAPTERS[activeChapter] ?? STORY_CHAPTERS[0];

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-header)] px-[var(--gutter-x)] pt-[calc(var(--gutter-y)+env(safe-area-inset-top))]">
        <div className="pointer-events-auto flex items-center justify-between border-b border-[var(--rule-hairline)] pb-3.5">
          <div className="flex min-w-0 items-center gap-3.5">
            <button
              type="button"
              translate="no"
              onClick={() => onJumpToChapter(0)}
              className="font-serif text-[20px] font-semibold tracking-[0.22em] text-[var(--bone-ivory)] uppercase transition-opacity duration-200 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--amber-bright)]"
            >
              ENTROPY
            </button>
            <span className="hidden h-3 w-px bg-[var(--rule-hairline)] sm:block" aria-hidden="true" />
            <span className="hidden font-mono text-[10px] tracking-[0.2em] text-[var(--amber-glow)] uppercase sm:inline">
              {current.code} · {current.title}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSoundToggle}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? "Mute ambient sound" : "Enable ambient sound"}
              className="flex h-9 items-center gap-2 border border-[var(--rule-hairline)] bg-[var(--surface-control)] px-3 font-mono text-[10px] tracking-[0.18em] text-[var(--parchment-cream)] uppercase backdrop-blur-sm transition-[border-color,color,transform] duration-150 ease-[var(--ease-press)] hover:border-[var(--rule-strong)] hover:text-[var(--amber-bright)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--amber-bright)]"
            >
              <span
                className={`block h-1.5 w-1.5 rounded-full ${
                  soundEnabled ? "bg-[var(--amber-bright)]" : "bg-[var(--ink-muted)]"
                }`}
                aria-hidden="true"
              />
              <span>{soundEnabled ? "Sound On" : "Sound Off"}</span>
            </button>

            <button
              ref={toggleRef}
              type="button"
              aria-expanded={indexOpen}
              aria-controls="entropy-chapter-index"
              onClick={() => setIndexOpen((prev) => !prev)}
              className="h-9 border border-[var(--rule-hairline)] bg-[var(--surface-control)] px-3.5 font-mono text-[10px] tracking-[0.18em] text-[var(--parchment-cream)] uppercase backdrop-blur-sm transition-[border-color,color,transform] duration-150 ease-[var(--ease-press)] hover:border-[var(--rule-strong)] hover:text-[var(--amber-bright)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--amber-bright)]"
            >
              {indexOpen ? "Close" : "Chapters"}
            </button>
          </div>
        </div>
      </header>

      {indexOpen ? (
        <div
          id="entropy-chapter-index"
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Storybook chapters"
          className="fixed inset-0 z-[var(--z-drawer)] flex flex-col justify-between bg-[var(--surface-drawer)] px-[var(--gutter-x)] py-[calc(var(--gutter-y)+env(safe-area-inset-top))] backdrop-blur-sm overscroll-contain"
        >
          <div className="flex items-center justify-between border-b border-[var(--rule-hairline)] pb-4">
            <span className="font-mono text-[10px] tracking-[0.22em] text-[var(--amber-glow)] uppercase">
              The Lost Age — Chapter Index
            </span>
            <button
              type="button"
              onClick={() => {
                setIndexOpen(false);
                toggleRef.current?.focus();
              }}
              className="h-9 border border-[var(--rule-strong)] px-3.5 font-mono text-[10px] tracking-[0.18em] text-[var(--bone-ivory)] uppercase transition-transform duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--amber-bright)]"
            >
              Close
            </button>
          </div>

          <nav aria-label="Chapters" className="my-auto grid max-w-2xl gap-2.5">
            {STORY_CHAPTERS.map((ch) => {
              const isActive = ch.index === activeChapter;
              return (
                <button
                  key={ch.id}
                  type="button"
                  data-chapter={ch.id}
                  onClick={() => {
                    setIndexOpen(false);
                    onJumpToChapter(ch.anchor);
                    toggleRef.current?.focus();
                  }}
                  className="group flex items-baseline gap-5 border-b border-[var(--rule-hairline)] py-3 text-left transition-colors duration-200 hover:border-[var(--rule-strong)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--amber-bright)]"
                >
                  <span className="font-mono text-[10px] tracking-[0.2em] text-[var(--amber-glow)]">
                    {ch.code}
                  </span>
                  <span
                    className={`font-serif text-[clamp(1.4rem,3vw,2.25rem)] leading-none tracking-[-0.01em] transition-colors ${
                      isActive
                        ? "italic text-[var(--amber-bright)]"
                        : "text-[var(--bone-ivory)] group-hover:text-[var(--amber-bright)]"
                    }`}
                  >
                    {ch.title}
                  </span>
                </button>
              );
            })}
          </nav>

          <p className="font-mono text-[10px] tracking-[0.18em] text-[var(--ink-muted)] uppercase">
            T-Rex sculpt attribution: pirero (via code4fukui/glb-viewer, MIT) · Press Esc to close
          </p>
        </div>
      ) : null}
    </>
  );
}
