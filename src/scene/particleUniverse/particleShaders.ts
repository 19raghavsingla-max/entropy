import * as THREE from "three";

export interface StippleMaterialOptions {
  blending?: THREE.Blending;
  baseOpacity?: number;
  minPointSize?: number;
  maxPointSize?: number;
  sizeScale?: number;
  glow?: number;
  isBook?: boolean;
  isCreature?: boolean;
  isWaterfall?: boolean;
  isMeteor?: boolean;
  isReview?: boolean;
}

const COMMON_VERTEX = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aTag;

  uniform float uTime;
  uniform float uOpacity;
  uniform float uReveal;
  uniform float uDisperse;
  uniform float uBookOpen;
  uniform float uBookDrop;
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

  void main() {
    float alive = 1.0 - uCalm;
    vec3 pos = position;
    vec3 col = aColor;
    float alpha = uOpacity;
    float sizeMul = 1.0;

    // Monumental particle book opening/fanning deformation (curved wing articulation)
    #ifdef IS_BOOK
      float side = sign(pos.x);
      float ax = abs(pos.x);
      if (aTag < 0.5 || (aTag > 1.5 && aTag < 2.5) || aTag > 3.5) {
        float openAngle = mix(0.62, 0.08, uBookOpen);
        float arch = sin(clamp(ax / 5.4, 0.0, 1.0) * 3.14159) * mix(0.88, 0.34, uBookOpen);
        float c = cos(openAngle);
        float s = sin(openAngle);
        float rx = ax * c - pos.y * s;
        float ry = ax * s + pos.y * c + arch;
        pos.x = side * rx;
        pos.y = ry;
      }
      if (aTag > 2.5 && aTag < 3.5) {
        float lift = fract(aPhase * 3.7 + uTime * 0.045 * alive);
        pos.y += lift * mix(2.4, 1.2, uBookOpen);
        pos.x += sin(uTime * 0.5 + aPhase * 18.0) * 0.22 * alive;
        alpha *= sin(lift * 3.14159);
      }
      pos.y -= uBookDrop;
      if (aTag > 0.5 && aTag < 1.5) {
        sizeMul = 1.18 + 0.14 * sin(uTime * 1.9 + aPhase * 12.0) * alive;
      }
    #endif

    // Volumetric particle T-Rex animation (breathing, tail sway, head turn, jaw roar, anatomy split)
    #ifdef IS_CREATURE
      float isBody = step(0.5, aTag) * (1.0 - step(5.5, aTag));
      if (isBody > 0.5) {
        float chest = exp(-pow((pos.z - 0.8) / 1.5, 2.0)) * smoothstep(0.1, 1.8, pos.y);
        float breath = sin(uTime * 1.35) * 0.042 * alive;
        pos.x *= 1.0 + breath * chest;
        pos.y += breath * chest * 0.45;

        float tail = smoothstep(-0.2, -5.0, pos.z);
        pos.x += sin(uTime * 0.92 - pos.z * 0.65) * 0.24 * tail * alive;

        float neckHead = smoothstep(1.8, 4.4, pos.z) * smoothstep(0.8, 2.2, pos.y);
        pos.x += (sin(uTime * 0.55) * 0.09 + uPointer.x * 0.28) * neckHead * alive;
        pos.y += (uPointer.y * 0.14) * neckHead * alive;

        float jaw = smoothstep(2.9, 4.35, pos.z) * (1.0 - smoothstep(1.38, 1.78, pos.y));
        float autoBreathJaw = 0.06 + 0.045 * sin(uTime * 1.35 - 0.4) * alive;
        pos.y -= (autoBreathJaw + uRoar * 0.44) * jaw;

        if (uAnatomyMix > 0.01) {
          vec3 sep = vec3(0.0);
          if (aTag < 2.5 || (aTag > 4.5 && aTag < 5.5)) sep = vec3(0.0, 0.12, 0.24);
          else if (aTag < 3.5) sep = vec3(0.0, 0.06, 0.0);
          else sep = vec3(0.0, -0.04, -0.22);
          pos += sep * uAnatomyMix;

          float lum = clamp(dot(col, vec3(0.35, 0.45, 0.2)), 0.1, 1.0);
          vec3 anatCol = (aTag > 4.5 && aTag < 5.5)
            ? vec3(1.0, 0.96, 0.88)
            : (aTag > 1.5 && aTag < 2.5)
              ? vec3(1.0, 0.72, 0.16)
              : (aTag < 1.5)
                ? mix(vec3(0.45, 0.18, 0.36), vec3(0.98, 0.91, 0.74), lum)
                : mix(vec3(0.38, 0.12, 0.38), vec3(0.96, 0.62, 0.24), lum);
          col = mix(col, anatCol, uAnatomyMix * 0.78);

          if (uAnatomyMode > 0.5) {
            bool isSkull = aTag < 2.5 || (aTag > 4.5 && aTag < 5.5);
            bool isTorso = aTag > 2.5 && aTag < 3.5;
            bool isLimbs = aTag > 3.5 && aTag < 4.5;
            bool match =
              (uAnatomyMode < 1.5 && isSkull) ||
              (uAnatomyMode >= 1.5 && uAnatomyMode < 2.5 && isTorso) ||
              (uAnatomyMode >= 2.5 && isLimbs);
            alpha *= mix(1.0, match ? 1.18 : 0.12, uAnatomyMix);
          }
        }

        if (aTag > 1.5 && aTag < 2.5) {
          alpha *= uEyeReveal;
          sizeMul = 1.48 + 0.22 * sin(uTime * 3.1) * alive;
          col *= 1.35 + uRoar * 0.45;
        } else if (aTag > 4.5 && aTag < 5.5) {
          alpha *= max(uBodyReveal, uEyeReveal * 0.85);
          sizeMul = 1.18;
        } else {
          alpha *= uBodyReveal;
        }
      } else {
        float rise = fract(aPhase * 5.0 + uTime * 0.08 * alive);
        pos.y += rise * 2.2;
        pos.x += sin(uTime * 0.7 + aPhase * 20.0) * 0.35 * alive;
        alpha *= uBodyReveal * sin(rise * 3.14159) * 0.85;
      }
    #endif

    // Cascading particle waterfall continuous downward flow
    #ifdef IS_WATERFALL
      if (aTag > 0.5 && aTag < 1.5) {
        float flow = fract(aPhase + uTime * 0.36 * alive);
        pos.y -= flow * 2.85;
        pos.z += flow * 0.42;
        pos.x += sin(flow * 6.28318 + aPhase * 12.0) * 0.06;
        alpha *= sin(flow * 3.14159);
      } else if (aTag > 1.5) {
        pos.y += sin(pos.x * 2.8 + uTime * 1.6 * alive) * 0.025;
        pos.x += sin(uTime * 0.7 + aPhase * 20.0) * 0.04 * alive;
      }
    #endif

    // Blazing meteor continuous diagonal plunge streak
    #ifdef IS_METEOR
      if (aTag < 0.5) {
        float pulse = 0.88 + 0.16 * sin(uTime * 4.5 + aPhase * 18.0) * alive;
        sizeMul = pulse;
        float drift = sin(uTime * 1.4 + aPhase * 12.0) * 0.08 * alive;
        pos.xy += vec2(-drift, -drift * 0.7);
      } else {
        float streak = fract(aPhase + uTime * 0.28 * alive);
        pos += vec3(streak * 1.8, streak * 1.35, -streak * 0.6);
        alpha *= 1.0 - streak * 0.85;
      }
    #endif

    // Final particle review page: 5 interactive particle stars + golden burst
    #ifdef IS_REVIEW
      if (aTag >= 10.5 && aTag <= 15.5) {
        float starIdx = aTag - 10.0;
        float isLitStar = step(starIdx, uSelectedRating + 0.01);
        float isHoverStar = step(starIdx, uHoveredRating + 0.01) * step(0.5, uHoveredRating);
        float litAmt = max(isLitStar, isHoverStar * 0.78);
        col = mix(vec3(0.52, 0.4, 0.2), vec3(1.0, 0.9, 0.48), litAmt);
        sizeMul = mix(0.92, 1.48 + 0.18 * sin(uTime * 3.8 + starIdx), litAmt);
        alpha *= mix(0.58, 1.25, litAmt);
        float burst = uStarBurst * (0.14 + fract(aPhase * 13.0) * 0.28);
        pos += vec3(cos(aPhase * 6.28318), sin(aPhase * 6.28318), sin(aPhase * 12.0) * 0.25) * burst * isLitStar;
      } else if (aTag > 0.5 && aTag < 1.5 && uStarBurst > 0.02) {
        float d = length(pos.xy);
        pos.z += sin(d * 2.2 - uTime * 6.0) * 0.12 * uStarBurst;
      }
    #endif

    // Organic ambient wind/float motion
    float sway = (0.026 + 0.016 * sin(aPhase * 9.0)) * alive;
    pos.x += sin(uTime * 0.42 + aPhase * 14.0) * sway;
    pos.y += cos(uTime * 0.36 + aPhase * 11.0) * sway * 0.8;

    pos.xy += uPointer * uPointerStrength * (0.65 + 0.35 * sin(aPhase * 10.0));

    if (uDisperse > 0.001) {
      float ang = aPhase * 6.28318;
      float lift = fract(aPhase * 7.3) * 2.8 + 0.6;
      vec3 scatter = vec3(
        cos(ang) * (1.8 + fract(aPhase * 3.1) * 4.2),
        sin(ang * 1.4) * 1.6 + lift,
        sin(ang) * (1.8 + fract(aPhase * 5.7) * 3.8)
      );
      pos += scatter * uDisperse;
      alpha *= (1.0 - smoothstep(0.25, 1.0, uDisperse));
    }

    float revealMask = smoothstep(uReveal - 0.18, uReveal + 0.04, 1.0 - clamp((pos.y + 2.8) / 8.5, 0.0, 1.0));
    float emerg = mix(1.0, revealMask, step(uReveal, 0.999));
    alpha *= emerg;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depthScale = uSizeScale / max(1.5, -mvPos.z);
    float twinkle = 0.84 + 0.16 * sin(uTime * 2.1 + aPhase * 28.0) * alive;
    gl_PointSize = clamp(aSize * depthScale * twinkle * sizeMul * uPixelRatio, uMinSize, uMaxSize);

    float distFade = smoothstep(42.0, 5.5, -mvPos.z);
    vColor = mix(col, uTint, uTintMix) * (0.94 + 0.16 * twinkle);
    vAlpha = clamp(alpha * distFade, 0.0, 1.0);
  }
`;

const COMMON_FRAGMENT = /* glsl */ `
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

export function createStippleMaterial(opts: StippleMaterialOptions = {}): THREE.ShaderMaterial {
  const defines: Record<string, number> = {};
  if (opts.isBook) defines.IS_BOOK = 1;
  if (opts.isCreature) defines.IS_CREATURE = 1;
  if (opts.isWaterfall) defines.IS_WATERFALL = 1;
  if (opts.isMeteor) defines.IS_METEOR = 1;
  if (opts.isReview) defines.IS_REVIEW = 1;

  return new THREE.ShaderMaterial({
    defines,
    vertexShader: COMMON_VERTEX,
    fragmentShader: COMMON_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: opts.blending ?? THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: opts.baseOpacity ?? 0.95 },
      uReveal: { value: 1.0 },
      uDisperse: { value: 0.0 },
      uBookOpen: { value: 0.0 },
      uBookDrop: { value: 0.0 },
      uPointerStrength: { value: 0.14 },
      uCalm: { value: 0.0 },
      uPixelRatio: {
        value: typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 1.5),
      },
      uMinSize: { value: opts.minPointSize ?? 1.45 },
      uMaxSize: { value: opts.maxPointSize ?? 4.6 },
      uSizeScale: { value: opts.sizeScale ?? 14.5 },
      uGlow: { value: opts.glow ?? 0.25 },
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
