import * as THREE from 'three';
import {
  HandActivityPose,
  HeldPropKind,
  LalaAnimationState,
} from '../../types/game';
import {
  createSmallVeggieProp,
  createVoxelToolProp,
  ExtendedVeggieId,
} from './VeggiesAndNpcModels';

export interface LalaRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftPigtailPivot: THREE.Group;
  rightPigtailPivot: THREE.Group;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  setHeldProp: (kind: HeldPropKind) => void;
  setBasketContents: (items: ExtendedVeggieId[]) => void;
  setStampTint: (hex: string) => void;
  setBrushTint: (hex: string) => void;
  updateAnimation: (
    state: LalaAnimationState,
    elapsed: number,
    delta: number,
    handPose?: HandActivityPose
  ) => void;
}

function addBlock(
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

export function createLalaCharacter(contactShadowTex: THREE.Texture): LalaRig {
  const root = new THREE.Group();

  // Ground contact shadow
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 1.3),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.75,
    })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.025;
  root.add(shadowMesh);

  // Main animated body pivot (for jump, bend, sit, bounce)
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Materials with distinct PBR roughness
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd7ba, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1928, roughness: 0.55 });
  const pinkAccentMat = new THREE.MeshStandardMaterial({ color: 0xff5c8a, roughness: 0.45 });
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xff7fa3, roughness: 0.7 });
  const yellowShirtMat = new THREE.MeshStandardMaterial({ color: 0xffd43b, roughness: 0.72 });
  const blueOverallMat = new THREE.MeshStandardMaterial({ color: 0x2b7de9, roughness: 0.78 });
  const darkOverallMat = new THREE.MeshStandardMaterial({ color: 0x1e5cb8, roughness: 0.82 });
  const buttonMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.7 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const eyePupilMat = new THREE.MeshStandardMaterial({ color: 0x141020, roughness: 0.25 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x9b1c31, roughness: 0.5 });

  const enableShadow = (obj: THREE.Object3D) => {
    obj.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
  };

  // --- BLOCKY VOXEL LEGS & PINK SHOES (grounded flush at y = 0) ---
  const createLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.16, 0.58, 0);

    // Blocky blue overall pant leg
    addBlock(legPivot, 0.22, 0.4, 0.24, 0, -0.2, 0, blueOverallMat);

    // Blocky pink shoe + white voxel sole
    addBlock(legPivot, 0.24, 0.13, 0.32, 0, -0.46, 0.04, pinkAccentMat);
    addBlock(legPivot, 0.25, 0.05, 0.34, 0, -0.555, 0.04, whiteMat);

    return legPivot;
  };

  const leftLegPivot = createLeg(-1);
  const rightLegPivot = createLeg(1);
  bodyPivot.add(leftLegPivot, rightLegPivot);

  // --- BLOCKY VOXEL TORSO (Yellow Shirt + Blue Overalls) ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.9;
  bodyPivot.add(torsoGroup);

  // Yellow shirt core block
  addBlock(torsoGroup, 0.56, 0.56, 0.36, 0, 0.04, 0, yellowShirtMat);

  // Blue overall shorts block & bib
  addBlock(torsoGroup, 0.58, 0.24, 0.38, 0, -0.2, 0, blueOverallMat);
  addBlock(torsoGroup, 0.36, 0.32, 0.06, 0, 0.04, 0.19, blueOverallMat);
  addBlock(torsoGroup, 0.2, 0.14, 0.04, 0, -0.02, 0.22, darkOverallMat);

  // Straps & square brass buttons
  [-1, 1].forEach((side) => {
    addBlock(torsoGroup, 0.09, 0.34, 0.41, side * 0.13, 0.16, 0, blueOverallMat);
    addBlock(torsoGroup, 0.07, 0.07, 0.04, side * 0.13, 0.15, 0.22, buttonMat);
  });

  // --- BLOCKY VOXEL ARMS + HELD ITEM ANCHOR ---
  const createArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.38, 1.12, 0);

    // Blocky yellow short sleeve
    addBlock(armPivot, 0.22, 0.18, 0.22, side * 0.02, -0.05, 0, yellowShirtMat);
    // Blocky skin forearm & hand
    addBlock(armPivot, 0.18, 0.34, 0.18, side * 0.02, -0.28, 0, skinMat);

    return armPivot;
  };

  const leftArmPivot = createArm(-1);
  const rightArmPivot = createArm(1);
  bodyPivot.add(leftArmPivot, rightArmPivot);

  // Right-hand held prop anchor (knife, spoon, sponge, shovel, wateringCan, veggie, etc.)
  const rightHandAnchor = new THREE.Group();
  rightHandAnchor.position.set(0.02, -0.42, 0.06);
  rightArmPivot.add(rightHandAnchor);

  // Chest carry anchor (when carrying basket or veggies with both hands)
  const carryAnchor = new THREE.Group();
  carryAnchor.position.set(0, 0.88, 0.42);
  bodyPivot.add(carryAnchor);

  let currentPropKind: HeldPropKind = 'none';
  let activePropMesh: THREE.Group | null = null;
  let lastBasketKey = '';
  let lastStampHex = '';
  let lastBrushHex = '';

  const setHeldProp = (kind: HeldPropKind) => {
    if (kind === currentPropKind) return;
    currentPropKind = kind;
    lastBasketKey = '';
    lastStampHex = '';
    lastBrushHex = '';
    if (activePropMesh && activePropMesh.parent) {
      activePropMesh.parent.remove(activePropMesh);
    }
    activePropMesh = null;
    if (kind === 'none') return;

    activePropMesh = createVoxelToolProp(kind);
    if (kind === 'basket' || kind === 'bowl' || kind === 'necklace') {
      carryAnchor.add(activePropMesh);
    } else {
      rightHandAnchor.add(activePropMesh);
    }
  };

  const setBasketContents = (items: ExtendedVeggieId[]) => {
    if (currentPropKind !== 'basket' || !activePropMesh) return;
    const key = items.join(',');
    if (key === lastBasketKey) return;
    lastBasketKey = key;
    const anchor = activePropMesh.getObjectByName('basketItemsAnchor');
    if (!anchor) return;
    while (anchor.children.length > 0) {
      anchor.remove(anchor.children[0]);
    }
    items.slice(0, 6).forEach((id, idx) => {
      const m = createSmallVeggieProp(id);
      m.scale.setScalar(0.36);
      m.position.set(
        ((idx % 3) - 1) * 0.14,
        Math.floor(idx / 3) * 0.08,
        idx % 2 === 0 ? -0.05 : 0.05
      );
      anchor.add(m);
    });
  };

  const setStampTint = (hex: string) => {
    if (currentPropKind !== 'stamp' || !activePropMesh || !hex) return;
    if (hex === lastStampHex) return;
    lastStampHex = hex;
    const tip = activePropMesh.getObjectByName('stampTip') as THREE.Mesh | undefined;
    if (tip && tip.material) {
      (tip.material as THREE.MeshStandardMaterial).color.set(hex);
    }
  };

  const setBrushTint = (hex: string) => {
    if (currentPropKind !== 'brush' || !activePropMesh || !hex) return;
    if (hex === lastBrushHex) return;
    lastBrushHex = hex;
    const tip = activePropMesh.getObjectByName('brushTip') as THREE.Mesh | undefined;
    if (tip && tip.material) {
      (tip.material as THREE.MeshStandardMaterial).color.set(hex);
    }
  };

  // --- BLOCKY VOXEL HEAD (Expressive Pixel Eyes, Rosy Cheeks, Twin Voxel Pigtails) ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.24, 0);
  bodyPivot.add(headPivot);

  // Cube Head
  addBlock(headPivot, 0.72, 0.68, 0.68, 0, 0.36, 0, skinMat);
  // Ears
  addBlock(headPivot, 0.08, 0.16, 0.14, -0.39, 0.34, 0, skinMat);
  addBlock(headPivot, 0.08, 0.16, 0.14, 0.39, 0.34, 0, skinMat);

  // Voxel Black Hair Cap, Back Hair & Bangs
  addBlock(headPivot, 0.78, 0.22, 0.74, 0, 0.64, -0.01, hairMat);
  addBlock(headPivot, 0.76, 0.48, 0.2, 0, 0.36, -0.28, hairMat);
  // Stepped voxel bangs across forehead
  addBlock(headPivot, 0.28, 0.14, 0.1, -0.22, 0.54, 0.34, hairMat);
  addBlock(headPivot, 0.28, 0.14, 0.1, 0.22, 0.54, 0.34, hairMat);
  addBlock(headPivot, 0.18, 0.08, 0.1, 0, 0.57, 0.34, hairMat);

  // Twin Blocky Voxel Pigtails (Rambut dikuncir dua)
  const createPigtail = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.4, 0.54, -0.04);

    // Pink voxel hair tie
    addBlock(pivot, 0.12, 0.14, 0.14, side * 0.04, 0, 0, pinkAccentMat);
    // Blocky hair puff + stepped tail
    addBlock(pivot, 0.2, 0.24, 0.2, side * 0.16, -0.06, 0, hairMat);
    addBlock(pivot, 0.16, 0.2, 0.16, side * 0.19, -0.24, 0, hairMat);

    return pivot;
  };

  const leftPigtailPivot = createPigtail(-1);
  const rightPigtailPivot = createPigtail(1);
  headPivot.add(leftPigtailPivot, rightPigtailPivot);

  // Blocky Expressive Eyes + White Pixel Glint + Eyelids
  const createEye = (side: -1 | 1) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.16, 0.36, 0.345);

    addBlock(eyeGroup, 0.14, 0.16, 0.03, 0, 0, 0, whiteMat);
    addBlock(eyeGroup, 0.09, 0.11, 0.04, 0, -0.01, 0.01, eyePupilMat);
    addBlock(eyeGroup, 0.035, 0.035, 0.045, 0.025, 0.03, 0.015, whiteMat);

    const eyelid = addBlock(eyeGroup, 0.15, 0.17, 0.05, 0, 0.09, 0.02, skinMat);
    eyelid.scale.y = 0.05;

    headPivot.add(eyeGroup);
    return eyelid;
  };

  const leftEyelid = createEye(-1);
  const rightEyelid = createEye(1);

  // Voxel Rosy Cheeks
  [-1, 1].forEach((side) => {
    addBlock(headPivot, 0.14, 0.08, 0.03, side * 0.24, 0.24, 0.342, cheekMat);
  });

  // Pixel Nose & Smile
  addBlock(headPivot, 0.06, 0.05, 0.04, 0, 0.28, 0.355, skinMat);
  addBlock(headPivot, 0.14, 0.04, 0.03, 0, 0.18, 0.345, mouthMat);
  addBlock(headPivot, 0.04, 0.04, 0.03, -0.08, 0.21, 0.345, mouthMat);
  addBlock(headPivot, 0.04, 0.04, 0.03, 0.08, 0.21, 0.345, mouthMat);

  enableShadow(bodyPivot);

  // Animation Controller (supports free movement + real-time hand gesture tracking)
  const updateAnimation = (
    state: LalaAnimationState,
    elapsed: number,
    delta: number,
    handPose?: HandActivityPose
  ) => {
    const lerpRate = Math.min(1, delta * 14);

    // Eye blink every ~3.4s
    const blinkPhase = elapsed % 3.4;
    const isBlinking = blinkPhase > 3.24;
    const targetLidScaleY = isBlinking ? 1.0 : 0.05;
    leftEyelid.scale.y = THREE.MathUtils.lerp(leftEyelid.scale.y, targetLidScaleY, 0.55);
    rightEyelid.scale.y = THREE.MathUtils.lerp(rightEyelid.scale.y, targetLidScaleY, 0.55);
    leftEyelid.position.y = isBlinking ? 0 : 0.08;
    rightEyelid.position.y = isBlinking ? 0 : 0.08;

    let targetBodyY = 0;
    let targetBodyPitch = 0;
    let targetBodyYaw = 0;
    let targetLeftLegX = 0;
    let targetRightLegX = 0;
    let targetLeftArmX = 0;
    let targetRightArmX = 0;
    let targetLeftArmZ = 0.1;
    let targetRightArmZ = -0.1;
    let targetHeadX = 0;
    let targetHeadZ = 0;
    let targetPigtailZ = 0.08;

    const gx = handPose?.active ? THREE.MathUtils.clamp(handPose.x, -1, 1) : 0;
    const gy = handPose?.active ? THREE.MathUtils.clamp(handPose.y, -1, 1) : 0;

    if (state === 'walk' || state === 'run') {
      const freq = state === 'run' ? 13 : 8.5;
      const amp = state === 'run' ? 0.78 : 0.56;
      const stride = Math.sin(elapsed * freq);
      targetBodyY = Math.abs(Math.cos(elapsed * freq)) * (state === 'run' ? 0.1 : 0.05);
      targetBodyPitch = state === 'run' ? 0.12 : 0.05;
      targetLeftLegX = stride * amp;
      targetRightLegX = -stride * amp;
      targetLeftArmX = -stride * amp * 0.85;
      targetRightArmX = stride * amp * 0.85;
      targetPigtailZ = 0.14 + Math.abs(stride) * 0.12;
    } else if (state === 'jump') {
      targetBodyPitch = -0.06;
      targetLeftLegX = 0.35;
      targetRightLegX = -0.25;
      targetLeftArmX = -2.2;
      targetRightArmX = -2.2;
      targetLeftArmZ = 0.35;
      targetRightArmZ = -0.35;
      targetPigtailZ = 0.35;
    } else if (state === 'happy') {
      const clap = Math.sin(elapsed * 14);
      targetBodyY = Math.abs(Math.sin(elapsed * 7)) * 0.14;
      targetLeftArmX = -1.1;
      targetRightArmX = -1.1;
      targetLeftArmZ = -0.35 + clap * 0.25;
      targetRightArmZ = 0.35 - clap * 0.25;
      targetHeadZ = Math.sin(elapsed * 7) * 0.08;
      targetPigtailZ = 0.2 + Math.abs(clap) * 0.12;
    } else if (state === 'interact') {
      const wave = Math.sin(elapsed * 9);
      targetRightArmX = -2.1;
      targetRightArmZ = -0.35 + wave * 0.32;
      targetHeadZ = 0.08;
    } else if (state === 'bendPick') {
      targetBodyY = -0.16;
      targetBodyPitch = 0.42;
      targetLeftArmX = -1.1;
      targetRightArmX = -1.1;
      targetLeftLegX = -0.25;
      targetRightLegX = -0.25;
      targetHeadX = -0.2;
    } else if (state === 'carry') {
      targetLeftArmX = -0.95;
      targetRightArmX = -0.95;
      targetLeftArmZ = -0.22;
      targetRightArmZ = 0.22;
      targetBodyY = Math.sin(elapsed * 2.4) * 0.02;
    } else if (state === 'scrub') {
      // Both hands scrub veggie directly following pointer/finger X,Y!
      const autoOsc = Math.sin(elapsed * 10) * 0.15;
      const sx = handPose?.active ? gx : autoOsc;
      const sy = handPose?.active ? gy : 0;
      targetBodyPitch = 0.14;
      targetBodyYaw = sx * 0.22;
      targetLeftArmX = -1.18 + sy * 0.38;
      targetRightArmX = -1.22 - sy * 0.38;
      targetLeftArmZ = -0.22 - sx * 0.48;
      targetRightArmZ = 0.22 - sx * 0.48;
      targetHeadX = 0.14;
    } else if (state === 'chop') {
      // Right hand raises & chops toy knife vertically following pointer/finger Y!
      const cy = handPose?.active ? gy : Math.sin(elapsed * 8) * 0.4;
      targetBodyPitch = 0.12;
      targetLeftArmX = -1.0; // steady veggie with left hand
      targetLeftArmZ = -0.18;
      targetRightArmX = -1.25 + cy * 0.85; // lifts up on negative Y, chops down on positive Y
      targetRightArmZ = 0.15 - gx * 0.22;
      targetHeadX = 0.16;
    } else if (state === 'stir') {
      // Circular stirring motion following pointer/finger X,Y
      const sx = handPose?.active ? gx : Math.cos(elapsed * 5);
      const sy = handPose?.active ? gy : Math.sin(elapsed * 5);
      targetBodyPitch = 0.15;
      targetBodyYaw = sx * 0.25;
      targetRightArmX = -1.25 + sy * 0.42;
      targetRightArmZ = -0.12 - sx * 0.52;
      targetLeftArmX = -0.6;
      targetHeadX = 0.15;
    } else if (state === 'pour') {
      const sy = handPose?.active ? gy : Math.sin(elapsed * 4) * 0.25 + 0.15;
      const sx = handPose?.active ? gx : 0;
      targetBodyPitch = 0.14;
      targetRightArmX = -1.45 + sy * 0.45;
      targetRightArmZ = 0.25 - sx * 0.45;
      targetLeftArmX = -0.9;
      targetHeadZ = -0.1;
    } else if (state === 'dig') {
      const sy = handPose?.active ? gy : Math.sin(elapsed * 6) * 0.5;
      const sx = handPose?.active ? gx : 0;
      targetBodyPitch = 0.28 + Math.max(0, sy) * 0.18;
      targetRightArmX = -1.0 + sy * 0.75;
      targetLeftArmX = -0.95 + sy * 0.65;
      targetBodyYaw = sx * 0.2;
      targetHeadX = 0.2;
    } else if (state === 'sitCraft') {
      // Seated craft pose with hands threading beads or pressing stamps following pointer
      const sx = handPose?.active ? gx : Math.sin(elapsed * 2.5) * 0.18;
      const sy = handPose?.active ? gy : Math.cos(elapsed * 3) * 0.12;
      targetBodyY = -0.34;
      targetLeftLegX = -1.35;
      targetRightLegX = -1.35;
      targetLeftArmX = -1.15 + sy * 0.35;
      targetRightArmX = -1.2 + sy * 0.45;
      targetLeftArmZ = -0.25 - sx * 0.35;
      targetRightArmZ = 0.25 - sx * 0.45;
      targetHeadX = 0.12;
    } else {
      targetBodyY = Math.sin(elapsed * 2.4) * 0.025;
      targetLeftArmZ = 0.1 + Math.sin(elapsed * 2.4) * 0.03;
      targetRightArmZ = -0.1 - Math.sin(elapsed * 2.4) * 0.03;
      targetHeadX = Math.sin(elapsed * 1.6) * 0.04;
    }

    bodyPivot.position.y = THREE.MathUtils.lerp(bodyPivot.position.y, targetBodyY, lerpRate);
    bodyPivot.rotation.x = THREE.MathUtils.lerp(bodyPivot.rotation.x, targetBodyPitch, lerpRate);
    bodyPivot.rotation.y = THREE.MathUtils.lerp(bodyPivot.rotation.y, targetBodyYaw, lerpRate);
    leftLegPivot.rotation.x = THREE.MathUtils.lerp(leftLegPivot.rotation.x, targetLeftLegX, lerpRate);
    rightLegPivot.rotation.x = THREE.MathUtils.lerp(rightLegPivot.rotation.x, targetRightLegX, lerpRate);
    leftArmPivot.rotation.x = THREE.MathUtils.lerp(leftArmPivot.rotation.x, targetLeftArmX, lerpRate);
    rightArmPivot.rotation.x = THREE.MathUtils.lerp(rightArmPivot.rotation.x, targetRightArmX, lerpRate);
    leftArmPivot.rotation.z = THREE.MathUtils.lerp(leftArmPivot.rotation.z, targetLeftArmZ, lerpRate);
    rightArmPivot.rotation.z = THREE.MathUtils.lerp(rightArmPivot.rotation.z, targetRightArmZ, lerpRate);
    headPivot.rotation.x = THREE.MathUtils.lerp(headPivot.rotation.x, targetHeadX, lerpRate);
    headPivot.rotation.z = THREE.MathUtils.lerp(headPivot.rotation.z, targetHeadZ, lerpRate);
    leftPigtailPivot.rotation.z = THREE.MathUtils.lerp(leftPigtailPivot.rotation.z, -targetPigtailZ, lerpRate);
    rightPigtailPivot.rotation.z = THREE.MathUtils.lerp(rightPigtailPivot.rotation.z, targetPigtailZ, lerpRate);
  };

  return {
    root,
    bodyPivot,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftPigtailPivot,
    rightPigtailPivot,
    leftEyelid,
    rightEyelid,
    setHeldProp,
    setBasketContents,
    setStampTint,
    setBrushTint,
    updateAnimation,
  };
}
