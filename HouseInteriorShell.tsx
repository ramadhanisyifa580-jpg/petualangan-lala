import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LogOut, Award, CheckCircle2 } from 'lucide-react';
import {
  HandActivityPose,
  HeldPropKind,
  LalaAnimationState,
  VillageHouse,
} from '../../types/game';
import { createLalaCharacter } from '../../three/models/LalaModel';
import { CloseUpHandProp, createCookingHandsRig } from '../../three/models/CookingHandsRig';
import { createProceduralTextures } from '../../three/proceduralTextures';
import {
  createSmallVeggieProp,
  createVoxelBeadProp,
  createVoxelPlantStageProp,
  createVoxelSlicePieces,
  createVoxelToolProp,
  ExtendedVeggieId,
} from '../../three/models/VeggiesAndNpcModels';
import { soundEngine } from '../../utils/soundEngine';

export type StationId =
  | 'basket'
  | 'sink'
  | 'board'
  | 'stove'
  | 'blender'
  | 'serve'
  | 'planter'
  | 'cashier';

export type StoreRackId =
  | 'wortel'
  | 'brokoli'
  | 'tomat'
  | 'bayam'
  | 'mentimun'
  | 'kentang'
  | 'jagung';

export interface Bead3DItem {
  shape: 'wortel' | 'tomat' | 'brokoli' | 'bunga' | 'jagung';
  hex: string;
  size: 'sm' | 'lg';
}

export type CloseUpInteractionMode =
  | 'none'
  | 'drag_items'
  | 'scrub'
  | 'chop'
  | 'stir'
  | 'pour_ladle'
  | 'pour_blender'
  | 'paint_stamp'
  | 'paint_brush'
  | 'dig'
  | 'cover'
  | 'water'
  | 'tap_sun';

export interface Draggable3DConfig {
  id: string;
  targetId: string;
  propKind: CloseUpHandProp;
  beadColor?: string;
}

export interface InteriorStateSync {
  walkEnabled?: boolean;
  targetStation?: StationId | null;
  focusStation?: StationId | null;
  cameraMode?: 'room' | 'closeup' | 'showcase';
  lalaAnim?: LalaAnimationState;
  heldProp?: HeldPropKind;
  lalaHappy?: boolean;

  // Direct 3D Cooking-Mama interaction mode & enabled draggable IDs
  closeupMode?: CloseUpInteractionMode;
  activeDraggables?: Draggable3DConfig[];
  activeDropTargetId?: string | null;

  // Dapur Sehat & Jus Segar 3D Workbench State
  basketPrepItems?: ExtendedVeggieId[];
  sinkVeggie?: ExtendedVeggieId | null;
  waterRunning?: boolean;
  dirtAmount?: number;
  boardVeggie?: ExtendedVeggieId | null;
  sliceCount?: number;
  inPotVeggies?: ExtendedVeggieId[];
  stoveOn?: boolean;
  potBoiling?: boolean;
  soupReady?: boolean;
  soupServed?: boolean;
  serveProgress?: number;

  // Jus Segar Blender State
  availableJuiceItems?: ExtendedVeggieId[];
  inBlenderVeggies?: ExtendedVeggieId[];
  blenderLidClosed?: boolean;
  blenderSpinning?: boolean;
  juiceColor?: string;
  juiceReady?: boolean;
  juicePoured?: boolean;
  juicePourProgress?: number;
  juiceGarnish?: string;

  // Meronce & Seni Craft Table State
  beadColors?: string[];
  beadItems?: Bead3DItem[];
  stampKind?: 'wortel' | 'kentang' | 'tomat' | 'brokoli' | 'bayam';
  stampCount?: number;
  stampColor?: string;
  stampDipped?: boolean;
  brushDipped?: boolean;
  brushColor?: string;
  brushSize?: number;
  paintStrokeCount?: number;

  // Toko Sayur 3D Free-Walk & Cashier
  storeWalkEnabled?: boolean;
  nearRackId?: StoreRackId | null;
  basketPicked?: boolean;
  basketItems?: ExtendedVeggieId[];
  cashierPaid?: boolean;

  // Kebun Menanam 3D Greenhouse
  toolsPicked?: ('shovel' | 'wateringCan')[];
  seedKind?: ExtendedVeggieId;
  holeDug?: boolean;
  digProgress?: number;
  soilWet?: boolean;
  plantStage?: number;
  isWatering?: boolean;
}

export type Interior3DEvent =
  | { type: 'drop'; itemId: string; targetId: string }
  | { type: 'tap'; targetId: string }
  | { type: 'gesture_progress'; mode: string; deltaPct: number }
  | { type: 'chop_stroke' }
  | { type: 'paint_stamp'; count: number }
  | { type: 'paint_brush'; count: number }
  | { type: 'paint_dip'; hex: string }
  | { type: 'hold_change'; targetId: string; held: boolean };

interface Interior3DContextValue {
  subscribe: (fn: (ev: Interior3DEvent) => void) => () => void;
  getPaperDataUrl: () => string | null;
  clearPaperCanvas: () => void;
  stampOutlineOnPaper: () => void;
  hoveredItemLabel: string | null;
}

const Interior3DContext = createContext<Interior3DContextValue>({
  subscribe: () => () => {},
  getPaperDataUrl: () => null,
  clearPaperCanvas: () => {},
  stampOutlineOnPaper: () => {},
  hoveredItemLabel: null,
});

export function useInterior3D() {
  return useContext(Interior3DContext);
}

interface HouseInteriorShellProps {
  house: VillageHouse;
  badgeEarned: boolean;
  interiorState: InteriorStateSync;
  handPoseRef?: React.MutableRefObject<HandActivityPose>;
  joystickVectorRef?: React.MutableRefObject<{ x: number; y: number }>;
  onNearStationChange?: (station: StationId | null) => void;
  onNearRackChange?: (rack: StoreRackId | null) => void;
  onExit: () => void;
  children: React.ReactNode;
}

const STORE_RACKS: { id: StoreRackId; x: number; z: number; color: number }[] = [
  { id: 'wortel', x: -4.2, z: -1.8, color: 0xfb923c },
  { id: 'brokoli', x: -2.8, z: -2.5, color: 0x84cc16 },
  { id: 'tomat', x: -1.4, z: -2.8, color: 0xef4444 },
  { id: 'bayam', x: 0.0, z: -2.9, color: 0x22c55e },
  { id: 'mentimun', x: 1.4, z: -2.8, color: 0x10b981 },
  { id: 'kentang', x: 2.8, z: -2.5, color: 0xd9a05b },
  { id: 'jagung', x: 4.2, z: -1.8, color: 0xfacc15 },
];

const STATION_COORDS: Record<StationId, { x: number; z: number }> = {
  basket: { x: -3.4, z: -2.15 },
  sink: { x: -1.2, z: -2.3 },
  board: { x: 1.1, z: -2.25 },
  stove: { x: 3.15, z: -2.25 },
  blender: { x: 3.25, z: -2.2 },
  serve: { x: 3.4, z: -0.2 },
  planter: { x: 0.6, z: -2.15 },
  cashier: { x: 3.6, z: -0.25 },
};

const _camTargetVec = new THREE.Vector3();
const _camPosVec = new THREE.Vector3();
const _ndcVec = new THREE.Vector2();
const _planeHitVec = new THREE.Vector3();
const _dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.1);

function drawPaperStamp(
  ctx: CanvasRenderingContext2D,
  kind: 'wortel' | 'kentang' | 'tomat' | 'brokoli' | 'bayam',
  x: number,
  y: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.35, 1.35);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2.5;

  if (kind === 'wortel') {
    ctx.fillRect(-10, -10, 20, 12);
    ctx.strokeRect(-10, -10, 20, 12);
    ctx.fillRect(-7, 2, 14, 12);
    ctx.strokeRect(-7, 2, 14, 12);
    ctx.fillRect(-4, 14, 8, 8);
    ctx.strokeRect(-4, 14, 8, 8);
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(-8, -20, 6, 10);
    ctx.fillRect(2, -20, 6, 10);
  } else if (kind === 'kentang') {
    ctx.fillRect(-16, -12, 32, 24);
    ctx.strokeRect(-16, -12, 32, 24);
    ctx.fillStyle = '#78350F';
    ctx.fillRect(-8, -4, 4, 4);
    ctx.fillRect(6, 2, 4, 4);
  } else if (kind === 'tomat') {
    ctx.fillRect(-16, -10, 32, 26);
    ctx.strokeRect(-16, -10, 32, 26);
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(-6, -18, 12, 8);
  } else if (kind === 'brokoli') {
    ctx.fillStyle = '#84CC16';
    ctx.fillRect(-6, 4, 12, 16);
    ctx.strokeRect(-6, 4, 12, 16);
    ctx.fillStyle = color;
    ctx.fillRect(-16, -12, 32, 16);
    ctx.strokeRect(-16, -12, 32, 16);
    ctx.fillRect(-10, -20, 20, 10);
    ctx.strokeRect(-10, -20, 20, 10);
  } else {
    ctx.fillRect(-12, -16, 24, 28);
    ctx.strokeRect(-12, -16, 24, 28);
    ctx.fillStyle = '#15803D';
    ctx.fillRect(-3, 12, 6, 10);
  }
  ctx.restore();
}

export const HouseInteriorShell: React.FC<HouseInteriorShellProps> = ({
  house,
  badgeEarned,
  interiorState,
  handPoseRef,
  joystickVectorRef,
  onNearStationChange,
  onNearRackChange,
  onExit,
  children,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    interiorState,
    onNearStationChange,
    onNearRackChange,
  });
  stateRef.current = { interiorState, onNearStationChange, onNearRackChange };

  const listenersRef = useRef<Set<(ev: Interior3DEvent) => void>>(new Set());
  const paperCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const paperTexRef = useRef<THREE.CanvasTexture | null>(null);
  const [hoveredItemLabel, setHoveredItemLabel] = useState<string | null>(null);

  const emitEvent = (ev: Interior3DEvent) => {
    listenersRef.current.forEach((fn) => fn(ev));
  };

  const contextValue = useRef<Interior3DContextValue>({
    subscribe: (fn) => {
      listenersRef.current.add(fn);
      return () => {
        listenersRef.current.delete(fn);
      };
    },
    getPaperDataUrl: () => {
      const cvs = paperCanvasRef.current;
      return cvs ? cvs.toDataURL('image/png') : null;
    },
    clearPaperCanvas: () => {
      const cvs = paperCanvasRef.current;
      if (!cvs) return;
      const ctx = cvs.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(0, 0, cvs.width, cvs.height);
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 6;
      ctx.setLineDash([16, 12]);
      ctx.strokeRect(20, 20, cvs.width - 40, cvs.height - 40);
      ctx.setLineDash([]);
      if (paperTexRef.current) paperTexRef.current.needsUpdate = true;
    },
    stampOutlineOnPaper: () => {
      const cvs = paperCanvasRef.current;
      if (!cvs) return;
      const ctx = cvs.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 8]);
      ctx.strokeRect(120, 140, 120, 200);
      ctx.strokeRect(150, 90, 60, 50);
      ctx.strokeRect(380, 140, 170, 160);
      ctx.strokeRect(435, 100, 60, 40);
      ctx.strokeRect(680, 120, 180, 110);
      ctx.strokeRect(735, 230, 70, 110);
      ctx.setLineDash([]);
      ctx.restore();
      if (paperTexRef.current) paperTexRef.current.needsUpdate = true;
    },
    hoveredItemLabel: null,
  });
  contextValue.current.hoveredItemLabel = hoveredItemLabel;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(house.wallColor);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 50);
    camera.position.set(0, 3.3, 6.4);
    camera.lookAt(0, 1.3, -1.0);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xd6b88d, 1.1));
    const dirLight = new THREE.DirectionalLight(0xfff4dd, 1.35);
    dirLight.position.set(4, 8, 5);
    dirLight.castShadow = !isSoftwareGl;
    scene.add(dirLight);

    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
    const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.78 });
    const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.85 });
    const wallMat = new THREE.MeshStandardMaterial({ color: house.wallColor, roughness: 0.88 });
    const accentMat = new THREE.MeshStandardMaterial({ color: house.accentColor, roughness: 0.55 });

    // Room Floor & Walls
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 11),
      new THREE.MeshStandardMaterial({ map: textures.wood, color: 0xfef3c7, roughness: 0.82 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), wallMat);
    backWall.position.set(0, 3.5, -4.4);
    scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 7), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-6.5, 3.5, 1.0);
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 7), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(6.5, 3.5, 1.0);
    scene.add(rightWall);

    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.8, 0.18), woodMat);
    winFrame.position.set(0, 3.3, -4.32);
    scene.add(winFrame);
    const winGlass = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 1.35, 0.2),
      new THREE.MeshBasicMaterial({ color: 0x9ce2ff })
    );
    winGlass.position.set(0, 3.3, -4.28);
    scene.add(winGlass);

    // Golden Floor Station Indicator
    const targetMarker = new THREE.Group();
    const tMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    const tb1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.14), tMat);
    tb1.position.z = -0.75;
    const tb2 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.14), tMat);
    tb2.position.z = 0.75;
    const tb3 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1.5), tMat);
    tb3.position.x = -0.75;
    const tb4 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1.5), tMat);
    tb4.position.x = 0.75;
    targetMarker.add(tb1, tb2, tb3, tb4);
    targetMarker.visible = false;
    scene.add(targetMarker);

    // 3D Draggable Items & Target Drop Zones Registry
    interface DraggableSlot {
      id: string;
      label: string;
      group: THREE.Group;
      homePos: THREE.Vector3;
      ring: THREE.Mesh;
      enabled: boolean;
    }
    interface DropTargetZone {
      id: string;
      pos: THREE.Vector3;
      radius: number;
      ring?: THREE.Mesh;
    }
    interface FallingItemAnim {
      mesh: THREE.Group;
      velY: number;
      targetY: number;
      age: number;
    }

    const draggableSlots: Record<string, DraggableSlot> = {};
    const dropZones: Record<string, DropTargetZone> = {};
    const clickableMeshes: { id: string; mesh: THREE.Object3D; label: string }[] = [];
    const fallingAnims: FallingItemAnim[] = [];
    const splashParticles: { mesh: THREE.Mesh; vx: number; vy: number; vz: number; age: number }[] = [];

    const ringMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.7 });
    const dropHaloMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.55 });

    const registerDraggable = (
      id: string,
      label: string,
      mesh: THREE.Group,
      x: number,
      y: number,
      z: number,
      ringScale = 0.34
    ) => {
      mesh.position.set(x, y, z);
      scene.add(mesh);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(ringScale * 0.75, ringScale, 16),
        ringMat.clone()
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, y + 0.02, z);
      ring.visible = false;
      scene.add(ring);

      draggableSlots[id] = {
        id,
        label,
        group: mesh,
        homePos: new THREE.Vector3(x, y, z),
        ring,
        enabled: false,
      };
      return mesh;
    };

    const registerDropZone = (
      id: string,
      x: number,
      y: number,
      z: number,
      radius: number,
      showHalo = true
    ) => {
      let ring: THREE.Mesh | undefined;
      if (showHalo) {
        ring = new THREE.Mesh(
          new THREE.RingGeometry(radius * 0.62, radius * 0.78, 24),
          dropHaloMat.clone()
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(x, y, z);
        ring.visible = false;
        scene.add(ring);
      }
      dropZones[id] = { id, pos: new THREE.Vector3(x, y, z), radius, ring };
    };

    const spawnDropSplash = (x: number, y: number, z: number, propKind: CloseUpHandProp, colorHex = 0x38bdf8) => {
      let dropMesh: THREE.Group;
      if (propKind.startsWith('sliced_')) {
        dropMesh = createVoxelSlicePieces(propKind.replace('sliced_', '') as ExtendedVeggieId, 2);
        dropMesh.scale.setScalar(0.8);
      } else if (
        propKind === 'wortel' ||
        propKind === 'tomat' ||
        propKind === 'kentang' ||
        propKind === 'brokoli' ||
        propKind === 'bayam' ||
        propKind === 'mentimun' ||
        propKind === 'jagung' ||
        propKind === 'jeruk' ||
        propKind === 'apel'
      ) {
        dropMesh = createSmallVeggieProp(propKind);
        dropMesh.scale.setScalar(0.7);
      } else {
        dropMesh = createVoxelToolProp(propKind as HeldPropKind);
      }
      dropMesh.position.set(x, y + 0.75, z);
      scene.add(dropMesh);
      fallingAnims.push({ mesh: dropMesh, velY: -1.4, targetY: y, age: 0 });

      for (let i = 0; i < 6; i++) {
        const sp = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.08, 0.08),
          new THREE.MeshBasicMaterial({ color: colorHex })
        );
        sp.position.set(x, y + 0.08, z);
        scene.add(sp);
        const ang = (i / 6) * Math.PI * 2;
        splashParticles.push({
          mesh: sp,
          vx: Math.cos(ang) * 1.1,
          vy: 1.8 + Math.random() * 0.6,
          vz: Math.sin(ang) * 1.1,
          age: 0,
        });
      }
    };

    // Dynamic 3D Props Refs
    const waterDrops: THREE.Mesh[] = [];
    const soapFoamCubes: THREE.Mesh[] = [];
    const dirtCubes: THREE.Mesh[] = [];
    const basketPrepGroup = new THREE.Group();
    const sinkVeggieAnchor = new THREE.Group();
    const boardSlicesGroup = new THREE.Group();
    const potContentsGroup = new THREE.Group();
    const flameCubes: THREE.Mesh[] = [];
    const boilingBubbles: THREE.Mesh[] = [];
    const steamSpheres: THREE.Mesh[] = [];
    const spoonGroup = new THREE.Group();
    let brothMesh: THREE.Mesh | null = null;
    let stoveKnobMesh: THREE.Mesh | null = null;
    let serveSoupFill: THREE.Mesh | null = null;
    let servePotSoupMesh: THREE.Mesh | null = null;
    let servePourStream: THREE.Mesh | null = null;

    let blenderBlade: THREE.Group | null = null;
    let blenderLid: THREE.Mesh | null = null;
    let blenderPowerBtn: THREE.Mesh | null = null;
    let blenderLiquid: THREE.Mesh | null = null;
    const blenderVeggieGroup = new THREE.Group();
    let blenderGlassCup: THREE.Group | null = null;
    let blenderPourStream: THREE.Mesh | null = null;
    let garnishStraw: THREE.Mesh | null = null;
    let garnishOrange: THREE.Mesh | null = null;
    let garnishUmbrella: THREE.Group | null = null;

    const beadTrackGroup = new THREE.Group();
    let cordTipHoleMesh: THREE.Mesh | null = null;
    let paperMesh: THREE.Mesh | null = null;
    const paintBowlMeshes: { mesh: THREE.Mesh; hex: string }[] = [];
    let cashierCoinMesh: THREE.Mesh | null = null;
    let soilTopMesh: THREE.Mesh | null = null;
    let soilHoleMesh: THREE.Mesh | null = null;
    let plantMeshGroup: THREE.Group | null = null;
    let sunOrbMesh: THREE.Mesh | null = null;
    const plantWaterDrops: THREE.Mesh[] = [];
    const trayToolVisuals: Record<string, THREE.Object3D> = {};

    const buildPrepStations = (includeJuiceExtras: boolean) => {
      // 1. Basket & Prep Table (x = -3.4, z = -2.2)
      const basketTable = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.92, 1.5), woodMat);
      basketTable.position.set(-3.4, 0.46, -2.2);
      basketTable.castShadow = true;
      scene.add(basketTable);

      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 1.15), accentMat);
      crate.position.set(-3.95, 1.04, -2.2);
      scene.add(crate);

      if (!includeJuiceExtras) {
        const basketItems: { id: ExtendedVeggieId; label: string; ox: number; oz: number }[] = [
          { id: 'wortel', label: 'Wortel', ox: -4.22, oz: -2.42 },
          { id: 'tomat', label: 'Tomat', ox: -3.72, oz: -2.42 },
          { id: 'kentang', label: 'Kentang', ox: -4.22, oz: -1.96 },
          { id: 'brokoli', label: 'Brokoli', ox: -3.72, oz: -1.96 },
          { id: 'bayam', label: 'Bayam', ox: -3.96, oz: -2.18 },
        ];
        basketItems.forEach((b) => {
          const vm = createSmallVeggieProp(b.id);
          vm.scale.setScalar(0.75);
          registerDraggable(`basket_${b.id}`, b.label, vm, b.ox, 1.16, b.oz, 0.26);
        });
      } else {
        const juiceItems: { id: ExtendedVeggieId; label: string; ox: number; oz: number }[] = [
          { id: 'wortel', label: 'Wortel', ox: -4.28, oz: -2.48 },
          { id: 'tomat', label: 'Tomat', ox: -3.92, oz: -2.48 },
          { id: 'mentimun', label: 'Mentimun', ox: -3.56, oz: -2.48 },
          { id: 'bayam', label: 'Bayam', ox: -4.28, oz: -1.94 },
          { id: 'jeruk', label: 'Jeruk', ox: -3.92, oz: -1.94 },
          { id: 'apel', label: 'Apel', ox: -3.56, oz: -1.94 },
        ];
        juiceItems.forEach((b) => {
          const vm = createSmallVeggieProp(b.id);
          vm.scale.setScalar(0.7);
          registerDraggable(`basket_${b.id}`, b.label, vm, b.ox, 1.16, b.oz, 0.24);
        });
      }

      const prepTray = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.08, 0.9),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 })
      );
      prepTray.position.set(-2.75, 0.96, -2.2);
      scene.add(prepTray);
      basketPrepGroup.position.set(-2.75, 1.02, -2.2);
      scene.add(basketPrepGroup);
      registerDropZone('prepTray', -2.75, 1.04, -2.2, 0.65);

      // 2. Sink (x = -1.2, z = -2.3)
      const sinkCabinet = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.92, 1.35), woodMat);
      sinkCabinet.position.set(-1.2, 0.46, -2.3);
      sinkCabinet.castShadow = true;
      scene.add(sinkCabinet);

      const basin = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.16, 1.08), stoneMat);
      basin.position.set(-1.2, 0.98, -2.3);
      scene.add(basin);

      const faucetStand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.16), stoneMat);
      faucetStand.position.set(-1.2, 1.32, -2.7);
      const faucetSpout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.42), stoneMat);
      faucetSpout.position.set(-1.2, 1.56, -2.52);
      scene.add(faucetStand, faucetSpout);

      const waterMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.82,
        roughness: 0.2,
      });
      for (let i = 0; i < 6; i++) {
        const drop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.1), waterMat);
        drop.position.set(-1.2 + (i % 2 === 0 ? -0.05 : 0.05), 1.45, -2.32);
        drop.visible = false;
        scene.add(drop);
        waterDrops.push(drop);
      }

      sinkVeggieAnchor.position.set(-1.2, 1.08, -2.28);
      scene.add(sinkVeggieAnchor);

      const foamMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        roughness: 0.3,
      });
      for (let i = 0; i < 6; i++) {
        const fm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), foamMat);
        fm.position.set(
          Math.cos((i / 6) * Math.PI * 2) * 0.26,
          0.2 + (i % 2) * 0.12,
          Math.sin((i / 6) * Math.PI * 2) * 0.26
        );
        fm.visible = false;
        sinkVeggieAnchor.add(fm);
        soapFoamCubes.push(fm);
      }

      const dirtMat = new THREE.MeshStandardMaterial({ color: 0x6b3f22, roughness: 0.95 });
      const dirtOffsets: [number, number, number][] = [
        [-0.16, 0.26, 0.18],
        [0.16, 0.24, 0.18],
        [0, 0.36, 0.14],
        [-0.12, 0.16, -0.16],
        [0.14, 0.3, -0.16],
      ];
      dirtOffsets.forEach(([dx, dy, dz]) => {
        const dc = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), dirtMat);
        dc.position.set(dx, dy, dz);
        sinkVeggieAnchor.add(dc);
        dirtCubes.push(dc);
      });

      // 3. Cutting Board (x = 1.1, z = -2.25)
      const boardCabinet = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.92, 1.35), woodMat);
      boardCabinet.position.set(1.1, 0.46, -2.25);
      boardCabinet.castShadow = true;
      scene.add(boardCabinet);

      const cuttingBoard = new THREE.Mesh(
        new THREE.BoxGeometry(1.36, 0.12, 0.98),
        new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.72 })
      );
      cuttingBoard.position.set(1.1, 0.98, -2.25);
      scene.add(cuttingBoard);

      boardSlicesGroup.position.set(1.1, 1.06, -2.25);
      scene.add(boardSlicesGroup);
    };

    if (house.id === 'HOUSE_DAPUR_SEHAT') {
      buildPrepStations(false);

      // 4. PRIORITY SHOWCASE: Wide Stove Counter + Physical Sliced Veggie Board + Giant Soup Pot!
      const stoveCounter = new THREE.Mesh(
        new THREE.BoxGeometry(2.9, 0.92, 1.65),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 })
      );
      stoveCounter.position.set(3.15, 0.46, -2.25);
      stoveCounter.castShadow = true;
      scene.add(stoveCounter);

      // Wooden tray on left of pot holding physical 3D sliced Wortel, Tomat, and Kentang!
      const sliceTray = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.1, 1.32),
        new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.7 })
      );
      sliceTray.position.set(2.3, 0.97, -2.25);
      scene.add(sliceTray);

      const potSourceVeggies: { id: 'wortel' | 'tomat' | 'kentang'; label: string; z: number }[] = [
        { id: 'wortel', label: 'Potongan Wortel', z: -2.65 },
        { id: 'tomat', label: 'Potongan Tomat', z: -2.25 },
        { id: 'kentang', label: 'Potongan Kentang', z: -1.85 },
      ];
      potSourceVeggies.forEach((pv) => {
        const slicesMesh = createVoxelSlicePieces(pv.id, 2);
        slicesMesh.scale.setScalar(0.85);
        registerDraggable(`pot_veg_${pv.id}`, pv.label, slicesMesh, 2.3, 1.04, pv.z, 0.27);
      });

      // Big Burner & Giant Open Soup Pot in center-right (x = 3.7, z = -2.25)
      const burner = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.08, 1.2),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 })
      );
      burner.position.set(3.7, 0.96, -2.25);
      scene.add(burner);

      // Interactive 3D Stove Knob right on front edge
      stoveKnobMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.22, 0.28),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
      );
      stoveKnobMesh.position.set(3.7, 1.04, -1.5);
      scene.add(stoveKnobMesh);
      clickableMeshes.push({ id: 'stove_knob', mesh: stoveKnobMesh, label: 'Nyalakan Kompor!' });

      [-0.36, 0, 0.36].forEach((fx) => {
        const fl = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.26, 0.22),
          new THREE.MeshStandardMaterial({
            color: 0xf97316,
            emissive: 0xfacc15,
            emissiveIntensity: 0.9,
          })
        );
        fl.position.set(3.7 + fx, 1.12, -2.25);
        fl.visible = false;
        scene.add(fl);
        flameCubes.push(fl);
      });

      // Giant Open Soup Pot (left/right/front/back rim walls + bottom + broth inside!)
      const potMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.55, roughness: 0.3 });
      const potGroup = new THREE.Group();
      potGroup.position.set(3.7, 1.02, -2.25);
      const potBottom = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 1.42), potMat);
      potBottom.position.y = 0.07;
      const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 1.42), potMat);
      wallL.position.set(-0.64, 0.34, 0);
      const wallR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 1.42), potMat);
      wallR.position.set(0.64, 0.34, 0);
      const wallF = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.58, 0.14), potMat);
      wallF.position.set(0, 0.34, 0.64);
      const wallB = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.58, 0.14), potMat);
      wallB.position.set(0, 0.34, -0.64);
      potGroup.add(potBottom, wallL, wallR, wallF, wallB);
      scene.add(potGroup);

      brothMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.14, 0.22, 1.14),
        new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.25 })
      );
      brothMesh.position.set(3.7, 1.38, -2.25);
      scene.add(brothMesh);

      potContentsGroup.position.set(3.7, 1.48, -2.25);
      scene.add(potContentsGroup);

      registerDropZone('pot', 3.7, 1.66, -2.25, 0.85);

      const spHandle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.9, 0.11), woodMat);
      spHandle.position.set(0.15, 0.35, 0);
      spHandle.rotation.z = -0.35;
      spoonGroup.add(spHandle);
      spoonGroup.position.set(3.7, 1.6, -2.25);
      spoonGroup.visible = false;
      scene.add(spoonGroup);

      for (let i = 0; i < 6; i++) {
        const b = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.12, 0.12),
          new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85 })
        );
        b.position.set(3.7 + ((i % 3) - 1) * 0.3, 1.54, -2.25 + (Math.floor(i / 3) - 0.5) * 0.3);
        b.visible = false;
        scene.add(b);
        boilingBubbles.push(b);
      }

      for (let i = 0; i < 5; i++) {
        const s = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.22, 0.22),
          new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })
        );
        s.position.set(3.35 + i * 0.18, 1.75, -2.25);
        s.visible = false;
        scene.add(s);
        steamSpheres.push(s);
      }

      // 5. Serve Station (x = 3.4, z = -0.2): Soup Pot + Big White Bowl Side-by-Side
      const serveTable = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.82, 1.35), woodMat);
      serveTable.position.set(3.4, 0.41, -0.2);
      serveTable.castShadow = true;
      scene.add(serveTable);

      const servePot = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 0.95), potMat);
      servePot.position.set(2.8, 1.06, -0.2);
      scene.add(servePot);
      servePotSoupMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.82, 0.1, 0.82),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 })
      );
      servePotSoupMesh.position.set(2.8, 1.28, -0.2);
      scene.add(servePotSoupMesh);

      const serveBowlGroup = new THREE.Group();
      serveBowlGroup.position.set(3.95, 0.84, -0.2);
      const bowlBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.36, 0.92),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })
      );
      bowlBase.position.y = 0.18;
      serveSoupFill = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.1, 0.76),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 })
      );
      serveSoupFill.position.y = 0.36;
      serveSoupFill.visible = false;
      serveBowlGroup.add(bowlBase, serveSoupFill);
      scene.add(serveBowlGroup);

      servePourStream = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.52, 0.16),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 })
      );
      servePourStream.position.set(3.95, 1.48, -0.2);
      servePourStream.visible = false;
      scene.add(servePourStream);
    } else if (house.id === 'HOUSE_JUS_SEGAR') {
      buildPrepStations(true);

      // 4. Wide Blender Counter (x = 3.25, z = -2.2)
      const bCounter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.92, 1.55), woodMat);
      bCounter.position.set(3.25, 0.46, -2.2);
      bCounter.castShadow = true;
      scene.add(bCounter);

      // Prep plate on left with physical 3D chunks + lid + garnishes
      const chunkPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.08, 1.25),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 })
      );
      chunkPlate.position.set(2.35, 0.96, -2.2);
      scene.add(chunkPlate);

      const juiceSourceList: { id: ExtendedVeggieId; label: string; z: number }[] = [
        { id: 'wortel', label: 'Potongan Wortel', z: -2.62 },
        { id: 'tomat', label: 'Potongan Tomat', z: -2.32 },
        { id: 'mentimun', label: 'Potongan Mentimun', z: -2.02 },
        { id: 'bayam', label: 'Potongan Bayam', z: -1.72 },
        { id: 'jeruk', label: 'Potongan Jeruk', z: -2.46 },
        { id: 'apel', label: 'Potongan Apel', z: -1.88 },
      ];
      juiceSourceList.forEach((ji, idx) => {
        const sl = createVoxelSlicePieces(ji.id, 2);
        sl.scale.setScalar(0.68);
        const ox = idx >= 4 ? 2.6 : 2.22;
        registerDraggable(`juice_veg_${ji.id}`, ji.label, sl, ox, 1.02, ji.z, 0.22);
      });

      const lidTool = createVoxelToolProp('blenderLid');
      registerDraggable('blender_lid', 'Tutup Blender', lidTool, 2.35, 1.04, -1.58, 0.3);

      const gStraw = createVoxelToolProp('garnishStraw');
      registerDraggable('garnish_Sedotan Warna', 'Sedotan Warna', gStraw, 4.15, 1.04, -2.62, 0.24);
      const gOrange = createVoxelToolProp('garnishOrange');
      registerDraggable('garnish_Irisan Jeruk', 'Irisan Jeruk', gOrange, 4.15, 1.04, -2.22, 0.24);
      const gUmb = createVoxelToolProp('garnishUmbrella');
      registerDraggable('garnish_Payung Mini', 'Payung Mini', gUmb, 4.15, 1.04, -1.82, 0.24);

      const bBase = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.42, 0.84), accentMat);
      bBase.position.set(3.35, 1.13, -2.25);
      scene.add(bBase);

      // 3D Green Power Button on front of blender base
      blenderPowerBtn = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.24, 0.18),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.45 })
      );
      blenderPowerBtn.position.set(3.35, 1.14, -1.76);
      scene.add(blenderPowerBtn);
      clickableMeshes.push({ id: 'blender_power', mesh: blenderPowerBtn, label: 'Tekan & Tahan Blender!' });

      const jar = new THREE.Mesh(
        new THREE.BoxGeometry(0.74, 0.96, 0.74),
        new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55, roughness: 0.15 })
      );
      jar.position.set(3.35, 1.82, -2.25);
      scene.add(jar);

      blenderVeggieGroup.position.set(3.35, 1.66, -2.25);
      scene.add(blenderVeggieGroup);

      blenderLiquid = new THREE.Mesh(
        new THREE.BoxGeometry(0.64, 0.76, 0.64),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 })
      );
      blenderLiquid.position.set(3.35, 1.74, -2.25);
      blenderLiquid.visible = false;
      scene.add(blenderLiquid);

      blenderLid = new THREE.Mesh(
        new THREE.BoxGeometry(0.82, 0.16, 0.82),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
      );
      blenderLid.position.set(3.35, 2.38, -2.25);
      blenderLid.visible = false;
      scene.add(blenderLid);

      blenderBlade = new THREE.Group();
      blenderBlade.position.set(3.35, 1.52, -2.25);
      const bladeBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, 0.08, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 })
      );
      blenderBlade.add(bladeBar);
      scene.add(blenderBlade);

      registerDropZone('blenderJar', 3.35, 2.1, -2.25, 0.68);
      registerDropZone('blenderLidTop', 3.35, 2.38, -2.25, 0.65);

      blenderGlassCup = new THREE.Group();
      blenderGlassCup.position.set(4.15, 0.92, -1.98);
      const glassBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.64, 0.48),
        new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.65 })
      );
      glassBody.position.y = 0.32;
      blenderGlassCup.add(glassBody);
      const cupJuice = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.48, 0.4),
        new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.3 })
      );
      cupJuice.position.y = 0.25;
      cupJuice.name = 'cupJuice';
      cupJuice.visible = false;
      blenderGlassCup.add(cupJuice);

      garnishStraw = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.42, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.35 })
      );
      garnishStraw.position.set(0.08, 0.68, 0);
      garnishStraw.rotation.z = -0.25;
      garnishStraw.visible = false;
      blenderGlassCup.add(garnishStraw);

      garnishOrange = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.22, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })
      );
      garnishOrange.position.set(-0.22, 0.62, 0.1);
      garnishOrange.visible = false;
      blenderGlassCup.add(garnishOrange);

      garnishUmbrella = new THREE.Group();
      garnishUmbrella.position.set(0.06, 0.74, 0);
      const uStick = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.04), new THREE.MeshStandardMaterial({ color: 0xfef3c7 }));
      const uTop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.34), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
      uTop.position.y = 0.18;
      garnishUmbrella.add(uStick, uTop);
      garnishUmbrella.visible = false;
      blenderGlassCup.add(garnishUmbrella);

      scene.add(blenderGlassCup);
      registerDropZone('glassCup', 4.15, 1.56, -1.98, 0.62);

      blenderPourStream = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.7, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.3 })
      );
      blenderPourStream.position.set(4.15, 1.68, -1.98);
      blenderPourStream.visible = false;
      scene.add(blenderPourStream);
    } else if (house.id === 'HOUSE_MERONCE') {
      const table = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.82, 2.0), woodMat);
      table.position.set(0, 0.41, -1.3);
      table.castShadow = true;
      scene.add(table);

      const cord = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.06, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 })
      );
      cord.position.set(-0.2, 0.92, -1.62);
      scene.add(cord);

      cordTipHoleMesh = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.045, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x9333ea, emissiveIntensity: 0.45 })
      );
      cordTipHoleMesh.rotation.x = Math.PI / 2;
      cordTipHoleMesh.position.set(1.15, 0.94, -1.62);
      scene.add(cordTipHoleMesh);
      registerDropZone('cordHole', 1.15, 0.96, -1.62, 0.65);

      beadTrackGroup.position.set(-1.35, 0.94, -1.62);
      scene.add(beadTrackGroup);

      // Foreground Wooden Bead Tray with 5 Big Physical 3D Beads
      const beadTray = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.08, 0.68),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 })
      );
      beadTray.position.set(0, 0.86, -0.88);
      scene.add(beadTray);

      const beadDefs: { id: string; label: string; shape: Bead3DItem['shape']; hex: string; size: 'sm' | 'lg'; x: number }[] = [
        { id: 'bead_b1', label: 'Manik Tomat Merah', shape: 'tomat', hex: '#EF4444', size: 'lg', x: -1.2 },
        { id: 'bead_b2', label: 'Manik Jagung Kuning', shape: 'jagung', hex: '#FACC15', size: 'sm', x: -0.6 },
        { id: 'bead_b3', label: 'Manik Brokoli Hijau', shape: 'brokoli', hex: '#22C55E', size: 'lg', x: 0.0 },
        { id: 'bead_b4', label: 'Manik Wortel Oranye', shape: 'wortel', hex: '#FB923C', size: 'sm', x: 0.6 },
        { id: 'bead_b5', label: 'Manik Bunga Ungu', shape: 'bunga', hex: '#A855F7', size: 'lg', x: 1.2 },
      ];
      beadDefs.forEach((bd) => {
        const bm = createVoxelBeadProp(bd.shape, bd.hex, bd.size);
        bm.scale.multiplyScalar(1.35);
        registerDraggable(bd.id, bd.label, bm, bd.x, 1.0, -0.88, 0.28);
      });
    } else if (house.id === 'HOUSE_SENI') {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.82, 2.0), woodMat);
      desk.position.set(0, 0.41, -1.3);
      desk.castShadow = true;
      scene.add(desk);

      // Dynamic Live HTML5 CanvasTexture on the 3D Desk Paper!
      const pCanvas = document.createElement('canvas');
      pCanvas.width = 1040;
      pCanvas.height = 580;
      const pCtx = pCanvas.getContext('2d');
      if (pCtx) {
        pCtx.fillStyle = '#FFFDF5';
        pCtx.fillRect(0, 0, pCanvas.width, pCanvas.height);
        pCtx.strokeStyle = '#FDE68A';
        pCtx.lineWidth = 6;
        pCtx.setLineDash([16, 12]);
        pCtx.strokeRect(20, 20, pCanvas.width - 40, pCanvas.height - 40);
        pCtx.setLineDash([]);
      }
      paperCanvasRef.current = pCanvas;
      const pTex = new THREE.CanvasTexture(pCanvas);
      pTex.colorSpace = THREE.SRGBColorSpace;
      paperTexRef.current = pTex;

      paperMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.65, 0.05, 1.48),
        new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.88 })
      );
      paperMesh.position.set(-0.45, 0.85, -1.3);
      scene.add(paperMesh);

      const paintHexes = ['#F97316', '#EF4444', '#22C55E', '#FACC15', '#A855F7', '#38BDF8'];
      paintHexes.forEach((hex, i) => {
        const bowl = new THREE.Mesh(
          new THREE.BoxGeometry(0.4, 0.16, 0.4),
          new THREE.MeshStandardMaterial({ color: hex, roughness: 0.35 })
        );
        const bx = 1.25 + (i % 2) * 0.52;
        const bz = -1.78 + Math.floor(i / 2) * 0.48;
        bowl.position.set(bx, 0.9, bz);
        scene.add(bowl);
        paintBowlMeshes.push({ mesh: bowl, hex });
        clickableMeshes.push({ id: `paint_bowl_${hex}`, mesh: bowl, label: 'Celup Cat Warna' });
        registerDropZone(`paintBowl_${hex}`, bx, 0.98, bz, 0.36, false);
      });
    } else if (house.id === 'HOUSE_TOKO_SAYUR') {
      STORE_RACKS.forEach((rack) => {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 0.88), woodMat);
        shelf.position.set(rack.x, 0.55, rack.z);
        shelf.castShadow = true;
        scene.add(shelf);

        const banner = new THREE.Mesh(
          new THREE.BoxGeometry(1.26, 0.22, 0.94),
          new THREE.MeshStandardMaterial({ color: rack.color, roughness: 0.5 })
        );
        banner.position.set(rack.x, 1.18, rack.z);
        scene.add(banner);

        [-0.26, 0.26].forEach((ox) => {
          const vp = createSmallVeggieProp(rack.id);
          vp.scale.setScalar(0.85);
          vp.position.set(rack.x + ox, 1.32, rack.z + 0.06);
          scene.add(vp);
        });
      });

      // Entrance Basket Pick Counter (x = 0, z = 0.5)
      const entBasket = createVoxelToolProp('basket');
      entBasket.scale.setScalar(1.35);
      registerDraggable('pick_basket', 'Keranjang Belanja', entBasket, -0.65, 0.3, 0.5, 0.45);
      registerDropZone('lalaHandsBasket', 0.48, 0.72, 0.52, 0.72);

      // Voxel Cashier Counter & Register (x = 3.6, z = -0.3)
      const cashierDesk = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.9, 1.25), woodMat);
      cashierDesk.position.set(3.6, 0.45, -0.3);
      cashierDesk.castShadow = true;
      scene.add(cashierDesk);

      const cashRegister = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.5, 0.6),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 })
      );
      cashRegister.position.set(4.0, 1.15, -0.35);
      scene.add(cashRegister);
      const regDrawer = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.14, 0.28),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.4 })
      );
      regDrawer.position.set(4.0, 1.46, -0.35);
      scene.add(regDrawer);

      const toyCoin = createVoxelToolProp('coin');
      toyCoin.scale.setScalar(1.6);
      registerDraggable('cashier_coin', 'Uang Mainan', toyCoin, 3.05, 0.98, -0.25, 0.34);
      registerDropZone('cashRegister', 4.0, 1.22, -0.35, 0.7);

      cashierCoinMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.08, 0.32),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.25 })
      );
      cashierCoinMesh.position.set(3.55, 0.96, -0.2);
      cashierCoinMesh.visible = false;
      scene.add(cashierCoinMesh);
    } else if (house.id === 'HOUSE_TANAM') {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.65, 2.1), woodMat);
      frame.position.set(0.6, 0.32, -2.2);
      frame.castShadow = true;
      scene.add(frame);

      soilTopMesh = new THREE.Mesh(
        new THREE.BoxGeometry(4.0, 0.68, 1.7),
        new THREE.MeshStandardMaterial({ map: textures.soil, color: 0xffffff, roughness: 0.95 })
      );
      soilTopMesh.position.set(0.6, 0.34, -2.2);
      scene.add(soilTopMesh);

      soilHoleMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.16, 1.15),
        new THREE.MeshStandardMaterial({ color: 0x3b2110, roughness: 1.0 })
      );
      soilHoleMesh.position.set(0.6, 0.69, -2.2);
      soilHoleMesh.visible = false;
      scene.add(soilHoleMesh);
      registerDropZone('soilHole', 0.6, 0.78, -2.2, 0.72);

      plantMeshGroup = new THREE.Group();
      plantMeshGroup.position.set(0.6, 0.7, -2.2);
      plantMeshGroup.visible = false;
      scene.add(plantMeshGroup);

      // Tool Tray Zone & Physical 3D Shovel + Watering Can + Seed Pack + Harvest Crate
      const toolMatPad = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.08, 0.85),
        new THREE.MeshStandardMaterial({ color: 0xd1fae5, roughness: 0.6 })
      );
      toolMatPad.position.set(-0.7, 0.72, -1.68);
      scene.add(toolMatPad);
      registerDropZone('toolTray', -0.7, 0.78, -1.68, 0.65);

      const shv = createVoxelToolProp('shovel');
      shv.scale.setScalar(1.3);
      registerDraggable('tool_shovel', 'Sekop', shv, -1.15, 0.78, -2.42, 0.32);

      const can = createVoxelToolProp('wateringCan');
      can.scale.setScalar(1.2);
      registerDraggable('tool_wateringCan', 'Gembor Air', can, -0.6, 0.78, -2.45, 0.32);

      // Visual collected tools inside tray
      const tShv = createVoxelToolProp('shovel');
      tShv.position.set(-0.85, 0.78, -1.68);
      tShv.visible = false;
      const tCan = createVoxelToolProp('wateringCan');
      tCan.position.set(-0.5, 0.78, -1.68);
      tCan.visible = false;
      scene.add(tShv, tCan);
      trayToolVisuals['shovel'] = tShv;
      trayToolVisuals['wateringCan'] = tCan;

      const sPack = createVoxelToolProp('seedPack');
      sPack.scale.setScalar(1.35);
      registerDraggable('seed_pack', 'Kantong Benih', sPack, -0.75, 0.8, -2.15, 0.34);

      const ripeVegDrag = createSmallVeggieProp('wortel');
      ripeVegDrag.scale.setScalar(1.35);
      registerDraggable('ripe_harvest', 'Sayur Siap Panen', ripeVegDrag, 0.6, 0.72, -2.2, 0.55);

      const harvestCrate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 0.85), woodMat);
      harvestCrate.position.set(2.1, 0.85, -2.15);
      scene.add(harvestCrate);
      registerDropZone('harvestCrate', 2.1, 1.08, -2.15, 0.68);

      // Clickable 3D Glowing Sun Orb above garden bed for 5 growth stages
      sunOrbMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.46, 0.46),
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.7,
          roughness: 0.25,
        })
      );
      sunOrbMesh.position.set(0.6, 1.88, -2.55);
      sunOrbMesh.visible = false;
      scene.add(sunOrbMesh);
      clickableMeshes.push({ id: 'sun_orb', mesh: sunOrbMesh, label: 'Beri Sinar Matahari!' });

      const wMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
      for (let i = 0; i < 6; i++) {
        const drop = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.11), wMat);
        drop.position.set(0.35 + (i % 3) * 0.25, 1.65, -2.2);
        drop.visible = false;
        scene.add(drop);
        plantWaterDrops.push(drop);
      }
    }

    // Lala full character (for Room walking & Front-facing Showcase)
    const lala = createLalaCharacter(textures.contactShadow);
    const startX =
      house.id === 'HOUSE_MERONCE' || house.id === 'HOUSE_SENI' || house.id === 'HOUSE_TOKO_SAYUR'
        ? 0
        : -3.2;
    const startZ =
      house.id === 'HOUSE_MERONCE' || house.id === 'HOUSE_SENI'
        ? -0.25
        : house.id === 'HOUSE_TOKO_SAYUR'
          ? 1.15
          : -0.6;
    const lalaPos = new THREE.Vector3(startX, 0, startZ);
    let lalaYaw = Math.PI;
    lala.root.position.copy(lalaPos);
    lala.root.rotation.y = lalaYaw;
    scene.add(lala.root);

    // Cooking-Mama 3D Voxel Hands & Forearms Rig (for Close-Up Workbenches!)
    const handsRig = createCookingHandsRig();
    handsRig.root.visible = false;
    scene.add(handsRig.root);

    // Direct 3D Pointer Interaction (Raycaster + Drag on Workbench Plane)
    const raycaster = new THREE.Raycaster();
    let activeDragSlot: DraggableSlot | null = null;
    let activeHoldTargetId: string | null = null;
    let gestureDown = false;
    let lastGestureClient: { x: number; y: number } | null = null;
    let lastGestureAngle: number | null = null;
    let chopDir: 'up' | 'down' = 'up';
    let chopAccum = 0;
    let brushDown = false;
    let lastBrushUv: { x: number; y: number } | null = null;

    const getWorkbenchSurfaceY = (st: InteriorStateSync) => {
      if (st.focusStation === 'stove' || st.focusStation === 'blender') return 1.18;
      if (st.focusStation === 'serve') return 1.15;
      if (st.focusStation === 'planter') return 0.95;
      if (st.focusStation === 'cashier') return 1.1;
      if (house.id === 'HOUSE_MERONCE' || house.id === 'HOUSE_SENI') return 0.96;
      return 1.12;
    };

    const getPlanePoint = (clientX: number, clientY: number, planeY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _ndcVec.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _ndcVec.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_ndcVec, camera);
      _dragPlane.constant = -planeY;
      const hit = raycaster.ray.intersectPlane(_dragPlane, _planeHitVec);
      return hit ? _planeHitVec.clone() : null;
    };

    const paintAtPaperHit = (uv: THREE.Vector2, isStart: boolean) => {
      const cvs = paperCanvasRef.current;
      const tex = paperTexRef.current;
      if (!cvs || !tex) return;
      const ctx = cvs.getContext('2d');
      if (!ctx) return;

      const px = uv.x * cvs.width;
      const py = (1 - uv.y) * cvs.height;
      const st = stateRef.current.interiorState;

      if (st.closeupMode === 'paint_stamp') {
        if (!isStart) return;
        if (!st.stampDipped) {
          soundEngine.playGentleError();
          return;
        }
        drawPaperStamp(ctx, st.stampKind ?? 'wortel', px, py, st.stampColor ?? '#F97316');
        tex.needsUpdate = true;
        soundEngine.playPop();
        emitEvent({ type: 'paint_stamp', count: (st.stampCount ?? 0) + 1 });
      } else if (st.closeupMode === 'paint_brush') {
        const size = (st.brushSize ?? 10) * 1.9;
        ctx.fillStyle = st.brushColor ?? '#38BDF8';
        ctx.strokeStyle = st.brushColor ?? '#38BDF8';
        ctx.lineWidth = size;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (isStart || !lastBrushUv) {
          ctx.beginPath();
          ctx.arc(px, py, size / 2, 0, Math.PI * 2);
          ctx.fill();
          soundEngine.playPop();
        } else {
          ctx.beginPath();
          ctx.moveTo(lastBrushUv.x, lastBrushUv.y);
          ctx.lineTo(px, py);
          ctx.stroke();
        }
        lastBrushUv = { x: px, y: py };
        tex.needsUpdate = true;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const st = stateRef.current.interiorState;
      if (st.cameraMode !== 'closeup') return;

      const rect = renderer.domElement.getBoundingClientRect();
      _ndcVec.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _ndcVec.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_ndcVec, camera);

      // 1. Check Clickable 3D Props (Stove Knob, Blender Power, Sun Orb, Paint Bowls)
      const activeClickables = clickableMeshes.filter((c) => c.mesh.visible);
      for (const cm of activeClickables) {
        const hits = raycaster.intersectObject(cm.mesh, true);
        if (hits.length > 0) {
          if (cm.id.startsWith('paint_bowl_')) {
            const hex = cm.id.replace('paint_bowl_', '');
            soundEngine.playSplash();
            emitEvent({ type: 'paint_dip', hex });
            return;
          }
          if (cm.id === 'blender_power') {
            activeHoldTargetId = 'blender_power';
            renderer.domElement.setPointerCapture(e.pointerId);
            emitEvent({ type: 'hold_change', targetId: 'blender_power', held: true });
            return;
          }
          emitEvent({ type: 'tap', targetId: cm.id });
          return;
        }
      }

      // 2. Check Paint on 3D Desk Paper
      if ((st.closeupMode === 'paint_stamp' || st.closeupMode === 'paint_brush') && paperMesh) {
        const paperHits = raycaster.intersectObject(paperMesh, false);
        if (paperHits.length > 0 && paperHits[0].uv) {
          renderer.domElement.setPointerCapture(e.pointerId);
          brushDown = st.closeupMode === 'paint_brush';
          paintAtPaperHit(paperHits[0].uv, true);
          const hitPt = paperHits[0].point;
          handsRig.setRightTarget(hitPt.x, hitPt.y + 0.25, hitPt.z + 0.08);
          return;
        }
      }

      // 3. Check Direct 3D Drag Items
      if (st.closeupMode === 'drag_items' && st.activeDraggables?.length) {
        const enabledConfigs = st.activeDraggables;
        const enabledGroups = enabledConfigs
          .map((cfg) => draggableSlots[cfg.id]?.group)
          .filter((g): g is THREE.Group => Boolean(g && g.visible));

        let pickedSlot: DraggableSlot | null = null;
        if (enabledGroups.length > 0) {
          const hits = raycaster.intersectObjects(enabledGroups, true);
          if (hits.length > 0) {
            let obj: THREE.Object3D | null = hits[0].object;
            while (obj && obj.parent && obj.parent !== scene) obj = obj.parent;
            pickedSlot = Object.values(draggableSlots).find((s) => s.group === obj) ?? null;
          }
        }

        // Child-friendly proximity fallback on table plane (generous 0.52m hit radius)
        if (!pickedSlot) {
          const planePt = getPlanePoint(e.clientX, e.clientY, getWorkbenchSurfaceY(st));
          if (planePt) {
            let bestDist = 0.55;
            enabledConfigs.forEach((cfg) => {
              const slot = draggableSlots[cfg.id];
              if (slot && slot.group.visible) {
                const d = Math.hypot(planePt.x - slot.homePos.x, planePt.z - slot.homePos.z);
                if (d < bestDist) {
                  bestDist = d;
                  pickedSlot = slot;
                }
              }
            });
          }
        }

        if (pickedSlot) {
          activeDragSlot = pickedSlot;
          renderer.domElement.setPointerCapture(e.pointerId);
          pickedSlot.group.visible = false; // Now visually held in Lala's 3D hand!
          const cfg = enabledConfigs.find((c) => c.id === pickedSlot!.id);
          if (cfg) {
            handsRig.setHeldProp(cfg.propKind);
            if (cfg.beadColor) handsRig.setBeadColor(cfg.beadColor);
          }
          const planePt = getPlanePoint(e.clientX, e.clientY, getWorkbenchSurfaceY(st) + 0.36);
          if (planePt) {
            handsRig.setRightTarget(planePt.x, planePt.y, planePt.z);
          }
          soundEngine.playPickup();
          return;
        }
      }

      // 4. Direct 3D Gesture Interactions (Scrub, Chop, Stir, Pour, Dig, Cover, Water)
      if (
        st.closeupMode === 'scrub' ||
        st.closeupMode === 'chop' ||
        st.closeupMode === 'stir' ||
        st.closeupMode === 'pour_ladle' ||
        st.closeupMode === 'pour_blender' ||
        st.closeupMode === 'dig' ||
        st.closeupMode === 'cover' ||
        st.closeupMode === 'water'
      ) {
        renderer.domElement.setPointerCapture(e.pointerId);
        gestureDown = true;
        lastGestureClient = { x: e.clientX, y: e.clientY };
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        lastGestureAngle = Math.atan2(ny, nx);
        if (handPoseRef) handPoseRef.current = { active: true, x: nx, y: ny };
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const st = stateRef.current.interiorState;
      if (st.cameraMode !== 'closeup') return;

      const rect = renderer.domElement.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));

      if (activeDragSlot) {
        const planePt = getPlanePoint(e.clientX, e.clientY, getWorkbenchSurfaceY(st) + 0.38);
        if (planePt) {
          handsRig.setRightTarget(planePt.x, planePt.y, planePt.z);
        }
        if (handPoseRef) handPoseRef.current = { active: true, x: nx, y: ny };
        return;
      }

      if (brushDown && st.closeupMode === 'paint_brush' && paperMesh) {
        _ndcVec.set(nx, -ny);
        raycaster.setFromCamera(_ndcVec, camera);
        const hits = raycaster.intersectObject(paperMesh, false);
        if (hits.length > 0 && hits[0].uv) {
          paintAtPaperHit(hits[0].uv, false);
          handsRig.setRightTarget(hits[0].point.x, hits[0].point.y + 0.25, hits[0].point.z + 0.08);
        }
        return;
      }

      if (gestureDown && lastGestureClient) {
        const dx = e.clientX - lastGestureClient.x;
        const dy = e.clientY - lastGestureClient.y;
        const dist = Math.hypot(dx, dy);
        lastGestureClient = { x: e.clientX, y: e.clientY };
        if (handPoseRef) handPoseRef.current = { active: true, x: nx, y: ny };

        const planePt = getPlanePoint(e.clientX, e.clientY, getWorkbenchSurfaceY(st) + 0.28);
        if (planePt) {
          handsRig.setRightTarget(planePt.x, planePt.y, planePt.z);
        }

        if (st.closeupMode === 'chop') {
          if (dy < -3) chopDir = 'up';
          else if (dy > 3 && chopDir === 'up') {
            chopAccum += dy;
            if (chopAccum >= 22) {
              chopAccum = 0;
              chopDir = 'down';
              emitEvent({ type: 'chop_stroke' });
            }
          }
        } else if (st.closeupMode === 'stir') {
          const ang = Math.atan2(ny, nx);
          const prevAng = lastGestureAngle ?? ang;
          let dAng = ang - prevAng;
          while (dAng > Math.PI) dAng -= Math.PI * 2;
          while (dAng < -Math.PI) dAng += Math.PI * 2;
          lastGestureAngle = ang;
          if (Math.abs(dAng) < 1.2 && Math.hypot(nx, ny) > 0.08) {
            emitEvent({
              type: 'gesture_progress',
              mode: 'stir',
              deltaPct: (Math.abs(dAng) / (Math.PI * 2)) * 42,
            });
          }
        } else if (dist > 2) {
          emitEvent({
            type: 'gesture_progress',
            mode: st.closeupMode ?? 'scrub',
            deltaPct: dist * 0.2,
          });
        }
        return;
      }

      if (st.closeupMode === 'paint_stamp' || st.closeupMode === 'paint_brush') {
        const planePt = getPlanePoint(e.clientX, e.clientY, 1.18);
        if (planePt) {
          handsRig.setRightTarget(planePt.x, planePt.y, planePt.z);
        }
      }

      // Hover label feedback for 3D draggable items
      if (st.closeupMode === 'drag_items' && st.activeDraggables?.length) {
        const planePt = getPlanePoint(e.clientX, e.clientY, getWorkbenchSurfaceY(st));
        let foundLabel: string | null = null;
        if (planePt) {
          let bestDist = 0.45;
          st.activeDraggables.forEach((cfg) => {
            const sl = draggableSlots[cfg.id];
            if (sl && sl.group.visible) {
              const d = Math.hypot(planePt.x - sl.homePos.x, planePt.z - sl.homePos.z);
              if (d < bestDist) {
                bestDist = d;
                foundLabel = sl.label;
              }
            }
          });
        }
        renderer.domElement.style.cursor = foundLabel ? 'grab' : 'default';
        setHoveredItemLabel((prev) => (prev !== foundLabel ? foundLabel : prev));
      } else {
        renderer.domElement.style.cursor = st.closeupMode !== 'none' ? 'pointer' : 'default';
        setHoveredItemLabel((prev) => (prev !== null ? null : prev));
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const st = stateRef.current.interiorState;

      if (activeHoldTargetId) {
        emitEvent({ type: 'hold_change', targetId: activeHoldTargetId, held: false });
        activeHoldTargetId = null;
      }

      if (brushDown) {
        brushDown = false;
        lastBrushUv = null;
        emitEvent({ type: 'paint_brush', count: (st.paintStrokeCount ?? 0) + 1 });
      }

      if (gestureDown) {
        gestureDown = false;
        lastGestureClient = null;
        lastGestureAngle = null;
        if (handPoseRef) handPoseRef.current = { active: false, x: 0, y: 0 };
      }

      if (activeDragSlot) {
        const slot = activeDragSlot;
        activeDragSlot = null;
        if (handPoseRef) handPoseRef.current = { active: false, x: 0, y: 0 };

        const cfg = st.activeDraggables?.find((c) => c.id === slot.id);
        const dropPt = getPlanePoint(e.clientX, e.clientY, getWorkbenchSurfaceY(st) + 0.25);

        let matchedTargetId: string | null = null;
        if (cfg && dropPt) {
          if (cfg.targetId === 'any_paint_bowl') {
            for (const pb of paintBowlMeshes) {
              const dz = dropZones[`paintBowl_${pb.hex}`];
              if (dz && Math.hypot(dropPt.x - dz.pos.x, dropPt.z - dz.pos.z) <= dz.radius + 0.35) {
                matchedTargetId = `paintBowl_${pb.hex}`;
                break;
              }
            }
          } else {
            const dz = dropZones[cfg.targetId];
            if (dz && Math.hypot(dropPt.x - dz.pos.x, dropPt.z - dz.pos.z) <= dz.radius + 0.35) {
              matchedTargetId = dz.id;
            }
          }
        }

        if (matchedTargetId && cfg) {
          const dz = dropZones[matchedTargetId];
          if (dz) {
            spawnDropSplash(
              dz.pos.x,
              dz.pos.y - 0.15,
              dz.pos.z,
              cfg.propKind,
              cfg.beadColor ? new THREE.Color(cfg.beadColor).getHex() : 0x38bdf8
            );
          }
          handsRig.setHeldProp('none');
          emitEvent({ type: 'drop', itemId: slot.id, targetId: matchedTargetId });
        } else {
          slot.group.visible = true;
          handsRig.setHeldProp('none');
          soundEngine.playGentleError();
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);

    // Track sync snapshots
    let lastPrepKey = '';
    let lastSinkVeg: ExtendedVeggieId | null | undefined = undefined;
    let lastSliceCount = -1;
    let lastBoardVeg: ExtendedVeggieId | null | undefined = undefined;
    let lastPotKey = '';
    let lastBlenderKey = '';
    let lastBeadKey = '';
    let lastSeedKind: ExtendedVeggieId | undefined = undefined;
    let lastPlantStage = -1;

    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onResize = () => {
      const nw = container.clientWidth || window.innerWidth;
      const nh = container.clientHeight || window.innerHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastNearRack: StoreRackId | null = null;
    let lastNearStation: StationId | null = null;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.elapsedTime;
      const {
        interiorState: st,
        onNearStationChange: notifyStation,
        onNearRackChange: notifyRack,
      } = stateRef.current;

      const isCloseup = st.cameraMode === 'closeup';
      const isShowcase = st.cameraMode === 'showcase';

      // 1. Toggle Full Lala vs Cooking-Mama Hands
      lala.root.visible = !isCloseup;
      handsRig.root.visible = isCloseup;

      if (!isCloseup) {
        lala.setHeldProp(st.heldProp ?? 'none');
        if (st.basketItems) lala.setBasketContents(st.basketItems);
        if (st.stampDipped && st.stampColor) lala.setStampTint(st.stampColor);
        if (st.brushDipped && st.brushColor) lala.setBrushTint(st.brushColor);
      }

      // 2. Update Draggable 3D Slots & Drop Halos Visibility
      const activeIds = new Set((st.activeDraggables ?? []).map((d) => d.id));
      Object.values(draggableSlots).forEach((slot) => {
        const shouldShow = isCloseup && activeIds.has(slot.id) && activeDragSlot?.id !== slot.id;
        slot.enabled = activeIds.has(slot.id);
        slot.group.visible = shouldShow;
        slot.ring.visible = shouldShow;
        if (shouldShow) {
          const pulse = 0.92 + Math.sin(elapsed * 6) * 0.1;
          slot.ring.scale.setScalar(pulse);
        }
      });

      Object.values(dropZones).forEach((dz) => {
        if (!dz.ring) return;
        const activeTarget = isCloseup && st.activeDropTargetId === dz.id;
        dz.ring.visible = activeTarget;
        if (activeTarget) {
          const pulse = 1.0 + Math.sin(elapsed * 7) * 0.12;
          dz.ring.scale.setScalar(pulse);
        }
      });

      // 3. Update Falling Drop & Water Splash Animations
      for (let i = fallingAnims.length - 1; i >= 0; i--) {
        const fa = fallingAnims[i];
        fa.age += delta;
        fa.velY -= 9.5 * delta;
        fa.mesh.position.y += fa.velY * delta;
        fa.mesh.rotation.y += delta * 5;
        if (fa.mesh.position.y <= fa.targetY || fa.age > 0.45) {
          scene.remove(fa.mesh);
          fallingAnims.splice(i, 1);
        }
      }
      for (let i = splashParticles.length - 1; i >= 0; i--) {
        const sp = splashParticles[i];
        sp.age += delta;
        sp.vy -= 8.0 * delta;
        sp.mesh.position.x += sp.vx * delta;
        sp.mesh.position.y += sp.vy * delta;
        sp.mesh.position.z += sp.vz * delta;
        if (sp.age > 0.38) {
          scene.remove(sp.mesh);
          splashParticles.splice(i, 1);
        }
      }

      // 4. Lala Movement & Orientation (Room vs Showcase)
      let lalaAnim: LalaAnimationState = st.lalaHappy ? 'happy' : st.lalaAnim ?? 'idle';

      if (isShowcase) {
        // Turn Lala to face camera (+Z -> yaw = 0) so she celebrates & presents creation!
        let diff = 0 - lalaYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        lalaYaw += diff * Math.min(1, delta * 10);
      } else if (st.focusStation) {
        const sc = STATION_COORDS[st.focusStation];
        lalaPos.x = THREE.MathUtils.damp(lalaPos.x, sc.x, 7, delta);
        lalaPos.z = THREE.MathUtils.damp(lalaPos.z, sc.z + 1.15, 7, delta);
        let diff = Math.PI - lalaYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        lalaYaw += diff * Math.min(1, delta * 10);
      } else if (st.walkEnabled || st.storeWalkEnabled) {
        let ix = joystickVectorRef?.current.x ?? 0;
        let iz = joystickVectorRef?.current.y ?? 0;
        if (keys['KeyW'] || keys['ArrowUp']) iz -= 1;
        if (keys['KeyS'] || keys['ArrowDown']) iz += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) ix += 1;

        const len = Math.hypot(ix, iz);
        if (len > 0.1) {
          const nx = ix / Math.max(1, len);
          const nz = iz / Math.max(1, len);
          lalaPos.x = THREE.MathUtils.clamp(lalaPos.x + nx * 4.4 * delta, -4.5, 4.5);
          lalaPos.z = THREE.MathUtils.clamp(lalaPos.z + nz * 4.4 * delta, -1.2, 2.2);
          lalaYaw = Math.atan2(nx, nz);
          lalaAnim = 'walk';
        }

        if (st.storeWalkEnabled) {
          let near: StoreRackId | null = null;
          let best = 2.15;
          STORE_RACKS.forEach((r) => {
            const d = Math.hypot(lalaPos.x - r.x, lalaPos.z - r.z);
            if (d < best) {
              best = d;
              near = r.id;
            }
          });
          if (near !== lastNearRack) {
            lastNearRack = near;
            notifyRack?.(near);
          }
        } else if (lastNearRack !== null) {
          lastNearRack = null;
          notifyRack?.(null);
        }

        if (st.targetStation) {
          const tc = STATION_COORDS[st.targetStation];
          const d = Math.hypot(lalaPos.x - tc.x, lalaPos.z - (tc.z + 1.0));
          const reached = d <= 1.35 ? st.targetStation : null;
          if (reached !== lastNearStation) {
            lastNearStation = reached;
            notifyStation?.(reached);
          }
        } else if (lastNearStation !== null) {
          lastNearStation = null;
          notifyStation?.(null);
        }
      }

      lala.root.position.copy(lalaPos);
      lala.root.rotation.y = lalaYaw;
      lala.updateAnimation(lalaAnim, elapsed, delta, handPoseRef?.current);

      // 5. Update Cooking-Mama Hands Pose when NOT dragging a 3D item
      if (isCloseup) {
        const hp = handPoseRef?.current;
        const gx = hp?.active ? hp.x : 0;
        const gy = hp?.active ? hp.y : 0;

        let chopSwing = 0;
        let scrubWave = 0;
        let pourTilt = 0;

        if (!activeDragSlot && !brushDown) {
          if (st.heldProp && st.heldProp !== 'none') {
            handsRig.setHeldProp(st.heldProp);
            if (st.stampDipped && st.stampColor) handsRig.setStampTint(st.stampColor);
            if (st.brushDipped && st.brushColor) handsRig.setBrushTint(st.brushColor);
          } else {
            handsRig.setHeldProp('none');
          }

          if (st.focusStation === 'sink') {
            handsRig.setRightTarget(-1.15 + gx * 0.35, 1.32, -2.18 + gy * 0.25);
            handsRig.setLeftTarget(-1.45, 1.25, -2.28);
            scrubWave = hp?.active ? gx * 0.35 : Math.sin(elapsed * 8) * 0.15;
          } else if (st.focusStation === 'board') {
            handsRig.setRightTarget(1.22 + gx * 0.25, 1.36 - gy * 0.15, -2.18);
            handsRig.setLeftTarget(0.75, 1.22, -2.25);
            chopSwing = hp?.active ? gy * 0.55 : Math.sin(elapsed * 6) * 0.2;
          } else if (st.focusStation === 'stove') {
            if (st.closeupMode === 'stir') {
              const sx = hp?.active ? gx : Math.cos(elapsed * 4.5) * 0.5;
              const sy = hp?.active ? gy : Math.sin(elapsed * 4.5) * 0.5;
              handsRig.setRightTarget(3.7 + sx * 0.32, 1.72, -2.18 + sy * 0.32);
              handsRig.setLeftTarget(2.95, 1.48, -2.05);
            } else {
              handsRig.setRightTarget(3.35, 1.56, -1.75);
              handsRig.setLeftTarget(2.45, 1.35, -1.75);
            }
          } else if (st.focusStation === 'serve') {
            const sx = hp?.active ? gx : Math.sin(elapsed * 2.5) * 0.4;
            handsRig.setRightTarget(3.4 + sx * 0.65, 1.58, -0.15);
            handsRig.setLeftTarget(2.6, 1.36, 0.05);
            pourTilt = sx > 0.15 ? -0.45 : 0;
          } else if (st.focusStation === 'blender') {
            if (st.closeupMode === 'pour_blender') {
              handsRig.setRightTarget(3.85 + gx * 0.25, 1.88, -1.95);
              handsRig.setLeftTarget(3.0, 1.5, -2.0);
              pourTilt = -0.5;
            } else {
              handsRig.setRightTarget(3.45, 1.65, -1.65);
              handsRig.setLeftTarget(2.55, 1.42, -1.75);
            }
          } else if (st.focusStation === 'planter') {
            handsRig.setRightTarget(0.7 + gx * 0.45, 1.28, -2.1 + gy * 0.35);
            handsRig.setLeftTarget(-0.4, 1.15, -1.8);
            if (st.closeupMode === 'dig' || st.closeupMode === 'cover') {
              chopSwing = hp?.active ? gy * 0.45 : 0.1;
            } else if (st.closeupMode === 'water') {
              pourTilt = -0.45;
            }
          } else if (st.focusStation === 'cashier') {
            handsRig.setRightTarget(3.55, 1.4, 0.05);
            handsRig.setLeftTarget(2.95, 1.28, 0.05);
          } else if (house.id === 'HOUSE_MERONCE' || house.id === 'HOUSE_SENI') {
            if (st.closeupMode !== 'paint_stamp' && st.closeupMode !== 'paint_brush') {
              handsRig.setRightTarget(0.45 + gx * 0.4, 1.26, -0.85 + gy * 0.25);
            }
            handsRig.setLeftTarget(-0.75, 1.18, -1.1);
          } else if (house.id === 'HOUSE_TOKO_SAYUR') {
            handsRig.setRightTarget(0.55, 0.88, 0.55);
            handsRig.setLeftTarget(0.22, 0.88, 0.55);
          } else {
            handsRig.setRightTarget(-2.9, 1.42, -1.85);
            handsRig.setLeftTarget(-3.9, 1.35, -1.85);
          }
        }

        handsRig.update(delta, elapsed, {
          chopSwing,
          scrubWave,
          pourTilt,
          active: Boolean(activeDragSlot || gestureDown || brushDown),
        });
      }

      // 6. Target Floor Marker
      if (st.targetStation && !st.focusStation && !isCloseup && !isShowcase) {
        const tc = STATION_COORDS[st.targetStation];
        targetMarker.visible = true;
        targetMarker.position.set(tc.x, 0.05, tc.z + 1.05);
        const pulse = 1 + Math.sin(elapsed * 5) * 0.08;
        targetMarker.scale.set(pulse, 1, pulse);
      } else {
        targetMarker.visible = false;
      }

      // 7. Sync Prep Tray, Sink, Board
      const prepList = st.basketPrepItems ?? [];
      const prepKey = prepList.join(',');
      if (prepKey !== lastPrepKey) {
        lastPrepKey = prepKey;
        while (basketPrepGroup.children.length > 0) basketPrepGroup.remove(basketPrepGroup.children[0]);
        prepList.forEach((v, idx) => {
          const m = createSmallVeggieProp(v);
          m.scale.setScalar(0.55);
          m.position.set(((idx % 2) - 0.5) * 0.34, 0, Math.floor(idx / 2) * 0.34 - 0.16);
          basketPrepGroup.add(m);
        });
      }

      if (st.sinkVeggie !== lastSinkVeg) {
        lastSinkVeg = st.sinkVeggie;
        for (let i = sinkVeggieAnchor.children.length - 1; i >= 0; i--) {
          if (sinkVeggieAnchor.children[i].userData.isVegMesh) {
            sinkVeggieAnchor.remove(sinkVeggieAnchor.children[i]);
          }
        }
        if (st.sinkVeggie) {
          const vm = createSmallVeggieProp(st.sinkVeggie);
          vm.userData.isVegMesh = true;
          vm.scale.setScalar(0.95);
          sinkVeggieAnchor.add(vm);
        }
      }
      const dirtRatio = st.dirtAmount ?? 1;
      dirtCubes.forEach((dc, idx) => {
        dc.visible = Boolean(st.sinkVeggie) && dirtRatio > idx / dirtCubes.length;
        dc.scale.setScalar(Math.max(0.2, dirtRatio));
      });
      waterDrops.forEach((drop, idx) => {
        drop.visible = Boolean(st.waterRunning);
        if (st.waterRunning) {
          const cyc = (elapsed * 2.2 + idx * 0.25) % 1;
          drop.position.y = 1.52 - cyc * 0.5;
        }
      });
      soapFoamCubes.forEach((fm, idx) => {
        const showFoam = Boolean(st.waterRunning) && Boolean(st.sinkVeggie) && dirtRatio < 0.96;
        fm.visible = showFoam;
        if (showFoam) {
          fm.position.y = 0.2 + Math.abs(Math.sin(elapsed * 7 + idx)) * 0.16;
          fm.scale.setScalar(0.8 + Math.sin(elapsed * 5 + idx) * 0.3);
        }
      });

      const scCount = st.sliceCount ?? 0;
      if (st.boardVeggie !== lastBoardVeg || scCount !== lastSliceCount) {
        lastBoardVeg = st.boardVeggie;
        lastSliceCount = scCount;
        while (boardSlicesGroup.children.length > 0) boardSlicesGroup.remove(boardSlicesGroup.children[0]);
        if (st.boardVeggie) {
          if (scCount === 0) {
            const whole = createSmallVeggieProp(st.boardVeggie);
            whole.scale.setScalar(1.02);
            boardSlicesGroup.add(whole);
          } else {
            boardSlicesGroup.add(createVoxelSlicePieces(st.boardVeggie, scCount));
          }
        }
      }

      // 8. Sync Stove, Big Pot Contents, Knob, Flames, Bubbles, Steam & Serving Bowl
      const potList = st.inPotVeggies ?? [];
      const potKey = potList.join(',');
      if (potKey !== lastPotKey) {
        lastPotKey = potKey;
        while (potContentsGroup.children.length > 0) potContentsGroup.remove(potContentsGroup.children[0]);
        potList.forEach((v, idx) => {
          const m = createVoxelSlicePieces(v, 2);
          m.scale.setScalar(0.68);
          m.position.set((idx - 1) * 0.26, 0, idx % 2 === 0 ? -0.18 : 0.18);
          potContentsGroup.add(m);
        });
      }
      if (st.potBoiling) {
        potContentsGroup.rotation.y = elapsed * 1.4;
      }
      if (stoveKnobMesh) {
        stoveKnobMesh.visible = st.focusStation === 'stove';
        (stoveKnobMesh.material as THREE.MeshStandardMaterial).color.setHex(
          st.stoveOn ? 0x22c55e : 0xef4444
        );
      }
      flameCubes.forEach((fl, idx) => {
        fl.visible = Boolean(st.stoveOn);
        if (st.stoveOn) fl.scale.y = 0.8 + Math.sin(elapsed * 14 + idx) * 0.35;
      });
      if (brothMesh) {
        const bMat = brothMesh.material as THREE.MeshStandardMaterial;
        if (st.soupReady) bMat.color.setHex(0xf97316);
        else if (potList.length > 0) bMat.color.setHex(0xfdba74);
        else bMat.color.setHex(0x7dd3fc);
      }
      boilingBubbles.forEach((b, idx) => {
        b.visible = Boolean(st.potBoiling);
        if (st.potBoiling) {
          const cyc = (elapsed * 3.2 + idx * 0.19) % 1;
          b.position.y = 1.54 + cyc * 0.18;
          b.scale.setScalar(0.6 + cyc * 0.6);
        }
      });
      spoonGroup.visible = st.lalaAnim === 'stir';
      if (spoonGroup.visible) {
        const gx = handPoseRef?.current.active ? handPoseRef.current.x : Math.cos(elapsed * 5);
        const gy = handPoseRef?.current.active ? handPoseRef.current.y : Math.sin(elapsed * 5);
        spoonGroup.position.set(3.7 + gx * 0.25, 1.55, -2.25 + gy * 0.25);
        spoonGroup.rotation.y = elapsed * 4;
      }
      steamSpheres.forEach((s, idx) => {
        s.visible = Boolean(st.potBoiling);
        if (st.potBoiling) {
          const cyc = (elapsed * 0.9 + idx * 0.3) % 1;
          s.position.y = 1.7 + cyc * 0.9;
        }
      });
      if (servePotSoupMesh) {
        const leftRatio = Math.max(0.25, 1 - (st.serveProgress ?? 0) / 130);
        servePotSoupMesh.scale.set(1, leftRatio, 1);
      }
      if (serveSoupFill) {
        const spPct = st.serveProgress ?? (st.soupServed ? 100 : 0);
        serveSoupFill.visible = spPct > 4 || Boolean(st.soupServed);
        const fillRatio = Math.max(0.25, Math.min(1, spPct / 100));
        serveSoupFill.scale.set(fillRatio, 1, fillRatio);
      }
      if (servePourStream) {
        servePourStream.visible =
          st.focusStation === 'serve' && !st.soupServed && Boolean(handPoseRef?.current.active);
      }

      // 9. Sync Jus Segar Blender
      const bList = st.inBlenderVeggies ?? [];
      const bKey = `${bList.join(',')}:${Boolean(st.juiceReady)}`;
      if (bKey !== lastBlenderKey) {
        lastBlenderKey = bKey;
        while (blenderVeggieGroup.children.length > 0) blenderVeggieGroup.remove(blenderVeggieGroup.children[0]);
        if (!st.juiceReady) {
          bList.forEach((v, idx) => {
            const chunk = createSmallVeggieProp(v);
            chunk.scale.setScalar(0.45);
            chunk.position.set((idx - 0.5) * 0.16, idx * 0.14, idx % 2 === 0 ? -0.06 : 0.06);
            blenderVeggieGroup.add(chunk);
          });
        }
      }
      if (blenderLid) blenderLid.visible = Boolean(st.blenderLidClosed);
      if (blenderPowerBtn) {
        blenderPowerBtn.visible = st.focusStation === 'blender' && Boolean(st.blenderLidClosed) && !st.juiceReady;
      }
      if (blenderBlade && st.blenderSpinning) blenderBlade.rotation.y += delta * 26;
      if (blenderLiquid) {
        blenderLiquid.visible = Boolean(st.juiceReady) || Boolean(st.blenderSpinning);
        if (st.juiceColor) (blenderLiquid.material as THREE.MeshStandardMaterial).color.set(st.juiceColor);
        blenderLiquid.scale.y = st.juiceReady ? 1.0 : 0.55;
      }
      if (blenderPourStream) {
        blenderPourStream.visible =
          st.lalaAnim === 'pour' && (Boolean(handPoseRef?.current.active) || Boolean(st.juicePourProgress));
        if (st.juiceColor) (blenderPourStream.material as THREE.MeshStandardMaterial).color.set(st.juiceColor);
      }
      if (blenderGlassCup) {
        const cupJuice = blenderGlassCup.getObjectByName('cupJuice') as THREE.Mesh | undefined;
        const jp = st.juicePourProgress ?? (st.juicePoured ? 100 : 0);
        if (cupJuice) {
          cupJuice.visible = jp > 4 || Boolean(st.juicePoured);
          const ratio = Math.max(0.15, Math.min(1, jp / 100));
          cupJuice.scale.y = ratio;
          cupJuice.position.y = 0.06 + ratio * 0.2;
          if (st.juiceColor) (cupJuice.material as THREE.MeshStandardMaterial).color.set(st.juiceColor);
        }
        if (garnishStraw) garnishStraw.visible = Boolean(st.juicePoured) && st.juiceGarnish === 'Sedotan Warna';
        if (garnishOrange) garnishOrange.visible = Boolean(st.juicePoured) && st.juiceGarnish === 'Irisan Jeruk';
        if (garnishUmbrella) garnishUmbrella.visible = Boolean(st.juicePoured) && st.juiceGarnish === 'Payung Mini';
      }

      // 10. Sync Meronce 3D Beads
      const beadItems = st.beadItems;
      const beads = st.beadColors ?? [];
      const beadKey = beadItems ? beadItems.map((b) => `${b.shape}:${b.hex}:${b.size}`).join(',') : beads.join(',');
      if (beadKey !== lastBeadKey) {
        lastBeadKey = beadKey;
        while (beadTrackGroup.children.length > 0) beadTrackGroup.remove(beadTrackGroup.children[0]);
        if (beadItems && beadItems.length > 0) {
          beadItems.forEach((bItem, idx) => {
            const bm = createVoxelBeadProp(bItem.shape, bItem.hex, bItem.size);
            bm.position.set(idx * 0.38, 0, Math.sin(idx * 0.5) * 0.05);
            beadTrackGroup.add(bm);
          });
        }
      }
      if (cordTipHoleMesh) {
        cordTipHoleMesh.rotation.z = elapsed * 1.4;
      }

      // 11. Sync Cashier Coin & Kebun Menanam Props
      if (cashierCoinMesh) cashierCoinMesh.visible = Boolean(st.cashierPaid);

      if (trayToolVisuals['shovel']) {
        trayToolVisuals['shovel'].visible = Boolean(st.toolsPicked?.includes('shovel'));
      }
      if (trayToolVisuals['wateringCan']) {
        trayToolVisuals['wateringCan'].visible = Boolean(st.toolsPicked?.includes('wateringCan'));
      }
      if (sunOrbMesh) {
        sunOrbMesh.visible = st.closeupMode === 'tap_sun';
        if (sunOrbMesh.visible) {
          sunOrbMesh.rotation.y = elapsed * 1.6;
          const sc = 1 + Math.sin(elapsed * 5) * 0.12;
          sunOrbMesh.scale.setScalar(sc);
        }
      }
      if (soilTopMesh) {
        (soilTopMesh.material as THREE.MeshStandardMaterial).color.setHex(st.soilWet ? 0x6b4423 : 0xffffff);
      }
      if (soilHoleMesh) {
        soilHoleMesh.visible = Boolean(st.holeDug);
        const holeScale = st.digProgress ? Math.max(0.35, Math.min(1.1, st.digProgress / 100)) : 1;
        soilHoleMesh.scale.set(holeScale, 1, holeScale);
      }
      if (plantMeshGroup) {
        const stage = st.plantStage ?? 0;
        const activeSeed = st.seedKind ?? 'wortel';
        if (activeSeed !== lastSeedKind || stage !== lastPlantStage) {
          if (activeSeed !== lastSeedKind && draggableSlots['ripe_harvest']) {
            const rSlot = draggableSlots['ripe_harvest'];
            while (rSlot.group.children.length > 0) rSlot.group.remove(rSlot.group.children[0]);
            const freshVeggie = createSmallVeggieProp(activeSeed);
            freshVeggie.scale.setScalar(1.35);
            rSlot.group.add(freshVeggie);
          }
          lastSeedKind = activeSeed;
          lastPlantStage = stage;
          while (plantMeshGroup.children.length > 0) plantMeshGroup.remove(plantMeshGroup.children[0]);
          if (stage >= 1 && stage < 5) {
            plantMeshGroup.add(createVoxelPlantStageProp(activeSeed, stage));
          }
        }
        // Stage 5 is handled by draggable ripe_harvest slot when HARVEST, or static plantStageProp during GROW!
        if (stage === 5 && !activeIds.has('ripe_harvest') && plantMeshGroup.children.length === 0) {
          plantMeshGroup.add(createVoxelPlantStageProp(activeSeed, 5));
        }
        plantMeshGroup.visible = stage >= 1 && !(stage === 5 && activeIds.has('ripe_harvest'));
      }
      plantWaterDrops.forEach((drop, idx) => {
        drop.visible = Boolean(st.isWatering);
        if (st.isWatering) {
          const cyc = (elapsed * 2.4 + idx * 0.22) % 1;
          drop.position.y = 1.65 - cyc * 0.9;
        }
      });

      // 12. Cooking-Mama Overhead Close-Up Camera Choreography (NEVER behind Lala's back!)
      if (isShowcase) {
        _camPosVec.set(lalaPos.x + 0.35, 1.85, lalaPos.z + 2.25);
        _camTargetVec.set(lalaPos.x, 1.15, lalaPos.z);
      } else if (isCloseup) {
        if (house.id === 'HOUSE_MERONCE' || house.id === 'HOUSE_SENI') {
          _camPosVec.set(0.05, 2.95, 0.22);
          _camTargetVec.set(0.05, 0.85, -1.32);
        } else if (house.id === 'HOUSE_TOKO_SAYUR' && st.focusStation !== 'cashier') {
          _camPosVec.set(0, 2.35, 2.25);
          _camTargetVec.set(0, 0.55, 0.45);
        } else {
          const fc = STATION_COORDS[st.focusStation ?? 'basket'];
          if (st.focusStation === 'stove') {
            _camPosVec.set(3.05, 3.45, -0.58);
            _camTargetVec.set(3.05, 1.08, -2.25);
          } else if (st.focusStation === 'blender') {
            _camPosVec.set(3.25, 3.45, -0.52);
            _camTargetVec.set(3.25, 1.15, -2.18);
          } else if (st.focusStation === 'serve') {
            _camPosVec.set(3.4, 3.15, 1.15);
            _camTargetVec.set(3.4, 1.0, -0.2);
          } else if (st.focusStation === 'planter') {
            _camPosVec.set(0.6, 3.35, -0.45);
            _camTargetVec.set(0.6, 0.72, -2.15);
          } else if (st.focusStation === 'cashier') {
            _camPosVec.set(3.55, 2.95, 1.05);
            _camTargetVec.set(3.55, 0.98, -0.32);
          } else {
            _camPosVec.set(fc.x, 3.05, fc.z + 1.45);
            _camTargetVec.set(fc.x, 1.02, fc.z - 0.12);
          }
        }
      } else {
        _camPosVec.set(lalaPos.x * 0.35, 3.25, 6.25);
        _camTargetVec.set(lalaPos.x * 0.35, 1.1, -1.2);
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPosVec.x, 6.5, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPosVec.y, 6.5, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPosVec.z, 6.5, delta);
      camera.lookAt(_camTargetVec);

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) {
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      textures.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [house]);

  return (
    <Interior3DContext.Provider value={contextValue.current}>
      <div className="fixed inset-0 z-40 bg-amber-50 flex flex-col">
        <div ref={mountRef} className="fixed inset-0 w-full h-full z-0" />

        {/* Top Interior Header with KELUAR Button */}
        <div className="relative z-30 flex items-center justify-between gap-3 px-4 sm:px-6 pt-3 pointer-events-none">
          <div className="flex items-center gap-2.5 bg-white/95 rounded-2xl border-2 border-amber-400 shadow-md px-4 py-2 pointer-events-auto">
            <span className="font-display font-bold text-base sm:text-xl text-slate-900">
              {house.name}
            </span>
            {badgeEarned && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-emerald-100 text-emerald-800 font-display font-bold text-xs">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{house.badgeName}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="hidden sm:inline-flex items-center gap-1.5 bg-white/95 rounded-2xl border-2 border-amber-300 shadow-md px-3.5 py-2 font-display font-bold text-sm text-amber-900">
              <Award className="w-4 h-4 text-amber-500" />
              <span>Lencana: {house.badgeName}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playPop();
                onExit();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-rose-500 hover:bg-rose-400 active:translate-y-0.5 text-white font-display font-bold text-base border-b-4 border-rose-700 shadow-lg cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-5 h-5" />
              <span>KELUAR</span>
            </button>
          </div>
        </div>

        {/* Floating Hover Tooltip when hovering a 3D draggable item */}
        {hoveredItemLabel && (
          <div className="pointer-events-none fixed bottom-24 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-xl bg-slate-900/90 text-white font-display font-bold text-sm shadow-lg border-2 border-amber-400">
            Seret {hoveredItemLabel}!
          </div>
        )}

        {/* Activity Overlay: 100% transparent center so 3D canvas handles direct drags & taps */}
        <div className="relative z-20 flex-1 flex flex-col justify-between gap-2 p-2.5 sm:p-4 pointer-events-none overflow-hidden">
          {children}
        </div>
      </div>
    </Interior3DContext.Provider>
  );
};
