import * as THREE from "three";

/** Deterministic PRNG so procedural textures and particle layouts are reproducible. */
export function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mulberry32 = createSeededRandom;

/** Embossed ancient leather front-cover texture with brass/gold filigree frame and title. */
export function createBookCoverTexture(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const width = 1024;
  const height = 1400;
  const rand = mulberry32(1968);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext("2d");

  if (ctx && bCtx) {
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      80,
      width * 0.5,
      height * 0.5,
      height * 0.65,
    );
    grad.addColorStop(0, "#35261a");
    grad.addColorStop(0.58, "#21170f");
    grad.addColorStop(1, "#0f0b07");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    bCtx.fillStyle = "#808080";
    bCtx.fillRect(0, 0, width, height);

    // Aged leather grain pebbles & patina
    for (let i = 0; i < 6500; i += 1) {
      const x = rand() * width;
      const y = rand() * height;
      const r = 0.8 + rand() * 3.4;
      const light = rand() > 0.5 ? 255 : 0;
      ctx.fillStyle = `rgba(${light === 255 ? 124 : 10},${light === 255 ? 90 : 7},${light === 255 ? 58 : 5},0.065)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      bCtx.fillStyle = `rgba(${light},${light},${light},0.09)`;
      bCtx.beginPath();
      bCtx.arc(x, y, r, 0, Math.PI * 2);
      bCtx.fill();
    }

    // Subtle hinge creases along spine edge
    for (let i = 0; i < 16; i += 1) {
      const x = 28 + rand() * 96;
      ctx.strokeStyle = `rgba(0,0,0,${0.12 + rand() * 0.16})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + (rand() - 0.5) * 14, height);
      ctx.stroke();
    }

    // Embossed gold-amber borders
    ctx.strokeStyle = "#cf9b53";
    bCtx.strokeStyle = "#e2e2e2";
    ctx.lineWidth = 5;
    bCtx.lineWidth = 6;
    ctx.strokeRect(86, 86, width - 172, height - 172);
    bCtx.strokeRect(86, 86, width - 172, height - 172);

    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(220, 178, 106, 0.65)";
    ctx.strokeRect(112, 112, width - 224, height - 224);

    // Prehistoric ammonite spiral medallion seal
    ctx.save();
    ctx.translate(width / 2, height * 0.56);
    ctx.strokeStyle = "rgba(218, 174, 98, 0.78)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 182, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(218, 174, 98, 0.36)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 154, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(228, 186, 112, 0.88)";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 6; a += 0.08) {
      const r = 6 + a * 6.2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Rib lines radiating along the spiral
    ctx.strokeStyle = "rgba(218, 174, 98, 0.42)";
    ctx.lineWidth = 1.4;
    for (let a = 1.6; a < Math.PI * 5.8; a += 0.42) {
      const rInner = Math.max(4, 6 + (a - Math.PI * 2) * 6.2);
      const rOuter = 6 + a * 6.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rInner, Math.sin(a) * rInner);
      ctx.lineTo(Math.cos(a) * rOuter, Math.sin(a) * rOuter);
      ctx.stroke();
    }
    ctx.restore();

    // Engraved serif title
    ctx.textAlign = "center";
    ctx.fillStyle = "#e3bb79";
    ctx.font = "600 92px Georgia, 'Times New Roman', serif";
    ctx.fillText("E N T R O P Y", width / 2, 342);

    bCtx.textAlign = "center";
    bCtx.fillStyle = "#f2f2f2";
    bCtx.font = "600 92px Georgia, 'Times New Roman', serif";
    bCtx.fillText("E N T R O P Y", width / 2, 342);

    ctx.fillStyle = "rgba(228, 192, 132, 0.86)";
    ctx.font = "italic 46px Georgia, 'Times New Roman', serif";
    ctx.fillText("The Lost Age", width / 2, 426);

    ctx.fillStyle = "rgba(202, 166, 108, 0.68)";
    ctx.font = "500 22px monospace";
    ctx.fillText("FOLIO I  ·  68 — 66 MYA", width / 2, height - 180);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;

  return { map, bumpMap };
}

/** Aged parchment page texture with fiber speckles, spine crease darkening, and botanical sketch. */
export function createParchmentTexture(variant: "left" | "right"): THREE.CanvasTexture {
  const width = 1024;
  const height = 1400;
  const rand = mulberry32(variant === "left" ? 3101 : 4729);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const base = ctx.createLinearGradient(
      variant === "left" ? width : 0,
      0,
      variant === "left" ? 0 : width,
      0,
    );
    // Deep gutter crease shadow near the spine
    base.addColorStop(0, "#6e5e46");
    base.addColorStop(0.11, "#b49f7b");
    base.addColorStop(0.32, "#d8c8a6");
    base.addColorStop(0.88, "#d4c39f");
    base.addColorStop(1, "#a7936e");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, width, height);

    // Subtle paper fiber grain and foxing
    for (let i = 0; i < 4200; i += 1) {
      const x = rand() * width;
      const y = rand() * height;
      const r = 0.6 + rand() * 2.8;
      const dark = rand() > 0.35;
      ctx.fillStyle = dark ? "rgba(74, 54, 30, 0.055)" : "rgba(255, 248, 226, 0.08)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine botanical plate double rule
    ctx.strokeStyle = "rgba(62, 48, 30, 0.3)";
    ctx.lineWidth = 2;
    ctx.strokeRect(72, 84, width - 144, height - 168);

    ctx.strokeStyle = "rgba(62, 48, 30, 0.14)";
    ctx.lineWidth = 1;
    ctx.strokeRect(86, 98, width - 172, height - 196);

    // Engraved prehistoric fern plate line art
    ctx.strokeStyle = "rgba(58, 48, 34, 0.2)";
    ctx.lineWidth = 1.6;
    const cx = variant === "left" ? width * 0.44 : width * 0.56;
    ctx.beginPath();
    ctx.moveTo(cx, height - 240);
    ctx.quadraticCurveTo(cx - 28, height * 0.55, cx + 18, 280);
    ctx.stroke();

    for (let i = 0; i < 12; i += 1) {
      const t = i / 12;
      const sy = height - 300 - t * 620;
      const len = 45 + Math.sin(t * Math.PI) * 90;
      ctx.beginPath();
      ctx.moveTo(cx, sy);
      ctx.quadraticCurveTo(cx - len * 0.5, sy - 18, cx - len, sy + 14);
      ctx.moveTo(cx, sy - 18);
      ctx.quadraticCurveTo(cx + len * 0.5, sy - 34, cx + len, sy - 2);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Stacked parchment page-block edge texture with warm gilt striations. */
export function createPageEdgeTexture(): THREE.CanvasTexture {
  const width = 64;
  const height = 512;
  const rand = mulberry32(8111);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#bda982";
    ctx.fillRect(0, 0, width, height);
    for (let y = 0; y < height; y += 2) {
      const tone = 135 + Math.floor((rand() - 0.5) * 65);
      ctx.fillStyle = `rgb(${tone + 18},${tone + 4},${tone - 22})`;
      ctx.fillRect(0, y, width, 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 3);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Dark mossy forest floor texture with damp mud and scattered fern litter. */
export function createForestFloorTexture(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const rand = mulberry32(6602);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d");

  if (ctx && bCtx) {
    ctx.fillStyle = "#181d13";
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = "#707070";
    bCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 6500; i += 1) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1.5 + rand() * 9;
      const pick = rand();
      if (pick < 0.45) {
        ctx.fillStyle = "rgba(38, 52, 28, 0.22)";
      } else if (pick < 0.82) {
        ctx.fillStyle = "rgba(28, 22, 14, 0.24)";
      } else {
        ctx.fillStyle = "rgba(56, 68, 36, 0.16)";
      }
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      const shade = Math.floor(80 + rand() * 110);
      bCtx.fillStyle = `rgba(${shade},${shade},${shade},0.18)`;
      bCtx.beginPath();
      bCtx.arc(x, y, r * 0.8, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 6);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(6, 6);
  bumpMap.colorSpace = THREE.NoColorSpace;

  return { map, bumpMap };
}

/** Weathered bone ivory & sedimentary mineral texture for Chapter 06 fossils. */
export function createFossilBoneTexture(): THREE.CanvasTexture {
  const size = 256;
  const rand = mulberry32(9904);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#cfc3a8";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2400; i += 1) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1 + rand() * 5;
      ctx.fillStyle =
        rand() > 0.45 ? "rgba(104, 88, 66, 0.12)" : "rgba(242, 234, 214, 0.18)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 16; i += 1) {
      ctx.strokeStyle = "rgba(62, 50, 38, 0.24)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      const sx = rand() * size;
      const sy = rand() * size;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (rand() - 0.5) * 48, sy + (rand() - 0.5) * 48);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Samples glowing 3D particle target coordinates directly from rendered serif text. */
export function sampleWordmarkPoints(
  text: string,
  count: number,
  worldWidth = 4.6,
  worldHeight = 1.15,
): Float32Array {
  const output = new Float32Array(count * 3);
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 240;
  const ctx = canvas.getContext("2d");

  const validPoints: Array<[number, number]> = [];

  if (ctx) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 128px Georgia, 'Times New Roman', serif";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);

    const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const step = 3;
    for (let y = 0; y < canvas.height; y += step) {
      for (let x = 0; x < canvas.width; x += step) {
        const idx = (y * canvas.width + x) * 4;
        if (img[idx] > 140) {
          const nx = x / canvas.width - 0.5;
          const ny = 0.5 - y / canvas.height;
          validPoints.push([nx * worldWidth, ny * worldHeight]);
        }
      }
    }
  }

  const rand = mulberry32(2026);
  for (let i = 0; i < count; i += 1) {
    if (validPoints.length > 0) {
      const pick = validPoints[Math.floor(rand() * validPoints.length)];
      output[i * 3] = pick[0] + (rand() - 0.5) * 0.026;
      output[i * 3 + 1] = pick[1] + (rand() - 0.5) * 0.026;
      output[i * 3 + 2] = (rand() - 0.5) * 0.08;
    } else {
      output[i * 3] = (rand() - 0.5) * worldWidth;
      output[i * 3 + 1] = (rand() - 0.5) * worldHeight;
      output[i * 3 + 2] = (rand() - 0.5) * 0.2;
    }
  }

  return output;
}
