import * as THREE from "three";
import { createSeededRandom } from "@/scene/materials/storybookTextures";

export interface CosmosCloud {
  geometry: THREE.BufferGeometry;
  count: number;
}

function makeGeo(
  P: Float32Array,
  C: Float32Array,
  S: Float32Array,
  Ph: Float32Array,
  T: Float32Array,
): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  g.setAttribute("aColor", new THREE.BufferAttribute(C, 3));
  g.setAttribute("aSize", new THREE.BufferAttribute(S, 1));
  g.setAttribute("aPhase", new THREE.BufferAttribute(Ph, 1));
  g.setAttribute("aTag", new THREE.BufferAttribute(T, 1));
  g.computeBoundingSphere();
  return g;
}

function put(
  i: number,
  x: number, y: number, z: number,
  r: number, g: number, b: number,
  size: number, phase: number, tag: number,
  P: Float32Array, C: Float32Array, S: Float32Array, Ph: Float32Array, T: Float32Array,
): void {
  const i3 = i * 3;
  P[i3] = x; P[i3 + 1] = y; P[i3 + 2] = z;
  C[i3] = r; C[i3 + 1] = g; C[i3 + 2] = b;
  S[i] = size; Ph[i] = phase; T[i] = tag;
}

/**
 * 00 — THE EYE (240,000 precision points desktop):
 * Deeply recessed, asymmetrical, heavy-browed prehistoric predator eye.
 * Aggressive diagonal upper brow ridge shadows the top third of a fierce amber/rust/emerald iris,
 * dense interlocking hexagonal reptilian scales span 100% of the viewport with crisp dark crevices!
 */
export function samplePredatorEye(count: number): CosmosCloud {
  const rand = createSeededRandom(68001);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  // Asymmetrical menacing placement (slightly right & tucked beneath heavy slanted brow)
  const ex = 0.42;
  const ey = 0.22;
  const eyeRx = 2.62;
  let idx = 0;

  // Connected almond aperture — upper and lower lids pinch cleanly to 0 at u = ±1.0!
  const upperLidY = (u: number) => {
    const c = Math.max(0, 1 - u * u);
    return 1.08 * Math.pow(c, 0.72) - u * 0.22 * c;
  };
  const lowerLidY = (u: number) => {
    const c = Math.max(0, 1 - u * u);
    return -1.04 * Math.pow(c, 0.78) + u * 0.08 * c;
  };

  // Organic vertical almond slit half-width (tapers to razor points top & bottom)
  const slitHalfWidth = (ly: number) => {
    const yn = ly / 1.04;
    if (Math.abs(yn) >= 1.0) return 0;
    return 0.19 * Math.pow(1 - yn * yn, 0.85);
  };

  // 1) Dense organic amber/rust/olive iris stroma (30%) — continuous fibrous granulation, NO wireframe gaps!
  const irisBudget = Math.floor(count * 0.3);
  for (let k = 0; k < irisBudget && idx < count; k += 1) {
    // Concentrate slightly near the blazing inner collar & outer limbal ring for fierce depth
    const uR = rand();
    const r = 0.14 + Math.pow(uR, 0.86) * 1.18;
    const t = Math.min(1, Math.max(0, (r - 0.14) / 1.18));
    const a = rand() * Math.PI * 2;
    const lx = Math.cos(a) * r * 1.24;
    const ly = Math.sin(a) * r * 0.96;
    const u = lx / eyeRx;
    if (Math.abs(u) >= 0.97) {
      put(idx, 0, 0, -25, 0, 0, 0, 0.01, rand(), 1, P, C, S, Ph, T);
      idx += 1; continue;
    }
    const yTop = upperLidY(u);
    const yBot = lowerLidY(u);
    const sHW = slitHalfWidth(ly);
    // Keep crisp pitch-black vertical slit pupil
    if (ly > yTop - 0.025 || ly < yBot + 0.025 || Math.abs(lx) < sHW) {
      put(idx, 0, 0, -25, 0, 0, 0, 0.01, rand(), 1, P, C, S, Ph, T);
      idx += 1; continue;
    }

    // Distance from the tapered slit pupil drives molten amber collar glow smoothly inside the iris
    const dSlit = Math.max(0, Math.abs(lx) - sHW);
    const pupilGlow = Math.exp(-dSlit * 7.5) * Math.max(0, 1 - Math.abs(ly / 1.02));
    // Multi-frequency organic iris fibers & crypt mottling (no uniform spoke stripes!)
    const f1 = Math.sin(a * 17.0 + r * 4.2);
    const f2 = Math.sin(a * 41.0 - r * 7.5 + f1 * 0.85);
    const f3 = Math.cos(a * 83.0 + Math.sin(r * 14.0));
    const stroma = 0.44 + 0.32 * f1 + 0.18 * f2 + 0.12 * f3;
    const fiber = Math.max(0.18, Math.min(1.0, stroma));
    // Deep overhanging brow shadow darkening top 32% of eyeball
    const browShadow = 0.18 + 0.82 * THREE.MathUtils.smoothstep(yTop - ly, 0.01, 0.58);
    // Dark smoky limbal rim at edge of iris
    const limbal = 1.0 - Math.pow(t, 2.3) * 0.78;
    const oliveTint = Math.exp(-Math.pow((t - 0.62) / 0.24, 2.0)) * 0.32;
    const rustBand = Math.exp(-Math.pow((t - 0.32) / 0.2, 2.0)) * 0.38;

    const cr = Math.min(1.0, (0.94 * fiber * limbal + rustBand * 0.35 + pupilGlow * 0.68) * browShadow);
    const cg = Math.min(1.0, (0.44 * fiber * limbal + oliveTint * 0.65 + pupilGlow * 0.46) * browShadow);
    const cb = Math.min(1.0, (0.04 + oliveTint * 0.28 + pupilGlow * 0.1) * browShadow);
    const z = Math.sqrt(Math.max(0, 1.0 - r * r * 0.34)) * 0.64 - 0.14;
    put(idx, ex + lx, ey + ly, z, cr, cg, cb, 1.0 + fiber * 0.55 + pupilGlow * 0.45, rand(), 1, P, C, S, Ph, T);
    idx += 1;
  }

  // 2) Shadowed wet amber-olive/blood-veined sclera filling left & right inner eye corners (6%)
  const scleraBudget = Math.floor(count * 0.06);
  for (let k = 0; k < scleraBudget && idx < count; k += 1) {
    const u = (rand() - 0.5) * 1.94;
    const lx = u * eyeRx;
    const yTop = upperLidY(u);
    const yBot = lowerLidY(u);
    const ly = yBot + rand() * Math.max(0.02, yTop - yBot);
    const irisR = Math.hypot(lx / 1.24, ly / 0.96);
    if (irisR < 1.26) {
      put(idx, 0, 0, -25, 0, 0, 0, 0.01, rand(), 2, P, C, S, Ph, T);
      idx += 1; continue;
    }
    const cornerFade = Math.max(0.18, 1.0 - Math.abs(u) * 0.72);
    const vein = Math.pow(Math.max(0, Math.sin(ly * 11.0 + lx * 4.0) * Math.cos(lx * 6.5 - ly * 5.0)), 6.0);
    const browShadow = 0.24 + 0.76 * THREE.MathUtils.smoothstep(yTop - ly, 0.0, 0.48);
    const cr = (0.34 + vein * 0.46) * cornerFade * browShadow;
    const cg = (0.28 + vein * 0.08) * cornerFade * browShadow;
    const cb = (0.14 + vein * 0.05) * cornerFade * browShadow;
    const z = Math.sqrt(Math.max(0, 1.0 - u * u * 0.65)) * 0.28 - 0.24;
    put(idx, ex + lx, ey + ly, z, cr, cg, cb, 0.92 + vein * 0.35, rand(), 2, P, C, S, Ph, T);
    idx += 1;
  }

  // 3) Soft feathered wet ocular specular sheen tucked beneath upper-left brow (2.5%) — NO cartoon '^'!
  const reflBudget = Math.floor(count * 0.025);
  for (let k = 0; k < reflBudget && idx < count; k += 1) {
    const pick = rand();
    if (pick < 0.72) {
      // Soft elliptical wet sky reflection on upper-left cornea
      const a = rand() * Math.PI * 2;
      const r = Math.pow(rand(), 0.75);
      const lx = -0.68 + Math.cos(a) * r * 0.28;
      const ly = 0.34 + Math.sin(a) * r * 0.14;
      const u = lx / eyeRx;
      if (ly > upperLidY(u) - 0.06) {
        put(idx, 0, 0, -25, 0, 0, 0, 0.01, rand(), 3, P, C, S, Ph, T);
        idx += 1; continue;
      }
      const alpha = Math.pow(1 - r, 1.4);
      put(idx, ex + lx, ey + ly, 0.64, 0.75 * alpha + 0.22, 0.78 * alpha + 0.2, 0.72 * alpha + 0.18, 0.95 + alpha * 0.65, rand(), 3, P, C, S, Ph, T);
    } else {
      // Feathered subtle pinpoint cornea glint lower-right (never a hard sticker circle)
      const a = rand() * Math.PI * 2;
      const r = Math.pow(rand(), 1.35) * 0.048;
      const fade = Math.max(0, 1 - r / 0.048);
      put(idx, ex + 0.36 + Math.cos(a) * r, ey - 0.28 + Math.sin(a) * r * 0.75, 0.62, 0.94 * fade, 0.86 * fade, 0.66 * fade, 0.88 + fade * 0.42, rand(), 3, P, C, S, Ph, T);
    }
    idx += 1;
  }

  // 4) Thick connected upper & lower pebbled eyelid rims wrapping tightly into both corners (10.5%)
  const lidBudget = Math.floor(count * 0.105);
  for (let k = 0; k < lidBudget && idx < count; k += 1) {
    const upper = rand() < 0.56;
    const u = (rand() - 0.5) * 2.02;
    const uc = Math.max(-1, Math.min(1, u));
    const lx = u * eyeRx;
    const edgeY = upper ? upperLidY(uc) : lowerLidY(uc);
    const fold = Math.pow(rand(), 0.78) * 0.44 * (0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - uc * uc * 0.88)));
    const ly = edgeY + (upper ? fold : -fold);
    const wet = Math.exp(-fold * 10.5);
    const scaleBump = 0.78 + 0.22 * Math.sin(lx * 14.0 + (upper ? 0 : 1.4)) * Math.cos(fold * 22.0);
    const z = 0.28 + (upper ? 0.36 : 0.14) - fold * 0.32;
    put(
      idx, ex + lx, ey + ly, z,
      (upper ? 0.26 : 0.32) * scaleBump + wet * 0.52,
      (upper ? 0.42 : 0.38) * scaleBump + wet * 0.42,
      0.14 * scaleBump + wet * 0.14,
      1.05 + wet * 0.58, rand(), 4, P, C, S, Ph, T,
    );
    idx += 1;
  }

  // 5) FULL-FRAME sculpted reptilian skull, heavy overhanging brow osteoderms & brighter emerald scales (51%)
  while (idx < count) {
    const x = (rand() - 0.5) * 16.2;
    const y = (rand() - 0.5) * 9.4;
    const lx = x - ex;
    const ly = y - ey;
    const u = lx / eyeRx;
    if (Math.abs(u) < 0.99 && ly < upperLidY(u) + 0.03 && ly > lowerLidY(u) - 0.03) {
      put(idx, 0, 0, -25, 0, 0, 0, 0.01, rand(), 0, P, C, S, Ph, T);
      idx += 1; continue;
    }

    // Slanted aggressive supraorbital brow ridge & deep lower jaw creases
    const browCenter = ey + 1.56 - lx * 0.16 + Math.cos(lx * 0.32) * 0.34;
    const browBand = Math.exp(-Math.pow((y - browCenter) / 0.82, 2.0));
    const lowerSocket = Math.exp(-Math.pow((y - (ey - 1.58 + lx * 0.06)) / 0.72, 2.0));
    const cheekFold = Math.exp(-Math.pow((x + 3.8 + y * 0.25) / 2.2, 2.0)) * 0.55;
    const distFromEye = Math.hypot(lx / 3.9, ly / 2.3);
    const radialFade = Math.max(0.28, 1.0 - Math.pow(distFromEye / 2.9, 1.6));

    // Staggered Voronoi-style pebbled scales (larger osteoderms along brow, finer near lid!)
    const scaleSize = 0.25 + browBand * 0.17 + Math.min(0.2, distFromEye * 0.075);
    const row = Math.round(y / (scaleSize * 0.86));
    const rowShift = (Math.abs(row) % 2) * (scaleSize * 0.5);
    const sx = Math.round((x - rowShift) / scaleSize) * scaleSize + rowShift;
    const sy = row * (scaleSize * 0.86);
    const dCell = Math.hypot(x - sx, y - sy) / (scaleSize * 0.5);
    const isCrevice = dCell > 0.86;
    const dome = Math.max(0.0, 1.0 - dCell * dCell);

    // Rich visible forest emerald, moss, & warm amber brow-rim highlights
    const eyeGlow = Math.exp(-Math.max(0, distFromEye - 0.65) * 0.75);
    const topRim = Math.exp(-Math.pow((y - (browCenter + 0.38)) / 0.34, 2.0));
    const lum = (isCrevice ? 0.06 : 0.36 + dome * 0.64) * (0.48 + browBand * 0.92 + lowerSocket * 0.56 + eyeGlow * 0.68 + cheekFold * 0.42) * radialFade;

    const r = 0.06 + lum * 0.42 + topRim * browBand * 0.44 + eyeGlow * dome * 0.24;
    const g = 0.12 + lum * 0.74 + topRim * 0.2;
    const b = 0.06 + lum * 0.28;
    const z = (isCrevice ? -0.22 : dome * 0.26) + browBand * 0.9 + lowerSocket * 0.24 - distFromEye * 0.12;
    put(idx, x, y, z, r, g, b, isCrevice ? 0.74 : 1.12 + dome * 0.86 * radialFade, rand(), 0, P, C, S, Ph, T);
    idx += 1;
  }

  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** 01 — THE LOST WORLD: Full-density symmetrical conifer colonnade & forest floor (220K). */
export function sampleLostWorld(count: number): CosmosCloud {
  const rand = createSeededRandom(22002);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  const pairs: ReadonlyArray<[number, number, number, number]> = [
    [2.9, -4.8, 5.6, 1.6],
    [4.6, -3.0, 6.1, 1.9],
    [6.4, -1.2, 6.5, 2.15],
    [8.2, 0.6, 6.0, 1.95],
    [5.8, -5.8, 6.4, 2.05],
    [9.4, -2.6, 5.8, 2.0],
    [2.0, -7.2, 5.1, 1.45],
  ];

  for (let i = 0; i < count; i += 1) {
    const pick = rand();
    const side = rand() < 0.5 ? -1 : 1;

    if (pick < 0.52) {
      const [px, tz, h, rMax] = pairs[Math.floor(rand() * pairs.length)];
      const tx = side * px;
      if (rand() < 0.25) {
        const y = rand() * h * 0.82;
        const a = rand() * Math.PI * 2;
        const r = 0.14 + (1 - y / h) * 0.22;
        const lit = Math.cos(a - (side < 0 ? 0.25 : Math.PI - 0.25)) * 0.5 + 0.5;
        put(i, tx + Math.cos(a) * r, -1.5 + y, tz + Math.sin(a) * r, 0.28 + lit * 0.44, 0.22 + lit * 0.28, 0.12 + lit * 0.12, 1.05 + rand() * 0.5, rand(), 0, P, C, S, Ph, T);
      } else {
        const tier = Math.floor(rand() * 5);
        const yBase = h * (0.4 + tier * 0.13);
        const a = rand() * Math.PI * 2;
        const r = Math.pow(rand(), 0.58) * rMax * (1.14 - tier * 0.16);
        const droop = Math.pow(Math.max(0, r / rMax), 1.42) * 0.56;
        const warmRim = r / rMax > 0.78 && tier >= 2;
        const shade = (tier / 4) * 0.45 + 0.35;
        put(
          i, tx + Math.cos(a) * r, -1.5 + yBase - droop, tz + Math.sin(a) * r * 0.88,
          warmRim ? 0.94 : 0.14 + shade * 0.28,
          warmRim ? 0.78 : 0.52 + shade * 0.42,
          warmRim ? 0.36 : 0.26 + shade * 0.24,
          0.95 + rand() * 0.95, rand(), 0, P, C, S, Ph, T,
        );
      }
    } else if (pick < 0.78) {
      const row = Math.floor(rand() * 6);
      const colIdx = Math.floor(rand() * 11);
      const cx = (colIdx - 5) * 1.9;
      const cz = 0.6 + row * 0.8;
      const frond = Math.floor(rand() * 7);
      const a = (frond / 7) * Math.PI * 2 + row * 0.38;
      const t = rand();
      put(
        i, cx + Math.cos(a) * t * 1.18, -1.5 + Math.sin(t * Math.PI * 0.86) * (0.76 - row * 0.08), cz + Math.sin(a) * t * 0.88,
        0.16 + t * 0.46, 0.48 + t * 0.38, 0.2 + t * 0.18,
        0.95 + rand() * 0.7, rand(), 1, P, C, S, Ph, T,
      );
    } else if (pick < 0.91) {
      const u = (rand() - 0.5) * 2.0;
      const x = u * 14.5;
      const ridge = 2.6 + Math.pow(Math.abs(u), 0.9) * 3.4 + Math.cos(x * 0.65) * 0.52 + Math.sin(x * 1.45) * 0.22;
      const v = Math.pow(rand(), 0.42);
      const y = -1.5 + v * ridge;
      const crest = Math.exp(-Math.pow((1 - v) / 0.14, 2.0));
      put(
        i, x, y, -9.2,
        0.16 + crest * 0.28 + v * 0.14,
        0.34 + crest * 0.38 + v * 0.2,
        0.38 + crest * 0.28 + v * 0.2,
        0.95 + crest * 0.65 + rand() * 0.45, rand(), 2, P, C, S, Ph, T,
      );
    } else {
      const a = Math.PI * 0.55 + rand() * (Math.PI * 0.9);
      const thick = Math.sin(((a - Math.PI * 0.55) / (Math.PI * 0.9)) * Math.PI);
      const r = 1.6 - rand() * thick * 0.48;
      put(i, Math.cos(a) * r, 4.15 + Math.sin(a) * r, -7.8, 0.92, 0.86, 0.7, 1.08 + rand() * 0.72, rand(), 4, P, C, S, Ph, T);
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** Organic sculpted cliff waterfall, spray plume & feathered moonlit river (60K). */
export function sampleWaterfallAndRiver(count: number): CosmosCloud {
  const rand = createSeededRandom(33003);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const mode = rand();
    if (mode < 0.16) {
      // Sculpted dark mossy cliff ledge framing the waterfall lip (no floating mid-air curtain!)
      const x = (rand() - 0.5) * 4.8;
      const notch = Math.exp(-x * x * 1.4) * 0.38;
      const y = 1.55 - notch - Math.pow(rand(), 0.7) * 2.95;
      const isEdge = Math.abs(x) > 0.78;
      put(
        i, x, y, -4.55 - (isEdge ? 0.08 : 0.25) + (rand() - 0.5) * 0.2,
        isEdge ? 0.16 + rand() * 0.14 : 0.26,
        isEdge ? 0.28 + rand() * 0.16 : 0.36,
        isEdge ? 0.24 : 0.34,
        0.9 + rand() * 0.6, rand(), 0, P, C, S, Ph, T,
      );
    } else if (mode < 0.48) {
      // Organic curving cascading waterfall ribbons with feathered edges (NOT uniform barcode!)
      const drop = Math.pow(rand(), 0.85);
      const spread = 0.88 + drop * 0.52;
      const u = (rand() - 0.5) * 2.0 * (0.45 + 0.55 * Math.sqrt(rand()));
      const x = u * spread;
      const y = 1.48 - drop * 2.95;
      const edgeFade = Math.max(0.22, 1.0 - Math.pow(Math.abs(u) / 1.05, 1.8));
      const foam = Math.exp(-Math.pow((drop - 0.96) / 0.12, 2.0)) * 0.5 + Math.exp(-Math.pow(drop / 0.08, 2.0)) * 0.35;
      const z = -4.22 + Math.sin(drop * Math.PI * 0.5) * 0.45 + (rand() - 0.5) * 0.16;
      put(
        i, x, y, z,
        Math.min(1, (0.34 + foam * 0.58) * edgeFade + 0.08),
        Math.min(1, (0.68 + foam * 0.3) * edgeFade + 0.14),
        Math.min(1, (0.88 + foam * 0.12) * edgeFade + 0.18),
        0.92 + foam * 0.72 + rand() * 0.42, rand(), 1, P, C, S, Ph, T,
      );
    } else if (mode < 0.6) {
      // Soft frothy plunge-pool mist cushion where water meets the river
      const a = rand() * Math.PI * 2;
      const r = Math.pow(rand(), 0.65);
      const x = Math.cos(a) * r * 2.4;
      const y = -1.42 + Math.abs(Math.sin(a)) * r * 0.82;
      const z = -3.75 + Math.sin(a) * r * 1.1;
      const fade = 1 - r;
      put(i, x, y, z, 0.48 + fade * 0.32, 0.74 + fade * 0.2, 0.88 + fade * 0.1, 0.9 + fade * 0.68, rand(), 1, P, C, S, Ph, T);
    } else {
      // Feathered organic river channel with moonlit center reflection corridor (zero straight cut edges!)
      const z = -3.8 + rand() * 9.8;
      const t = (z + 3.8) / 9.8;
      const halfWidth = 2.0 + t * 3.8 + Math.sin(z * 0.85) * 0.55;
      const rawU = (rand() - 0.5) * 2.0;
      const x = rawU * halfWidth;
      const bankFade = Math.max(0.0, 1.0 - Math.pow(Math.abs(rawU), 2.1));
      if (bankFade < 0.08) {
        put(i, 0, -25, 0, 0, 0, 0, 0.01, rand(), 2, P, C, S, Ph, T);
        continue;
      }
      const glint = Math.exp(-x * x * (0.45 - t * 0.18)) * 0.82;
      const ripple = 0.85 + 0.15 * Math.sin(z * 7.5 + x * 1.2);
      put(
        i, x, -1.48, z,
        (0.18 + glint * 0.72) * bankFade * ripple,
        (0.42 + glint * 0.44) * bankFade * ripple,
        (0.68 + glint * 0.24) * bankFade * ripple,
        0.82 + bankFade * 0.55 + glint * 0.35, rand(), 2, P, C, S, Ph, T,
      );
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** 02 — FOOTPRINTS: Sculpted tridactyl impressions carved directly into 66 contour waves (140K). */
export function sampleFootprintLandscape(count: number): CosmosCloud {
  const rand = createSeededRandom(44004);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  // Shifted slightly higher/back so ALL 3 tracks sit cleanly above the split horizon divider!
  const tracks: ReadonlyArray<[number, number, number, number]> = [
    [-2.15, 0.55, -0.22, 1.08],
    [0.85, -0.95, 0.18, 1.12],
    [-1.25, -2.85, -0.15, 0.94],
  ];

  // Smooth distance to a tapered capsule segment for organic fleshy toes
  const segDist = (px: number, pz: number, ax: number, az: number, bx: number, bz: number) => {
    const abx = bx - ax; const abz = bz - az;
    const apx = px - ax; const apz = pz - az;
    const h = Math.max(0, Math.min(1, (apx * abx + apz * abz) / (abx * abx + abz * abz)));
    return Math.hypot(px - (ax + abx * h), pz - (az + abz * h));
  };

  // Returns [cavityDepth, rimHeight] at world (x, z) from all 3 theropod impressions
  const evalTracks = (x: number, z: number): [number, number] => {
    let cavity = 0;
    let rim = 0;
    for (const [tx, tz, rot, sc] of tracks) {
      const c = Math.cos(-rot); const s = Math.sin(-rot);
      const dx = (x - tx) / sc; const dz = (z - tz) / sc;
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      if (Math.abs(lx) > 2.1 || Math.abs(lz) > 2.1) continue;
      // Fleshy heel pad + 3 realistic narrow-splayed clawed theropod toes
      const dHeel = Math.hypot(lx / 0.48, (lz + 0.4) / 0.44) - 0.52;
      const dMid = segDist(lx, lz, 0.0, -0.15, 0.0, 1.4) - 0.21;
      const dLeft = segDist(lx, lz, -0.14, -0.06, -0.66, 0.98) - 0.17;
      const dRight = segDist(lx, lz, 0.14, -0.06, 0.66, 0.98) - 0.17;
      const d = Math.min(dHeel, dMid, dLeft, dRight);
      const dep = Math.exp(-Math.pow(Math.max(0, d + 0.14) / 0.18, 2.0)) * (d < 0.1 ? 1.0 : 0.0);
      const lip = Math.exp(-Math.pow((d - 0.1) / 0.15, 2.0));
      if (dep > cavity) cavity = dep;
      if (lip > rim) rim = lip;
    }
    return [cavity, rim];
  };

  for (let i = 0; i < count; i += 1) {
    // 72% displaced topographic contour waves; 28% high-density stippled cavity/rim fill
    if (i < count * 0.72) {
      const lineIdx = Math.floor(rand() * 66);
      const z = -7.2 + (lineIdx / 65) * 12.6;
      const x = (rand() - 0.5) * 19.5;
      const ridge = Math.sin(x * 0.48) * 0.24 + Math.cos(z * 0.42) * 0.2;
      const [cav, lip] = evalTracks(x, z);
      const y = -0.98 + ridge - cav * 0.62 + lip * 0.24;
      const warm = Math.max(0, Math.min(1, 0.36 + ridge * 1.4 + lip * 0.95));
      const shade = 1.0 - cav * 0.52;
      put(
        i, x, y, z,
        (0.42 + warm * 0.58) * shade,
        (0.24 + warm * 0.42) * shade,
        (0.08 + warm * 0.18) * shade,
        0.92 + lip * 0.75 + warm * 0.32, rand(), cav > 0.2 || lip > 0.35 ? 1 : 0, P, C, S, Ph, T,
      );
    } else {
      // Sculpted mud-rim & toe-pad stipple concentrated strictly inside/along the displaced contours
      const [tx, tz, rot, sc] = tracks[i % tracks.length];
      const lx = (rand() - 0.5) * 2.55;
      const lz = (rand() - 0.38) * 2.7;
      const c = Math.cos(rot); const s = Math.sin(rot);
      const wx = tx + (lx * c - lz * s) * sc;
      const wz = tz + (lx * s + lz * c) * sc;
      const [cav, lip] = evalTracks(wx, wz);
      if (cav < 0.08 && lip < 0.18) {
        put(i, 0, -25, 0, 0, 0, 0, 0.01, rand(), 1, P, C, S, Ph, T);
        continue;
      }
      const ridge = Math.sin(wx * 0.48) * 0.24 + Math.cos(wz * 0.42) * 0.2;
      const y = -0.98 + ridge - cav * 0.62 + lip * 0.24;
      const isLip = lip > cav;
      put(
        i, wx, y, wz,
        isLip ? 1.0 : 0.42,
        isLip ? 0.68 : 0.19,
        isLip ? 0.22 : 0.06,
        isLip ? 1.18 + rand() * 0.48 : 0.78 + rand() * 0.35, rand(), 1, P, C, S, Ph, T,
      );
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/**
 * 03 & 04 — Full Ultra Density + Preserved Eco-Mode Clarity T-Rex (260,000 desktop / 120K mobile!).
 */
export function sampleTRexVolume(root: THREE.Object3D, count: number): CosmosCloud {
  const rand = createSeededRandom(55005);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  const triangles: Array<{
    a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3;
    normal: THREE.Vector3; area: number; tag: number;
  }> = [];

  root.updateMatrixWorld(true);
  const vA = new THREE.Vector3(); const vB = new THREE.Vector3(); const vC = new THREE.Vector3();
  const ab = new THREE.Vector3(); const ac = new THREE.Vector3();
  const cosY = Math.cos(0.24); const sinY = Math.sin(0.24);

  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const posAttr = mesh.geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (!posAttr) return;
    const name = mesh.name.toLowerCase();
    const isEye = name.includes("eye") || name.includes("sphere");
    const isTooth = name.includes("tooth");
    const idx = mesh.geometry.index;
    const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(posAttr.count / 3);

    for (let t = 0; t < triCount; t += 1) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      vA.fromBufferAttribute(posAttr, i0).multiplyScalar(1.56);
      vB.fromBufferAttribute(posAttr, i1).multiplyScalar(1.56);
      vC.fromBufferAttribute(posAttr, i2).multiplyScalar(1.56);
      const midZ = (vA.z + vB.z + vC.z) / 3;
      const midY = (vA.y + vB.y + vC.y) / 3;
      const tag = isEye ? 2 : isTooth ? 5 : midZ > 2.7 && midY > 1.72 ? 1 : midZ > -0.35 && midY > 1.05 ? 3 : 4;
      for (const v of [vA, vB, vC]) {
        const rx = v.x * cosY + v.z * sinY;
        const rz = -v.x * sinY + v.z * cosY;
        v.set(rx, v.y - 1.32, rz + 0.2);
      }
      ab.subVectors(vB, vA); ac.subVectors(vC, vA);
      const normal = new THREE.Vector3().crossVectors(ab, ac);
      const area = normal.length() * 0.5;
      if (area < 1e-6) continue;
      normal.normalize();
      triangles.push({
        a: vA.clone(), b: vB.clone(), c: vC.clone(), normal,
        area: isEye ? area * 65 : isTooth ? area * 9.0 : area, tag,
      });
    }
  });

  if (triangles.length === 0) return { geometry: makeGeo(P, C, S, Ph, T), count: 0 };

  let totalArea = 0;
  const cdf = new Float32Array(triangles.length);
  for (let i = 0; i < triangles.length; i += 1) { totalArea += triangles[i].area; cdf[i] = totalArea; }

  const keyDir = new THREE.Vector3(0.42, 0.88, 0.4).normalize();
  const sideDir = new THREE.Vector3(0.95, 0.12, 0.18).normalize();

  for (let i = 0; i < count; i += 1) {
    const target = rand() * totalArea;
    let lo = 0; let hi = triangles.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < target) lo = mid + 1; else hi = mid;
    }
    const tri = triangles[lo];
    let u = rand(); let v = rand();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const w = 1 - u - v;
    const x = tri.a.x * w + tri.b.x * u + tri.c.x * v;
    const y = tri.a.y * w + tri.b.y * u + tri.c.y * v;
    const z = tri.a.z * w + tri.b.z * u + tri.c.z * v;

    if (tri.tag === 2) {
      put(i, x, y, z, 1.0, 0.78, 0.18, 1.48 + rand() * 0.4, rand(), 2, P, C, S, Ph, T);
    } else if (tri.tag === 5) {
      put(i, x, y, z, 0.98, 0.94, 0.84, 1.1 + rand() * 0.32, rand(), 5, P, C, S, Ph, T);
    } else {
      const rim = Math.pow(Math.max(0, 1 - Math.abs(tri.normal.dot(sideDir))), 1.7);
      const top = Math.max(0, tri.normal.dot(keyDir));
      const lit = Math.min(1, rim * 0.96 + top * 0.65);
      put(
        i, x, y, z,
        0.24 + lit * 0.74, 0.06 + Math.pow(lit, 1.32) * 0.72, 0.05 + Math.pow(lit, 2.15) * 0.32,
        0.78 + lit * 0.66 + Math.pow(rand(), 2.2) * 0.48, rand(), tri.tag, P, C, S, Ph, T,
      );
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** 05 — EXTINCTION: Sculpted craggy asteroid, flared wake, magenta rings & ember horizon (120K). */
export function sampleExtinctionStorm(count: number): CosmosCloud {
  const rand = createSeededRandom(66006);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const pick = rand();
    if (pick < 0.22) {
      // Dark rocky asteroid core with molten blazing leading edge (lower-left bow shock!)
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const crag = Math.sin(phi * 5 + theta * 3) * 0.16 + Math.cos(phi * 8 - theta * 6) * 0.1;
      const r = Math.max(0.45, 0.92 + crag) * Math.pow(rand(), 0.28);
      const nx = Math.sin(phi) * Math.cos(theta);
      const ny = Math.cos(phi) * 0.88;
      const nz = Math.sin(phi) * Math.sin(theta);
      const bowShock = Math.max(0, Math.min(1, (-nx * 0.72 - ny * 0.58 + nz * 0.25) * 0.95 + 0.22));
      put(
        i, 1.55 + nx * r, 2.55 + ny * r, -3.4 + nz * r,
        0.24 + bowShock * 0.76,
        0.08 + Math.pow(bowShock, 1.35) * 0.68,
        0.07 + Math.pow(bowShock, 2.1) * 0.28,
        0.92 + bowShock * 0.88 + rand() * 0.35, rand(), 0, P, C, S, Ph, T,
      );
    } else if (pick < 0.52) {
      // Flared atmospheric entry plasma wake trailing up-right behind the meteor
      const t = Math.pow(rand(), 0.78);
      const spread = 0.55 + t * 1.45;
      const off = (rand() - 0.5) * 2.0 * spread;
      const coreFade = Math.exp(-Math.pow(off / (0.5 + t * 0.95), 2.0));
      put(
        i, 1.85 + t * 6.8 + off * 0.58, 2.75 + t * 4.2 - off * 0.48, -3.5 - t * 2.0,
        (0.95 - t * 0.2) * (0.45 + coreFade * 0.55),
        (0.72 - t * 0.5) * (0.35 + coreFade * 0.65),
        (0.28 - t * 0.14) * coreFade,
        0.82 + (1 - t) * 0.78 * coreFade, rand(), 1, P, C, S, Ph, T,
      );
    } else if (pick < 0.68) {
      // 4 crisp magenta-violet atmospheric shockwave rings
      const ring = Math.floor(rand() * 4);
      const r = 1.9 + ring * 1.15;
      const a = rand() * Math.PI * 2;
      put(i, 1.55 + Math.cos(a) * r, 2.55 + Math.sin(a) * r * 0.58, -3.85, 0.88, 0.28 + ring * 0.08, 0.76, 0.96 + rand() * 0.42, rand(), 2, P, C, S, Ph, T);
    } else {
      // Rich ember-lit crater horizon waves across the lower frame
      const row = Math.floor(rand() * 34);
      const rf = row / 33;
      const z = -6.2 + rf * 11.8;
      const x = (rand() - 0.5) * 22.0;
      const y = -1.2 + Math.sin(x * 0.42) * 0.48 + Math.cos(z * 0.5) * 0.18;
      const horizonGlow = Math.exp(-Math.pow((x - 1.5) / 5.5, 2.0)) * 0.55;
      put(
        i, x, y, z,
        0.66 + rf * 0.32 + horizonGlow * 0.2,
        0.16 + rf * 0.22 + horizonGlow * 0.18,
        0.16 + (1 - rf) * 0.32,
        0.92 + rf * 0.42 + horizonGlow * 0.35, rand(), 2, P, C, S, Ph, T,
      );
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** 06 — WHAT REMAINS: Connected neural spine, swept parabolic ribcage, skull & unclipped ammonites (110K). */
export function sampleFossilStrata(root: THREE.Object3D | null, count: number): CosmosCloud {
  const rand = createSeededRandom(77007);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  const skullVerts: number[] = [];
  if (root) {
    root.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      const name = mesh.name.toLowerCase();
      const posAttr = mesh.geometry.attributes.position as THREE.BufferAttribute | undefined;
      if (!posAttr) return;
      const isTooth = name.includes("tooth");
      for (let v = 0; v < posAttr.count; v += isTooth ? 1 : 2) {
        const vx = posAttr.getX(v); const vy = posAttr.getY(v); const vz = posAttr.getZ(v);
        if (isTooth || (vz > 1.72 && vy > 1.12)) skullVerts.push(vx, vy, vz);
      }
    });
  }
  const numSkullV = Math.floor(skullVerts.length / 3);

  // Shared spine height curve so every vertebra AND every rib connects organically!
  const spineY = (t: number) => -0.24 + Math.sin(t * Math.PI) * 1.18 - (t < 0.25 ? (0.25 - t) * 0.45 : 0);
  const spineZ = (t: number) => Math.sin(t * 2.1) * 0.28;

  for (let i = 0; i < count; i += 1) {
    const band = rand();
    if (band < 0.27) {
      // Connected tapering vertebrae with sculpted centrum + dorsal neural spine!
      const seg = Math.floor(rand() * 28);
      const tCenter = seg / 27;
      const isNeural = rand() < 0.42;
      const t = tCenter + (rand() - 0.5) * (isNeural ? 0.016 : 0.032);
      const scale = 0.48 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.62;
      const x = -4.95 + t * 7.85;
      const y = spineY(t) + (isNeural ? rand() * 0.34 * scale + 0.06 : (rand() - 0.5) * 0.2 * scale);
      const z = spineZ(t) + (rand() - 0.5) * 0.14 * scale;
      const shade = isNeural ? 0.88 + rand() * 0.12 : 0.72 + rand() * 0.28;
      put(i, x, y, z, 0.96 * shade, 0.91 * shade, 0.79 * shade, 0.98 + rand() * 0.55, rand(), 0, P, C, S, Ph, T);
    } else if (band < 0.53) {
      // 11 anatomical curved parabolic ribs hinged DIRECTLY out of the spine!
      const rib = Math.floor(rand() * 11);
      const tSpine = 0.36 + (rib / 10) * 0.44;
      const rx0 = -4.95 + tSpine * 7.85;
      const ry0 = spineY(tSpine) - 0.04;
      const rz0 = spineZ(tSpine);
      const u = rand(); // 0 = spine socket -> 1 = curved distal rib tip
      const side = rand() > 0.42 ? 1 : -1;
      const ribDepth = 1.65 - Math.abs(rib - 4.5) * 0.14;
      const sweepX = Math.sin(u * Math.PI * 0.58) * 0.55 - Math.pow(u, 1.8) * 0.38;
      const dropY = Math.pow(u, 0.88) * ribDepth;
      const archZ = Math.sin(u * Math.PI * 0.82) * 0.72 * side;
      const frontShade = side > 0 ? 1.0 : 0.62;
      const tipFade = 1.0 - Math.pow(u, 2.4) * 0.35;
      put(
        i,
        rx0 - sweepX * 0.6 + (rand() - 0.5) * 0.045,
        ry0 - dropY + (rand() - 0.5) * 0.03,
        rz0 + archZ,
        0.94 * frontShade * tipFade,
        0.88 * frontShade * tipFade,
        0.74 * frontShade * tipFade,
        0.94 + frontShade * 0.42, rand(), 0, P, C, S, Ph, T,
      );
    } else if (band < 0.73 && numSkullV > 0) {
      // GLB skull lifted slightly & brightened across cranium so upper jaw + braincase read clearly
      const vi = Math.floor(rand() * numSkullV) * 3;
      put(i, skullVerts[vi + 2] * 1.54 + 0.15, skullVerts[vi + 1] * 1.54 - 2.75, -skullVerts[vi] * 1.54, 1.0, 0.95, 0.84, 1.2 + rand() * 0.58, rand(), 0, P, C, S, Ph, T);
    } else if (band < 0.81) {
      // Both ammonites unclipped and cleanly separated from the skull neck
      const a = rand() * Math.PI * 5.6;
      const r = 0.08 + a * 0.052;
      const left = rand() < 0.5;
      put(i, (left ? -3.45 : 3.65) + Math.cos(a) * r, -1.25, (left ? 1.55 : 2.15) + Math.sin(a) * r, 0.96, 0.84, 0.52, 1.15 + rand() * 0.52, rand(), 0, P, C, S, Ph, T);
    } else {
      // Layered fossilized sediment strata bands spanning the lower plate
      const row = Math.floor(rand() * 24);
      const rf = row / 23;
      put(i, (rand() - 0.5) * 19.5, -1.16 - row * 0.085, -4.4 + rf * 9.8, 0.68 - rf * 0.12, 0.62 - rf * 0.12, 0.52 - rf * 0.1, 0.88 + rand() * 0.36, rand(), 0, P, C, S, Ph, T);
    }
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}

/** 07 — REFLECTION: Upright luminous 5-pointed stars + wide halo + unobstructed floor ripples (80K). */
export function sampleReflectionCosmos(count: number): CosmosCloud {
  const rand = createSeededRandom(88008);
  const P = new Float32Array(count * 3);
  const C = new Float32Array(count * 3);
  const S = new Float32Array(count);
  const Ph = new Float32Array(count);
  const T = new Float32Array(count);

  let idx = 0;
  const starsBudget = Math.floor(count * 0.16);
  const perStar = Math.floor(starsBudget / 5);
  for (let s = 0; s < 5; s += 1) {
    const sx = -1.6 + s * 0.8;
    const sy = 2.92 + (s === 2 ? 0.08 : 0);
    for (let k = 0; k < perStar && idx < count; k += 1) {
      const arm = Math.floor(rand() * 5);
      // +PI/2 points the top apex straight UP in WebGL coordinates!
      const a0 = Math.PI / 2 + (arm * Math.PI * 2) / 5;
      const a1 = a0 + Math.PI / 5;
      const a2 = a0 + (Math.PI * 2) / 5;
      // Fill radially from center toward the star's outer/inner polygon edge for luminous emblem look
      const edgePick = rand() < 0.5;
      const u = rand();
      const bx = edgePick
        ? Math.cos(a0) * 0.25 * (1 - u) + Math.cos(a1) * 0.105 * u
        : Math.cos(a1) * 0.105 * (1 - u) + Math.cos(a2) * 0.25 * u;
      const by = edgePick
        ? Math.sin(a0) * 0.25 * (1 - u) + Math.sin(a1) * 0.105 * u
        : Math.sin(a1) * 0.105 * (1 - u) + Math.sin(a2) * 0.25 * u;
      const radFill = rand() < 0.42 ? 1.0 : Math.sqrt(rand());
      put(idx, sx + bx * radFill, sy + by * radFill, 0.25, 1.0, 0.86, 0.44, 1.08 + radFill * 0.52, rand(), 11 + s, P, C, S, Ph, T);
      idx += 1;
    }
  }

  while (idx < count) {
    const ring = Math.floor(rand() * 16);
    const r = 1.65 + ring * 0.64;
    const a = rand() * Math.PI * 2;
    const isHalo = rand() < 0.28;
    if (isHalo) {
      // Wide outer halo framing the entire archive card without crossing the save footer text!
      put(idx, Math.cos(a) * (5.3 + (ring % 3) * 0.36), Math.sin(a) * 3.15 + 0.36, -2.6, 0.84, 0.68, 0.38, 0.85 + rand() * 0.42, rand(), 0, P, C, S, Ph, T);
    } else {
      // Calmer lower floor ripples leaving crisp dark breathing room under the button
      put(idx, Math.cos(a) * r, -2.35, Math.sin(a) * r * 0.58, 0.72, 0.62, 0.4, 0.86 + rand() * 0.44, rand(), 2, P, C, S, Ph, T);
    }
    idx += 1;
  }
  return { geometry: makeGeo(P, C, S, Ph, T), count };
}
