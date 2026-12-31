export function isWebGLAvailable(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    const canvas = document.createElement("canvas");
    const context =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ??
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ??
      canvas.getContext("experimental-webgl");
    return Boolean(context);
  } catch {
    return false;
  }
}

export function getInitialMaxDpr(): number {
  if (typeof window === "undefined") {
    return 1;
  }

  const deviceDpr = window.devicePixelRatio || 1;
  const isCompactViewport = window.innerWidth < 768;
  const cap = isCompactViewport ? 1.25 : 1.5;

  return Math.min(deviceDpr, cap);
}
