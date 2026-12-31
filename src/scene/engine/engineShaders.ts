import * as THREE from "three";

export interface EngineStippleOptions {
  blending?: THREE.Blending;
  opacity?: number;
  minPointSize?: number;
  maxPointSize?: number;
  sizeScale?: number;
  hdrGain?: number;
  isCreature?: boolean;
  isWaterfall?: boolean;
  isWorld?: boolean;
}

const STIPPLE_VERTEX = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aTag;

  uniform float uTime;
  uniform float uDisperse;
  uniform float uPixelRatio;
  uniform float uMinSize;
  uniform float uMaxSize;
  uniform float uSizeScale;
  uniform float uHdrGain;
  uniform float uOpacity;
  uniform float uAttract;
  uniform float uCalm;
  uniform vec2 uPointer;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vPhase;
  varying float vDepth;

  vec3 curlField(vec3 p, float t) {
    float a = sin(p.y * 0.78 + t * 0.62) * cos(p.z * 0.64 - t * 0.44);
    float b = sin(p.z * 0.76 - t * 0.56) * cos(p.x * 0.68 + t * 0.48);
    float c = sin(p.x * 0.72 + t * 0.52) * cos(p.y * 0.66 - t * 0.36);
    return vec3(b - c, c - a, a - b);
  }

  void main() {
    float alive = 1.0 - uCalm;
    vec3 pos = position;
    vec3 col = aColor * uHdrGain;
    float sizeMul = 1.0;
    float alpha = uOpacity;

    float dAmber = length(pos - vec3(0.0, 0.2, -1.8));
    float dCyan  = length(pos - vec3(-0.2, 0.3, -3.8));
    float dViolet = length(pos - vec3(3.8, 3.2, -6.5));
    col += vec3(1.15, 0.58, 0.14) * exp(-dAmber * dAmber * 0.12) * 0.34;
    col += vec3(0.28, 0.65, 1.05) * exp(-dCyan * dCyan * 0.16) * 0.26;
    col += vec3(0.75, 0.28, 0.95) * exp(-dViolet * dViolet * 0.08) * 0.24;

    #ifdef IS_CREATURE
      float isBody = step(0.5, aTag) * (1.0 - step(5.5, aTag));
      if (isBody > 0.5) {
        float chest = exp(-pow((pos.z - 0.8) / 1.5, 2.0)) * smoothstep(0.0, 1.8, pos.y);
        float breath = sin(uTime * 1.35) * 0.048 * alive;
        pos.x *= 1.0 + breath * chest;
        pos.y += breath * chest * 0.45 + sin(uTime * 0.67) * 0.03 * alive;

        float tail = smoothstep(-0.2, -5.0, pos.z);
        pos.x += sin(uTime * 0.92 - pos.z * 0.64) * 0.28 * tail * alive;

        float neck = smoothstep(1.8, 4.4, pos.z) * smoothstep(0.75, 2.2, pos.y);
        pos.x += (sin(uTime * 0.55) * 0.1 + uPointer.x * 0.36) * neck * alive;
        pos.y += uPointer.y * 0.16 * neck * alive;

        float jaw = smoothstep(2.9, 4.35, pos.z) * (1.0 - smoothstep(1.38, 1.78, pos.y));
        pos.y -= (0.1 + 0.08 * sin(uTime * 1.35 - 0.35) * alive) * jaw;

        if (aTag > 1.5 && aTag < 2.5) {
          col = vec3(2.45, 1.42, 0.26);
          sizeMul = 1.65 + 0.2 * sin(uTime * 3.4) * alive;
        } else if (aTag > 4.5 && aTag < 5.5) {
          col = vec3(1.16, 1.08, 0.94);
          sizeMul = 1.18;
        }
      } else {
        float rise = fract(aPhase * 4.5 + uTime * 0.095 * alive);
        pos.y += rise * 3.2;
        pos.x += sin(uTime * 0.72 + aPhase * 18.0) * 0.42 * alive;
        alpha *= sin(rise * 3.14159) * 0.85;
      }
    #endif

    #ifdef IS_WORLD
      if (aTag > 2.5 && aTag < 3.5) {
        float wingDist = abs(pos.x - round(pos.x * 0.5) * 2.0);
        pos.y += sin(uTime * 3.0 + aPhase * 6.0) * 0.16 * wingDist * alive;
        pos.x += sin(uTime * 0.28 + aPhase * 2.0) * 0.6 * alive;
        col *= 1.35;
      } else if (aTag < 0.5) {
        float canopy = smoothstep(0.0, 4.6, pos.y + 1.4);
        pos.x += sin(uTime * 0.55 + pos.y * 0.4 + pos.z * 0.28) * 0.12 * canopy * alive;
      } else if (aTag > 2.5 && aTag < 3.5) {
        col *= 0.88;
        sizeMul = 1.08;
      } else if (aTag > 3.5 && aTag < 4.5) {
        col = mix(col, vec3(0.95, 0.52, 1.45), 0.65);
        sizeMul = 1.24;
      }
    #endif

    #ifdef IS_WATERFALL
      if (aTag > 0.5 && aTag < 1.5) {
        float flow = fract(aPhase + uTime * 0.45 * alive);
        pos.y -= flow * 3.2;
        pos.z += flow * 0.58;
        pos.x += sin(flow * 6.28318 + aPhase * 14.0) * 0.08;
        col = vec3(0.42, 0.78, 1.08) * uHdrGain;
        alpha *= sin(flow * 3.14159);
      } else if (aTag > 1.5) {
        pos.y += sin(pos.x * 2.4 + uTime * 1.7 * alive) * 0.03;
        // Soft organic bank fade so river never forms a hard trapezoid edge!
        float edgeX = smoothstep(5.4, 1.2, abs(pos.x));
        float edgeZ = smoothstep(-4.0, -1.8, pos.z) * smoothstep(6.2, 2.2, pos.z);
        alpha *= edgeX * edgeZ;
        col *= vec3(0.55, 0.78, 1.05);
      }
    #endif

    vec3 curl = curlField(pos * 0.5, uTime * 0.62 * alive);
    pos += curl * (0.025 + 0.018 * sin(aPhase * 13.0)) * alive;

    vec2 pWorld = uPointer * vec2(7.2, 4.0);
    vec2 toP = pos.xy - pWorld;
    float pDist = length(toP);
    float force = exp(-pDist * pDist * 0.1) * 0.65;
    pos.xy += normalize(toP + vec2(0.0001)) * force * uAttract;

    if (uDisperse > 0.001) {
      float ang = aPhase * 6.28318 + uDisperse * 2.8;
      float rad = 1.8 + fract(aPhase * 7.13) * 6.8;
      vec3 swirl = vec3(
        cos(ang) * rad + curl.x * 2.4,
        sin(ang * 1.3) * rad * 0.55 + curl.y * 2.2 + 0.8,
        sin(ang) * rad * 0.72 + curl.z * 2.4
      );
      pos = mix(pos, pos * 0.35 + swirl, uDisperse);
      col *= 1.0 + uDisperse * 0.55 * fract(aPhase * 11.0);
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depth = -mvPos.z;
    float twinkle = 0.84 + 0.16 * sin(uTime * 2.4 + aPhase * 32.0) * alive;
    float wave = 0.92 + 0.12 * sin(pos.x * 0.55 - uTime * 1.2 + aPhase * 6.0) * alive;

    gl_PointSize = clamp((aSize * uSizeScale / max(1.4, depth)) * twinkle * sizeMul * uPixelRatio, uMinSize, uMaxSize);

    float fog = smoothstep(46.0, 6.0, depth);
    vColor = col * wave * (0.94 + 0.16 * twinkle);
    vAlpha = clamp(alpha * fog, 0.0, 1.0);
    vPhase = aPhase;
    vDepth = depth;
  }
`;

const STIPPLE_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vPhase;
  varying float vDepth;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5 || vAlpha < 0.01) discard;
    float core = smoothstep(0.46, 0.08, d);
    float grain = 0.86 + 0.24 * hash21(gl_PointCoord * 3.0 + vPhase);
    float mask = core * mix(1.0, grain, smoothstep(14.0, 5.0, vDepth));
    gl_FragColor = vec4(vColor, mask * vAlpha);
  }
`;

export function createEngineStippleMaterial(opts: EngineStippleOptions = {}): THREE.ShaderMaterial {
  const defines: Record<string, number> = {};
  if (opts.isCreature) defines.IS_CREATURE = 1;
  if (opts.isWaterfall) defines.IS_WATERFALL = 1;
  if (opts.isWorld) defines.IS_WORLD = 1;

  return new THREE.ShaderMaterial({
    defines,
    vertexShader: STIPPLE_VERTEX,
    fragmentShader: STIPPLE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: opts.blending ?? THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uDisperse: { value: 0 },
      uOpacity: { value: opts.opacity ?? 0.96 },
      uHdrGain: { value: opts.hdrGain ?? 1.0 },
      uAttract: { value: 0.45 },
      uCalm: { value: 0 },
      uPixelRatio: {
        value: typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 1.5),
      },
      uMinSize: { value: opts.minPointSize ?? 1.1 },
      uMaxSize: { value: opts.maxPointSize ?? 3.9 },
      uSizeScale: { value: opts.sizeScale ?? 12.2 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    },
  });
}

const GODRAY_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GODRAY_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    float xFade = pow(max(0.0, 1.0 - abs(vUv.x - 0.5) * 2.0), 2.2);
    float yFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
    float rays = 0.55 + 0.45 * sin(vUv.x * 26.0 + uTime * 0.28) * cos(vUv.x * 13.0 - uTime * 0.18);
    float a = xFade * yFade * rays * uIntensity;
    gl_FragColor = vec4(uColor * a, a);
  }
`;

export function createGodRayMaterial(colorHex: string, intensity: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: GODRAY_VERTEX,
    fragmentShader: GODRAY_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: intensity },
      uColor: { value: new THREE.Color(colorHex) },
    },
  });
}
