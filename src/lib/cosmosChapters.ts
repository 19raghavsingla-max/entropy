export type AnatomyRegion = "all" | "skull" | "torso" | "limbs";

export interface CosmosChapter {
  index: number;
  code: string;
  id: string;
  title: string;
  subtitle: string;
  meta: string;
  accentHex: string;
  start: number;
  end: number;
  anchor: number;
}

export interface CosmosReflectionEntry {
  id: string;
  name: string;
  rating: number;
  favoriteChapter: string;
  message: string;
  createdAt: string;
}

export const COSMOS_CHAPTERS: ReadonlyArray<CosmosChapter> = [
  {
    index: 0,
    code: "00",
    id: "genesis",
    title: "Genesis",
    subtitle:
      "Out of darkness and drifting matter, an entire prehistoric world begins to gather—every tree, breath, and fossil woven purely from points of light.",
    meta: "DEEP TIME · 252–66 MYA",
    accentHex: "#e6b85c",
    start: 0.0,
    end: 0.12,
    anchor: 0.0,
  },
  {
    index: 1,
    code: "01",
    id: "the-lost-world",
    title: "The Lost World",
    subtitle:
      "Warm Late Cretaceous floodplains supported towering conifers, mossy ferns, cycads, and winding river valleys beneath drifting skies.",
    meta: "LATE CRETACEOUS · ECOSYSTEM",
    accentHex: "#42d488",
    start: 0.12,
    end: 0.26,
    anchor: 0.19,
  },
  {
    index: 2,
    code: "02",
    id: "footprints",
    title: "Footprints",
    subtitle:
      "Massive three-toed tracks pressed into ancient mud—some exceeding 70–85 cm—preserve direct evidence of theropod weight, posture, and stride.",
    meta: "TRACE FOSSILS · TRACKWAYS",
    accentHex: "#e59645",
    start: 0.26,
    end: 0.4,
    anchor: 0.33,
  },
  {
    index: 3,
    code: "03",
    id: "the-giants",
    title: "The Giants",
    subtitle:
      "Adult Tyrannosaurus rex reached roughly 12 meters in length. Move the pointer to guide its gaze, or click to trigger a deep roaring exhale.",
    meta: "TYRANNOSAURUS REX · 240K POINTS",
    accentHex: "#ea5a36",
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
      "With 50 to 60 serrated teeth and forward-facing orbits, the predator combined immense bite mechanics with keen binocular depth perception.",
    meta: "ANATOMICAL LAYERS · SELECT REGION",
    accentHex: "#ffc252",
    start: 0.56,
    end: 0.7,
    anchor: 0.63,
  },
  {
    index: 5,
    code: "05",
    id: "extinction",
    title: "Extinction",
    subtitle:
      "Around 66 million years ago, an asteroid impact left an iridium-rich clay layer and the Chicxulub crater—transforming sky, climate, and life.",
    meta: "66 MYA · K–PG BOUNDARY",
    accentHex: "#d9529e",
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
      "When sediment seals bone from decay, minerals slowly replace tissue—preserving vertebrae, ribs, skulls, and spiral shells across millions of years.",
    meta: "FOSSIL RECORD · STONE MEMORY",
    accentHex: "#f3ead8",
    start: 0.83,
    end: 0.92,
    anchor: 0.87,
  },
  {
    index: 7,
    code: "07",
    id: "reflection",
    title: "Reflection",
    subtitle:
      "Everything that exists is temporary. Even giants disappear. Share what lingered from your passage through deep time.",
    meta: "LOCAL BROWSER ARCHIVE · REFLECTION",
    accentHex: "#ffd875",
    start: 0.92,
    end: 1.0,
    anchor: 0.98,
  },
] as const;

export function getCosmosChapterIndex(progress: number): number {
  for (let i = COSMOS_CHAPTERS.length - 1; i >= 0; i -= 1) {
    if (progress >= COSMOS_CHAPTERS[i].start) {
      return i;
    }
  }
  return 0;
}
