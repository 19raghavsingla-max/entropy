export interface StoryChapter {
  index: number;
  code: string;
  id: string;
  title: string;
  subtitle: string;
  eraNote: string;
  start: number;
  end: number;
  anchor: number;
}

export const STORY_CHAPTERS: ReadonlyArray<StoryChapter> = [
  {
    index: 0,
    code: "ACT I",
    id: "the-folio",
    title: "The Lost Age",
    subtitle: "An ancient chronicle rests in darkness. Scroll to unfold the world inside.",
    eraNote: "FOLIO I · CLOSED",
    start: 0.0,
    end: 0.14,
    anchor: 0.0,
  },
  {
    index: 1,
    code: "ACT II",
    id: "the-unfolding",
    title: "The Unfolding",
    subtitle: "Layered paper ridges, ferns, and ancient horizons rise from the center crease.",
    eraNote: "POP-UP · MECHANISM",
    start: 0.14,
    end: 0.32,
    anchor: 0.23,
  },
  {
    index: 2,
    code: "ACT III",
    id: "particle-forest",
    title: "A Forest of Light",
    subtitle: "Twenty-eight thousand illuminated points trace canopies, ferns, and tracks.",
    eraNote: "68 MYA · STIPPLE WORLD",
    start: 0.32,
    end: 0.52,
    anchor: 0.42,
  },
  {
    index: 3,
    code: "ACT IV",
    id: "assembly",
    title: "The Silhouette Forms",
    subtitle: "Memory condenses from the clearing into the exact form of the predator.",
    eraNote: "TYRANNOSAURUS REX · 28K PTS",
    start: 0.52,
    end: 0.72,
    anchor: 0.62,
  },
  {
    index: 4,
    code: "ACT V",
    id: "sovereign",
    title: "The King Emerges",
    subtitle: "Light hardens into bone, scale, and breath above the unfolded pages.",
    eraNote: "LIVING SOVEREIGN · POC",
    start: 0.72,
    end: 1.0,
    anchor: 0.88,
  },
] as const;

export interface StoryControlState {
  /** Shared continuous scroll progress [0, 1] written by GSAP ScrollTrigger */
  scrollTarget: number;
  scrollCurrent: number;

  /** Pointer position normalized in [-1, 1] */
  pointerX: number;
  pointerY: number;
  smoothPointerX: number;
  smoothPointerY: number;
  pointerVelocity: number;

  /** Optional subtle user camera look offset from drag or arrow keys */
  lookTargetX: number;
  lookTargetY: number;
  lookCurrentX: number;
  lookCurrentY: number;
  isDragging: boolean;
  lastDragX: number;
  lastDragY: number;

  /** Continuous time accumulator paused when motionPaused or reducedMotion is active */
  elapsedTime: number;

  /** Pulse [0, 1] triggered by optional roar button or ground thump */
  roarPulse: number;
  thumpPulse: number;
  nextThumpTime: number;

  /** Accessibility / playback flags */
  motionPaused: boolean;
  reducedMotion: boolean;
  soundEnabled: boolean;

  /** Active chapter tracking (used only to trigger discrete side effects) */
  activeChapter: number;
}

export function createInitialStoryState(): StoryControlState {
  return {
    scrollTarget: 0,
    scrollCurrent: 0,

    pointerX: 0,
    pointerY: 0,
    smoothPointerX: 0,
    smoothPointerY: 0,
    pointerVelocity: 0,

    lookTargetX: 0,
    lookTargetY: 0,
    lookCurrentX: 0,
    lookCurrentY: 0,
    isDragging: false,
    lastDragX: 0,
    lastDragY: 0,

    elapsedTime: 0,
    roarPulse: 0,
    thumpPulse: 0,
    nextThumpTime: 1.8,

    motionPaused: false,
    reducedMotion: false,
    soundEnabled: false,
    activeChapter: 0,
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export function getChapterIndexForProgress(progress: number): number {
  for (let i = STORY_CHAPTERS.length - 1; i >= 0; i -= 1) {
    if (progress >= STORY_CHAPTERS[i].start) {
      return i;
    }
  }
  return 0;
}
