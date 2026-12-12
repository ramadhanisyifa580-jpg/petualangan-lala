import * as THREE from 'three';
import { AreaId, CircleCollider, MISSION_ZONES, VeggieId } from '../../types/game';
import { ProceduralTextures } from '../proceduralTextures';
import {
  createBayamNpc,
  createBrokoliNpc,
  createGardenBasket,
  createIbuNpc,
  createSmallVeggieProp,
  createTomatNpc,
  createWortelNpc,
} from './VeggiesAndNpcModels';
import { buildActivityVillage, VillageHandles } from './VillageHouses';

export interface WorldHandles {
  colliders: CircleCollider[];
  gateDoorColliderIndex: number;
  village: VillageHandles;
  setGateOpen: (open: boolean) => void;
  setActiveBeaconZone: (zoneId: AreaId | null) => void;
  setAreaHarvested: (veggie: VeggieId, done: boolean) => void;
  updateWorld: (elapsed: number, delta: number, playerPos: THREE.Vector3) => void;
}

interface AnimatedButterfly {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  centerX: number;
  centerZ: number;
  baseY: number;
  radius: number;
  speed: number;
  phase: number;
}

export function buildGardenWorld(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  maxAnisotropy = 4
): WorldHandles {
  const colliders: CircleCollider[] = [];

  // 1. Voxel Meadow Ground Plane (covers Garden + Desa Aktivitas)
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.grass,
    roughness: 0.92,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), groundMat);
  ground.position.x = 18;
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Stepped Voxel Perimeter Hills (Minecraft-inspired block tiers)
  const hillMatA = new THREE.MeshStandardMaterial({ color: 0x4bc055, roughness: 0.9 });
  const hillMatB = new THREE.MeshStandardMaterial({ color: 0x3da847, roughness: 0.92 });
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2;
    const dist = 74 + (i % 3) * 8;
    const hx = 18 + Math.cos(angle) * dist;
    const hz = Math.sin(angle) * dist;
    const w = 22 + (i % 4) * 4;

    const baseTier = new THREE.Mesh(new THREE.BoxGeometry(w, 4.5, w * 0.8), hillMatB);
    baseTier.position.set(hx, 2.25, hz);
    baseTier.receiveShadow = true;
    scene.add(baseTier);

    const topTier = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 3.2, w * 0.55), hillMatA);
    topTier.position.set(hx, 6.1, hz);
    topTier.receiveShadow = true;
    scene.add(topTier);
  }

  // 2. Voxel Brown Dirt Garden Pathways (raised slightly to avoid Z-fighting)
  const pathMat = new THREE.MeshStandardMaterial({
    map: textures.dirtPath,
    roughness: 0.95,
  });

  const addPathSegment = (x1: number, z1: number, x2: number, z2: number, width = 3.2) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, len + width * 0.4), pathMat);
    seg.rotation.y = Math.atan2(dx, dz);
    seg.position.set((x1 + x2) / 2, 0.02, (z1 + z2) / 2);
    seg.receiveShadow = true;
    scene.add(seg);
  };

  addPathSegment(0, 32, 0, -22, 3.6);
  addPathSegment(0, 10, -10, 10, 2.8);
  addPathSegment(0, 8, 10, 8, 2.8);
  addPathSegment(0, -10, -10, -10, 2.8);
  addPathSegment(0, -11, 10, -11, 2.8);

  // 3. Blocky Voxel Sun & Stepped Voxel Clouds
  const sunGroup = new THREE.Group();
  sunGroup.position.set(28, 34, -42);
  const sunCore = new THREE.Mesh(
    new THREE.BoxGeometry(6.5, 6.5, 6.5),
    new THREE.MeshBasicMaterial({ color: 0xffe066 })
  );
  const sunHalo = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 8.5, 8.5),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.35 })
  );
  sunGroup.add(sunCore, sunHalo);
  scene.add(sunGroup);

  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
  });
  const clouds: { group: THREE.Group; baseX: number; speed: number; range: number }[] = [];
  const cloudSpecs = [
    { x: -24, y: 22, z: -26, s: 1.2, speed: 0.7 },
    { x: 18, y: 24, z: -32, s: 1.4, speed: 0.5 },
    { x: -12, y: 20, z: 12, s: 1.0, speed: 0.6 },
    { x: 26, y: 23, z: 4, s: 1.15, speed: 0.55 },
  ];
  cloudSpecs.forEach((spec) => {
    const cg = new THREE.Group();
    const blocks: [number, number, number, number, number, number][] = [
      [0, 0, 0, 4.2, 1.4, 2.6],
      [-1.8, -0.3, 0.2, 2.4, 1.0, 2.2],
      [1.8, -0.25, -0.1, 2.6, 1.1, 2.2],
      [0.4, 0.9, 0, 2.4, 1.1, 2.0],
    ];
    blocks.forEach(([px, py, pz, bw, bh, bd]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), cloudMat);
      m.position.set(px, py, pz);
      cg.add(m);
    });
    cg.position.set(spec.x, spec.y, spec.z);
    cg.scale.setScalar(spec.s);
    scene.add(cg);
    clouds.push({ group: cg, baseX: spec.x, speed: spec.speed, range: 14 });
  });

  // 4. AREA 1: VOXEL GRAND GARDEN GATE (z = 21)
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    roughness: 0.78,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.3,
    metalness: 0.6,
  });

  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, 21);
  scene.add(gateGroup);

  [-2.8, 2.8].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 3.8, 0.75), woodMat);
    pillar.position.set(px, 1.9, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    gateGroup.add(pillar);

    const finial = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.85), goldMat);
    finial.position.set(px, 4.05, 0);
    finial.castShadow = true;
    gateGroup.add(finial);

    colliders.push({ x: px, z: 21, radius: 0.65, tag: 'gatePillar' });
  });

  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.55, 0.6), woodMat);
  archBeam.position.set(0, 3.7, 0);
  archBeam.castShadow = true;
  gateGroup.add(archBeam);

  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(4.3, 1.3, 0.24),
    [
      woodMat,
      woodMat,
      woodMat,
      woodMat,
      new THREE.MeshStandardMaterial({ map: textures.signBoard, roughness: 0.55 }),
      woodMat,
    ]
  );
  signMesh.position.set(0, 4.5, 0);
  signMesh.castShadow = true;
  gateGroup.add(signMesh);

  // Voxel Double Gate Doors with picket rails
  const leftGatePivot = new THREE.Group();
  leftGatePivot.position.set(-2.45, 0, 0);
  const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.2, 0.2), woodMat);
  leftDoor.position.set(1.18, 1.25, 0);
  leftDoor.castShadow = true;
  leftGatePivot.add(leftDoor);
  gateGroup.add(leftGatePivot);

  const rightGatePivot = new THREE.Group();
  rightGatePivot.position.set(2.45, 0, 0);
  const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.2, 0.2), woodMat);
  rightDoor.position.set(-1.18, 1.25, 0);
  rightDoor.castShadow = true;
  rightGatePivot.add(rightDoor);
  gateGroup.add(rightGatePivot);

  const gateDoorColliderIndex = colliders.length;
  colliders.push({ x: 0, z: 21, radius: 2.35, tag: 'gateDoor' });

  let gateIsOpen = false;
  let gateAngle = 0;

  // Front Voxel Fence flanking the Gate
  const fencePostGeo = new THREE.BoxGeometry(0.36, 1.4, 0.32);
  const fenceRailGeo = new THREE.BoxGeometry(3.8, 0.24, 0.18);
  for (const side of [-1, 1]) {
    for (let seg = 0; seg < 6; seg++) {
      const fx = side * (4.8 + seg * 3.8);
      const post = new THREE.Mesh(fencePostGeo, woodMat);
      post.position.set(fx, 0.7, 21);
      post.castShadow = true;
      scene.add(post);

      const rail = new THREE.Mesh(fenceRailGeo, woodMat);
      rail.position.set(fx - side * 1.8, 0.95, 21);
      rail.castShadow = true;
      scene.add(rail);

      colliders.push({ x: fx, z: 21, radius: 1.5, tag: 'frontFence' });
    }
  }

  // 5. VOXEL GARDEN BEDS + VEGETABLE NPCS + COLLECTIBLES
  const soilMat = new THREE.MeshStandardMaterial({ map: textures.soil, roughness: 0.95 });
  const bedFrameMat = new THREE.MeshStandardMaterial({ map: textures.wood, color: 0xcd8c52, roughness: 0.8 });

  const createGardenPlot = (x: number, z: number, width = 5.4, depth = 3.8) => {
    const plot = new THREE.Group();
    plot.position.set(x, 0, z);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.45, 0.36, depth + 0.45), bedFrameMat);
    frame.position.y = 0.18;
    frame.castShadow = true;
    frame.receiveShadow = true;
    plot.add(frame);

    const soil = new THREE.Mesh(new THREE.BoxGeometry(width, 0.4, depth), soilMat);
    soil.position.y = 0.21;
    soil.receiveShadow = true;
    plot.add(soil);

    scene.add(plot);
    colliders.push({ x, z, radius: 1.85, tag: 'gardenBed' });
    return plot;
  };

  // AREA 2: Kebun Wortel (-13, 10)
  const wortelBed = createGardenPlot(-14.5, 10);
  const wortelNpc = createWortelNpc();
  wortelNpc.position.set(-12.2, 0, 10);
  wortelNpc.rotation.y = Math.PI / 2.2;
  scene.add(wortelNpc);

  const wortelBasket = createGardenBasket(textures.wood);
  wortelBasket.position.set(-11.2, 0, 12.2);
  scene.add(wortelBasket);

  const wortelProps: THREE.Group[] = [];
  [[-1.6, -0.8], [-0.4, 0.6], [1.1, -0.5], [1.6, 0.9]].forEach(([ox, oz]) => {
    const p = createSmallVeggieProp('wortel');
    p.position.set(ox, 0.38, oz);
    wortelBed.add(p);
    wortelProps.push(p);
  });

  // AREA 3: Kebun Bayam (13, 8)
  const bayamBed = createGardenPlot(14.5, 8);
  const bayamNpc = createBayamNpc();
  bayamNpc.position.set(12.2, 0, 8);
  bayamNpc.rotation.y = -Math.PI / 2.2;
  scene.add(bayamNpc);

  const bayamBasket = createGardenBasket(textures.wood);
  bayamBasket.position.set(11.4, 0, 10.3);
  scene.add(bayamBasket);

  const bayamProps: THREE.Group[] = [];
  [[-1.5, -0.7], [-0.2, 0.8], [0.9, -0.6], [1.6, 0.7]].forEach(([ox, oz]) => {
    const p = createSmallVeggieProp('bayam');
    p.position.set(ox, 0.4, oz);
    bayamBed.add(p);
    bayamProps.push(p);
  });

  // AREA 4: Kebun Tomat (-13, -10)
  const tomatBed = createGardenPlot(-14.5, -10);
  const tomatNpc = createTomatNpc();
  tomatNpc.position.set(-12.0, 0, -10);
  tomatNpc.rotation.y = Math.PI / 2.2;
  scene.add(tomatNpc);

  const bushLeafMat = new THREE.MeshStandardMaterial({ map: textures.leaves, roughness: 0.78 });
  const tomatProps: THREE.Group[] = [];
  [-1.4, 0, 1.4].forEach((ox) => {
    const stake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.9, 0.14), woodMat);
    stake.position.set(ox, 1.0, 0);
    tomatBed.add(stake);

    const bush = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.0), bushLeafMat);
    bush.position.set(ox, 1.15, 0);
    bush.castShadow = true;
    tomatBed.add(bush);

    const tom = createSmallVeggieProp('tomat');
    tom.position.set(ox, 0.95, 0.56);
    tomatBed.add(tom);
    tomatProps.push(tom);
  });

  // AREA 5: Kebun Brokoli (13, -11)
  const brokoliBed = createGardenPlot(14.5, -11);
  const brokoliNpc = createBrokoliNpc();
  brokoliNpc.position.set(12.0, 0, -11);
  brokoliNpc.rotation.y = -Math.PI / 2.2;
  scene.add(brokoliNpc);

  const brokoliProps: THREE.Group[] = [];
  [[-1.4, -0.7], [0, 0.8], [1.4, -0.5], [1.2, 0.9]].forEach(([ox, oz]) => {
    const p = createSmallVeggieProp('brokoli');
    p.position.set(ox, 0.4, oz);
    brokoliBed.add(p);
    brokoliProps.push(p);
  });

  // 6. AREA 6: VOXEL COTTAGE MILIK IBU (x = 0, z = -29)
  const houseGroup = new THREE.Group();
  houseGroup.position.set(0, 0, -29);
  scene.add(houseGroup);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfff3d1, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ map: textures.roofTiles, roughness: 0.65 });
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });

  // Base Voxel Cottage Body + Timber Corner Pillars
  const houseBody = new THREE.Mesh(new THREE.BoxGeometry(8.4, 4.4, 6.4), wallMat);
  houseBody.position.y = 2.2;
  houseBody.castShadow = true;
  houseBody.receiveShadow = true;
  houseGroup.add(houseBody);

  [-4.1, 4.1].forEach((cx) => {
    [-3.1, 3.1].forEach((cz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.5, 0.55), woodMat);
      col.position.set(cx, 2.25, cz);
      col.castShadow = true;
      houseGroup.add(col);
    });
  });

  // Stepped Voxel Pyramid Roof (3 stacked blocky tiers)
  [
    { w: 9.6, h: 0.95, d: 7.6, y: 4.85 },
    { w: 7.4, h: 0.95, d: 5.6, y: 5.8 },
    { w: 4.8, h: 0.95, d: 3.6, y: 6.75 },
  ].forEach((tier) => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(tier.w, tier.h, tier.d), roofMat);
    r.position.y = tier.y;
    r.castShadow = true;
    r.receiveShadow = true;
    houseGroup.add(r);
  });

  // Blocky Chimney
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 2.4, 1.0),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85 })
  );
  chimney.position.set(2.2, 6.7, -1.2);
  chimney.castShadow = true;
  houseGroup.add(chimney);

  // Voxel Front Door & Porch
  const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 0.25), woodMat);
  doorMesh.position.set(0, 1.3, 3.22);
  houseGroup.add(doorMesh);

  const porch = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.3, 1.6), woodMat);
  porch.position.set(0, 0.15, 3.9);
  porch.receiveShadow = true;
  houseGroup.add(porch);

  [-2.5, 2.5].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 0.24), woodMat);
    frame.position.set(wx, 2.35, 3.2);
    houseGroup.add(frame);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.04, 0.28), windowGlowMat);
    glass.position.set(wx, 2.35, 3.22);
    houseGroup.add(glass);
  });

  colliders.push({ x: 0, z: -29, radius: 4.5, tag: 'house' });

  const ibuNpc = createIbuNpc();
  ibuNpc.position.set(2.2, 0, -24.2);
  ibuNpc.rotation.y = -0.35;
  scene.add(ibuNpc);
  colliders.push({ x: 2.2, z: -24.2, radius: 0.7, tag: 'ibu' });

  // 7. INSTANCED VOXEL TREES (Minecraft-style square trunk + 2-tier cube leaf crowns)
  const treePositions: [number, number, number][] = [];
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2;
    const rad = 33 + (i % 3) * 5;
    if (Math.sin(ang) > 0.82 && Math.abs(Math.cos(ang)) < 0.32) continue;
    if (Math.cos(ang) > 0.55 && Math.abs(Math.sin(ang)) < 0.72) continue;
    treePositions.push([Math.cos(ang) * rad, Math.sin(ang) * rad, 0.88 + (i % 4) * 0.1]);
  }
  treePositions.push([-22, 2, 1.1], [-20, -22, 1.0]);

  const trunkMat = new THREE.MeshStandardMaterial({ map: textures.wood, color: 0x8b4513, roughness: 0.9 });
  const canopyMat = new THREE.MeshStandardMaterial({ map: textures.leaves, roughness: 0.78 });
  const trunkInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.75, 2.5, 0.75),
    trunkMat,
    treePositions.length
  );
  const canopyLowerInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(2.7, 1.45, 2.7),
    canopyMat,
    treePositions.length
  );
  const canopyUpperInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.75, 1.05, 1.75),
    canopyMat,
    treePositions.length
  );
  trunkInst.castShadow = true;
  canopyLowerInst.castShadow = true;
  canopyUpperInst.castShadow = true;

  const dummy = new THREE.Object3D();
  const tempColor = new THREE.Color();
  treePositions.forEach(([tx, tz, scale], idx) => {
    dummy.position.set(tx, 1.25 * scale, tz);
    dummy.scale.setScalar(scale);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 2.9 * scale, tz);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    canopyLowerInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 4.1 * scale, tz);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    canopyUpperInst.setMatrixAt(idx, dummy.matrix);

    tempColor.setHSL(0.33 + (idx % 3) * 0.02, 0.68, 0.45 + (idx % 2) * 0.06);
    canopyLowerInst.setColorAt(idx, tempColor);
    canopyUpperInst.setColorAt(idx, tempColor);

    colliders.push({ x: tx, z: tz, radius: 0.9 * scale, tag: 'tree' });
  });
  trunkInst.computeBoundingSphere();
  canopyLowerInst.computeBoundingSphere();
  canopyUpperInst.computeBoundingSphere();
  scene.add(trunkInst, canopyLowerInst, canopyUpperInst);

  // 8. INSTANCED VOXEL FLOWERS (Square pixel stems & flower cubes)
  const flowerCount = 64;
  const flowerStemInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.08, 0.36, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.72 }),
    flowerCount
  );
  const flowerHeadInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.32, 0.22, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.48 }),
    flowerCount
  );
  const palette = [0xf43f5e, 0xfacc15, 0xa855f7, 0xfb923c, 0x38bdf8];
  for (let i = 0; i < flowerCount; i++) {
    const angle = (i / flowerCount) * Math.PI * 2 + (i % 5) * 0.2;
    const radius = 6 + ((i * 7) % 21);
    let fx = Math.cos(angle) * radius;
    let fz = Math.sin(angle) * radius;
    if (Math.abs(fx) < 2.4) fx += fx >= 0 ? 3.2 : -3.2;

    dummy.position.set(fx, 0.18, fz);
    dummy.scale.setScalar(0.85 + (i % 3) * 0.15);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    flowerStemInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(fx, 0.44, fz);
    dummy.scale.setScalar(0.95 + (i % 2) * 0.15);
    dummy.updateMatrix();
    flowerHeadInst.setMatrixAt(i, dummy.matrix);

    tempColor.setHex(palette[i % palette.length]);
    flowerHeadInst.setColorAt(i, tempColor);
  }
  flowerStemInst.computeBoundingSphere();
  flowerHeadInst.computeBoundingSphere();
  scene.add(flowerStemInst, flowerHeadInst);

  // 9. ANIMATED VOXEL BUTTERFLIES (Blocky square pixel wings)
  const butterflies: AnimatedButterfly[] = [];
  const bfColors = [0xf472b6, 0x38bdf8, 0xfacc15, 0xc084fc];
  for (let i = 0; i < 6; i++) {
    const bfGroup = new THREE.Group();
    const wingMat = new THREE.MeshStandardMaterial({
      color: bfColors[i % bfColors.length],
      roughness: 0.45,
    });
    const wingGeo = new THREE.BoxGeometry(0.28, 0.03, 0.26);
    const leftWing = new THREE.Mesh(wingGeo, wingMat);
    leftWing.position.set(-0.16, 0, 0);
    const rightWing = new THREE.Mesh(wingGeo, wingMat);
    rightWing.position.set(0.16, 0, 0);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x312e81 })
    );
    bfGroup.add(leftWing, rightWing, body);
    scene.add(bfGroup);

    butterflies.push({
      group: bfGroup,
      leftWing,
      rightWing,
      centerX: (i % 2 === 0 ? -10 : 10) + (i - 3) * 1.5,
      centerZ: -12 + i * 5,
      baseY: 1.6 + (i % 3) * 0.4,
      radius: 2.8 + (i % 2) * 1.1,
      speed: 1.1 + (i % 3) * 0.25,
      phase: i * 1.2,
    });
  }

  // 10. VOXEL ACTIVE MISSION BEACON (Square glowing ring + rotating voxel cube)
  const beaconGroup = new THREE.Group();
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });
  const sqEdgeGeo = new THREE.BoxGeometry(2.2, 0.1, 0.14);
  const sqEdgeGeoZ = new THREE.BoxGeometry(0.14, 0.1, 2.2);
  const eN = new THREE.Mesh(sqEdgeGeo, beaconMat);
  eN.position.set(0, 0.08, -1.1);
  const eS = new THREE.Mesh(sqEdgeGeo, beaconMat);
  eS.position.set(0, 0.08, 1.1);
  const eW = new THREE.Mesh(sqEdgeGeoZ, beaconMat);
  eW.position.set(-1.1, 0.08, 0);
  const eE = new THREE.Mesh(sqEdgeGeoZ, beaconMat);
  eE.position.set(1.1, 0.08, 0);
  const beaconRing = new THREE.Group();
  beaconRing.add(eN, eS, eW, eE);
  beaconGroup.add(beaconRing);

  const beaconCube = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), beaconMat);
  beaconCube.position.y = 3.1;
  beaconCube.rotation.set(Math.PI / 4, 0, Math.PI / 4);
  beaconGroup.add(beaconCube);
  scene.add(beaconGroup);

  const setActiveBeaconZone = (zoneId: AreaId | null) => {
    if (!zoneId) {
      beaconGroup.visible = false;
      return;
    }
    const zone = MISSION_ZONES.find((z) => z.id === zoneId);
    if (!zone) {
      beaconGroup.visible = false;
      return;
    }
    beaconGroup.visible = true;
    beaconGroup.position.set(zone.x, 0, zone.z);
  };
  setActiveBeaconZone('AREA_1_GATE');

  const setGateOpen = (open: boolean) => {
    gateIsOpen = open;
    if (open) {
      colliders[gateDoorColliderIndex].x = 9999;
      colliders[gateDoorColliderIndex].z = 9999;
    } else {
      colliders[gateDoorColliderIndex].x = 0;
      colliders[gateDoorColliderIndex].z = 21;
    }
  };

  const setAreaHarvested = (veggie: VeggieId, done: boolean) => {
    const targetProps =
      veggie === 'wortel'
        ? wortelProps
        : veggie === 'bayam'
          ? bayamProps
          : veggie === 'tomat'
            ? tomatProps
            : brokoliProps;
    targetProps.forEach((p, i) => {
      if (i > 0) p.visible = !done;
    });
  };

  const _npcLook = new THREE.Vector3();

  const updateWorld = (elapsed: number, delta: number, playerPos: THREE.Vector3) => {
    const targetAngle = gateIsOpen ? Math.PI * 0.48 : 0;
    gateAngle = THREE.MathUtils.damp(gateAngle, targetAngle, 5, delta);
    leftGatePivot.rotation.y = -gateAngle;
    rightGatePivot.rotation.y = gateAngle;

    clouds.forEach((c) => {
      c.group.position.x = c.baseX + Math.sin(elapsed * 0.08 * c.speed) * c.range;
    });

    butterflies.forEach((bf) => {
      const t = elapsed * bf.speed + bf.phase;
      bf.group.position.x = bf.centerX + Math.cos(t) * bf.radius;
      bf.group.position.z = bf.centerZ + Math.sin(t * 2) * (bf.radius * 0.65);
      bf.group.position.y = bf.baseY + Math.sin(t * 3.5) * 0.25;
      bf.group.rotation.y = -t;
      const flap = Math.sin(elapsed * 18 + bf.phase) * 0.75;
      bf.leftWing.rotation.z = flap;
      bf.rightWing.rotation.z = -flap;
    });

    const npcList = [
      { obj: wortelNpc, baseRot: Math.PI / 2.2 },
      { obj: bayamNpc, baseRot: -Math.PI / 2.2 },
      { obj: tomatNpc, baseRot: Math.PI / 2.2 },
      { obj: brokoliNpc, baseRot: -Math.PI / 2.2 },
      { obj: ibuNpc, baseRot: -0.35 },
    ];
    npcList.forEach(({ obj, baseRot }, i) => {
      const anim = obj.userData.animBody as THREE.Group | undefined;
      if (anim) {
        anim.position.y = Math.abs(Math.sin(elapsed * 2.6 + i)) * 0.1;
      }
      const dist = obj.position.distanceTo(playerPos);
      if (dist < 6.5) {
        _npcLook.set(playerPos.x - obj.position.x, 0, playerPos.z - obj.position.z);
        const angleToLala = Math.atan2(_npcLook.x, _npcLook.z);
        obj.rotation.y = THREE.MathUtils.lerp(obj.rotation.y, angleToLala, Math.min(1, delta * 5));
      } else {
        obj.rotation.y = THREE.MathUtils.lerp(obj.rotation.y, baseRot, Math.min(1, delta * 3));
      }
    });

    if (beaconGroup.visible) {
      beaconCube.rotation.y = elapsed * 2.2;
      beaconCube.position.y = 3.0 + Math.sin(elapsed * 3.2) * 0.25;
      const pulse = 1 + Math.sin(elapsed * 4) * 0.06;
      beaconRing.scale.set(pulse, 1, pulse);
    }

    village.updateVillage(elapsed, delta);
  };

  const village = buildActivityVillage(scene, textures, colliders, maxAnisotropy);

  return {
    colliders,
    gateDoorColliderIndex,
    village,
    setGateOpen,
    setActiveBeaconZone,
    setAreaHarvested,
    updateWorld,
  };
}
