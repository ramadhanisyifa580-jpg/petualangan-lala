import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AreaId,
  BadgeId,
  CircleCollider,
  LalaAnimationState,
  MISSION_ZONES,
  MissionZone,
  VILLAGE_HOUSES,
  VeggieId,
  VillageHouse,
  VillageHouseId,
} from '../types/game';
import { createProceduralTextures } from '../three/proceduralTextures';
import { createLalaCharacter } from '../three/models/LalaModel';
import { buildGardenWorld, WorldHandles } from '../three/models/GardenWorld';
import { soundEngine } from '../utils/soundEngine';

export interface PlayerHudSync {
  x: number;
  z: number;
  yaw: number;
  nearZone: MissionZone | null;
  nearHouse: VillageHouse | null;
}

interface GameCanvasProps {
  gateOpen: boolean;
  activeMissionId: AreaId | null;
  harvestedAreas: Record<VeggieId, boolean>;
  earnedBadges: BadgeId[];
  openHouseId: VillageHouseId | null;
  enteringHouse: VillageHouse | null;
  teleportTarget: { x: number; z: number; yaw: number; seq: number } | null;
  isDialogueOrModalOpen: boolean;
  celebratingHappy: boolean;
  joystickVectorRef: React.MutableRefObject<{ x: number; y: number }>;
  jumpSignalRef: React.MutableRefObject<boolean>;
  interactSignalRef: React.MutableRefObject<boolean>;
  resetSignal: number;
  onWorldReady: () => void;
  onPlayerSync: (sync: PlayerHudSync) => void;
  onTriggerZoneInteract: (zone: MissionZone) => void;
  onTriggerHousePrompt: (house: VillageHouse) => void;
  onContextLostChange?: (lost: boolean) => void;
}

// Pre-allocated GC-free math vectors
const _camDesired = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _moveVec = new THREE.Vector3();

function resolveCollisions(
  pos: THREE.Vector3,
  playerRadius: number,
  colliders: CircleCollider[]
) {
  // Clamp inside playable meadow boundary (covers Garden + Desa Aktivitas)
  pos.x = THREE.MathUtils.clamp(pos.x, -31.5, 57.5);
  pos.z = THREE.MathUtils.clamp(pos.z, -31.5, 31.0);

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    const dx = pos.x - c.x;
    const dz = pos.z - c.z;
    const minDist = playerRadius + c.radius;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq) || 0.001;
      const push = minDist - dist;
      pos.x += (dx / dist) * push;
      pos.z += (dz / dist) * push;
    }
  }
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  gateOpen,
  activeMissionId,
  harvestedAreas,
  earnedBadges,
  openHouseId,
  enteringHouse,
  teleportTarget,
  isDialogueOrModalOpen,
  celebratingHappy,
  joystickVectorRef,
  jumpSignalRef,
  interactSignalRef,
  resetSignal,
  onWorldReady,
  onPlayerSync,
  onTriggerZoneInteract,
  onTriggerHousePrompt,
  onContextLostChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const worldHandlesRef = useRef<WorldHandles | null>(null);
  const playerPosRef = useRef(new THREE.Vector3(0, 0, 26.2));
  const playerYawRef = useRef(Math.PI); // Facing north toward the gate (-Z)
  const playerVelYRef = useRef(0);
  const camOrbitYawRef = useRef(0);

  // Sync latest React props into refs for stable single-mount render loop
  const propsRef = useRef({
    isDialogueOrModalOpen,
    celebratingHappy,
    enteringHouse,
    onPlayerSync,
    onTriggerZoneInteract,
    onTriggerHousePrompt,
    onWorldReady,
    onContextLostChange,
  });
  propsRef.current = {
    isDialogueOrModalOpen,
    celebratingHappy,
    enteringHouse,
    onPlayerSync,
    onTriggerZoneInteract,
    onTriggerHousePrompt,
    onWorldReady,
    onContextLostChange,
  };

  // Sync gate / beacon / harvested / village states to 3D world
  useEffect(() => {
    worldHandlesRef.current?.setGateOpen(gateOpen);
  }, [gateOpen]);

  useEffect(() => {
    worldHandlesRef.current?.setActiveBeaconZone(activeMissionId);
  }, [activeMissionId]);

  useEffect(() => {
    const wh = worldHandlesRef.current;
    if (!wh) return;
    (['wortel', 'bayam', 'tomat', 'brokoli'] as VeggieId[]).forEach((v) => {
      wh.setAreaHarvested(v, harvestedAreas[v]);
    });
  }, [harvestedAreas]);

  useEffect(() => {
    worldHandlesRef.current?.village.setOpenHouse(openHouseId);
  }, [openHouseId]);

  useEffect(() => {
    worldHandlesRef.current?.village.setEarnedBadges(earnedBadges);
  }, [earnedBadges]);

  // Teleport Lala cleanly (e.g. exiting house back to front door or fast-travel)
  useEffect(() => {
    if (teleportTarget) {
      playerPosRef.current.set(teleportTarget.x, 0, teleportTarget.z);
      playerYawRef.current = teleportTarget.yaw;
      playerVelYRef.current = 0;
      camOrbitYawRef.current = 0;
    }
  }, [teleportTarget]);

  // Reset Lala position when restarting game
  useEffect(() => {
    if (resetSignal > 0) {
      playerPosRef.current.set(0, 0, 26.2);
      playerYawRef.current = Math.PI;
      playerVelYRef.current = 0;
      camOrbitYawRef.current = 0;
    }
  }, [resetSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL Guard (per Three.js skill directive)
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      propsRef.current.onContextLostChange?.(true);
    };
    const handleContextRestored = () => {
      propsRef.current.onContextLostChange?.(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // 2. Scene, Sky & Horizon Fog
    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x9ce2ff);
    scene.background = skyColor;
    scene.fog = new THREE.Fog(0x9ce2ff, 46, 118);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    // 3. Third-Person Camera
    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 160);
    camera.position.set(2.2, 4.2, 32.5);

    // 4. Warm Sun Key Light + Cool Sky Fill + Rim Light
    const hemiLight = new THREE.HemisphereLight(0xc8f0ff, 0x56a348, 0.85);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4d6, 1.55);
    sunLight.position.set(24, 34, 18);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 110;
    sunLight.shadow.camera.left = -46;
    sunLight.shadow.camera.right = 66;
    sunLight.shadow.camera.top = 42;
    sunLight.shadow.camera.bottom = -42;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xbbe9ff, 0.45);
    rimLight.position.set(-16, 12, -20);
    scene.add(rimLight);

    // 5. Procedural Textures, World & Lala
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextures(maxAniso);
    const world = buildGardenWorld(scene, textures, maxAniso);
    worldHandlesRef.current = world;

    const lala = createLalaCharacter(textures.contactShadow);
    lala.root.position.copy(playerPosRef.current);
    lala.root.rotation.y = playerYawRef.current;
    scene.add(lala.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 6. Keyboard & Drag Camera Orbit Controls
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keys[e.code] = true;
      if (e.code === 'Space') jumpSignalRef.current = true;
      if (e.code === 'KeyE') interactSignalRef.current = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);

    // Subtle drag on canvas to peek around camera yaw
    let draggingCam = false;
    let lastPointerX = 0;
    const onPointerDown = (e: PointerEvent) => {
      draggingCam = true;
      lastPointerX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingCam) return;
      const dx = e.clientX - lastPointerX;
      lastPointerX = e.clientX;
      camOrbitYawRef.current = THREE.MathUtils.clamp(
        camOrbitYawRef.current - dx * 0.004,
        -0.95,
        0.95
      );
    };
    const onPointerUp = () => {
      draggingCam = false;
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Notify parent that 3D world is ready
    propsRef.current.onWorldReady();

    // 7. Game Loop (with Software-WebGL afterDraw pacing)
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let hudSyncAccum = 0;
    let currentNearZone: MissionZone | null = null;
    let currentNearHouse: VillageHouse | null = null;
    let interactWaveTimer = 0;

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
        isDialogueOrModalOpen: pausedForUi,
        celebratingHappy: isCelebrating,
        enteringHouse: enterHouseTarget,
        onPlayerSync: syncHud,
        onTriggerZoneInteract: triggerZone,
        onTriggerHousePrompt: triggerHouse,
      } = propsRef.current;

      const pos = playerPosRef.current;
      let animState: LalaAnimationState = 'idle';

      // Scripted Walk-Into-Doorway Transition when entering a Village House
      if (enterHouseTarget) {
        const doorTargetX = enterHouseTarget.x;
        const doorTargetZ = enterHouseTarget.z + (enterHouseTarget.facingYaw === 0 ? 2.6 : -2.6);
        pos.x = THREE.MathUtils.damp(pos.x, doorTargetX, 5.5, delta);
        pos.z = THREE.MathUtils.damp(pos.z, doorTargetZ, 5.5, delta);
        const dirAngle = Math.atan2(doorTargetX - pos.x, doorTargetZ - pos.z);
        playerYawRef.current = dirAngle;
        animState = 'walk';
      } else if (!pausedForUi) {
        let inputX = joystickVectorRef.current.x;
        let inputZ = joystickVectorRef.current.y;

        if (keys['KeyW'] || keys['ArrowUp']) inputZ -= 1;
        if (keys['KeyS'] || keys['ArrowDown']) inputZ += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) inputX -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) inputX += 1;

        const inputLen = Math.hypot(inputX, inputZ);
        if (inputLen > 0.08) {
          const normX = inputX / Math.max(1, inputLen);
          const normZ = inputZ / Math.max(1, inputLen);

          const cosO = Math.cos(camOrbitYawRef.current);
          const sinO = Math.sin(camOrbitYawRef.current);
          _moveVec.set(
            normX * cosO + normZ * sinO,
            0,
            -normX * sinO + normZ * cosO
          );

          const speed = inputLen > 0.85 ? 7.6 : 5.6;
          pos.x += _moveVec.x * speed * delta;
          pos.z += _moveVec.z * speed * delta;

          const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
          let diff = targetYaw - playerYawRef.current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          playerYawRef.current += diff * Math.min(1, delta * 12);

          animState = inputLen > 0.85 ? 'run' : 'walk';
        }

        // Jump Physics
        if (jumpSignalRef.current) {
          jumpSignalRef.current = false;
          if (pos.y <= 0.02) {
            playerVelYRef.current = 8.4;
            soundEngine.playJump();
          }
        }
        pos.y += playerVelYRef.current * delta;
        playerVelYRef.current -= 22.0 * delta;
        if (pos.y <= 0) {
          pos.y = 0;
          playerVelYRef.current = 0;
        }
        if (pos.y > 0.12) {
          animState = 'jump';
        }

        resolveCollisions(pos, 0.52, world.colliders);
      } else {
        jumpSignalRef.current = false;
        if (pos.y > 0) {
          pos.y = Math.max(0, pos.y - 6 * delta);
        }
      }

      // Check Proximity to Nearest Garden Mission Zone
      let foundZone: MissionZone | null = null;
      let bestDist = Infinity;
      for (let i = 0; i < MISSION_ZONES.length; i++) {
        const z = MISSION_ZONES[i];
        const dist = Math.hypot(pos.x - z.x, pos.z - z.z);
        if (dist <= z.interactRadius && dist < bestDist) {
          bestDist = dist;
          foundZone = z;
        }
      }
      currentNearZone = foundZone;

      // Check Proximity to Nearest Desa Aktivitas House Door
      let foundHouse: VillageHouse | null = null;
      let bestHouseDist = Infinity;
      for (let i = 0; i < VILLAGE_HOUSES.length; i++) {
        const h = VILLAGE_HOUSES[i];
        const dist = Math.hypot(pos.x - h.doorX, pos.z - h.doorZ);
        if (dist <= h.interactRadius && dist < bestHouseDist) {
          bestHouseDist = dist;
          foundHouse = h;
        }
      }
      currentNearHouse = foundHouse;

      // Handle Interact Signal (E key or Interact button)
      if (interactSignalRef.current) {
        interactSignalRef.current = false;
        if (!pausedForUi && !enterHouseTarget) {
          if (currentNearHouse) {
            interactWaveTimer = 0.6;
            triggerHouse(currentNearHouse);
          } else if (currentNearZone) {
            interactWaveTimer = 0.7;
            triggerZone(currentNearZone);
          }
        }
      }

      if (interactWaveTimer > 0) {
        interactWaveTimer -= delta;
        animState = 'interact';
      }
      if (isCelebrating) {
        animState = 'happy';
      }

      // Update Lala Transform & Skeletal Pose
      lala.root.position.copy(pos);
      lala.root.rotation.y = playerYawRef.current;
      lala.updateAnimation(animState, elapsed, delta);

      // Update Living Garden & Village World
      world.updateWorld(elapsed, delta, pos);

      // Smooth Third-Person Camera (or smooth glide toward doorway when entering)
      if (enterHouseTarget) {
        const frontSign = enterHouseTarget.facingYaw === 0 ? 1 : -1;
        _camDesired.set(
          enterHouseTarget.doorX,
          2.1,
          enterHouseTarget.doorZ + frontSign * 2.2
        );
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesired.x, 5.0, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesired.y, 5.0, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesired.z, 5.0, delta);
        _camTarget.set(enterHouseTarget.x, 1.6, enterHouseTarget.z);
        camera.lookAt(_camTarget);
      } else {
        const camDist = 6.6;
        const camHeight = 3.5;
        const sideOffset = 1.15;
        const sinC = Math.sin(camOrbitYawRef.current);
        const cosC = Math.cos(camOrbitYawRef.current);

        _camDesired.set(
          pos.x + sinC * camDist + cosC * sideOffset,
          pos.y + camHeight,
          pos.z + cosC * camDist - sinC * sideOffset
        );

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesired.x, 6.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesired.y, 6.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesired.z, 6.5, delta);

        _camTarget.set(pos.x, pos.y + 1.35, pos.z);
        camera.lookAt(_camTarget);
      }

      // Throttled HUD Sync (Minimap + Proximity Banner ~12Hz)
      hudSyncAccum += delta;
      if (hudSyncAccum >= 0.08) {
        hudSyncAccum = 0;
        syncHud({
          x: pos.x,
          z: pos.z,
          yaw: playerYawRef.current,
          nearZone: currentNearZone,
          nearHouse: currentNearHouse,
        });
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);

      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });

      world.village.dispose();
      textures.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="fixed inset-0 w-full h-full z-0 touch-none" />;
};
