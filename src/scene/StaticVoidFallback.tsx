export function StaticVoidFallback() {
  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[var(--void-obsidian)]"
      role="img"
      aria-label="Monochrome geometric interlocking frame silhouette representing the Entropy monolith sculpture."
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 64% 46%, rgba(201, 205, 212, 0.09) 0%, rgba(5, 5, 6, 0) 56%)",
        }}
      />
      <svg
        viewBox="0 0 600 600"
        className="w-[min(78vw,560px)] md:translate-x-[14%]"
        aria-hidden="true"
      >
        <g
          fill="none"
          stroke="rgba(220, 224, 230, 0.5)"
          strokeWidth="1.2"
          transform="rotate(-14 300 300)"
        >
          <path d="M150 150 H390 V210 H210 V390 H330 V450 H150 Z" fill="rgba(220, 224, 230, 0.08)" />
          <path d="M270 110 H430 V410 H290 V350 H370 V170 H270 Z" fill="rgba(168, 174, 183, 0.14)" />
          <polygon points="240,220 355,250 325,355 210,320" fill="rgba(244, 245, 247, 0.18)" />
          <line x1="120" y1="300" x2="480" y2="300" stroke="rgba(255,255,255,0.12)" />
          <circle cx="300" cy="300" r="228" stroke="rgba(255,255,255,0.08)" strokeDasharray="120 90 180 70" />
        </g>
      </svg>
    </div>
  );
}
