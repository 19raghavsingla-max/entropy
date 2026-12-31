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

const VERTEX = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aTag;

  uniform float uTime;
  uniform float uOpacity;
  uniform float uPointerStrength;
  uniform float uCalm;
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
    float alive = 1.0 - uCalm;
    vec3 pos = position;
    vec3 col = aColor;
    float alpha = uOpacity;
    float sizeMul = 1.0;

    // 00 — THE EYE: almost completely still, terrifyingly alive!
    // Tag: 0=scaled hide/brow, 1=iris filaments, 2=slit pupil rim, 3=specular catchlight, 4=eyelid wet rim
    #ifdef IS_EYE
      float breath = sin(uTime * 0.85) * 0.022 * alive;
      if (aTag < 0.5 || aTag > 3.5) {
        // Subtle heavy breathing swell in surrounding reptilian hide & eyelids
        pos.y *= 1.0 + breath * 1.1;
      } else if (aTag > 0.5 && aTag < 2.5) {
        // Subtle menacing micro-gaze tracking toward the visitor's pointer!
        pos.x += uPointer.x * 0.28;
        pos.y += uPointer.y * 0.14;
        // Restrained sinister iris constriction/dilation pulse
        float dilate = 1.0 + sin(uTime * 1.1) * 0.024 * alive;
        if (aTag > 1.5) {
          pos.x *= dilate;
          col *= 1.08 + 0.16 * sin(uTime * 1.6) * alive;
        } else {
          float irisPulse = 0.94 + 0.14 * sin(uTime * 1.1 - length(pos.xy) * 2.2) * alive;
          col *= irisPulse;
        }
      } else if (aTag > 2.5 && aTag < 3.5) {
        // Crisp glossy wet catchlight shifting slightly opposite gaze for depth
        pos.x += uPointer.x * 0.12;
        pos.y += uPointer.y * 0.06;
        sizeMul = 1.25;
        col *= 1.12;
      }
    #endif

    // 01 — Symmetrical precision forest: gentle canopy breath only (no wild scattering!)
    #ifdef IS_WORLD
      if (aTag < 0.5) {
        float canopy = smoothstep(0.0, 4.5, pos.y + 1.4);
        pos.x += sin(uTime * 0.42 + pos.y * 0.35 + pos.z * 0.25) * 0.028 * canopy * alive;
      } else if (aTag > 2.5 && aTag < 3.5) {
        float wingDist = abs(pos.x);
        pos.y += sin(uTime * 2.2 + aPhase * 4.0) * 0.06 * clamp(wingDist * 0.2, 0.0, 1.0) * alive;
      }
    #endif

    // Orderly slow vertical waterfall filaments
    #ifdef IS_WATERFALL
      if (aTag > 0.5 && aTag < 1.5) {
        float flow = fract(aPhase + uTime * 0.26 * alive);
        pos.y -= flow * 2.9;
        alpha *= sin(flow * 3.14159);
      } else if (aTag > 1.5) {
        pos.y += sin(pos.x * 1.6 + uTime * 0.95 * alive) * 0.012;
      }
    #endif

    // 03 & 04 — Preserved Eco-quality crisp volumetric T-Rex (stable, intact, intimidating!)
    #ifdef IS_CREATURE
      float isBody = step(0.5, aTag) * (1.0 - step(5.5, aTag));
      if (isBody > 0.5) {
        // Subtle heavy ribcage breathing
        float chest = exp(-pow((pos.z - 0.8) / 1.6, 2.0)) * smoothstep(0.0, 1.85, pos.y);
        float breath = sin(uTime * 1.05) * 0.026 * alive;
        pos.x *= 1.0 + breath * chest;
        pos.y += breath * chest * 0.35;

        // Restrained tail balance sway
        float tail = smoothstep(-0.4, -5.0, pos.z);
        pos.x += sin(uTime * 0.68 - pos.z * 0.5) * 0.1 * tail * alive;

        // Subtle stalking gaze toward pointer
        float head = smoothstep(1.9, 4.4, pos.z) * smoothstep(0.75, 2.2, pos.y);
        pos.x += uPointer.x * 0.16 * head;
        pos.y += uPointer.y * 0.08 * head;

        // Controlled jaw exhale/roar
        float jaw = smoothstep(2.95, 4.35, pos.z) * (1.0 - smoothstep(1.38, 1.78, pos.y));
        pos.y -= (0.04 + 0.03 * sin(uTime * 1.05) * alive + uRoar * 0.32) * jaw;

        if (aTag > 1.5 && aTag < 2.5) {
          sizeMul = 1.48 + 0.14 * sin(uTime * 2.2) * alive;
          col *= 1.24 + uRoar * 0.25;
        }
      }
    #endif

    // 05 — Controlled plunging meteor arc
    #ifdef IS_METEOR
      if (aTag > 0.5 && aTag < 1.5) {
        float streak = fract(aPhase + uTime * 0.18 * alive);
        pos += vec3(streak * 1.8, streak * 1.3, -streak * 0.4);
        alpha *= 1.0 - streak * 0.85;
      }
    #endif

    // 07 — Calm concentric ripples & 5 interactive 3D golden stars
    #ifdef IS_REFLECTION
      if (aTag >= 10.5 && aTag <= 15.5) {
        float starIdx = aTag - 10.0;
        float isLitStar = step(starIdx, uSelectedRating + 0.01);
        float isHoverStar = step(starIdx, uHoveredRating + 0.01) * step(0.5, uHoveredRating);
        float litAmt = max(isLitStar, isHoverStar * 0.78);
        col = mix(vec3(0.48, 0.38, 0.22), vec3(1.0, 0.88, 0.46), litAmt);
        sizeMul = mix(0.95, 1.42 + 0.12 * sin(uTime * 2.4 + starIdx), litAmt);
        alpha *= mix(0.62, 1.15, litAmt);
        float burst = uStarBurst * (0.08 + fract(aPhase * 13.0) * 0.14);
        pos += vec3(cos(aPhase * 6.28318), sin(aPhase * 6.28318), 0.0) * burst * isLitStar;
      } else if (aTag > 1.5 && aTag < 2.5) {
        pos.y += sin(length(pos.xz) * 1.6 - uTime * 0.75 * alive) * 0.018;
      }
    #endif

    // Minimal deliberate luminosity wave (keeps compositions razor-stable even when idle!)
    float lumWave = 0.94 + 0.08 * sin(pos.x * 0.45 - uTime * 0.75 + aPhase * 4.0) * alive;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depthScale = uSizeScale / max(1.5, -mvPos.z);
    gl_PointSize = clamp(aSize * depthScale * sizeMul * uPixelRatio, uMinSize, uMaxSize);

    float distFade = smoothstep(46.0, 4.5, -mvPos.z);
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
      uPointerStrength: { value: 0.15 },
      uCalm: { value: 0 },
      uPixelRatio: {
        value: typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 1.5),
      },
      uMinSize: { value: opts.minPointSize ?? 1.1 },
      uMaxSize: { value: opts.maxPointSize ?? 3.4 },
      uSizeScale: { value: opts.sizeScale ?? 11.4 },
      uGlow: { value: opts.glow ?? 0.12 },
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
