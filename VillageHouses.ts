import * as THREE from 'three';
import {
  BadgeId,
  CircleCollider,
  VILLAGE_HOUSES,
  VillageHouse,
  VillageHouseId,
} from '../../types/game';
import { ProceduralTextures } from '../proceduralTextures';
import { createSmallVeggieProp } from './VeggiesAndNpcModels';

export interface VillageHandles {
  setOpenHouse: (houseId: VillageHouseId | null) => void;
  setEarnedBadges: (badges: BadgeId[]) => void;
  updateVillage: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

function createHouseSignTexture(
  title: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFBEB';
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 130);
  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 38px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 72);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGuideSignTexture(
  line1: string,
  line2: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(0, 0, 384, 144);
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 372, 132);
  ctx.fillStyle = '#451A03';
  ctx.font = 'bold 32px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(line1, 192, 54);
  ctx.fillStyle = '#064E3B';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(line2, 192, 102);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildActivityVillage(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  colliders: CircleCollider[],
  maxAnisotropy: number
): VillageHandles {
  const createdTextures: THREE.CanvasTexture[] = [];
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.78 });
  const pathMat = new THREE.MeshStandardMaterial({ map: textures.dirtPath, roughness: 0.94 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.85 });
  const leavesMat = new THREE.MeshStandardMaterial({ map: textures.leaves, roughness: 0.78 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });

  // 1. Voxel Connecting Dirt Paths & Cobblestone Village Plaza
  const addPath = (x1: number, z1: number, x2: number, z2: number, width = 3.2) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, len + width * 0.45), pathMat);
    mesh.rotation.y = Math.atan2(dx, dz);
    mesh.position.set((x1 + x2) / 2, 0.02, (z1 + z2) / 2);
    mesh.receiveShadow = true;
    scene.add(mesh);
  };

  addPath(0, 0, 52, 0, 3.6);
  VILLAGE_HOUSES.forEach((h) => {
    addPath(h.doorX, 0, h.doorX, h.doorZ, 2.8);
  });

  // Square Cobblestone Village Plaza at (39, 0)
  const plazaSlab = new THREE.Mesh(new THREE.BoxGeometry(12, 0.1, 12), stoneMat);
  plazaSlab.position.set(39, 0.025, 0);
  plazaSlab.receiveShadow = true;
  scene.add(plazaSlab);

  // Voxel Central Village Fountain & Tree Planter at (39, 0)
  const centerPlanter = new THREE.Group();
  centerPlanter.position.set(39, 0, 0);

  const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.55, 4.2), stoneMat);
  stoneBase.position.y = 0.28;
  stoneBase.castShadow = true;
  stoneBase.receiveShadow = true;
  centerPlanter.add(stoneBase);

  const planterSoil = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.6, 3.4),
    new THREE.MeshStandardMaterial({ map: textures.soil, roughness: 0.9 })
  );
  planterSoil.position.y = 0.31;
  centerPlanter.add(planterSoil);

  const centerTreeTrunk = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 2.4, 0.65),
    new THREE.MeshStandardMaterial({ map: textures.wood, color: 0x8b4513, roughness: 0.88 })
  );
  centerTreeTrunk.position.y = 1.5;
  centerTreeTrunk.castShadow = true;
  centerPlanter.add(centerTreeTrunk);

  const canopy1 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.4, 2.8), leavesMat);
  canopy1.position.y = 3.1;
  canopy1.castShadow = true;
  centerPlanter.add(canopy1);

  const canopy2 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.0, 1.7), leavesMat);
  canopy2.position.y = 4.15;
  canopy2.castShadow = true;
  centerPlanter.add(canopy2);

  scene.add(centerPlanter);
  colliders.push({ x: 39, z: 0, radius: 2.5, tag: 'villageFountain' });

  // 2. Voxel Wooden Guide Signposts
  const addSignpost = (x: number, z: number, rotY: number, l1: string, l2: string) => {
    const tex = createGuideSignTexture(l1, l2, maxAnisotropy);
    createdTextures.push(tex);
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = rotY;

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.2, 0.24), woodMat);
    post.position.y = 1.1;
    post.castShadow = true;
    sg.add(post);

    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.88, 0.16),
      [
        woodMat,
        woodMat,
        woodMat,
        woodMat,
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }),
      ]
    );
    board.position.y = 2.05;
    board.castShadow = true;
    sg.add(board);
    scene.add(sg);
    colliders.push({ x, z, radius: 0.45, tag: 'signpost' });
  };

  addSignpost(5.2, 2.8, -0.35, 'DESA AKTIVITAS ->', '6 Rumah Seru!');
  addSignpost(20.5, -2.6, 0.25, '<- KEBUN SAYUR', 'DESA AKTIVITAS ->');

  // 3. Voxel Garden Streetlamps (Lampu Taman Kotak)
  const lampPositions: [number, number][] = [
    [16, 2.5],
    [24, -2.6],
    [33, 4.8],
    [45, 4.8],
    [33, -4.8],
    [45, -4.8],
  ];
  const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.5 });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });
  lampPositions.forEach(([lx, lz]) => {
    const lg = new THREE.Group();
    lg.position.set(lx, 0, lz);
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.8, 0.2), lampPostMat);
    pole.position.y = 1.4;
    pole.castShadow = true;
    lg.add(pole);
    const globe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), lampBulbMat);
    globe.position.y = 2.95;
    lg.add(globe);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.14, 0.6), lampPostMat);
    cap.position.y = 3.24;
    lg.add(cap);
    scene.add(lg);
    colliders.push({ x: lx, z: lz, radius: 0.35, tag: 'lamp' });
  });

  // 4. Voxel Village Perimeter Trees
  const treeTrunkMat = new THREE.MeshStandardMaterial({ map: textures.wood, color: 0x8b4513, roughness: 0.9 });
  const villageTreeSpots: [number, number, number][] = [
    [59, -20, 1.05],
    [61, -9, 1.15],
    [61, 0, 1.0],
    [61, 9, 1.15],
    [59, 20, 1.05],
    [45, -26, 1.1],
    [32, -26, 1.0],
    [45, 26, 1.1],
    [32, 26, 1.0],
    [20, -24, 1.05],
    [20, 24, 1.05],
  ];
  villageTreeSpots.forEach(([tx, tz, sc]) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.75 * sc, 2.4 * sc, 0.75 * sc), treeTrunkMat);
    trunk.position.y = 1.2 * sc;
    trunk.castShadow = true;
    tg.add(trunk);

    const c1 = new THREE.Mesh(new THREE.BoxGeometry(2.6 * sc, 1.4 * sc, 2.6 * sc), leavesMat);
    c1.position.y = 2.8 * sc;
    c1.castShadow = true;
    tg.add(c1);

    const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.7 * sc, 1.0 * sc, 1.7 * sc), leavesMat);
    c2.position.y = 3.9 * sc;
    c2.castShadow = true;
    tg.add(c2);

    scene.add(tg);
    colliders.push({ x: tx, z: tz, radius: 0.9 * sc, tag: 'villageTree' });
  });

  // 5. BUILD ALL 6 DISTINCT 3D VOXEL HOUSES
  const doorAnimMap = new Map<VillageHouseId, { pivot: THREE.Group; currentAngle: number }>();
  const badgeRingMap = new Map<
    VillageHouseId,
    { badgeId: BadgeId; marker: THREE.Group; star: THREE.Mesh }
  >();

  let openHouseId: VillageHouseId | null = null;
  let earnedSet = new Set<BadgeId>();

  const buildSingleHouse = (h: VillageHouse) => {
    const group = new THREE.Group();
    group.position.set(h.x, 0, h.z);
    group.rotation.y = h.facingYaw;

    const wallMat = new THREE.MeshStandardMaterial({ color: h.wallColor, roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ color: h.roofColor, roughness: 0.72 });
    const accentMat = new THREE.MeshStandardMaterial({ color: h.accentColor, roughness: 0.55 });

    // Main Voxel House Cube + Timber Corner Posts
    const body = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.8, 5.4), wallMat);
    body.position.y = 1.9;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    [-3.32, 3.32].forEach((cx) => {
      [-2.62, 2.62].forEach((cz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.9, 0.42), accentMat);
        post.position.set(cx, 1.95, cz);
        group.add(post);
      });
    });

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.08, 0.45, 5.68), accentMat);
    plinth.position.y = 0.225;
    group.add(plinth);

    // Distinct Stepped Voxel Roofs
    if (h.id === 'HOUSE_TANAM') {
      const tier1 = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.75, 6.2), roofMat);
      tier1.position.y = 4.18;
      tier1.castShadow = true;
      group.add(tier1);

      const glassTop = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 1.0, 4.4),
        new THREE.MeshStandardMaterial({
          color: 0xa7f3d0,
          roughness: 0.2,
          transparent: true,
          opacity: 0.78,
        })
      );
      glassTop.position.y = 5.05;
      group.add(glassTop);

      const ridge = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.55, 2.6), roofMat);
      ridge.position.y = 5.82;
      group.add(ridge);
    } else {
      [
        { w: 7.8, h: 0.75, d: 6.4, y: 4.18 },
        { w: 6.0, h: 0.75, d: 4.8, y: 4.92 },
        { w: 4.0, h: 0.75, d: 3.2, y: 5.65 },
      ].forEach((t) => {
        const tier = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), roofMat);
        tier.position.y = t.y;
        tier.castShadow = true;
        group.add(tier);
      });
    }

    // Porch Step
    const porch = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 1.3), woodMat);
    porch.position.set(0, 0.12, 3.3);
    porch.receiveShadow = true;
    group.add(porch);

    // Animated Swinging Voxel Door
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.7, 0, 2.74);
    const doorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 2.35, 0.18),
      new THREE.MeshStandardMaterial({ color: h.accentColor, roughness: 0.6 })
    );
    doorMesh.position.set(0.7, 1.25, 0);
    doorMesh.castShadow = true;
    doorPivot.add(doorMesh);

    const knob = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.16, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6, roughness: 0.25 })
    );
    knob.position.set(1.2, 1.2, 0.12);
    doorPivot.add(knob);
    group.add(doorPivot);
    doorAnimMap.set(h.id, { pivot: doorPivot, currentAngle: 0 });

    // Voxel Glowing Windows
    [-2.1, 2.1].forEach((wx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.18, 0.18), woodMat);
      frame.position.set(wx, 2.1, 2.7);
      group.add(frame);

      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.86, 0.2), windowMat);
      pane.position.set(wx, 2.1, 2.72);
      group.add(pane);
    });

    // Crisp Signboard
    const signTex = createHouseSignTexture(h.shortName, h.accentColor, maxAnisotropy);
    createdTextures.push(signTex);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.95, 0.18),
      [
        woodMat,
        woodMat,
        woodMat,
        woodMat,
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 }),
        woodMat,
      ]
    );
    signBoard.position.set(0, 3.35, 2.86);
    signBoard.castShadow = true;
    group.add(signBoard);

    // Unique 3D Voxel Rooftop / Porch Landmarks per House
    if (h.id === 'HOUSE_DAPUR_SEHAT') {
      const chefBand = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 1.5), whiteMat);
      chefBand.position.set(0, 6.28, 0.3);
      group.add(chefBand);
      const chefPuff = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.9, 2.0), whiteMat);
      chefPuff.position.set(0, 6.98, 0.3);
      group.add(chefPuff);
    } else if (h.id === 'HOUSE_JUS_SEGAR') {
      const cup = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 1.35, 1.2),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 })
      );
      cup.position.set(0, 6.68, 0.3);
      group.add(cup);
      const straw = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 1.0, 0.22),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35 })
      );
      straw.position.set(0.32, 7.55, 0.3);
      straw.rotation.z = -0.35;
      group.add(straw);
    } else if (h.id === 'HOUSE_MERONCE') {
      const beadColors = [0xef4444, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7, 0xfb923c];
      for (let i = 0; i < 7; i++) {
        const ang = (i / 6) * Math.PI;
        const bead = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.42, 0.42),
          new THREE.MeshStandardMaterial({ color: beadColors[i % beadColors.length], roughness: 0.35 })
        );
        bead.position.set(Math.cos(ang) * 1.9, 3.8 + Math.sin(ang) * 1.1, 2.95);
        group.add(bead);
      }
    } else if (h.id === 'HOUSE_SENI') {
      const palette = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.24, 1.6),
        new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.65 })
      );
      palette.position.set(0, 6.18, 0.4);
      palette.rotation.x = 0.5;
      group.add(palette);
      [0xef4444, 0x3b82f6, 0x22c55e, 0xfacc15].forEach((c, idx) => {
        const dab = new THREE.Mesh(
          new THREE.BoxGeometry(0.34, 0.24, 0.34),
          new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 })
        );
        dab.position.set(-0.6 + idx * 0.42, 6.32, 0.55);
        group.add(dab);
      });
    } else if (h.id === 'HOUSE_TOKO_SAYUR') {
      for (let i = 0; i < 5; i++) {
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 0.2, 1.3),
          new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xef4444 : 0xffffff, roughness: 0.55 })
        );
        stripe.position.set(-1.9 + i * 0.95, 2.75, 3.35);
        stripe.rotation.x = 0.35;
        group.add(stripe);
      }
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 0.7), woodMat);
      crate.position.set(-2.2, 0.25, 3.35);
      group.add(crate);
      const cVeggie1 = createSmallVeggieProp('wortel');
      cVeggie1.position.set(-2.45, 0.5, 3.35);
      const cVeggie2 = createSmallVeggieProp('tomat');
      cVeggie2.position.set(-1.95, 0.5, 3.35);
      group.add(cVeggie1, cVeggie2);
    } else if (h.id === 'HOUSE_TANAM') {
      [-2.1, 2.1].forEach((bx) => {
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.42, 0.65), woodMat);
        box.position.set(bx, 0.21, 3.35);
        group.add(box);
        const plant = createSmallVeggieProp(bx < 0 ? 'bayam' : 'brokoli');
        plant.position.set(bx, 0.42, 3.35);
        group.add(plant);
      });
    }

    scene.add(group);
    colliders.push({ x: h.x, z: h.z, radius: 3.7, tag: `house_${h.id}` });

    // Voxel Square Ground Marker + Floating Cube Star
    const ringMat = new THREE.MeshStandardMaterial({
      color: h.accentColor,
      emissive: h.accentColor,
      emissiveIntensity: 0.4,
      roughness: 0.35,
    });
    const marker = new THREE.Group();
    marker.position.set(h.doorX, 0.08, h.doorZ);
    const barX = new THREE.BoxGeometry(1.9, 0.08, 0.14);
    const barZ = new THREE.BoxGeometry(0.14, 0.08, 1.9);
    const m1 = new THREE.Mesh(barX, ringMat);
    m1.position.z = -0.95;
    const m2 = new THREE.Mesh(barX, ringMat);
    m2.position.z = 0.95;
    const m3 = new THREE.Mesh(barZ, ringMat);
    m3.position.x = -0.95;
    const m4 = new THREE.Mesh(barZ, ringMat);
    m4.position.x = 0.95;
    marker.add(m1, m2, m3, m4);
    scene.add(marker);

    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: h.accentColor,
      emissiveIntensity: 0.5,
      roughness: 0.25,
    });
    const star = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), starMat);
    star.position.set(h.doorX, 2.1, h.doorZ);
    star.rotation.set(Math.PI / 4, 0, Math.PI / 4);
    scene.add(star);

    badgeRingMap.set(h.id, { badgeId: h.badgeId, marker, star });
  };

  VILLAGE_HOUSES.forEach(buildSingleHouse);

  return {
    setOpenHouse: (houseId) => {
      openHouseId = houseId;
    },
    setEarnedBadges: (badges) => {
      earnedSet = new Set(badges);
      badgeRingMap.forEach(({ badgeId, marker, star }) => {
        const earned = earnedSet.has(badgeId);
        const sMat = star.material as THREE.MeshStandardMaterial;
        const mMat = (marker.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (earned) {
          mMat.color.setHex(0xfacc15);
          mMat.emissive.setHex(0xf59e0b);
          sMat.color.setHex(0xfacc15);
          sMat.emissive.setHex(0xf59e0b);
        }
      });
    },
    updateVillage: (elapsed, delta) => {
      doorAnimMap.forEach((entry, hid) => {
        const target = openHouseId === hid ? Math.PI * 0.55 : 0;
        entry.currentAngle = THREE.MathUtils.damp(entry.currentAngle, target, 6.5, delta);
        entry.pivot.rotation.y = -entry.currentAngle;
      });

      badgeRingMap.forEach(({ star }, idx) => {
        star.rotation.y = elapsed * 2.0;
        star.position.y = 2.1 + Math.sin(elapsed * 3 + idx.length) * 0.16;
      });
    },
    dispose: () => {
      createdTextures.forEach((t) => t.dispose());
    },
  };
}
