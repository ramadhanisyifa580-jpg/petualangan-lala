import * as THREE from 'three';

export interface ProceduralTextures {
  grass: THREE.CanvasTexture;
  dirtPath: THREE.CanvasTexture;
  soil: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  roofTiles: THREE.CanvasTexture;
  stone: THREE.CanvasTexture;
  leaves: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  signBoard: THREE.CanvasTexture;
  dispose: () => void;
}

function fillPixelGrid(
  ctx: CanvasRenderingContext2D,
  gridSize: number,
  palette: string[],
  seedOffset = 0
) {
  const cell = ctx.canvas.width / gridSize;
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const h = Math.abs(Math.sin((x + 13) * 12.9898 + (y + 7) * 78.233 + seedOffset) * 43758.5453);
      const idx = Math.floor((h % 1) * palette.length);
      ctx.fillStyle = palette[idx];
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const created: THREE.CanvasTexture[] = [];

  const registerPixelTex = (
    canvas: HTMLCanvasElement,
    repeatX = 1,
    repeatY = 1
  ): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestMipmapLinearFilter;
    tex.anisotropy = maxAnisotropy;
    created.push(tex);
    return tex;
  };

  // 1. Voxel Meadow Grass Block Top (16x16 pixel grid, crisp bright greens)
  const grassCanvas = document.createElement('canvas');
  grassCanvas.width = 64;
  grassCanvas.height = 64;
  const gctx = grassCanvas.getContext('2d')!;
  fillPixelGrid(gctx, 16, ['#5CC94E', '#67D457', '#4EB842', '#73DE62', '#56C45C'], 1.1);
  const grass = registerPixelTex(grassCanvas, 32, 32);

  // 2. Voxel Warm Dirt Path Block (16x16 pixel grid)
  const pathCanvas = document.createElement('canvas');
  pathCanvas.width = 64;
  pathCanvas.height = 64;
  const pctx = pathCanvas.getContext('2d')!;
  fillPixelGrid(pctx, 16, ['#D29E63', '#C48E54', '#DFAD73', '#B98349'], 2.4);
  const dirtPath = registerPixelTex(pathCanvas, 2, 12);

  // 3. Voxel Rich Dark Farmland Soil
  const soilCanvas = document.createElement('canvas');
  soilCanvas.width = 64;
  soilCanvas.height = 64;
  const sctx = soilCanvas.getContext('2d')!;
  fillPixelGrid(sctx, 16, ['#6B3F22', '#5A341B', '#7B4A2B', '#4F2D17'], 3.7);
  // Farmland furrow lines
  sctx.fillStyle = '#472612';
  for (let row = 2; row < 16; row += 4) {
    sctx.fillRect(0, row * 4, 64, 4);
  }
  const soil = registerPixelTex(soilCanvas, 3, 2);

  // 4. Voxel Wood Planks (4 horizontal plank strips with pixel joints)
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 64;
  woodCanvas.height = 64;
  const wctx = woodCanvas.getContext('2d')!;
  fillPixelGrid(wctx, 16, ['#C27D42', '#B57036', '#CE8B4E', '#A8642D'], 5.2);
  wctx.fillStyle = '#7C451C';
  for (let row = 0; row < 64; row += 16) {
    wctx.fillRect(0, row, 64, 2);
  }
  wctx.fillRect(32, 0, 2, 16);
  wctx.fillRect(16, 16, 2, 16);
  wctx.fillRect(48, 32, 2, 16);
  wctx.fillRect(24, 48, 2, 16);
  const wood = registerPixelTex(woodCanvas, 1, 1);

  // 5. Voxel Terracotta Roof Tiles
  const roofCanvas = document.createElement('canvas');
  roofCanvas.width = 64;
  roofCanvas.height = 64;
  const rctx = roofCanvas.getContext('2d')!;
  fillPixelGrid(rctx, 16, ['#E1553B', '#D1452C', '#EF694D', '#C43B23'], 7.9);
  rctx.fillStyle = '#9E2A16';
  for (let row = 0; row < 64; row += 16) {
    rctx.fillRect(0, row, 64, 2);
  }
  const roofTiles = registerPixelTex(roofCanvas, 3, 2);

  // 6. Voxel Cobblestone / Plaza Stone
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 64;
  stoneCanvas.height = 64;
  const stctx = stoneCanvas.getContext('2d')!;
  fillPixelGrid(stctx, 16, ['#CBD5E1', '#94A3B8', '#E2E8F0', '#B0BEC5'], 9.3);
  stctx.fillStyle = '#64748B';
  stctx.fillRect(0, 30, 64, 3);
  stctx.fillRect(30, 0, 3, 30);
  stctx.fillRect(14, 32, 3, 32);
  const stone = registerPixelTex(stoneCanvas, 1, 1);

  // 7. Voxel Leaf Block Texture
  const leafCanvas = document.createElement('canvas');
  leafCanvas.width = 64;
  leafCanvas.height = 64;
  const lctx = leafCanvas.getContext('2d')!;
  fillPixelGrid(lctx, 16, ['#22C55E', '#16A34A', '#4ADE80', '#15803D'], 11.4);
  const leaves = registerPixelTex(leafCanvas, 1, 1);

  // 8. Soft Grounded Contact Shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shctx = shadowCanvas.getContext('2d')!;
  const grad = shctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(18, 45, 22, 0.45)');
  grad.addColorStop(0.6, 'rgba(18, 45, 22, 0.2)');
  grad.addColorStop(1, 'rgba(18, 45, 22, 0)');
  shctx.fillStyle = grad;
  shctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  created.push(contactShadow);

  // 9. Blocky Welcome Signboard Texture
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 160;
  const sgctx = signCanvas.getContext('2d')!;
  sgctx.fillStyle = '#F59E0B';
  sgctx.fillRect(0, 0, 512, 160);
  sgctx.strokeStyle = '#78350F';
  sgctx.lineWidth = 16;
  sgctx.strokeRect(8, 8, 496, 144);
  sgctx.fillStyle = '#451A03';
  sgctx.font = 'bold 40px Fredoka, sans-serif';
  sgctx.textAlign = 'center';
  sgctx.textBaseline = 'middle';
  sgctx.fillText('KEBUN SAYUR AJAIB', 256, 64);
  sgctx.fillStyle = '#065F46';
  sgctx.font = 'bold 26px sans-serif';
  sgctx.fillText('Petualangan Lala', 256, 114);
  const signBoard = new THREE.CanvasTexture(signCanvas);
  signBoard.colorSpace = THREE.SRGBColorSpace;
  signBoard.anisotropy = maxAnisotropy;
  created.push(signBoard);

  return {
    grass,
    dirtPath,
    soil,
    wood,
    roofTiles,
    stone,
    leaves,
    contactShadow,
    signBoard,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
