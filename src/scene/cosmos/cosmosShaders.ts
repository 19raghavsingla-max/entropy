import * as THREE from "three";

export interface CosmosShaderOptions {
  blending?: THREE.Blending;
  baseOpacity?: number;
  minPointSize?: number;
  maxPointSize?: number;
  sizeScale?: number;
  glow?: number;
  isEye?: boolean;
  isWorld?: boolean;
  isWaterfall?: boolean;
  isCreature?: boolean;
  isMeteor?: boolean;
  isReflection?: boolean;
}

/**
 * Precision static-by-default particle shader.
 * Separate controls for:
 *  - Population / distribution (always 100% intact even when uLiveMotion == 0.0!)
 *  - Automatic positional motion (uLiveMotion == 0.0 by default — museum-still precision!)
 *  - Purposeful user interaction (uPointer eye gaze lock, uRoar exhale, uStarBurst!)
 */
const VERTEX = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aTag;

  uniform float uTime;
  uniform float uOpacity;
  uniform float uLiveMotion;
  uniform float uPixelRatio;
  uniform float uMinSize;
  uniform float uMaxSize;
  uniform float uSizeScale;
  uniform float uRoar;
  uniform float uStarBurst;
  uniform float uSelectedRating;
  uniform float uHoveredRating;
  uniform float uTintMix;
  uniform vec3 uTint;
  uniform vec2 uPointer;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float live = uLiveMotion;
    vec3 pos = position;
    vec3 col = aColor;
    float alpha = uOpacity;
    float sizeMul = 1.0;

    // 00 — THE EYE: Rock-solid terrifying close-up; only narrow pupil tracks pointer gaze!
    #ifdef IS_EYE
      float breath = sin(uTime * 0.85) * 0.018 * live;
      if (aTag < 0.5 || aTag > 3.5) {
        pos.y *= 1.0 + breath;
      } else if (aTag > 0.5 && aTag < 2.5) {
        // Purposeful restrained gaze tracking toward visitor pointer
        pos.x += uPointer.x * 0.22;
        pos.y += uPointer.y * 0.11;
        if (aTag > 1.5) {
          float dilate = 1.0 + sin(uTime * 1.1) * 0.02 * live;
          pos.x *= dilate;
          col *= 1.05 + 0.12 * sin(uTime * 1.4) * live;
        }
      } else if (aTag > 2.5 && aTag < 3.5) {
        pos.x += uPointer.x * 0.1;
        pos.y += uPointer.y * 0.05;
        sizeMul = 1.24;
      }
    #endif

    // 01 — LOST WORLD: Completely still by default; gentle canopy swell only if user enables Live Motion
    #ifdef IS_WORLD
      if (aTag < 0.5) {
        float canopy = smoothstep(0.0, 4.5, pos.y + 1.4);
        pos.x += sin(uTime * 0.42 + pos.y * 0.35 + pos.z * 0.25) * 0.026 * canopy * live;
      }
    #endif

    // Controlled continuous looping waterfall cascade (stays inside [1.72 .. -1.53] with smooth shelf z!)
    #ifdef IS_WATERFALL
      if (aTag > 0.5 && aTag < 1.5 && live > 0.01) {
        float flow = fract(aPhase + uTime * 0.22 * live);
        pos.y = 1.72 - flow * 3.25;
        pos.z = -4.65 + flow * 0.56 + smoothstep(0.42, 0.52, flow) * 0.4;
        float topLip = exp(-pow(flow / 0.06, 2.0)) * 0.35;
        float botFoam = exp(-pow((flow - 0.96) / 0.08, 2.0)) * 0.42;
        col = min(vec3(1.0), col + vec3(topLip + botFoam) * 0.35);
        alpha *= 0.78 + 0.22 * sin(flow * 3.14159);
      } else if (aTag > 2.5 && aTag < 3.5 && live > 0.01) {
        pos.y += sin(uTime * 1.3 + aPhase * 6.28318) * 0.045 * live;
      }
    #endif

    // 03 & 04 — Preserved Eco-quality crisp volumetric T-Rex (intact, zero scatter!)
    #ifdef IS_CREATURE
      float isBody = step(0.5, aTag) * (1.0 - step(5.5, aTag));
      if (isBody > 0.5) {
        float chest = exp(-pow((pos.z - 0.8) / 1.6, 2.0)) * smoothstep(0.0, 1.85, pos.y);
        pos.x *= 1.0 + sin(uTime * 1.05) * 0.024 * chest * live;

        float tail = smoothstep(-0.4, -5.0, pos.z);
        pos.x += sin(uTime * 0.65 - pos.z * 0.5) * 0.09 * tail * live;

        // Provoked jaw exhale (only on click!)
        float jaw = smoothstep(2.95, 4.35, pos.z) * (1.0 - smoothstep(1.38, 1.78, pos.y));
        pos.y -= uRoar * 0.34 * jaw;

        if (aTag > 1.5 && aTag < 2.5) {
          sizeMul = 1.44 + uRoar * 0.16;
          col *= 1.2 + uRoar * 0.28;
        }
      }
    #endif

    // 05 — EXTINCTION: Static crisp trajectory unless Live Motion toggled on
    #ifdef IS_METEOR
      if (aTag > 0.5 && aTag < 1.5 && live > 0.01) {
        float streak = fract(aPhase + uTime * 0.16 * live);
        pos += vec3(streak * 1.8, streak * 1.3, -streak * 0.4);
        alpha *= 1.0 - streak * 0.85;
      }
    #endif

    // 07 — REFLECTION: 5 crisp interactive stars respond directly to user hover/click
    #ifdef IS_REFLECTION
      if (aTag >= 10.5 && aTag <= 15.5) {
        float starIdx = aTag - 10.0;
        float isLitStar = step(starIdx, uSelectedRating + 0.01);
        float isHoverStar = step(starIdx, uHoveredRating + 0.01) * step(0.5, uHoveredRating);
        float litAmt = max(isLitStar, isHoverStar * 0.78);
        col = mix(vec3(0.48, 0.38, 0.22), vec3(1.0, 0.88, 0.46), litAmt);
        sizeMul = mix(0.95, 1.42, litAmt);
        alpha *= mix(0.62, 1.18, litAmt);
        float burst = uStarBurst * (0.06 + fract(aPhase * 13.0) * 0.12);
        pos += vec3(cos(aPhase * 6.28318), sin(aPhase * 6.28318), 0.0) * burst * isLitStar;
      }
    #endif

    // Subtle light pulse only when live motion enabled (ZERO automatic flicker at rest!)
    float lumWave = 1.0 + 0.06 * sin(pos.x * 0.45 - uTime * 0.75 + aPhase * 4.0) * live;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depthScale = uSizeScale / max(1.5, -mvPos.z);
    gl_PointSize = clamp(aSize * depthScale * sizeMul * uPixelRatio, uMinSize, uMaxSize);

    float distFade = smoothstep(68.0, 2.0, -mvPos.z);
    vColor = mix(col, uTint, uTintMix) * lumWave;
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
    float core = smoothstep(0.46, 0.12, d);
    float halo = pow(max(0.0, 1.0 - d * 2.0), 2.8) * uGlow;
    float mask = clamp(core + halo, 0.0, 1.0);
    gl_FragColor = vec4(vColor, mask * vAlpha);
  }
`;

export function createCosmosMaterial(opts: CosmosShaderOptions = {}): THREE.ShaderMaterial {
  const defines: Record<string, number> = {};
  if (opts.isEye) defines.IS_EYE = 1;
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
      uOpacity: { value: opts.baseOpacity ?? 0.96 },
      uLiveMotion: { value: 0.0 }, // STILL by default!
      uPixelRatio: {
        value: typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 1.5),
      },
      uMinSize: { value: opts.minPointSize ?? 1.1 },
      uMaxSize: { value: opts.maxPointSize ?? 3.6 },
      uSizeScale: { value: opts.sizeScale ?? 11.4 },
      uGlow: { value: opts.glow ?? 0.14 },
      uRoar: { value: 0 },
      uStarBurst: { value: 0 },
      uSelectedRating: { value: 0 },
      uHoveredRating: { value: 0 },
      uTintMix: { value: 0 },
      uTint: { value: new THREE.Color("#ffffff") },
      uPointer: { value: new THREE.Vector2(0, 0) },
    },
  });
}
