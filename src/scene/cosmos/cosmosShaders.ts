import * as THREE from "three";

export interface CosmosShaderOptions {
  blending?: THREE.Blending;
  baseOpacity?: number;
  minPointSize?: number;
  maxPointSize?: number;
  sizeScale?: number;
  glow?: number;
  isGenesis?: boolean;
  isWorld?: boolean;
  isWaterfall?: boolean;
  isCreature?: boolean;
  isMeteor?: boolean;
  isReflection?: boolean;
}

const VERTEX = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aTag;

  uniform float uTime;
  uniform float uOpacity;
  uniform float uDisperse;
  uniform float uTransMode;
  uniform float uPointerStrength;
  uniform float uCalm;
  uniform float uPixelRatio;
  uniform float uMinSize;
  uniform float uMaxSize;
  uniform float uSizeScale;
  uniform float uRoar;
  uniform float uStarBurst;
  uniform float uAnatomyMode;
  uniform float uAnatomyMix;
  uniform float uEyeReveal;
  uniform float uBodyReveal;
  uniform float uSelectedRating;
  uniform float uHoveredRating;
  uniform float uTintMix;
  uniform vec3 uTint;
  uniform vec2 uPointer;

  varying vec3 vColor;
  varying float vAlpha;

  vec3 curlField(vec3 p, float t) {
    float a = sin(p.y * 0.85 + t * 0.62) * cos(p.z * 0.7 - t * 0.42);
    float b = sin(p.z * 0.82 - t * 0.56) * cos(p.x * 0.74 + t * 0.48);
    float c = sin(p.x * 0.78 + t * 0.52) * cos(p.y * 0.72 - t * 0.36);
    return vec3(b - c, c - a, a - b);
  }

  void main() {
    float alive = 1.0 - uCalm;
    vec3 pos = position;
    vec3 col = aColor;
    float alpha = uOpacity;
    float sizeMul = 1.0;

    // 00 — GENESIS: slow cosmic swirl gathering toward center
    #ifdef IS_GENESIS
      float r = length(pos.xz);
      float spin = uTime * (0.045 + 0.14 / (1.0 + r * 0.38)) * alive;
      float cs = cos(spin);
      float sn = sin(spin);
      pos.xz = vec2(pos.x * cs - pos.z * sn, pos.x * sn + pos.z * cs);
      if (aTag > 0.5 && aTag < 1.5) {
        sizeMul = 1.2 + 0.25 * sin(uTime * 1.9 + aPhase * 16.0) * alive;
      }
      if (aTag > 1.5) {
        float pulse = 0.8 + 0.32 * sin(uTime * 1.2 + aPhase * 10.0) * alive;
        pos *= mix(1.0, pulse, 0.08);
      }
    #endif

    // 01 — LOST WORLD: canopy sway, pterosaur wing flap, crescent moon glow
    #ifdef IS_WORLD
      if (aTag > 2.5 && aTag < 3.5) {
        float wingDist = abs(pos.x - round(pos.x * 0.5) * 2.0);
        pos.y += sin(uTime * 2.9 + aPhase * 6.0) * 0.15 * wingDist * alive;
        pos.x += sin(uTime * 0.26 + aPhase * 2.0) * 0.55 * alive;
      } else if (aTag < 0.5) {
        float canopy = smoothstep(0.0, 4.5, pos.y + 1.4);
        pos.x += sin(uTime * 0.58 + pos.y * 0.42 + pos.z * 0.28) * 0.11 * canopy * alive;
      } else if (aTag > 3.5 && aTag < 4.5) {
        sizeMul = 1.22;
      }
    #endif

    // Multi-stream curved waterfall + wide foreground meandering mirror river
    #ifdef IS_WATERFALL
      if (aTag > 0.5 && aTag < 1.5) {
        float flow = fract(aPhase + uTime * 0.42 * alive);
        pos.y -= flow * 3.1;
        pos.z += flow * 0.55;
        pos.x += sin(flow * 6.28318 + aPhase * 14.0) * 0.08;
        alpha *= sin(flow * 3.14159);
      } else if (aTag > 1.5) {
        pos.y += sin(pos.x * 2.2 + uTime * 1.65 * alive) * 0.028;
        pos.x += sin(uTime * 0.72 + aPhase * 18.0) * 0.05 * alive;
      }
    #endif

    // 03 & 04 — Volumetric 240K particle T-Rex
    #ifdef IS_CREATURE
      float isBody = step(0.5, aTag) * (1.0 - step(5.5, aTag));
      if (isBody > 0.5) {
        float chest = exp(-pow((pos.z - 0.8) / 1.55, 2.0)) * smoothstep(0.0, 1.85, pos.y);
        float breath = sin(uTime * 1.32) * 0.046 * alive;
        pos.x *= 1.0 + breath * chest;
        pos.y += breath * chest * 0.48 + sin(uTime * 0.66) * 0.03 * alive;

        float tail = smoothstep(-0.2, -5.0, pos.z);
        pos.x += sin(uTime * 0.9 - pos.z * 0.65) * 0.28 * tail * alive;

        float neckHead = smoothstep(1.8, 4.4, pos.z) * smoothstep(0.75, 2.2, pos.y);
        pos.x += (sin(uTime * 0.55) * 0.09 + uPointer.x * 0.32) * neckHead * alive;
        pos.y += uPointer.y * 0.15 * neckHead * alive;

        float jaw = smoothstep(2.9, 4.35, pos.z) * (1.0 - smoothstep(1.38, 1.78, pos.y));
        float autoBreathJaw = 0.075 + 0.05 * sin(uTime * 1.32 - 0.35) * alive;
        pos.y -= (autoBreathJaw + uRoar * 0.48) * jaw;

        if (uAnatomyMix > 0.01) {
          vec3 sep = vec3(0.0);
          if (aTag < 2.5 || (aTag > 4.5 && aTag < 5.5)) sep = vec3(0.0, 0.12, 0.28);
          else if (aTag < 3.5) sep = vec3(0.0, 0.05, 0.0);
          else sep = vec3(0.0, -0.04, -0.24);
          pos += sep * uAnatomyMix;

          float lum = clamp(dot(col, vec3(0.35, 0.45, 0.2)), 0.08, 1.0);
          vec3 anatCol = (aTag > 4.5 && aTag < 5.5)
            ? vec3(1.0, 0.97, 0.88)
            : (aTag > 1.5 && aTag < 2.5)
              ? vec3(1.0, 0.74, 0.18)
              : (aTag < 1.5)
                ? mix(vec3(0.56, 0.18, 0.52), vec3(0.99, 0.92, 0.76), lum)
                : mix(vec3(0.46, 0.12, 0.5), vec3(0.98, 0.64, 0.24), lum);
          col = mix(col, anatCol, uAnatomyMix * 0.82);

          if (uAnatomyMode > 0.5) {
            bool isSkull = aTag < 2.5 || (aTag > 4.5 && aTag < 5.5);
            bool isTorso = aTag > 2.5 && aTag < 3.5;
            bool isLimbs = aTag > 3.5 && aTag < 4.5;
            bool match =
              (uAnatomyMode < 1.5 && isSkull) ||
              (uAnatomyMode >= 1.5 && uAnatomyMode < 2.5 && isTorso) ||
              (uAnatomyMode >= 2.5 && isLimbs);
            alpha *= mix(1.0, match ? 1.2 : 0.11, uAnatomyMix);
          }
        }

        if (aTag > 1.5 && aTag < 2.5) {
          alpha *= uEyeReveal;
          sizeMul = 1.68 + 0.22 * sin(uTime * 3.1) * alive;
          col *= 1.42 + uRoar * 0.48;
        } else if (aTag > 4.5 && aTag < 5.5) {
          alpha *= max(uBodyReveal, uEyeReveal * 0.88);
          sizeMul = 1.24;
        } else {
          alpha *= uBodyReveal;
        }
      } else {
        float rise = fract(aPhase * 5.0 + uTime * 0.088 * alive);
        pos.y += rise * 2.8;
        pos.x += sin(uTime * 0.7 + aPhase * 20.0) * 0.38 * alive;
        alpha *= uBodyReveal * sin(rise * 3.14159) * 0.88;
      }
    #endif

    // 05 — Jagged volcanic meteor & plunging shockwave streaks
    #ifdef IS_METEOR
      if (aTag < 0.5) {
        sizeMul = 0.9 + 0.18 * sin(uTime * 5.4 + aPhase * 18.0) * alive;
        float drift = sin(uTime * 1.5 + aPhase * 12.0) * 0.08 * alive;
        pos.xy += vec2(-drift, -drift * 0.72);
      } else if (aTag < 1.5) {
        float streak = fract(aPhase + uTime * 0.34 * alive);
        pos += vec3(streak * 2.8, streak * 2.0, -streak * 0.75);
        alpha *= 1.0 - streak * 0.86;
      }
    #endif

    // 07 — Reflection cosmos arena, mirror pool & 5 glowing interactive 3D stars
    #ifdef IS_REFLECTION
      if (aTag >= 10.5 && aTag <= 15.5) {
        float starIdx = aTag - 10.0;
        float isLitStar = step(starIdx, uSelectedRating + 0.01);
        float isHoverStar = step(starIdx, uHoveredRating + 0.01) * step(0.5, uHoveredRating);
        float litAmt = max(isLitStar, isHoverStar * 0.78);
        col = mix(vec3(0.54, 0.44, 0.28), vec3(1.0, 0.9, 0.48), litAmt);
        sizeMul = mix(0.95, 1.55 + 0.18 * sin(uTime * 3.8 + starIdx), litAmt);
        alpha *= mix(0.58, 1.25, litAmt);
        float burst = uStarBurst * (0.14 + fract(aPhase * 13.0) * 0.32);
        pos += vec3(cos(aPhase * 6.28318), sin(aPhase * 6.28318), sin(aPhase * 12.0) * 0.2) * burst * isLitStar;
      } else if (aTag > 1.5 && aTag < 2.5) {
        pos.y += sin(pos.x * 1.8 + uTime * 1.15 * alive) * 0.032;
      }
    #endif

    vec3 curl = curlField(pos * 0.52, uTime * 0.62 * alive);
    pos += curl * (0.024 + 0.016 * sin(aPhase * 11.0)) * alive;

    vec2 pWorld = uPointer * vec2(6.8, 3.9);
    vec2 toP = pos.xy - pWorld;
    float pDist = length(toP);
    float influence = exp(-pDist * pDist * 0.11) * uPointerStrength;
    pos.xy += normalize(toP + vec2(0.0001)) * influence * 0.38;
    pos.xy += uPointer * 0.06;

    if (uDisperse > 0.001) {
      float ang = aPhase * 6.28318;
      vec3 disp = vec3(0.0);
      if (uTransMode < 0.5) {
        disp = vec3(normalize(pos.x + 0.001) * 3.2 + cos(ang) * 1.8, 2.2 + fract(aPhase * 5.0) * 2.4, sin(ang) * 2.2);
      } else if (uTransMode < 1.5) {
        disp = vec3(curl.x * 2.6, -2.9 - fract(aPhase * 5.3) * 1.8, curl.z * 2.2);
      } else if (uTransMode < 2.5) {
        disp = vec3(-pos.x * 0.78 + cos(ang) * 1.8, 1.5 + sin(ang) * 1.2, -pos.z * 0.78 + sin(ang) * 1.8);
      } else if (uTransMode < 3.5) {
        disp = vec3(-4.2 - fract(aPhase * 3.9) * 3.6, 1.4 + curl.y * 2.4, curl.z * 2.8);
      } else {
        disp = curl * 2.4 + vec3(cos(ang) * 1.4, -0.6 + fract(aPhase * 6.1) * 2.8, sin(ang) * 1.4);
      }
      pos += disp * uDisperse;
      alpha *= 1.0 - smoothstep(0.26, 1.0, uDisperse);
    }

    float wave = 0.92 + 0.14 * sin(pos.x * 0.5 - uTime * 1.2 + aPhase * 6.0) * alive;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depthScale = uSizeScale / max(1.5, -mvPos.z);
    float twinkle = 0.86 + 0.14 * sin(uTime * 2.2 + aPhase * 28.0) * alive;
    gl_PointSize = clamp(aSize * depthScale * twinkle * sizeMul * uPixelRatio, uMinSize, uMaxSize);

    float distFade = smoothstep(48.0, 5.2, -mvPos.z);
    vColor = mix(col, uTint, uTintMix) * wave * (0.94 + 0.16 * twinkle);
    vAlpha = clamp(alpha * distFade, 0.0, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uGlow;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5 || vAlpha < 0.01) discard;
    float core = smoothstep(0.48, 0.08, d);
    float halo = pow(max(0.0, 1.0 - d * 2.0), 2.4) * uGlow;
    float mask = clamp(core + halo, 0.0, 1.0);
    gl_FragColor = vec4(vColor, mask * vAlpha);
  }
`;

export function createCosmosMaterial(opts: CosmosShaderOptions = {}): THREE.ShaderMaterial {
  const defines: Record<string, number> = {};
  if (opts.isGenesis) defines.IS_GENESIS = 1;
  if (opts.isWorld) defines.IS_WORLD = 1;
  if (opts.isWaterfall) defines.IS_WATERFALL = 1;
  if (opts.isCreature) defines.IS_CREATURE = 1;
  if (opts.isMeteor) defines.IS_METEOR = 1;
  if (opts.isReflection) defines.IS_REFLECTION = 1;

  return new THREE.ShaderMaterial({
    defines,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: opts.blending ?? THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: opts.baseOpacity ?? 0.94 },
      uDisperse: { value: 0.0 },
      uTransMode: { value: 0.0 },
      uPointerStrength: { value: 0.25 },
      uCalm: { value: 0.0 },
      uPixelRatio: {
        value: typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 1.5),
      },
      uMinSize: { value: opts.minPointSize ?? 1.1 },
      uMaxSize: { value: opts.maxPointSize ?? 4.0 },
      uSizeScale: { value: opts.sizeScale ?? 12.2 },
      uGlow: { value: opts.glow ?? 0.24 },
      uRoar: { value: 0.0 },
      uStarBurst: { value: 0.0 },
      uAnatomyMode: { value: 0.0 },
      uAnatomyMix: { value: 0.0 },
      uEyeReveal: { value: 1.0 },
      uBodyReveal: { value: 1.0 },
      uSelectedRating: { value: 0.0 },
      uHoveredRating: { value: 0.0 },
      uTintMix: { value: 0.0 },
      uTint: { value: new THREE.Color("#ffffff") },
      uPointer: { value: new THREE.Vector2(0, 0) },
    },
  });
}
