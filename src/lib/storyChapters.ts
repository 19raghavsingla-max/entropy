export type AnatomyRegion = "all" | "skull" | "torso" | "limbs";

export interface StoryChapter {
  index: number;
  code: string;
  id: string;
  title: string;
  subtitle: string;
  eraNote: string;
  paletteLabel: string;
  accentHex: string;
  start: number;
  end: number;
  anchor: number;
}

export const STORY_CHAPTERS: ReadonlyArray<StoryChapter> = [
  {
    index: 0,
    code: "00",
    id: "the-lost-age",
    title: "The Lost Age",
    subtitle:
      "Spanning roughly 252 to 66 million years ago, the Mesozoic Era shaped the rise and fall of non-avian dinosaurs. Scroll to open the chronicle.",
    eraNote: "MESOZOIC ERA · FOLIO I",
    paletteLabel: "Antique Gold · Umber",
    accentHex: "#e0ad58",
    start: 0.0,
    end: 0.12,
    anchor: 0.0,
  },
  {
    index: 1,
    code: "01",
    id: "the-ancient-world",
    title: "The Ancient World",
    subtitle:
      "Warm Late Cretaceous floodplains supported towering conifers, ferns, and cycads. Fossilized pollen and leaf impressions preserve these vanished canopies.",
    eraNote: "68 MYA · ECOSYSTEMS",
    paletteLabel: "Emerald · Amber",
    accentHex: "#55c27f",
    start: 0.12,
    end: 0.26,
    anchor: 0.19,
  },
  {
    index: 2,
    code: "02",
    id: "giants-walked-here",
    title: "Giants Walked Here",
    subtitle:
      "Preserved theropod tracks—some exceeding 70–85 cm in length—record direct evidence of posture and stride. Exact running speeds remain debated.",
    eraNote: "TRACE FOSSILS · TRACKWAYS",
    paletteLabel: "Ochre · Bronze",
    accentHex: "#e09446",
    start: 0.26,
    end: 0.4,
    anchor: 0.33,
  },
  {
    index: 3,
    code: "03",
    id: "the-king-emerges",
    title: "The King Emerges",
    subtitle:
      "Large adult Tyrannosaurus rex specimens reached about 12 meters long. Forward-facing orbits indicate keen binocular vision; move pointer or click jaw.",
    eraNote: "TYRANNOSAURUS REX",
    paletteLabel: "Crimson · Burnt Orange",
    accentHex: "#e05b3a",
    start: 0.4,
    end: 0.56,
    anchor: 0.48,
  },
  {
    index: 4,
    code: "04",
    id: "inside-the-predator",
    title: "Inside the Predator",
    subtitle:
      "With 50 to 60 serrated teeth and a heavily reinforced skull, models estimate immense bite forces—though exact peak values vary by study.",
    eraNote: "ANATOMY · SELECT REGION",
    paletteLabel: "Electric Amber · Ivory",
    accentHex: "#f4bc5a",
    start: 0.56,
    end: 0.7,
    anchor: 0.63,
  },
  {
    index: 5,
    code: "05",
    id: "the-last-light",
    title: "The Last Light",
    subtitle:
      "An iridium-rich clay layer and the Chicxulub crater strongly evidence an asteroid impact ~66 million years ago; volcanism's added role remains studied.",
    eraNote: "66 MYA · K–PG BOUNDARY",
    paletteLabel: "Volcanic Red · Violet",
    accentHex: "#e85432",
    start: 0.7,
    end: 0.83,
    anchor: 0.76,
  },
  {
    index: 6,
    code: "06",
    id: "what-remains",
    title: "What Remains",
    subtitle:
      "Rarely, rapid burial in sediment shields bone from decay long enough for minerals to replace tissue—turning brief lives into stone memory.",
    eraNote: "FOSSIL RECORD · DEEP TIME",
    paletteLabel: "Bone White · Pale Gold",
    accentHex: "#ebe2cf",
    start: 0.83,
    end: 0.92,
    anchor: 0.87,
  },
  {
    index: 7,
    code: "07",
    id: "final-page",
    title: "Your Impression of the Lost Age",
    subtitle:
      "Leave a note on the closing leaf. Frontend preview only—entries are validated locally and not saved to a server.",
    eraNote: "CLOSING FOLIO · REVIEW",
    paletteLabel: "Parchment · Gold",
    accentHex: "#e3b96b",
    start: 0.92,
    end: 1.0,
    anchor: 0.98,
  },
] as const;

export interface StoryControlState {
  scrollTarget: number;
  scrollCurrent: number;

  pointerX: number;
  pointerY: number;
  smoothPointerX: number;
  smoothPointerY: number;
  pointerVelocity: number;

  lookTargetX: number;
  lookTargetY: number;
  lookCurrentX: number;
  lookCurrentY: number;
  isDragging: boolean;
  lastDragX: number;
  lastDragY: number;

  elapsedTime: number;

  roarPulse: number;
  starBurstPulse: number;
  thumpPulse: number;
  nextThumpTime: number;

  anatomyFocus: AnatomyRegion;
  reviewSubmitted: boolean;
  selectedRating: number;
  hoveredRating: number;

  motionPaused: boolean;
  reducedMotion: boolean;
  soundEnabled: boolean;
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
    starBurstPulse: 0,
    thumpPulse: 0,
    nextThumpTime: 1.8,

    anatomyFocus: "all",
    reviewSubmitted: false,
    selectedRating: 0,
    hoveredRating: 0,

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
