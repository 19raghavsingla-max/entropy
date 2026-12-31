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
    code: "CH.00",
    id: "cover",
    title: "The Lost Age",
    subtitle: "Everything that exists is temporary. Scroll to open the chronicle.",
    eraNote: "ENTROPY / FOLIO I",
    start: 0.0,
    end: 0.14,
    anchor: 0.0,
  },
  {
    index: 1,
    code: "CH.01",
    id: "world-before-us",
    title: "A World Before Us",
    subtitle: "Vast fern forests rose through mist and slanted amber light.",
    eraNote: "68 MYA · LATE CRETACEOUS",
    start: 0.14,
    end: 0.3,
    anchor: 0.21,
  },
  {
    index: 2,
    code: "CH.02",
    id: "footsteps",
    title: "Footsteps in the Earth",
    subtitle: "Long before sight, the wet ground remembers immense weight.",
    eraNote: "HELL CREEK · FLOODPLAIN",
    start: 0.3,
    end: 0.44,
    anchor: 0.37,
  },
  {
    index: 3,
    code: "CH.03",
    id: "the-king",
    title: "The King Emerges",
    subtitle: "Scale measured in silence, dappled canopy, and steady breath.",
    eraNote: "TYRANNOSAURUS REX",
    start: 0.44,
    end: 0.62,
    anchor: 0.53,
  },
  {
    index: 4,
    code: "CH.04",
    id: "eye-of-the-predator",
    title: "Eye of the Predator",
    subtitle: "For one quiet breath, sixty-eight million years stare back.",
    eraNote: "CLOSE ENCOUNTER",
    start: 0.62,
    end: 0.76,
    anchor: 0.69,
  },
  {
    index: 5,
    code: "CH.05",
    id: "the-last-light",
    title: "The Last Light",
    subtitle: "When the distant horizon flared bright, the canopy fell still.",
    eraNote: "66 MYA · K–PG BOUNDARY",
    start: 0.76,
    end: 0.88,
    anchor: 0.82,
  },
  {
    index: 6,
    code: "CH.06",
    id: "what-remains",
    title: "Even the Giants Become History.",
    subtitle: "Bone turns to stone. The chronicle closes. Something always remains.",
    eraNote: "EPILOGUE · DEEP TIME",
    start: 0.88,
    end: 1.0,
    anchor: 0.96,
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
