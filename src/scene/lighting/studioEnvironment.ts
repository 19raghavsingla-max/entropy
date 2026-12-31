import * as THREE from "three";

export interface StudioEnvironmentResult {
  envMap: THREE.Texture;
  dispose: () => void;
}

/**
 * Generates an architectural high-contrast monochrome photography studio
 * environment map via PMREMGenerator. Broad softbox diffusers paired with
 * deliberate dark gobo flags produce silky silver metallic gradients and
 * razor-clean bevel highlights across chrome, brushed silver, and graphite.
 */
export function createStudioEnvironment(
  renderer: THREE.WebGLRenderer,
): StudioEnvironmentResult {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color("#101216");

  const disposableGeometries: THREE.BufferGeometry[] = [];
  const disposableMaterials: THREE.Material[] = [];

  const addPanel = (
    width: number,
    height: number,
    color: string,
    intensity: number,
    position: [number, number, number],
    lookAt: [number, number, number] = [0, 0, 0],
  ) => {
    const geometry = new THREE.PlaneGeometry(width, height);
    const tint = new THREE.Color(color).multiplyScalar(intensity);
    const material = new THREE.MeshBasicMaterial({
      color: tint,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(position[0], position[1], position[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
    disposableGeometries.push(geometry);
    disposableMaterials.push(material);
  };

  // Large front-right architectural softbox (primary broad silver gradient)
  addPanel(14, 18, "#f5f7fb", 3.1, [9.0, 4.5, 9.5]);

  // Wide overhead diffused canopy (silky top bevel highlights across every beam)
  addPanel(22, 12, "#e8edf5", 2.4, [0, 11.5, 2.0]);

  // Broad left cool-silver fill bank (eliminates flat black dead zones on chrome)
  addPanel(14, 16, "#b8c2d0", 1.75, [-10.5, 2.5, 6.0]);

  // Crisp bright front-left rim blade (carves razor highlight streaks)
  addPanel(2.6, 16, "#ffffff", 4.4, [-8.5, 4.0, -5.5]);

  // Rear horizon diffuser (clean silhouette separation against obsidian void)
  addPanel(20, 7.5, "#cfd6e0", 1.9, [0, 1.5, -12.0]);

  // Dark obsidian negative-fill gobo flags (preserves sculptural chrome contrast)
  addPanel(5.5, 16, "#030304", 1.0, [2.2, 0.5, 10.2]);
  addPanel(6.5, 14, "#040507", 1.0, [-11.8, -1.0, -0.5]);

  // Gentle lower slate bounce card (keeps undersides dimensional)
  addPanel(24, 14, "#4b525e", 1.05, [0, -9.5, 3.0]);

  // Secondary narrow glint strip for specular sparkle during pointer/drag motion
  addPanel(1.4, 14, "#ffffff", 4.2, [5.5, -1.5, 9.8]);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();

  const renderTarget = pmremGenerator.fromScene(envScene, 0.045);
  const envMap = renderTarget.texture;

  for (const geo of disposableGeometries) geo.dispose();
  for (const mat of disposableMaterials) mat.dispose();
  pmremGenerator.dispose();

  return {
    envMap,
    dispose: () => {
      renderTarget.dispose();
    },
  };
}

/** Attaches the procedural studio environment to a Three.js scene and returns a cleanup function. */
export function attachStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
): () => void {
  const env = createStudioEnvironment(renderer);
  const previousEnvironment = scene.environment;
  scene.environment = env.envMap;

  return () => {
    scene.environment = previousEnvironment;
    env.dispose();
  };
}
