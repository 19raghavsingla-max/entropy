export interface CosmosChapter {
  index: number;
  code: string;
  id: string;
  title: string;
  titleLines: ReadonlyArray<string>;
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
    id: "the-eye",
    title: "The Eye",
    titleLines: ["You Are", "Being Watched."],
    subtitle:
      "Before a sound breaks the canopy, an ancient predator turns its gaze toward the dark. Scroll slowly to enter its world.",
    meta: "LATE CRETACEOUS · 68 MYA",
    accentHex: "#e6a945",
    start: 0.0,
    end: 0.13,
    anchor: 0.0,
  },
  {
    index: 1,
    code: "01",
    id: "the-lost-world",
    title: "The Lost World",
    titleLines: ["The Lost", "World."],
    subtitle:
      "Towering conifer colonnades, layered fern beds, and quiet river valleys formed a living cathedral of emerald light and deep shadow.",
    meta: "ECOSYSTEM · FLOODPLAIN FOREST",
    accentHex: "#44c97e",
    start: 0.13,
    end: 0.27,
    anchor: 0.2,
  },
  {
    index: 2,
    code: "02",
    id: "footprints",
    title: "Footprints",
    titleLines: ["Weight Upon", "The Earth."],
    subtitle:
      "Three-toed impressions pressed deep into prehistoric mud—some exceeding 80 cm across—record the quiet passage of apex giants.",
    meta: "TRACE FOSSILS · TRACKWAY",
    accentHex: "#e09242",
    start: 0.27,
    end: 0.4,
    anchor: 0.33,
  },
  {
    index: 3,
    code: "03",
    id: "the-king",
    title: "The King",
    titleLines: ["The King", "Emerges."],
    subtitle:
      "Twelve meters of muscle, counterbalance, and silence. Built from precisely placed points of light—every contour sculpted with intention.",
    meta: "TYRANNOSAURUS REX",
    accentHex: "#e35c36",
    start: 0.4,
    end: 0.55,
    anchor: 0.47,
  },
  {
    index: 4,
    code: "04",
    id: "the-hunt",
    title: "The Hunt",
    titleLines: ["Within", "Striking Distance."],
    subtitle:
      "Forward-facing amber orbits lock onto motion through the humid gloom. Sixty serrated teeth wait just beyond the edge of the clearing.",
    meta: "CLOSE ENCOUNTER · PREDATOR",
    accentHex: "#f2ae42",
    start: 0.55,
    end: 0.69,
    anchor: 0.62,
  },
  {
    index: 5,
    code: "05",
    id: "extinction",
    title: "Extinction",
    titleLines: ["The Sky", "Turns to Ash."],
    subtitle:
      "Sixty-six million years ago, a single incandescent arc rewrote Earth's atmosphere—turning emerald canopies into ember and violet shadow.",
    meta: "66 MYA · K–PG BOUNDARY",
    accentHex: "#d15698",
    start: 0.69,
    end: 0.82,
    anchor: 0.75,
  },
  {
    index: 6,
    code: "06",
    id: "what-remains",
    title: "What Remains",
    titleLines: ["Stone Keeps", "The Record."],
    subtitle:
      "When sediment seals bone from decay, minerals slowly preserve every rib, vertebra, and tooth across unimaginable stretches of time.",
    meta: "FOSSIL RECORD · DEEP TIME",
    accentHex: "#efe5d1",
    start: 0.82,
    end: 0.92,
    anchor: 0.87,
  },
  {
    index: 7,
    code: "07",
    id: "reflection",
    title: "Reflection",
    titleLines: ["Leave Your", "Mark."],
    subtitle:
      "Everything that exists is temporary. Even giants vanish into sediment. Record what stayed with you from this passage.",
    meta: "LOCAL BROWSER ARCHIVE",
    accentHex: "#f5cf72",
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
