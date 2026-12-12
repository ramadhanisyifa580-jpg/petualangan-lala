import * as THREE from 'three';
import { HeldPropKind } from '../../types/game';
import { createSmallVeggieProp, createVoxelSlicePieces, createVoxelToolProp, ExtendedVeggieId } from './VeggiesAndNpcModels';

export interface CookingHandsRig {
  root: THREE.Group;
  rightArmGroup: THREE.Group;
  leftArmGroup: THREE.Group;
  rightGripAnchor: THREE.Group;
  setRightTarget: (x: number, y: number, z: number) => void;
  setLeftTarget: (x: number, y: number, z: number) => void;
  setHeldProp: (kind: HeldPropKind | 'sliced_wortel' | 'sliced_tomat' | 'sliced_kentang' | 'sliced_mentimun' | 'sliced_bayam' | 'sliced_jeruk' | 'sliced_apel') => void;
  setStampTint: (hex: string) => void;
  setBrushTint: (hex: string) => void;
  setBeadColor: (hex: string) => void;
  update: (delta: number, elapsed: number, opts?: { chopSwing?: number; scrubWave?: number; pourTilt?: number; active?: boolean }) => void;
}

export type CloseUpHandProp =
  | HeldPropKind
  | 'sliced_wortel'
  | 'sliced_tomat'
  | 'sliced_kentang'
  | 'sliced_mentimun'
  | 'sliced_bayam'
  | 'sliced_jeruk'
  | 'sliced_apel';

function addHandBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * First-person / Cooking-Mama style voxel hands & forearms of Lala.
 * Positioned in world space above the workbench so Lala's torso/head never block the camera,
 * while clearly showing Lala's sleeves, peach hands, and held ingredients/tools in motion.
 */
export function createCookingHandsRig(): CookingHandsRig {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd7ba, roughness: 0.6 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xffd43b, roughness: 0.72 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0x2b7de9, roughness: 0.75 });

  // Right Hand & Forearm (primary active hand)
  const rightArmGroup = new THREE.Group();
  // Hand tip at local (0,0,0), forearm extending toward +Z (camera side)
  addHandBox(rightArmGroup, 0.22, 0.14, 0.22, 0, 0, 0.06, skinMat); // palm
  addHandBox(rightArmGroup, 0.07, 0.1, 0.14, -0.11, -0.02, -0.02, skinMat); // thumb
  addHandBox(rightArmGroup, 0.18, 0.12, 0.12, 0, -0.02, -0.08, skinMat); // fingers
  addHandBox(rightArmGroup, 0.19, 0.15, 0.42, 0.02, 0.03, 0.36, skinMat); // forearm
  addHandBox(rightArmGroup, 0.24, 0.2, 0.32, 0.04, 0.06, 0.7, sleeveMat); // yellow sleeve
  addHandBox(rightArmGroup, 0.25, 0.06, 0.06, 0.04, 0.06, 0.56, cuffMat); // blue trim
  root.add(rightArmGroup);

  const rightGripAnchor = new THREE.Group();
  rightGripAnchor.position.set(0, -0.08, -0.08);
  rightArmGroup.add(rightGripAnchor);

  // Left Hand & Forearm (supporting hand)
  const leftArmGroup = new THREE.Group();
  addHandBox(leftArmGroup, 0.22, 0.14, 0.22, 0, 0, 0.06, skinMat);
  addHandBox(leftArmGroup, 0.07, 0.1, 0.14, 0.11, -0.02, -0.02, skinMat);
  addHandBox(leftArmGroup, 0.18, 0.12, 0.12, 0, -0.02, -0.08, skinMat);
  addHandBox(leftArmGroup, 0.19, 0.15, 0.42, -0.02, 0.03, 0.36, skinMat);
  addHandBox(leftArmGroup, 0.24, 0.2, 0.32, -0.04, 0.06, 0.7, sleeveMat);
  addHandBox(leftArmGroup, 0.25, 0.06, 0.06, -0.04, 0.06, 0.56, cuffMat);
  root.add(leftArmGroup);

  const rightTarget = new THREE.Vector3(0.4, 1.5, -2.0);
  const leftTarget = new THREE.Vector3(-0.4, 1.45, -2.0);

  let currentProp: CloseUpHandProp = 'none';
  let activePropGroup: THREE.Group | null = null;
  let lastStampHex = '';
  let lastBrushHex = '';
  let lastBeadHex = '';

  const setRightTarget = (x: number, y: number, z: number) => {
    rightTarget.set(x, y, z);
  };

  const setLeftTarget = (x: number, y: number, z: number) => {
    leftTarget.set(x, y, z);
  };

  const setHeldProp = (kind: CloseUpHandProp) => {
    if (kind === currentProp) return;
    currentProp = kind;
    lastStampHex = '';
    lastBrushHex = '';
    lastBeadHex = '';
    if (activePropGroup && activePropGroup.parent) {
      activePropGroup.parent.remove(activePropGroup);
    }
    activePropGroup = null;
    if (kind === 'none') return;

    if (kind.startsWith('sliced_')) {
      const vegId = kind.replace('sliced_', '') as ExtendedVeggieId;
      const grp = createVoxelSlicePieces(vegId, 2);
      grp.scale.setScalar(0.85);
      grp.position.set(0, -0.06, -0.06);
      activePropGroup = grp;
    } else if (
      kind === 'wortel' ||
      kind === 'tomat' ||
      kind === 'kentang' ||
      kind === 'brokoli' ||
      kind === 'bayam' ||
      kind === 'mentimun' ||
      kind === 'jagung' ||
      kind === 'jeruk' ||
      kind === 'apel'
    ) {
      const veg = createSmallVeggieProp(kind);
      veg.scale.setScalar(0.85);
      veg.position.set(0, -0.14, -0.06);
      activePropGroup = veg;
    } else {
      const toolKind = kind as HeldPropKind;
      const tool = createVoxelToolProp(toolKind);
      if (toolKind === 'knife') {
        tool.rotation.set(0.25, 0, 0);
        tool.position.set(0, -0.04, -0.45);
      } else if (kind === 'spoon' || kind === 'ladle') {
        tool.rotation.set(0.65, 0, 0);
        tool.position.set(0, -0.08, -0.48);
      } else if (kind === 'sponge') {
        tool.position.set(0, -0.08, -0.05);
      } else if (kind === 'brush') {
        tool.rotation.set(0.85, 0, 0);
        tool.position.set(0, -0.08, -0.35);
      } else if (kind === 'stamp') {
        tool.position.set(0, -0.08, -0.12);
      } else if (kind === 'wateringCan') {
        tool.rotation.set(0.25, -0.5, 0);
        tool.position.set(-0.08, -0.08, -0.25);
      } else if (kind === 'shovel') {
        tool.rotation.set(0.45, 0, 0);
        tool.position.set(0, -0.08, -0.42);
      } else {
        tool.position.set(0, -0.06, -0.15);
      }
      activePropGroup = tool;
    }

    rightGripAnchor.add(activePropGroup);
  };

  const setStampTint = (hex: string) => {
    if (currentProp !== 'stamp' || !activePropGroup || !hex || hex === lastStampHex) return;
    lastStampHex = hex;
    const tip = activePropGroup.getObjectByName('stampTip') as THREE.Mesh | undefined;
    if (tip?.material) {
      (tip.material as THREE.MeshStandardMaterial).color.set(hex);
    }
  };

  const setBrushTint = (hex: string) => {
    if (currentProp !== 'brush' || !activePropGroup || !hex || hex === lastBrushHex) return;
    lastBrushHex = hex;
    const tip = activePropGroup.getObjectByName('brushTip') as THREE.Mesh | undefined;
    if (tip?.material) {
      (tip.material as THREE.MeshStandardMaterial).color.set(hex);
    }
  };

  const setBeadColor = (hex: string) => {
    if (currentProp !== 'bead' || !activePropGroup || !hex || hex === lastBeadHex) return;
    lastBeadHex = hex;
    activePropGroup.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh && m.material) {
        (m.material as THREE.MeshStandardMaterial).color.set(hex);
      }
    });
  };

  const update = (
    delta: number,
    elapsed: number,
    opts?: { chopSwing?: number; scrubWave?: number; pourTilt?: number; active?: boolean }
  ) => {
    const hover = opts?.active ? 0 : Math.sin(elapsed * 2.8) * 0.025;
    rightArmGroup.position.x = THREE.MathUtils.damp(rightArmGroup.position.x, rightTarget.x, 16, delta);
    rightArmGroup.position.y = THREE.MathUtils.damp(rightArmGroup.position.y, rightTarget.y + hover, 16, delta);
    rightArmGroup.position.z = THREE.MathUtils.damp(rightArmGroup.position.z, rightTarget.z, 16, delta);

    leftArmGroup.position.x = THREE.MathUtils.damp(leftArmGroup.position.x, leftTarget.x, 12, delta);
    leftArmGroup.position.y = THREE.MathUtils.damp(leftArmGroup.position.y, leftTarget.y + hover * 0.6, 12, delta);
    leftArmGroup.position.z = THREE.MathUtils.damp(leftArmGroup.position.z, leftTarget.z, 12, delta);

    const targetRotX = opts?.chopSwing ? opts.chopSwing : 0;
    const targetRotZ = opts?.pourTilt ? opts.pourTilt : opts?.scrubWave ? opts.scrubWave : 0;
    rightArmGroup.rotation.x = THREE.MathUtils.damp(rightArmGroup.rotation.x, targetRotX, 18, delta);
    rightArmGroup.rotation.z = THREE.MathUtils.damp(rightArmGroup.rotation.z, targetRotZ, 18, delta);
    rightArmGroup.rotation.y = THREE.MathUtils.damp(rightArmGroup.rotation.y, -0.18, 12, delta);
    leftArmGroup.rotation.y = THREE.MathUtils.damp(leftArmGroup.rotation.y, 0.22, 12, delta);
  };

  return {
    root,
    rightArmGroup,
    leftArmGroup,
    rightGripAnchor,
    setRightTarget,
    setLeftTarget,
    setHeldProp,
    setStampTint,
    setBrushTint,
    setBeadColor,
    update,
  };
}
