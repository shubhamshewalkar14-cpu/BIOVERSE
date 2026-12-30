import * as THREE from 'three';

export interface ProceduralMicroMaps {
  muscleBump: THREE.CanvasTexture;
  boneBump: THREE.CanvasTexture;
  organBump: THREE.CanvasTexture;
  skinBump: THREE.CanvasTexture;
}

let cachedMaps: ProceduralMicroMaps | null = null;

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 6, repeatY = 6): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Deterministic lightweight procedural micro-surface bump maps.
 * Eliminates the flat plastic appearance of untextured BodyParts3D meshes
 * without downloading external texture packs or inventing misleading anatomy.
 */
export function getProceduralMicroMaps(): ProceduralMicroMaps | null {
  if (typeof document === 'undefined') return null;
  if (cachedMaps) return cachedMaps;

  // 1. Muscle myofibril longitudinal grain (subtle striation)
  const [mCanvas, mCtx] = makeCanvas(256);
  mCtx.fillStyle = '#808080';
  mCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 2) {
    const wave = Math.sin(x * 0.42) * 18 + Math.sin(x * 1.15) * 10;
    const val = Math.max(40, Math.min(220, Math.round(128 + wave)));
    mCtx.fillStyle = `rgb(${val},${val},${val})`;
    mCtx.fillRect(x, 0, 2, 256);
  }
  const muscleBump = finalizeTexture(mCanvas, 10, 10);

  // 2. Bone cortical micro-grain (ivory matte osteology)
  const [bCanvas, bCtx] = makeCanvas(256);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, 256, 256);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 2400; i++) {
    const px = rand() * 256;
    const py = rand() * 256;
    const v = Math.round(108 + rand() * 44);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(px, py, 2, 1 + Math.round(rand() * 2));
  }
  const boneBump = finalizeTexture(bCanvas, 8, 8);

  // 3. Visceral parenchymal soft mottling (organic tissue micro-depth)
  const [oCanvas, oCtx] = makeCanvas(256);
  oCtx.fillStyle = '#808080';
  oCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 320; i++) {
    const px = rand() * 256;
    const py = rand() * 256;
    const r = 6 + rand() * 14;
    const v = Math.round(102 + rand() * 52);
    const g = oCtx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(${v},${v},${v},0.35)`);
    g.addColorStop(1, 'rgba(128,128,128,0)');
    oCtx.fillStyle = g;
    oCtx.beginPath();
    oCtx.arc(px, py, r, 0, Math.PI * 2);
    oCtx.fill();
  }
  const organBump = finalizeTexture(oCanvas, 5, 5);

  // 4. Epidermal micro-texture
  const [sCanvas, sCtx] = makeCanvas(128);
  sCtx.fillStyle = '#808080';
  sCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    const v = Math.round(115 + rand() * 26);
    sCtx.fillStyle = `rgb(${v},${v},${v})`;
    sCtx.fillRect(rand() * 128, rand() * 128, 1.5, 1.5);
  }
  const skinBump = finalizeTexture(sCanvas, 12, 12);

  cachedMaps = { muscleBump, boneBump, organBump, skinBump };
  return cachedMaps;
}

export function getDprRangeForQuality(quality: import('./assetRegistry').GraphicsQuality): [number, number] {
  if (quality === 'low') return [0.7, 0.85];
  if (quality === 'high') return [1, 1.5];
  if (quality === 'ultra') return [1, 2.25];
  return [1, 1.5];
}
