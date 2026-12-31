import * as THREE from "three";

export type MaterialRole = "chrome" | "brushed" | "graphite" | "steel";

export interface SculpturalPartSpec {
  id: string;
  geometry: THREE.BufferGeometry;
  material: MaterialRole;
  basePosition: [number, number, number];
  baseRotation: [number, number, number];
  explodeOffset: [number, number, number];
  explodeRotation: [number, number, number];
  pointerFactor: number;
  tier: "frame" | "core" | "louver" | "fragment";
}

export interface MonolithAssemblyData {
  parts: SculpturalPartSpec[];
  datumArcs: THREE.BufferGeometry[];
  dispose: () => void;
}

/** Creates a centered extruded rectangular beam with architectural bevels. */
function createBeveledBeam(
  width: number,
  height: number,
  depth: number,
  bevelSize = 0.022,
  bevelThickness = 0.022,
  bevelSegments = 2,
): THREE.BufferGeometry {
  const w = Math.max(0.01, width - bevelSize * 2);
  const h = Math.max(0.01, height - bevelSize * 2);
  const hw = w / 2;
  const hh = h / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const extrudeDepth = Math.max(0.01, depth - bevelThickness * 2);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelSize,
    bevelThickness,
    bevelSegments,
    curveSegments: 1,
  });

  geometry.center();
  geometry.computeVertexNormals();
  return geometry;
}

/** Creates a beveled sheared polygon slab for angular monoliths and shards. */
function createBeveledPolygon(
  points: ReadonlyArray<readonly [number, number]>,
  depth: number,
  bevelSize = 0.018,
  bevelThickness = 0.018,
  bevelSegments = 2,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  points.forEach(([x, y], index) => {
    if (index === 0) {
      shape.moveTo(x, y);
    } else {
      shape.lineTo(x, y);
    }
  });
  shape.closePath();

  const extrudeDepth = Math.max(0.01, depth - bevelThickness * 2);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelSize,
    bevelThickness,
    bevelSegments,
    curveSegments: 1,
  });

  geometry.center();
  geometry.computeVertexNormals();
  return geometry;
}

/** Creates a clean partial circular arc BufferGeometry for subtle datum rails. */
function createArcLineGeometry(
  radius: number,
  startAngle: number,
  endAngle: number,
  segments = 72,
): THREE.BufferGeometry {
  const positions: number[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const angle = startAngle + (endAngle - startAngle) * t;
    positions.push(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

/**
 * Generates the procedural "Impossible Monolith" assembly:
 * Interlocking cantilevered chrome/titanium/graphite architectural frames,
 * a sheared twin-wedge central core, precision louver bank, machined tension rods,
 * and 12 mathematically derived angular fracture shards.
 */
export function buildMonolithAssembly(): MonolithAssemblyData {
  const parts: SculpturalPartSpec[] = [];

  // 1. Primary cantilevered Frame A (polished chrome split architectural portal)
  parts.push(
    {
      id: "frameA-upper-beam",
      geometry: createBeveledBeam(2.75, 0.34, 0.44, 0.026, 0.026, 2),
      material: "chrome",
      basePosition: [-0.28, 1.38, 0.12],
      baseRotation: [0, 0, 0],
      explodeOffset: [-0.36, 0.62, 0.28],
      explodeRotation: [0.06, -0.05, 0.04],
      pointerFactor: 0.18,
      tier: "frame",
    },
    {
      id: "frameA-left-column",
      geometry: createBeveledBeam(0.36, 2.38, 0.44, 0.026, 0.026, 2),
      material: "chrome",
      basePosition: [-1.48, 0.02, 0.12],
      baseRotation: [0, 0, 0],
      explodeOffset: [-0.72, -0.08, 0.16],
      explodeRotation: [0, 0.08, -0.05],
      pointerFactor: 0.2,
      tier: "frame",
    },
    {
      id: "frameA-lower-return",
      geometry: createBeveledBeam(1.62, 0.34, 0.44, 0.026, 0.026, 2),
      material: "brushed",
      basePosition: [-0.85, -1.34, 0.12],
      baseRotation: [0, 0, 0],
      explodeOffset: [-0.42, -0.58, 0.24],
      explodeRotation: [-0.04, 0.05, -0.03],
      pointerFactor: 0.22,
      tier: "frame",
    },
    {
      id: "frameA-right-cantilever",
      geometry: createBeveledBeam(0.36, 1.98, 0.44, 0.026, 0.026, 2),
      material: "chrome",
      basePosition: [1.34, -0.52, 0.12],
      baseRotation: [0, 0, 0],
      explodeOffset: [0.68, -0.34, -0.22],
      explodeRotation: [0.04, -0.09, 0.06],
      pointerFactor: 0.24,
      tier: "frame",
    },
    {
      id: "frameA-bottom-bridge",
      geometry: createBeveledBeam(1.06, 0.28, 0.34, 0.02, 0.02, 2),
      material: "graphite",
      basePosition: [0.78, -1.37, 0.08],
      baseRotation: [0, 0, 0],
      explodeOffset: [0.35, -0.78, -0.18],
      explodeRotation: [0.05, 0.04, -0.05],
      pointerFactor: 0.26,
      tier: "frame",
    },
  );

  // 2. Interlocking orthogonal Frame B (pierces Frame A void)
  parts.push(
    {
      id: "frameB-top-cantilever",
      geometry: createBeveledBeam(0.34, 0.32, 2.74, 0.024, 0.024, 2),
      material: "brushed",
      basePosition: [0.34, 1.04, -0.08],
      baseRotation: [0, 0, 0],
      explodeOffset: [0.32, 0.54, -0.52],
      explodeRotation: [-0.05, 0.06, 0.03],
      pointerFactor: 0.22,
      tier: "frame",
    },
    {
      id: "frameB-bottom-rail",
      geometry: createBeveledBeam(0.34, 0.34, 2.28, 0.024, 0.024, 2),
      material: "chrome",
      basePosition: [0.34, -0.96, 0.06],
      baseRotation: [0, 0, 0],
      explodeOffset: [0.22, -0.64, 0.42],
      explodeRotation: [0.06, -0.04, -0.03],
      pointerFactor: 0.25,
      tier: "frame",
    },
    {
      id: "frameB-front-pillar",
      geometry: createBeveledBeam(0.34, 2.32, 0.36, 0.024, 0.024, 2),
      material: "graphite",
      basePosition: [0.34, 0.04, 1.12],
      baseRotation: [0, 0, 0],
      explodeOffset: [0.28, 0.04, 0.86],
      explodeRotation: [0, 0.08, 0.04],
      pointerFactor: 0.3,
      tier: "frame",
    },
    {
      id: "frameB-rear-pillar",
      geometry: createBeveledBeam(0.34, 2.32, 0.36, 0.024, 0.024, 2),
      material: "brushed",
      basePosition: [0.34, 0.04, -1.26],
      baseRotation: [0, 0, 0],
      explodeOffset: [0.18, -0.06, -0.88],
      explodeRotation: [0, -0.07, -0.03],
      pointerFactor: 0.28,
      tier: "frame",
    },
  );

  // 3. Oblique torsion collar & asymmetric counterweight blocks
  parts.push(
    {
      id: "collar-upper-chevron",
      geometry: createBeveledPolygon(
        [
          [-1.08, -0.1],
          [-0.22, 0.94],
          [1.06, 0.94],
          [0.84, 0.62],
          [-0.08, 0.62],
          [-0.78, -0.22],
        ],
        0.26,
        0.02,
        0.02,
        2,
      ),
      material: "graphite",
      basePosition: [-0.08, 0.42, 0.48],
      baseRotation: [0.24, -0.46, 0.48],
      explodeOffset: [-0.42, 0.56, 0.72],
      explodeRotation: [0.14, -0.16, 0.12],
      pointerFactor: 0.36,
      tier: "frame",
    },
    {
      id: "collar-lower-chevron",
      geometry: createBeveledPolygon(
        [
          [-1.04, -0.92],
          [0.14, -0.92],
          [1.08, 0.14],
          [0.8, 0.28],
          [-0.02, -0.62],
          [-0.84, -0.62],
        ],
        0.26,
        0.02,
        0.02,
        2,
      ),
      material: "steel",
      basePosition: [0.22, -0.34, -0.44],
      baseRotation: [-0.18, -0.44, 0.46],
      explodeOffset: [0.46, -0.52, -0.68],
      explodeRotation: [-0.14, 0.14, -0.1],
      pointerFactor: 0.34,
      tier: "frame",
    },
    {
      id: "counterweight-west",
      geometry: createBeveledBeam(0.56, 0.92, 0.72, 0.022, 0.022, 2),
      material: "graphite",
      basePosition: [-1.52, 0.68, -0.26],
      baseRotation: [0, 0, 0],
      explodeOffset: [-0.94, 0.28, -0.34],
      explodeRotation: [0.06, -0.12, 0.04],
      pointerFactor: 0.3,
      tier: "frame",
    },
    {
      id: "counterweight-east",
      geometry: createBeveledBeam(0.68, 0.28, 0.86, 0.02, 0.02, 2),
      material: "graphite",
      basePosition: [1.56, 0.62, 0.18],
      baseRotation: [0, 0, 0],
      explodeOffset: [0.88, 0.38, 0.3],
      explodeRotation: [-0.05, 0.12, -0.06],
      pointerFactor: 0.32,
      tier: "frame",
    },
  );

  // 4. Central sheared monolith core + tension rods
  parts.push(
    {
      id: "core-upper-wedge",
      geometry: createBeveledPolygon(
        [
          [-0.44, 0.06],
          [0.42, 0.38],
          [0.24, 0.98],
          [-0.56, 0.62],
        ],
        0.58,
        0.022,
        0.022,
        2,
      ),
      material: "chrome",
      basePosition: [-0.08, 0.36, 0.02],
      baseRotation: [0.16, 0.68, -0.12],
      explodeOffset: [-0.26, 0.72, 0.32],
      explodeRotation: [0.22, 0.26, -0.14],
      pointerFactor: 0.55,
      tier: "core",
    },
    {
      id: "core-lower-wedge",
      geometry: createBeveledPolygon(
        [
          [-0.36, -0.84],
          [0.52, -0.48],
          [0.4, 0.08],
          [-0.48, -0.22],
        ],
        0.58,
        0.022,
        0.022,
        2,
      ),
      material: "brushed",
      basePosition: [0.06, -0.32, -0.04],
      baseRotation: [0.16, 0.68, -0.12],
      explodeOffset: [0.28, -0.68, -0.28],
      explodeRotation: [-0.2, -0.22, 0.16],
      pointerFactor: 0.52,
      tier: "core",
    },
    {
      id: "core-inner-axis-block",
      geometry: createBeveledBeam(0.28, 0.42, 0.28, 0.016, 0.016, 2),
      material: "graphite",
      basePosition: [-0.01, 0.02, -0.01],
      baseRotation: [0.42, 0.78, 0.36],
      explodeOffset: [0, 0, 0],
      explodeRotation: [0.45, 0.9, -0.3],
      pointerFactor: 0.7,
      tier: "core",
    },
    {
      id: "tension-rod-primary",
      geometry: createBeveledBeam(0.038, 3.68, 0.038, 0.006, 0.006, 1),
      material: "chrome",
      basePosition: [-0.54, 0.06, 0.16],
      baseRotation: [0, 0, 0],
      explodeOffset: [-0.46, 0.1, 0.44],
      explodeRotation: [0, 0, 0.06],
      pointerFactor: 0.35,
      tier: "core",
    },
    {
      id: "tension-rod-secondary",
      geometry: createBeveledBeam(0.03, 2.9, 0.03, 0.005, 0.005, 1),
      material: "steel",
      basePosition: [0.92, -0.1, -0.22],
      baseRotation: [0.06, 0, 0],
      explodeOffset: [0.56, -0.18, -0.38],
      explodeRotation: [-0.05, 0, -0.05],
      pointerFactor: 0.38,
      tier: "core",
    },
  );

  // 5. Architectural louver bank (7 parallel razor-edged plates)
  const louverCount = 7;
  for (let i = 0; i < louverCount; i += 1) {
    const t = (i - (louverCount - 1) / 2) / ((louverCount - 1) / 2);
    parts.push({
      id: `louver-plate-${i}`,
      geometry: createBeveledBeam(0.76, 0.042, 0.62, 0.006, 0.006, 1),
      material: i % 2 === 0 ? "brushed" : "steel",
      basePosition: [-0.88, -0.58 + t * 0.44, -0.22],
      baseRotation: [0.08, 0.16, 0],
      explodeOffset: [-0.62 - Math.abs(t) * 0.18, -0.2 + t * 0.56, -0.26 - i * 0.04],
      explodeRotation: [0.04 * t, -0.14, 0.06 * t],
      pointerFactor: 0.42 + i * 0.03,
      tier: "louver",
    });
  }

  // 6. Derived fragmentation shards (12 angular wedges)
  const shardDefinitions: Array<{
    pts: ReadonlyArray<readonly [number, number]>;
    depth: number;
    material: MaterialRole;
    pos: [number, number, number];
    rot: [number, number, number];
    explode: [number, number, number];
    explodeRot: [number, number, number];
    factor: number;
  }> = [
    {
      pts: [[-0.22, -0.08], [0.24, -0.04], [0.14, 0.12], [-0.18, 0.06]],
      depth: 0.12,
      material: "chrome",
      pos: [1.34, 0.88, 0.12],
      rot: [0.2, 0.4, 0.3],
      explode: [0.95, 0.78, 0.38],
      explodeRot: [0.42, 0.6, 0.25],
      factor: 0.72,
    },
    {
      pts: [[-0.18, -0.14], [0.16, -0.06], [0.08, 0.18], [-0.12, 0.09]],
      depth: 0.09,
      material: "brushed",
      pos: [1.22, 1.38, -0.06],
      rot: [-0.3, 0.2, -0.4],
      explode: [0.76, 1.04, -0.22],
      explodeRot: [-0.5, 0.35, -0.35],
      factor: 0.88,
    },
    {
      pts: [[-0.28, -0.06], [0.26, -0.06], [0.16, 0.07], [-0.24, 0.09]],
      depth: 0.1,
      material: "chrome",
      pos: [-1.18, 1.68, 0.34],
      rot: [0.1, -0.2, 0.08],
      explode: [-0.88, 0.92, 0.62],
      explodeRot: [0.28, -0.36, 0.22],
      factor: 0.78,
    },
    {
      pts: [[-0.12, -0.24], [0.14, -0.16], [0.09, 0.26], [-0.08, 0.18]],
      depth: 0.08,
      material: "graphite",
      pos: [-1.86, 0.12, 0.26],
      rot: [0.25, -0.32, 0.18],
      explode: [-1.24, 0.18, 0.44],
      explodeRot: [0.35, -0.42, 0.28],
      factor: 0.92,
    },
    {
      pts: [[-0.2, -0.09], [0.22, -0.04], [0.08, 0.14], [-0.16, 0.04]],
      depth: 0.11,
      material: "chrome",
      pos: [0.84, -1.66, 0.42],
      rot: [-0.14, 0.52, -0.12],
      explode: [0.68, -0.96, 0.72],
      explodeRot: [-0.32, 0.54, -0.24],
      factor: 0.85,
    },
    {
      pts: [[-0.16, -0.12], [0.19, -0.09], [0.11, 0.16], [-0.14, 0.1]],
      depth: 0.07,
      material: "brushed",
      pos: [-0.32, -1.68, -0.48],
      rot: [0.32, -0.18, 0.22],
      explode: [-0.52, -0.98, -0.78],
      explodeRot: [0.46, -0.28, 0.32],
      factor: 0.84,
    },
    {
      pts: [[-0.15, -0.06], [0.18, -0.03], [0.06, 0.11], [-0.11, 0.06]],
      depth: 0.06,
      material: "chrome",
      pos: [0.76, 0.26, 1.38],
      rot: [0.18, 0.44, 0.52],
      explode: [0.92, 0.36, 1.08],
      explodeRot: [0.55, 0.48, 0.44],
      factor: 0.96,
    },
    {
      pts: [[-0.19, -0.07], [0.16, -0.05], [0.11, 0.09], [-0.14, 0.08]],
      depth: 0.07,
      material: "steel",
      pos: [-0.46, 0.58, -1.16],
      rot: [-0.24, -0.48, -0.15],
      explode: [-0.74, 0.62, -0.96],
      explodeRot: [-0.38, -0.52, -0.24],
      factor: 0.9,
    },
    {
      pts: [[-0.11, -0.22], [0.08, -0.14], [0.12, 0.22], [-0.07, 0.15]],
      depth: 0.065,
      material: "brushed",
      pos: [1.74, -0.34, -0.46],
      rot: [0.12, -0.28, -0.36],
      explode: [1.18, -0.28, -0.66],
      explodeRot: [0.24, -0.46, -0.48],
      factor: 0.94,
    },
    {
      pts: [[-0.24, -0.05], [0.24, -0.05], [0.18, 0.05], [-0.18, 0.05]],
      depth: 0.05,
      material: "chrome",
      pos: [0.12, 1.66, 0.62],
      rot: [0.08, 0.32, -0.06],
      explode: [0.16, 1.08, 0.88],
      explodeRot: [0.28, 0.42, -0.18],
      factor: 0.82,
    },
    {
      pts: [[-0.14, -0.08], [0.12, -0.11], [0.1, 0.13], [-0.09, 0.07]],
      depth: 0.09,
      material: "graphite",
      pos: [-1.32, -1.04, 0.88],
      rot: [-0.26, 0.38, 0.42],
      explode: [-0.94, -0.76, 0.98],
      explodeRot: [-0.42, 0.48, 0.36],
      factor: 0.88,
    },
    {
      pts: [[-0.12, -0.1], [0.16, -0.04], [0.06, 0.12], [-0.11, 0.08]],
      depth: 0.06,
      material: "chrome",
      pos: [0.58, -0.62, -1.42],
      rot: [0.4, -0.2, 0.15],
      explode: [0.74, -0.58, -1.08],
      explodeRot: [0.62, -0.34, 0.28],
      factor: 0.98,
    },
  ];

  shardDefinitions.forEach((shard, index) => {
    parts.push({
      id: `fragment-${index}`,
      geometry: createBeveledPolygon(shard.pts, shard.depth, 0.011, 0.011, 1),
      material: shard.material,
      basePosition: shard.pos,
      baseRotation: shard.rot,
      explodeOffset: shard.explode,
      explodeRotation: shard.explodeRot,
      pointerFactor: shard.factor,
      tier: "fragment",
    });
  });

  // 7. Subtle architectural datum arcs
  const datumArcs = [
    createArcLineGeometry(2.72, -0.42, 1.05, 64),
    createArcLineGeometry(2.72, 2.25, 3.32, 48),
    createArcLineGeometry(3.26, 3.9, 5.15, 56),
  ];

  const dispose = () => {
    for (const part of parts) {
      part.geometry.dispose();
    }
    for (const arc of datumArcs) {
      arc.dispose();
    }
  };

  return { parts, datumArcs, dispose };
}
