export function StaticStorybookFallback() {
  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[var(--earth-abyss)] px-6"
      role="img"
      aria-label="Illustrated ancient leather book emblem representing ENTROPY: The Lost Age."
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 44%, rgba(224, 164, 82, 0.16) 0%, rgba(9, 11, 8, 0) 58%)",
        }}
      />
      <svg viewBox="0 0 420 560" className="w-[min(70vw,320px)]" aria-hidden="true">
        <rect
          x="36"
          y="24"
          width="348"
          height="512"
          rx="8"
          fill="#21170f"
          stroke="#cf9b53"
          strokeWidth="2.5"
        />
        <rect
          x="56"
          y="44"
          width="308"
          height="472"
          fill="none"
          stroke="rgba(207, 155, 83, 0.45)"
          strokeWidth="1"
        />
        <circle cx="210" cy="312" r="76" fill="none" stroke="rgba(224, 180, 108, 0.65)" strokeWidth="1.8" />
        <text
          x="210"
          y="160"
          textAnchor="middle"
          fill="#e3bb79"
          fontFamily="Georgia, serif"
          fontSize="36"
          letterSpacing="6"
        >
          ENTROPY
        </text>
        <text
          x="210"
          y="196"
          textAnchor="middle"
          fill="rgba(228, 192, 132, 0.8)"
          fontFamily="Georgia, serif"
          fontStyle="italic"
          fontSize="18"
        >
          The Lost Age
        </text>
      </svg>
    </div>
  );
}
