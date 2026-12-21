import * as THREE from 'three';

export interface GameTextures {
  toon3: THREE.DataTexture;
  toon4: THREE.DataTexture;
  stoneFloor: THREE.CanvasTexture;
  petal: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  shrineSeal: THREE.CanvasTexture;
  dispose: () => void;
}

function createToonGradient(steps: number[]): THREE.DataTexture {
  const data = new Uint8Array(steps.length * 4);
  for (let i = 0; i < steps.length; i++) {
    const v = steps[i];
    data[i * 4 + 0] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function createStoneFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Warm stylized anime stone base
  ctx.fillStyle = '#c8bfb5';
  ctx.fillRect(0, 0, size, size);

  const tiles = 4;
  const tileSize = size / tiles;

  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const shade = 192 + ((x * 13 + y * 29) % 24) - 12;
      const warm = shade + 6;
      const cool = shade - 4;
      ctx.fillStyle = `rgb(${warm}, ${shade}, ${cool})`;
      ctx.fillRect(x * tileSize + 3, y * tileSize + 3, tileSize - 6, tileSize - 6);

      // Subtle cel highlight on top-left corner
      ctx.fillStyle = 'rgba(255, 245, 232, 0.32)';
      ctx.fillRect(x * tileSize + 4, y * tileSize + 4, tileSize - 10, 4);
      ctx.fillRect(x * tileSize + 4, y * tileSize + 4, 4, tileSize - 10);

      // Subtle shadow seam on bottom-right
      ctx.fillStyle = 'rgba(72, 62, 74, 0.25)';
      ctx.fillRect(x * tileSize + 3, (y + 1) * tileSize - 6, tileSize - 6, 4);
    }
  }

  // Painted anime moss specks near joints
  for (let i = 0; i < 65; i++) {
    const px = Math.floor(Math.random() * tiles) * tileSize + (Math.random() < 0.5 ? 2 : tileSize - 4);
    const py = Math.random() * size;
    const r = 2 + Math.random() * 6;
    ctx.fillStyle = 'rgba(130, 152, 110, 0.38)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp grout lines
  ctx.strokeStyle = 'rgba(65, 58, 70, 0.55)';
  ctx.lineWidth = 4;
  for (let i = 0; i <= tiles; i++) {
    const p = i * tileSize;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.anisotropy = maxAniso;
  return tex;
}

function createPetalTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(32, 34, 4, 32, 32, 28);
  grad.addColorStop(0, '#fff5f8');
  grad.addColorStop(0.55, '#f9a8d4');
  grad.addColorStop(1, '#f472b6');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(32, 56);
  ctx.bezierCurveTo(6, 44, 6, 14, 24, 10);
  ctx.lineTo(32, 18);
  ctx.lineTo(40, 10);
  ctx.bezierCurveTo(58, 14, 58, 44, 32, 56);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(32, 24, 46, 0.58)');
  grad.addColorStop(0.6, 'rgba(32, 24, 46, 0.25)');
  grad.addColorStop(1, 'rgba(32, 24, 46, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShrineSealTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  ctx.strokeStyle = 'rgba(220, 38, 38, 0.42)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.36)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 198, 0, Math.PI * 2);
  ctx.stroke();

  // 8-petal stylized sakura mandala in arena center
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = 'rgba(225, 29, 72, 0.26)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 38);
    ctx.bezierCurveTo(38, 80, 34, 152, 0, 184);
    ctx.bezierCurveTo(-34, 152, -38, 80, 0, 38);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(220, 38, 38, 0.4)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 52, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createGameTextures(renderer: THREE.WebGLRenderer): GameTextures {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const toon3 = createToonGradient([88, 178, 255]);
  const toon4 = createToonGradient([72, 138, 204, 255]);
  const stoneFloor = createStoneFloorTexture(maxAniso);
  const petal = createPetalTexture();
  const contactShadow = createContactShadowTexture();
  const shrineSeal = createShrineSealTexture(maxAniso);

  return {
    toon3,
    toon4,
    stoneFloor,
    petal,
    contactShadow,
    shrineSeal,
    dispose: () => {
      toon3.dispose();
      toon4.dispose();
      stoneFloor.dispose();
      petal.dispose();
      contactShadow.dispose();
      shrineSeal.dispose();
    },
  };
}
