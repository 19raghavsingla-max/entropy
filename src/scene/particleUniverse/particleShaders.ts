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
  isWorld?: boolean;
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
  uniform float uTransMode;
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

  vec3 curlField(vec3 p, float t) {
    float a = sin(p.y * 0.9 + t * 0.68) * cos(p.z * 0.72 - t * 0.44);
    float b = sin(p.z * 0.85 - t * 0.58) * cos(p.x * 0.76 + t * 0.48);
    float c = sin(p.x * 0.82 + t * 0.54) * cos(p.y * 0.74 - t * 0.38);
    return vec3(b - c, c - a, a - b);
  }

  void main() {
    float alive = 1.0 - uCalm;
    vec3 pos = position;
    vec3 col = aColor;
    float alpha = uOpacity;
    float sizeMul = 1.0;

    // 1) Monumental particle book opening & soft curved wing articulation
    #ifdef IS_BOOK
      float side = sign(pos.x);
      float ax = abs(pos.x);
      if (aTag < 0.5 || (aTag > 1.5 && aTag < 2.5) || aTag > 3.5) {
        float openAngle = mix(0.46, 0.04, uBookOpen);
        float archNorm = clamp(ax / 6.2, 0.0, 1.0);
        // Smooth organic catenary wing arch (no angular trapezoid!)
        float arch = sin(archNorm * 3.14159) * mix(0.95, 0.52, uBookOpen) - pow(archNorm, 2.2) * 0.32;
        float c = cos(openAngle);
        float s = sin(openAngle);
        float rx = ax * c - pos.y * s;
        float ry = ax * s + pos.y * c + arch;
        pos.x = side * rx;
        pos.y = ry;
      }
      if (aTag > 2.5 && aTag < 3.5) {
        float lift = fract(aPhase * 3.7 + uTime * 0.042 * alive);
        pos.y += lift * mix(3.2, 1.5, uBookOpen);
        pos.x += sin(uTime * 0.45 + aPhase * 18.0) * 0.32 * alive;
        alpha *= sin(lift * 3.14159) * 0.92;
      }
      pos.y -= uBookDrop;
      if (aTag > 0.5 && aTag < 1.5) {
        sizeMul = 1.2 + 0.16 * sin(uTime * 1.9 + aPhase * 12.0) * alive;
      }
    #endif

    // 2) Full-frame prehistoric world subtle wing flap & canopy wind
    #ifdef IS_WORLD
      if (aTag > 2.5 && aTag < 3.5) {
        // Soaring particle pterosaurs gliding & flapping gently
        float wingDist = abs(pos.x - round(pos.x * 0.5) * 2.0);
        pos.y += sin(uTime * 2.8 + aPhase * 6.0) * 0.14 * wingDist * alive;
        pos.x += sin(uTime * 0.25 + aPhase * 2.0) * 0.45 * alive;
      } else if (aTag < 0.5) {
        // Tree canopies gently swaying in prehistoric breeze
        float canopy = smoothstep(0.0, 4.5, pos.y + 1.2);
        pos.x += sin(uTime * 0.55 + pos.y * 0.4 + pos.z * 0.3) * 0.09 * canopy * alive;
      } else if (aTag > 3.5 && aTag < 4.5) {
        // Crescent moon crisp constant luminance
        sizeMul = 1.18;
      }
    #endif

    // 3) Volumetric 220K particle T-Rex animation
    #ifdef IS_CREATURE
      float isBody = step(0.5, aTag) * (1.0 - step(5.5, aTag));
      if (isBody > 0.5) {
        float chest = exp(-pow((pos.z - 0.8) / 1.55, 2.0)) * smoothstep(0.0, 1.85, pos.y);
        float breath = sin(uTime * 1.32) * 0.044 * alive;
        pos.x *= 1.0 + breath * chest;
        pos.y += breath * chest * 0.45;

        float tail = smoothstep(-0.2, -5.0, pos.z);
        pos.x += sin(uTime * 0.9 - pos.z * 0.65) * 0.26 * tail * alive;

        float neckHead = smoothstep(1.8, 4.4, pos.z) * smoothstep(0.75, 2.2, pos.y);
        pos.x += (sin(uTime * 0.55) * 0.08 + uPointer.x * 0.3) * neckHead * alive;
        pos.y += uPointer.y * 0.14 * neckHead * alive;

        float jaw = smoothstep(2.9, 4.35, pos.z) * (1.0 - smoothstep(1.38, 1.78, pos.y));
        float autoBreathJaw = 0.07 + 0.05 * sin(uTime * 1.32 - 0.35) * alive;
        pos.y -= (autoBreathJaw + uRoar * 0.46) * jaw;

        if (uAnatomyMix > 0.01) {
          vec3 sep = vec3(0.0);
          if (aTag < 2.5 || (aTag > 4.5 && aTag < 5.5)) sep = vec3(0.0, 0.12, 0.26);
          else if (aTag < 3.5) sep = vec3(0.0, 0.05, 0.0);
          else sep = vec3(0.0, -0.04, -0.22);
          pos += sep * uAnatomyMix;

          float lum = clamp(dot(col, vec3(0.35, 0.45, 0.2)), 0.08, 1.0);
          vec3 anatCol = (aTag > 4.5 && aTag < 5.5)
            ? vec3(1.0, 0.97, 0.88)
            : (aTag > 1.5 && aTag < 2.5)
              ? vec3(1.0, 0.74, 0.18)
              : (aTag < 1.5)
                ? mix(vec3(0.55, 0.18, 0.48), vec3(0.99, 0.91, 0.74), lum)
                : mix(vec3(0.45, 0.12, 0.46), vec3(0.98, 0.62, 0.24), lum);
          col = mix(col, anatCol, uAnatomyMix * 0.8);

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
          sizeMul = 1.65 + 0.22 * sin(uTime * 3.1) * alive;
          col *= 1.4 + uRoar * 0.45;
        } else if (aTag > 4.5 && aTag < 5.5) {
          alpha *= max(uBodyReveal, uEyeReveal * 0.88);
          sizeMul = 1.22;
        } else {
          alpha *= uBodyReveal;
        }
      } else {
        float rise = fract(aPhase * 5.0 + uTime * 0.085 * alive);
        pos.y += rise * 2.5;
        pos.x += sin(uTime * 0.7 + aPhase * 20.0) * 0.36 * alive;
        alpha *= uBodyReveal * sin(rise * 3.14159) * 0.88;
      }
    #endif

    // 4) Cascading cyan/lavender waterfall & mirror river reflection
    #ifdef IS_WATERFALL
      if (aTag > 0.5 && aTag < 1.5) {
        float flow = fract(aPhase + uTime * 0.38 * alive);
        pos.y -= flow * 2.95;
        pos.z += flow * 0.45;
        pos.x += sin(flow * 6.28318 + aPhase * 12.0) * 0.06;
        alpha *= sin(flow * 3.14159);
      } else if (aTag > 1.5) {
        pos.y += sin(pos.x * 2.6 + uTime * 1.55 * alive) * 0.024;
        pos.x += sin(uTime * 0.7 + aPhase * 20.0) * 0.045 * alive;
      }
    #endif

    // 5) Jagged cratered blazing meteor streak
    #ifdef IS_METEOR
      if (aTag < 0.5) {
        float pulse = 0.9 + 0.16 * sin(uTime * 5.2 + aPhase * 18.0) * alive;
        sizeMul = pulse;
        float drift = sin(uTime * 1.6 + aPhase * 12.0) * 0.09 * alive;
        pos.xy += vec2(-drift, -drift * 0.72);
      } else {
        float streak = fract(aPhase + uTime * 0.32 * alive);
        pos += vec3(streak * 2.4, streak * 1.75, -streak * 0.7);
        alpha *= 1.0 - streak * 0.85;
      }
    #endif

    // 6) Final upright particle review page & 5 interactive 3D particle stars
    #ifdef IS_REVIEW
      if (aTag >= 10.5 && aTag <= 15.5) {
        float starIdx = aTag - 10.0;
        float isLitStar = step(starIdx, uSelectedRating + 0.01);
        float isHoverStar = step(starIdx, uHoveredRating + 0.01) * step(0.5, uHoveredRating);
        float litAmt = max(isLitStar, isHoverStar * 0.78);
        col = mix(vec3(0.56, 0.44, 0.22), vec3(1.0, 0.9, 0.48), litAmt);
        sizeMul = mix(0.95, 1.5 + 0.18 * sin(uTime * 3.8 + starIdx), litAmt);
        alpha *= mix(0.62, 1.25, litAmt);
        float burst = uStarBurst * (0.14 + fract(aPhase * 13.0) * 0.28);
        pos += vec3(cos(aPhase * 6.28318), sin(aPhase * 6.28318), sin(aPhase * 12.0) * 0.22) * burst * isLitStar;
      } else if (aTag > 0.5 && aTag < 1.5 && uStarBurst > 0.02) {
        float d = length(pos.xy);
        pos.z += sin(d * 2.2 - uTime * 6.0) * 0.12 * uStarBurst;
      }
    #endif

    // Organic curl-noise atmospheric living motion
    vec3 curl = curlField(pos * 0.55, uTime * 0.65 * alive);
    pos += curl * (0.024 + 0.016 * sin(aPhase * 11.0)) * alive;

    // Localized pointer ripple (mass & inertia falloff — not uniform shaking!)
    vec2 pWorld = uPointer * vec2(6.5, 3.8);
    vec2 toP = pos.xy - pWorld;
    float pDist = length(toP);
    float influence = exp(-pDist * pDist * 0.12) * uPointerStrength;
    pos.xy += normalize(toP + vec2(0.0001)) * influence * 0.35;
    pos.xy += uPointer * 0.06;

    // Unique per-chapter transition physics driven by uTransMode + uDisperse
    if (uDisperse > 0.001) {
      float ang = aPhase * 6.28318;
      vec3 disp = vec3(0.0);
      if (uTransMode < 0.5) {
        // Canopy eruption upward
        disp = vec3(cos(ang) * 2.4, 2.8 + fract(aPhase * 7.1) * 3.2, sin(ang) * 2.0);
      } else if (uTransMode < 1.5) {
        // Gravity curl condensation downward
        disp = vec3(curl.x * 2.4, -2.6 - fract(aPhase * 5.3) * 1.8, curl.z * 2.2);
      } else if (uTransMode < 2.5) {
        // Central attractor vortex swirl
        disp = vec3(-pos.x * 0.72 + cos(ang) * 1.6, 1.4 + sin(ang) * 1.2, -pos.z * 0.72 + sin(ang) * 1.6);
      } else if (uTransMode < 3.5) {
        // Directional volcanic storm wind shear
        disp = vec3(-3.8 - fract(aPhase * 3.9) * 3.6, 1.2 + curl.y * 2.2, curl.z * 2.8);
      } else {
        // Mineral cooling settle / page weave
        disp = curl * 2.2 + vec3(cos(ang) * 1.4, -0.8 + fract(aPhase * 6.1) * 2.4, sin(ang) * 1.4);
      }
      pos += disp * uDisperse;
      alpha *= 1.0 - smoothstep(0.28, 1.0, uDisperse);
    }

    // Travelling subtle light wave across silhouettes
    float wave = 0.92 + 0.14 * sin(pos.x * 0.55 - uTime * 1.25 + aPhase * 6.0) * alive;

    float revealMask = smoothstep(uReveal - 0.18, uReveal + 0.04, 1.0 - clamp((pos.y + 3.0) / 8.8, 0.0, 1.0));
    alpha *= mix(1.0, revealMask, step(uReveal, 0.999));

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depthScale = uSizeScale / max(1.5, -mvPos.z);
    float twinkle = 0.86 + 0.14 * sin(uTime * 2.2 + aPhase * 28.0) * alive;
    gl_PointSize = clamp(aSize * depthScale * twinkle * sizeMul * uPixelRatio, uMinSize, uMaxSize);

    float distFade = smoothstep(46.0, 5.2, -mvPos.z);
    vColor = mix(col, uTint, uTintMix) * wave * (0.94 + 0.16 * twinkle);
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
  if (opts.isWorld) defines.IS_WORLD = 1;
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
      uTransMode: { value: 0.0 },
      uBookOpen: { value: 0.0 },
      uBookDrop: { value: 0.0 },
      uPointerStrength: { value: 0.25 },
      uCalm: { value: 0.0 },
      uPixelRatio: {
        value: typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 1.5),
      },
      uMinSize: { value: opts.minPointSize ?? 1.15 },
      uMaxSize: { value: opts.maxPointSize ?? 4.2 },
      uSizeScale: { value: opts.sizeScale ?? 12.5 },
      uGlow: { value: opts.glow ?? 0.22 },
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
