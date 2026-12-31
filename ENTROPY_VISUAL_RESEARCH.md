# ENTROPY — Visual & Interaction Research
## Phase 0 Reference Immersion (Live Browser Inspection)

> **Environment note:** A `Replica` skill was searched across `C:\Users\19rag\.gemini`, plugins, user config directories, and the Agent Marketplace; **none is installed**. Immersion and analysis below were conducted directly in a live Chromium browser at `1440×900` across all three reference origins (`capsule-point.com`, `urbanworks.co`, `ollivere.co`), plus inspection of the three supplied reference boards. No proprietary code, branding, or assets are copied.

---

## 1. Particle Construction Analysis (`capsule-point.com` & `/lab/parade.html`)
- **Finding:** Neither the cosmic landing (`/`) nor the night circus (`/lab/parade.html`) renders solid meshes decorated with sparkles. The **entire visible world** — striped big-top tent, glowing arched entrance, Ferris wheel, drop tower, marching performers, foreground carpet, and framing leafy canopy — is built from tightly packed stipple point clouds across layered render passes.
- **Implication for ENTROPY:** Zero solid geometry anywhere in the WebGL scene. The book (covers, spine, fanned pages), forest (trunks, limbs, layered canopies, ferns, cliffs), waterfall/river, terrain/footprints, T-Rex (skull, teeth, eyes, torso, limbs, tail), meteor, fossils, and final review page must all be sampled into dense 3D point distributions.

## 2. Particle Movement Analysis
- **Observed behaviors on `/lab/parade.html`:** Continuous gentle idle drift, flickering string-light brightness waves, continuous foreground parade locomotion, and localized bursts (fire-breather's outward gold cone).
- **Implication for ENTROPY:** Combine GPU-side **curl-noise / vector-field atmospheric drift**, **structural breathing** (T-Rex ribcage, wing-book swell), **continuous flow streams** (waterfall, meteor streaks, rising embers), and **localized pointer influence** (mass + inertia + radial ripple rather than jittering the entire scene uniformly).

## 3. Particle Clustering & Dispersion Analysis
- **Observed behaviors:** Tight high-density clustering defines solid-feeling forms (tent stripes, outfits, arched glowing doorway), transitioning smoothly into sparser drifting dust in the sky and perimeter foliage.
- **Implication for ENTROPY:** Every chapter transition uses **real GPU cross-morphing with persistent particle identity** (`aPosA → aPosB` driven by `uMorph` + directional curl-noise turbulence + spatial attractor waves), not merely fading independent layers in and out.

## 4. Density & Size Distribution Analysis
- **Key insight:** Equal-sized dots flatten depth and turn dense clusters into mush. The circus scene pairs:
  1. **Micro-points** (`1.0–1.5 px`) for atmospheric sky, mist, and distant silhouettes.
  2. **Small structural points** (`1.5–2.2 px`) packed tightly via `NormalBlending` for razor-sharp silhouettes.
  3. **Medium volumetric points** (`2.0–2.8 px`) for surface contours and canopies.
  4. **Focal accent points** (`2.8–4.8 px`, selective `AdditiveBlending`) for eyes, waterfall highlights, embers, meteor core, and interactive stars.
- **Implication for ENTROPY:** Deploy a **~1,000,000-point adaptive GPU pool** (desktop high: **~500K–650K active rendered points per frame** across core morph engine + dedicated focal layers; mobile fallback scales cleanly) with explicit telemetry exposed at `window.__ENTROPY_TELEMETRY__` (`gl.info.render.points`, `gl.info.render.calls`, live FPS).

## 5. Depth & Lighting Analysis
- **Observed behaviors:** Deep obsidian `#050507` creates dramatic contrast against localized stage lighting (glowing central entrance tunnel, warm path reflection, bright performer accents falling off to cool cobalt/violet/emerald edges).
- **Implication for ENTROPY:** Light is encoded directly inside **spatial particle color & normal-based rim shading**:
  - Dark crimson/umber interior cores vs blazing copper/gold dorsal rims on the T-Rex.
  - Localized glowing river reflection strip below the waterfall.
  - Bright golden spine gutter and rim lines on the particle book.
  - Distinct chapter lighting environments (no reused monochrome silver/chrome/graphite prototype tokens).

## 6. Dimensional Book Interaction Analysis (`urbanworks.co`)
- **Observed behaviors:** Rigid board thickness, central gutter shading, stacked page edges, real mid-hinge rotation arcs (`0° → 75° → 180°`), multi-tiered 3D pop-up dioramas emerging beyond page bounds, and a tactile folding contact spread mapped via `matrix3d` directly onto the book surface.
- **Implication for ENTROPY:** Recreate physicality **solely with particles**: thick arched front/back cover particle slabs, 12 fanned layered page-edge point sheets, embossed spine bands, hinge-arc opening choreography driven by scroll progress, pop-up worlds erupting out of the open spread, and transparent accessible DOM inputs anchored precisely to the curved upright final particle page.

## 7. Scroll Choreography Analysis (`ollivere.co` + `urbanworks.co`)
- **Observed behaviors:** Vertical scroll seamlessly drives continuous horizontal/rotational/color interpolations with zero hard section cuts, alternating high-impact visual reveals with calmer typographic breathing room and a playful bookending finale.
- **Implication for ENTROPY:** One continuous shared scroll source of truth (`0.0 → 1.0` via GSAP ScrollTrigger + damped refs, zero React per-frame renders) orchestrates background color shifts, book wing articulation, particle morphs, camera spline travel, lighting waves, and minimal editorial captions.

## 8. Unique Chapter Transition Principles
- `00 → 01`: Monumental particle book cover separates and erupts upward into emerald/cyan forest canopies.
- `01 → 02`: Canopy particles flow downward via curl-noise gravity, condensing into rolling bronze/ochre terrain and 3 tridactyl footprints.
- `02 → 03`: Footprint dust swirls inward onto a central attractor; molten amber eyes ignite first before the full volumetric particle T-Rex assembles amid framing trees, waterfall, river, and crescent moon.
- `03 → 04`: T-Rex peels into separated anatomical particle layers (ivory skull/teeth, amber orbits, violet-rimmed ribcage, limbs/tail) with smooth camera focus glides.
- `04 → 05`: Anatomical particles sweep into a directional curl-noise storm as the sky ignites volcanic burgundy/violet and a jagged blazing meteor plunges across dissolving silhouettes.
- `05 → 06`: Storm cools and condenses into bone-white/pale-gold sediment strata and an anatomically credible fossil skeleton (real GLB skull profile + spine + 11 ribs + ammonite spirals).
- `06 → 07`: Fossil particles lift and weave into the upright curved golden final review page framed by golden ferns, golden T-Rex silhouette, 5 glowing interactive 3D particle stars, and embedded hairline review inputs.

## 9. Original ENTROPY Palette (100% Independent of Prototype 01)
- Discards all previous chrome, brushed silver, and graphite geometric-void tokens.
- Adopts chapter-native cosmic/prehistoric tokens: Cosmic Obsidian `#040304`, Antique Gold `#e4b45e`, Emerald Canopy `#3ad184`, Cyan Mist `#6fe0f0`, Ochre Bronze `#e09446`, Crimson Ember `#e64b2e`, Electric Amber `#ffbe4f`, Volcanic Violet `#b64ad4`, Bone Ivory `#f3ead8`.
