"use client";

interface ScrollIndicatorProps {
  visible: boolean;
  reducedMotion: boolean;
}

export function ScrollIndicator({ visible, reducedMotion }: ScrollIndicatorProps) {
  return (
    <div
      className="pointer-events-none flex items-center gap-3 font-mono text-[10px] tracking-[0.22em] text-[var(--parchment-cream)]/80 uppercase transition-opacity duration-300"
      style={{ opacity: visible ? 1 : 0 }}
      aria-hidden="true"
    >
      <span className="relative block h-8 w-px overflow-hidden bg-[var(--rule-hairline)]">
        <span
          className={
            reducedMotion
              ? "block h-4 w-full bg-[var(--amber-glow)]"
              : "entropy-scroll-tick block h-4 w-full bg-[var(--amber-glow)]"
          }
        />
      </span>
      <span className="hidden sm:inline">Scroll</span>
    </div>
  );
}
