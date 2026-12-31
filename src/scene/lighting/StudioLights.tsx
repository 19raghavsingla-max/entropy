"use client";

export function StudioLights() {
  return (
    <>
      <hemisphereLight args={["#c4ccd8", "#121419", 0.58]} />

      {/* Strong front-right key light carving crisp architectural highlights */}
      <directionalLight
        position={[7.2, 6.2, 8.4]}
        intensity={3.4}
        color="#f8faff"
      />

      {/* Cool silver left rim separating shadowed edges cleanly from the obsidian void */}
      <directionalLight
        position={[-8.0, 3.2, 3.5]}
        intensity={2.2}
        color="#d8e2f0"
      />

      {/* Rear upper edge separator */}
      <directionalLight
        position={[-3.0, 4.8, -8.5]}
        intensity={2.1}
        color="#e4eaf2"
      />

      {/* Restrained lower bounce keeping matte graphite undersides dimensional */}
      <directionalLight
        position={[2.2, -6.5, 4.8]}
        intensity={0.95}
        color="#9aa3b2"
      />
    </>
  );
}
