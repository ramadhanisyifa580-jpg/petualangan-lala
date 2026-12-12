import * as THREE from 'three';
import { HeldPropKind, VeggieId } from '../../types/game';

export type ExtendedVeggieId =
  | VeggieId
  | 'kentang'
  | 'mentimun'
  | 'jagung'
  | 'jeruk'
  | 'apel';

const sharedBlackMat = new THREE.MeshStandardMaterial({ color: 0x1a1625, roughness: 0.35 });
const sharedWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
const sharedCheekMat = new THREE.MeshStandardMaterial({ color: 0xff7aa2, roughness: 0.65 });
const sharedMouthMat = new THREE.MeshStandardMaterial({ color: 0x7c1d28, roughness: 0.5 });

function addVoxelBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material
) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

function attachVoxelFace(parent: THREE.Group, zOffset: number, yOffset: number, scale = 1) {
  const face = new THREE.Group();
  face.position.set(0, yOffset, zOffset);
  face.scale.setScalar(scale);

  [-1, 1].forEach((side) => {
    addVoxelBox(face, 0.14, 0.16, 0.04, side * 0.16, 0.08, 0, sharedWhiteMat);
    addVoxelBox(face, 0.09, 0.11, 0.05, side * 0.155, 0.07, 0.015, sharedBlackMat);
    addVoxelBox(face, 0.035, 0.035, 0.055, side * 0.14 + 0.025, 0.105, 0.025, sharedWhiteMat);
    addVoxelBox(face, 0.13, 0.08, 0.04, side * 0.24, -0.04, -0.005, sharedCheekMat);
  });

  addVoxelBox(face, 0.14, 0.04, 0.04, 0, -0.09, 0.01, sharedMouthMat);
  addVoxelBox(face, 0.04, 0.04, 0.04, -0.08, -0.06, 0.01, sharedMouthMat);
  addVoxelBox(face, 0.04, 0.04, 0.04, 0.08, -0.06, 0.01, sharedMouthMat);

  parent.add(face);
}

function enableShadows(group: THREE.Object3D) {
  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
}

export function createWortelNpc(): THREE.Group {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();

  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xff7b1c, roughness: 0.55 });
  const orangeDarkMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.6 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
  const leafDarkMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 });

  addVoxelBox(bodyGroup, 0.28, 0.28, 0.28, 0, 0.14, 0, orangeDarkMat);
  addVoxelBox(bodyGroup, 0.5, 0.36, 0.5, 0, 0.46, 0, orangeMat);
  addVoxelBox(bodyGroup, 0.72, 0.44, 0.72, 0, 0.86, 0, orangeMat);
  addVoxelBox(bodyGroup, 0.88, 0.54, 0.84, 0, 1.35, 0, orangeMat);

  addVoxelBox(bodyGroup, 0.22, 0.48, 0.22, 0, 1.84, 0, leafMat);
  addVoxelBox(bodyGroup, 0.18, 0.38, 0.18, -0.24, 1.78, 0, leafDarkMat);
  addVoxelBox(bodyGroup, 0.18, 0.38, 0.18, 0.24, 1.78, 0, leafDarkMat);

  attachVoxelFace(bodyGroup, 0.43, 1.34, 0.96);
  group.add(bodyGroup);
  group.userData.animBody = bodyGroup;
  enableShadows(group);
  return group;
}

export function createBayamNpc(): THREE.Group {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();

  const leafMainMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });
  const leafDarkMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.65 });

  addVoxelBox(bodyGroup, 0.24, 0.52, 0.24, 0, 0.26, 0, stemMat);
  addVoxelBox(bodyGroup, 0.86, 0.96, 0.42, 0, 0.98, 0, leafMainMat);
  addVoxelBox(bodyGroup, 0.64, 0.28, 0.38, 0, 1.54, 0, leafMainMat);
  addVoxelBox(bodyGroup, 0.36, 0.76, 0.32, -0.52, 0.86, -0.05, leafDarkMat);
  addVoxelBox(bodyGroup, 0.36, 0.76, 0.32, 0.52, 0.86, -0.05, leafDarkMat);

  attachVoxelFace(bodyGroup, 0.22, 1.0, 0.94);
  group.add(bodyGroup);
  group.userData.animBody = bodyGroup;
  enableShadows(group);
  return group;
}

export function createTomatNpc(): THREE.Group {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();

  const redMat = new THREE.MeshStandardMaterial({ color: 0xef2b2d, roughness: 0.38 });
  const redDarkMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  const calyxMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });

  addVoxelBox(bodyGroup, 1.06, 0.86, 1.02, 0, 0.56, 0, redMat);
  addVoxelBox(bodyGroup, 0.88, 1.02, 0.88, 0, 0.58, 0, redDarkMat);
  addVoxelBox(bodyGroup, 1.14, 0.62, 0.88, 0, 0.56, 0, redMat);

  addVoxelBox(bodyGroup, 0.56, 0.14, 0.18, 0, 1.14, 0, calyxMat);
  addVoxelBox(bodyGroup, 0.18, 0.14, 0.56, 0, 1.14, 0, calyxMat);
  addVoxelBox(bodyGroup, 0.14, 0.26, 0.14, 0, 1.28, 0, calyxMat);

  attachVoxelFace(bodyGroup, 0.52, 0.64, 1.0);
  group.add(bodyGroup);
  group.userData.animBody = bodyGroup;
  enableShadows(group);
  return group;
}

export function createBrokoliNpc(): THREE.Group {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.65 });
  const floretMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
  const floretLightMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 });

  addVoxelBox(bodyGroup, 0.58, 0.78, 0.54, 0, 0.39, 0, trunkMat);
  addVoxelBox(bodyGroup, 1.26, 0.56, 0.92, 0, 1.04, 0, floretMat);
  addVoxelBox(bodyGroup, 0.86, 0.44, 0.78, 0, 1.44, 0, floretLightMat);
  addVoxelBox(bodyGroup, 0.48, 0.42, 0.48, -0.44, 1.22, 0.24, floretLightMat);
  addVoxelBox(bodyGroup, 0.48, 0.42, 0.48, 0.44, 1.22, 0.24, floretLightMat);

  attachVoxelFace(bodyGroup, 0.28, 0.48, 0.82);
  group.add(bodyGroup);
  group.userData.animBody = bodyGroup;
  enableShadows(group);
  return group;
}

export function createIbuNpc(): THREE.Group {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd7ba, roughness: 0.55 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b261d, roughness: 0.5 });
  const dressMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.7 });
  const apronMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.75 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });

  addVoxelBox(bodyGroup, 0.78, 0.64, 0.52, 0, 0.32, 0, dressMat);
  addVoxelBox(bodyGroup, 0.62, 0.58, 0.44, 0, 0.92, 0, dressMat);
  addVoxelBox(bodyGroup, 0.52, 0.78, 0.08, 0, 0.64, 0.24, apronMat);

  [-1, 1].forEach((side) => {
    addVoxelBox(bodyGroup, 0.22, 0.48, 0.22, side * 0.44, 0.94, 0, dressMat);
    addVoxelBox(bodyGroup, 0.2, 0.22, 0.2, side * 0.44, 0.62, 0.04, skinMat);
  });

  addVoxelBox(bodyGroup, 0.68, 0.66, 0.66, 0, 1.56, 0, skinMat);
  addVoxelBox(bodyGroup, 0.74, 0.26, 0.72, 0, 1.82, -0.02, hairMat);
  addVoxelBox(bodyGroup, 0.74, 0.54, 0.24, 0, 1.58, -0.25, hairMat);
  addVoxelBox(bodyGroup, 0.34, 0.32, 0.32, 0, 1.92, -0.34, hairMat);
  addVoxelBox(bodyGroup, 0.76, 0.09, 0.14, 0, 1.76, 0.24, ribbonMat);

  attachVoxelFace(bodyGroup, 0.34, 1.52, 0.85);
  group.add(bodyGroup);
  group.userData.animBody = bodyGroup;
  enableShadows(group);
  return group;
}

export function createSmallVeggieProp(type: ExtendedVeggieId): THREE.Group {
  const group = new THREE.Group();
  if (type === 'wortel') {
    const orange = new THREE.MeshStandardMaterial({ color: 0xff7b1c, roughness: 0.5 });
    const leaf = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
    addVoxelBox(group, 0.18, 0.18, 0.18, 0, 0.09, 0, orange);
    addVoxelBox(group, 0.28, 0.22, 0.28, 0, 0.28, 0, orange);
    addVoxelBox(group, 0.36, 0.24, 0.36, 0, 0.5, 0, orange);
    addVoxelBox(group, 0.14, 0.24, 0.14, 0, 0.72, 0, leaf);
    addVoxelBox(group, 0.26, 0.12, 0.12, 0, 0.74, 0, leaf);
  } else if (type === 'bayam') {
    const leaf = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
    addVoxelBox(group, 0.12, 0.2, 0.12, 0, 0.1, 0, leaf);
    addVoxelBox(group, 0.38, 0.36, 0.16, 0, 0.36, 0, leaf);
    addVoxelBox(group, 0.22, 0.28, 0.14, -0.2, 0.3, -0.05, dark);
    addVoxelBox(group, 0.22, 0.28, 0.14, 0.2, 0.3, -0.05, dark);
  } else if (type === 'tomat') {
    const red = new THREE.MeshStandardMaterial({ color: 0xef2b2d, roughness: 0.35 });
    const green = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
    addVoxelBox(group, 0.44, 0.38, 0.44, 0, 0.19, 0, red);
    addVoxelBox(group, 0.36, 0.44, 0.36, 0, 0.22, 0, red);
    addVoxelBox(group, 0.24, 0.08, 0.1, 0, 0.46, 0, green);
    addVoxelBox(group, 0.08, 0.12, 0.08, 0, 0.52, 0, green);
  } else if (type === 'kentang') {
    const potato = new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.8 });
    const spot = new THREE.MeshStandardMaterial({ color: 0x926239, roughness: 0.85 });
    addVoxelBox(group, 0.46, 0.34, 0.38, 0, 0.17, 0, potato);
    addVoxelBox(group, 0.34, 0.4, 0.32, 0.02, 0.2, 0, potato);
    addVoxelBox(group, 0.1, 0.08, 0.08, -0.14, 0.22, 0.17, spot);
  } else if (type === 'mentimun') {
    const cuc = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55 });
    const light = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.55 });
    addVoxelBox(group, 0.24, 0.58, 0.24, 0, 0.29, 0, cuc);
    addVoxelBox(group, 0.26, 0.14, 0.18, 0, 0.36, 0.02, light);
  } else if (type === 'jagung') {
    const gold = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.48 });
    const husk = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
    addVoxelBox(group, 0.26, 0.56, 0.26, 0, 0.32, 0, gold);
    addVoxelBox(group, 0.34, 0.24, 0.3, 0, 0.16, 0, husk);
    addVoxelBox(group, 0.14, 0.34, 0.16, -0.16, 0.26, 0, husk);
  } else if (type === 'jeruk') {
    const citrus = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42 });
    const leaf = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
    addVoxelBox(group, 0.42, 0.4, 0.42, 0, 0.2, 0, citrus);
    addVoxelBox(group, 0.16, 0.1, 0.1, 0.04, 0.44, 0, leaf);
  } else if (type === 'apel') {
    const apple = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.38 });
    const stem = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
    const leaf = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
    addVoxelBox(group, 0.42, 0.42, 0.42, 0, 0.21, 0, apple);
    addVoxelBox(group, 0.07, 0.14, 0.07, 0, 0.47, 0, stem);
    addVoxelBox(group, 0.16, 0.08, 0.08, 0.08, 0.48, 0, leaf);
  } else {
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.65 });
    const flMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.78 });
    addVoxelBox(group, 0.22, 0.32, 0.22, 0, 0.16, 0, stemMat);
    addVoxelBox(group, 0.48, 0.32, 0.44, 0, 0.44, 0, flMat);
    addVoxelBox(group, 0.34, 0.18, 0.32, 0, 0.62, 0, flMat);
  }
  enableShadows(group);
  return group;
}

export function createVoxelToolProp(kind: HeldPropKind): THREE.Group {
  const group = new THREE.Group();

  if (
    kind === 'wortel' ||
    kind === 'bayam' ||
    kind === 'tomat' ||
    kind === 'brokoli' ||
    kind === 'kentang' ||
    kind === 'mentimun' ||
    kind === 'jagung' ||
    kind === 'jeruk' ||
    kind === 'apel'
  ) {
    const veg = createSmallVeggieProp(kind);
    veg.scale.setScalar(0.75);
    veg.position.set(0, -0.1, 0.1);
    group.add(veg);
    return group;
  }

  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.45 });

  if (kind === 'knife') {
    const handleMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
    addVoxelBox(group, 0.1, 0.1, 0.24, 0, 0, 0.06, handleMat);
    addVoxelBox(group, 0.06, 0.18, 0.42, 0, -0.02, 0.36, bladeMat);
  } else if (kind === 'spoon') {
    addVoxelBox(group, 0.08, 0.08, 0.48, 0, 0, 0.22, woodMat);
    addVoxelBox(group, 0.22, 0.08, 0.22, 0, -0.02, 0.5, woodMat);
  } else if (kind === 'ladle') {
    addVoxelBox(group, 0.08, 0.08, 0.48, 0, 0, 0.22, steelMat);
    addVoxelBox(group, 0.26, 0.14, 0.26, 0, -0.04, 0.5, steelMat);
    const soupDrop = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 });
    addVoxelBox(group, 0.18, 0.08, 0.18, 0, 0.02, 0.5, soupDrop);
  } else if (kind === 'sponge') {
    const spongeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.8 });
    const scrubMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.7 });
    const soapMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    addVoxelBox(group, 0.24, 0.12, 0.28, 0, 0, 0.1, spongeMat);
    addVoxelBox(group, 0.24, 0.05, 0.28, 0, -0.07, 0.1, scrubMat);
    addVoxelBox(group, 0.08, 0.08, 0.08, 0.08, 0.09, 0.14, soapMat);
  } else if (kind === 'bowl') {
    const bowlMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });
    const soupMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 });
    addVoxelBox(group, 0.42, 0.18, 0.42, 0, 0, 0.22, bowlMat);
    addVoxelBox(group, 0.32, 0.05, 0.32, 0, 0.09, 0.22, soupMat);
  } else if (kind === 'cup') {
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.75,
      roughness: 0.2,
    });
    const juiceMat = new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.3 });
    addVoxelBox(group, 0.24, 0.34, 0.24, 0, 0.04, 0.18, glassMat);
    addVoxelBox(group, 0.19, 0.24, 0.19, 0, 0.02, 0.18, juiceMat);
  } else if (kind === 'shovel') {
    addVoxelBox(group, 0.08, 0.08, 0.38, 0, 0, 0.18, woodMat);
    addVoxelBox(group, 0.24, 0.07, 0.28, 0, -0.02, 0.44, steelMat);
  } else if (kind === 'wateringCan') {
    const canMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 });
    const spoutMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 });
    addVoxelBox(group, 0.32, 0.32, 0.32, 0, -0.02, 0.2, canMat);
    addVoxelBox(group, 0.1, 0.1, 0.3, 0, 0.06, 0.44, spoutMat);
    addVoxelBox(group, 0.16, 0.16, 0.06, 0, 0.08, 0.58, spoutMat);
  } else if (kind === 'seedPack') {
    const packMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 });
    addVoxelBox(group, 0.26, 0.32, 0.1, 0, 0.02, 0.16, packMat);
    addVoxelBox(group, 0.16, 0.16, 0.12, 0, 0.04, 0.16, stripeMat);
  } else if (kind === 'basket') {
    const bMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.78 });
    addVoxelBox(group, 0.52, 0.26, 0.4, 0, -0.06, 0.26, bMat);
    addVoxelBox(group, 0.52, 0.06, 0.06, 0, 0.14, 0.26, woodMat);
    const itemsAnchor = new THREE.Group();
    itemsAnchor.name = 'basketItemsAnchor';
    itemsAnchor.position.set(0, 0.08, 0.26);
    group.add(itemsAnchor);
  } else if (kind === 'bead') {
    const beadMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
    addVoxelBox(group, 0.2, 0.2, 0.2, 0, 0, 0.12, beadMat);
  } else if (kind === 'necklace') {
    const cordMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 });
    addVoxelBox(group, 0.52, 0.06, 0.06, 0, 0.12, 0.22, cordMat);
    [0xef4444, 0x22c55e, 0xfb923c, 0xfacc15, 0xa855f7].forEach((c, i) => {
      const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 });
      addVoxelBox(group, 0.12, 0.12, 0.12, (i - 2) * 0.12, 0.06 - Math.abs(i - 2) * 0.03, 0.24, m);
    });
  } else if (kind === 'stamp') {
    const stampMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
    addVoxelBox(group, 0.12, 0.22, 0.12, 0, 0.05, 0.14, woodMat);
    const tip = addVoxelBox(group, 0.26, 0.12, 0.26, 0, -0.09, 0.14, stampMat);
    tip.name = 'stampTip';
  } else if (kind === 'brush') {
    const brushMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 });
    addVoxelBox(group, 0.08, 0.08, 0.36, 0, 0.02, 0.14, woodMat);
    addVoxelBox(group, 0.11, 0.11, 0.08, 0, 0.02, 0.34, steelMat);
    const tip = addVoxelBox(group, 0.1, 0.1, 0.14, 0, 0.02, 0.44, brushMat);
    tip.name = 'brushTip';
  } else if (kind === 'coin') {
    const coinMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.55, roughness: 0.25 });
    addVoxelBox(group, 0.22, 0.22, 0.08, 0, 0.02, 0.18, coinMat);
  } else if (kind === 'blenderLid') {
    const lidMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
    addVoxelBox(group, 0.56, 0.12, 0.56, 0, 0.02, 0.18, lidMat);
    addVoxelBox(group, 0.18, 0.1, 0.18, 0, 0.12, 0.18, lidMat);
  } else if (kind === 'garnishStraw') {
    const strawMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.35 });
    addVoxelBox(group, 0.06, 0.38, 0.06, 0, 0.06, 0.14, strawMat);
  } else if (kind === 'garnishOrange') {
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    addVoxelBox(group, 0.22, 0.22, 0.08, 0, 0.02, 0.14, orangeMat);
  } else if (kind === 'garnishUmbrella') {
    const stickMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });
    const topMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 });
    addVoxelBox(group, 0.04, 0.32, 0.04, 0, 0.04, 0.14, stickMat);
    addVoxelBox(group, 0.3, 0.07, 0.3, 0, 0.2, 0.14, topMat);
  }

  enableShadows(group);
  return group;
}

export function createVoxelBeadProp(
  shape: 'wortel' | 'tomat' | 'brokoli' | 'bunga' | 'jagung',
  hex: string,
  size: 'sm' | 'lg'
): THREE.Group {
  const group = new THREE.Group();
  const s = size === 'lg' ? 1.15 : 0.82;
  const mainMat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.35 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

  if (shape === 'wortel') {
    addVoxelBox(group, 0.28, 0.22, 0.22, 0, 0, 0, mainMat);
    addVoxelBox(group, 0.12, 0.14, 0.14, -0.18, 0, 0, leafMat);
  } else if (shape === 'bunga') {
    addVoxelBox(group, 0.26, 0.26, 0.18, 0, 0, 0, mainMat);
    addVoxelBox(group, 0.12, 0.12, 0.22, 0, 0, 0, new THREE.MeshStandardMaterial({ color: 0xfef08a }));
  } else {
    addVoxelBox(group, 0.24, 0.24, 0.24, 0, 0, 0, mainMat);
    if (shape === 'tomat' || shape === 'brokoli') {
      addVoxelBox(group, 0.16, 0.08, 0.16, 0, 0.14, 0, leafMat);
    }
  }
  // Center threading hole indicators on left & right sides
  addVoxelBox(group, 0.27, 0.08, 0.08, 0, 0, 0, holeMat);
  group.scale.setScalar(s);
  enableShadows(group);
  return group;
}

export function createVoxelSlicePieces(type: ExtendedVeggieId, sliceCount: number): THREE.Group {
  const group = new THREE.Group();
  const totalPieces = Math.min(4, Math.max(2, sliceCount + 1));

  const mainHex =
    type === 'wortel'
      ? 0xff7b1c
      : type === 'tomat'
        ? 0xef2b2d
        : type === 'kentang'
          ? 0xd9a05b
          : type === 'mentimun'
            ? 0x16a34a
            : type === 'jagung'
              ? 0xfacc15
              : type === 'jeruk'
                ? 0xf59e0b
                : type === 'apel'
                  ? 0xe11d48
                  : type === 'bayam'
                    ? 0x22c55e
                    : 0x15803d;
  const innerHex =
    type === 'wortel'
      ? 0xfdba74
      : type === 'tomat'
        ? 0xfca5a5
        : type === 'kentang'
          ? 0xfef08a
          : type === 'mentimun'
            ? 0xbef264
            : type === 'jagung'
              ? 0xfef08a
              : type === 'jeruk'
                ? 0xfde047
                : type === 'apel'
                  ? 0xfef3c7
                  : 0x4ade80;

  const outerMat = new THREE.MeshStandardMaterial({ color: mainHex, roughness: 0.45 });
  const innerMat = new THREE.MeshStandardMaterial({ color: innerHex, roughness: 0.4 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });

  for (let i = 0; i < totalPieces; i++) {
    const piece = new THREE.Group();
    const ox = (i - (totalPieces - 1) / 2) * 0.29;
    const oz = i % 2 === 0 ? -0.06 : 0.06;
    piece.position.set(ox, 0, oz);

    addVoxelBox(piece, 0.22, 0.2, 0.22, 0, 0.1, 0, outerMat);
    addVoxelBox(piece, 0.14, 0.22, 0.14, 0, 0.1, 0, innerMat);
    if (i === 0 && (type === 'wortel' || type === 'tomat')) {
      addVoxelBox(piece, 0.16, 0.1, 0.16, 0, 0.24, 0, leafMat);
    }
    group.add(piece);
  }

  enableShadows(group);
  return group;
}

export function createVoxelPlantStageProp(type: ExtendedVeggieId, stage: number): THREE.Group {
  const group = new THREE.Group();
  const seedMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.7 });
  const sproutMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.6 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
  const leafDarkMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });

  if (stage <= 1) {
    // Stage 1: Seeds in soil
    addVoxelBox(group, 0.14, 0.1, 0.14, -0.14, 0.06, 0.04, seedMat);
    addVoxelBox(group, 0.14, 0.1, 0.14, 0.14, 0.06, -0.04, seedMat);
    addVoxelBox(group, 0.14, 0.1, 0.14, 0, 0.08, 0.12, seedMat);
  } else if (stage === 2) {
    // Stage 2: Tiny 2-leaf sprout
    addVoxelBox(group, 0.1, 0.24, 0.1, 0, 0.12, 0, stemMat);
    addVoxelBox(group, 0.22, 0.08, 0.14, -0.14, 0.22, 0, sproutMat);
    addVoxelBox(group, 0.22, 0.08, 0.14, 0.14, 0.22, 0, sproutMat);
  } else if (stage === 3) {
    // Stage 3: Growing stem & leaves
    addVoxelBox(group, 0.14, 0.42, 0.14, 0, 0.21, 0, stemMat);
    addVoxelBox(group, 0.34, 0.1, 0.2, -0.22, 0.32, 0, sproutMat);
    addVoxelBox(group, 0.34, 0.1, 0.2, 0.22, 0.38, 0, leafDarkMat);
    addVoxelBox(group, 0.2, 0.14, 0.2, 0, 0.48, 0, sproutMat);
  } else if (stage === 4) {
    // Stage 4: Larger bushy plant with budding vegetable
    addVoxelBox(group, 0.2, 0.56, 0.2, 0, 0.28, 0, stemMat);
    addVoxelBox(group, 0.48, 0.14, 0.28, -0.28, 0.42, 0.06, leafDarkMat);
    addVoxelBox(group, 0.48, 0.14, 0.28, 0.28, 0.46, -0.06, sproutMat);
    const bud = createSmallVeggieProp(type);
    bud.scale.setScalar(0.75);
    bud.position.set(0, 0.24, 0);
    group.add(bud);
  } else {
    // Stage 5: Mature ripe vegetable ready to harvest
    const ripe = createSmallVeggieProp(type);
    ripe.scale.setScalar(1.42);
    group.add(ripe);
    addVoxelBox(group, 0.38, 0.12, 0.24, -0.38, 0.12, 0.14, leafDarkMat);
    addVoxelBox(group, 0.38, 0.12, 0.24, 0.38, 0.12, -0.14, leafDarkMat);
  }

  enableShadows(group);
  return group;
}

export function createGardenBasket(woodTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const basketMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0xe3a857, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 });

  addVoxelBox(group, 0.96, 0.5, 0.96, 0, 0.25, 0, basketMat);
  addVoxelBox(group, 1.06, 0.12, 1.06, 0, 0.52, 0, rimMat);
  addVoxelBox(group, 0.1, 0.38, 0.1, -0.42, 0.72, 0, rimMat);
  addVoxelBox(group, 0.1, 0.38, 0.1, 0.42, 0.72, 0, rimMat);
  addVoxelBox(group, 0.94, 0.1, 0.1, 0, 0.92, 0, rimMat);

  enableShadows(group);
  return group;
}
