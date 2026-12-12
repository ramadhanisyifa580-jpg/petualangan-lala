import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { VeggieId, VEGGIES_META } from '../types/game';
import { createLalaCharacter } from '../three/models/LalaModel';
import { createIbuNpc, createSmallVeggieProp } from '../three/models/VeggiesAndNpcModels';
import { createProceduralTextures } from '../three/proceduralTextures';
import { VeggieIconSvg } from './VeggieBadgeSvg';
import { soundEngine } from '../utils/soundEngine';

interface Kitchen3DStageProps {
  onCompleteKitchen: () => void;
}

const COOK_VEGGIES: VeggieId[] = ['wortel', 'bayam', 'tomat', 'brokoli'];

export const Kitchen3DStage: React.FC<Kitchen3DStageProps> = ({ onCompleteKitchen }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [inPot, setInPot] = useState<VeggieId[]>([]);
  const [cooked, setCooked] = useState(false);

  const inPotRef = useRef<VeggieId[]>([]);
  const cookedRef = useRef(false);
  const dropAnimTriggerRef = useRef<VeggieId | null>(null);

  const handleAddVeggie = (id: VeggieId) => {
    if (inPot.includes(id) || cooked) return;
    soundEngine.playSplash();
    const next = [...inPot, id];
    setInPot(next);
    inPotRef.current = next;
    dropAnimTriggerRef.current = id;

    if (next.length === COOK_VEGGIES.length) {
      window.setTimeout(() => {
        soundEngine.playFanfare();
        setCooked(true);
        cookedRef.current = true;
        soundEngine.speak(
          'Hore! Kita berhasil membuat sup sayuran! Ternyata makan sayur itu menyenangkan. Yuk, teman-teman, kita rajin makan sayur agar tubuh sehat!'
        );
      }, 850);
    }
  };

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
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfff3db);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 60);
    camera.position.set(0, 3.2, 6.2);
    camera.lookAt(0, 1.35, 0);

    scene.add(new THREE.HemisphereLight(0xfff8e7, 0xd4a373, 1.0));
    const key = new THREE.DirectionalLight(0xfff1d0, 1.4);
    key.position.set(4, 7, 5);
    key.castShadow = !isSoftwareGl;
    scene.add(key);

    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

    // Kitchen Floor & Warm Wall + Window
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 12),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.75 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 8),
      new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.85 })
    );
    wall.position.set(0, 4, -3.5);
    scene.add(wall);

    // Kitchen Counter
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 1.1, 1.8),
      new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.65 })
    );
    counter.position.set(0, 0.55, 0.2);
    counter.castShadow = true;
    counter.receiveShadow = true;
    scene.add(counter);

    // Big Shiny 3D Voxel Soup Pot on Counter
    const potGroup = new THREE.Group();
    potGroup.position.set(0, 1.1, 0.2);
    scene.add(potGroup);

    const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.65 });
    const potBody = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.92, 1.65), steelMat);
    potBody.position.y = 0.46;
    potBody.castShadow = true;
    potGroup.add(potBody);

    const potHandleL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.5), steelMat);
    potHandleL.position.set(-0.92, 0.7, 0);
    const potHandleR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.5), steelMat);
    potHandleR.position.set(0.92, 0.7, 0);
    potGroup.add(potHandleL, potHandleR);

    const broth = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.08, 1.42),
      new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.3 })
    );
    broth.position.y = 0.91;
    potGroup.add(broth);

    // Floating voxel veggies inside the pot
    const potVeggies: Record<VeggieId, THREE.Group> = {
      wortel: createSmallVeggieProp('wortel'),
      bayam: createSmallVeggieProp('bayam'),
      tomat: createSmallVeggieProp('tomat'),
      brokoli: createSmallVeggieProp('brokoli'),
    };
    const offsets: Record<VeggieId, [number, number]> = {
      wortel: [-0.32, -0.2],
      bayam: [0.32, -0.2],
      tomat: [-0.28, 0.28],
      brokoli: [0.3, 0.26],
    };
    COOK_VEGGIES.forEach((id) => {
      const m = potVeggies[id];
      m.visible = false;
      m.scale.setScalar(0.62);
      m.position.set(offsets[id][0], 0.92, offsets[id][1]);
      potGroup.add(m);
    });

    // 3D Voxel Steam Cubes
    const steamMeshes: THREE.Mesh[] = [];
    const steamMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.7,
      roughness: 0.9,
    });
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), steamMat);
      s.position.set((i - 2.5) * 0.22, 1.2 + i * 0.25, 0);
      potGroup.add(s);
      steamMeshes.push(s);
    }

    // Lala (Left) & Ibu (Right)
    const lala = createLalaCharacter(textures.contactShadow);
    lala.root.position.set(-2.2, 0, -0.4);
    lala.root.rotation.y = 0.45;
    scene.add(lala.root);

    const ibu = createIbuNpc();
    ibu.position.set(2.2, 0, -0.4);
    ibu.rotation.y = -0.45;
    scene.add(ibu);

    // Drop animation tracker
    let activeDrop: { id: VeggieId; t: number } | null = null;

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

      if (dropAnimTriggerRef.current) {
        const vid = dropAnimTriggerRef.current;
        dropAnimTriggerRef.current = null;
        potVeggies[vid].visible = true;
        activeDrop = { id: vid, t: 0 };
      }

      if (activeDrop) {
        activeDrop.t += delta * 2.2;
        const p = Math.min(1, activeDrop.t);
        const m = potVeggies[activeDrop.id];
        m.position.y = 0.88 + Math.sin(p * Math.PI) * 1.6 + (1 - p) * 0.8;
        if (p >= 1) {
          m.position.y = 0.88;
          activeDrop = null;
        }
      }

      // Gently bob veggies in pot
      COOK_VEGGIES.forEach((id, idx) => {
        if (potVeggies[id].visible && (!activeDrop || activeDrop.id !== id)) {
          potVeggies[id].position.y = 0.86 + Math.sin(elapsed * 3.5 + idx) * 0.04;
          potVeggies[id].rotation.y = elapsed * 0.8 + idx;
        }
      });

      // Steam rise
      const hasSteam = inPotRef.current.length > 0;
      steamMeshes.forEach((s, i) => {
        s.visible = hasSteam;
        if (hasSteam) {
          const cycle = ((elapsed * 0.9 + i * 0.35) % 1);
          s.position.y = 1.15 + cycle * 1.4;
          s.scale.setScalar(0.6 + cycle * 0.9);
        }
      });

      lala.updateAnimation(cookedRef.current ? 'happy' : 'interact', elapsed, delta);

      const ibuAnim = ibu.userData.animBody as THREE.Group | undefined;
      if (ibuAnim) {
        ibuAnim.position.y = Math.abs(Math.sin(elapsed * 2.5)) * 0.06;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
      textures.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 z-40 bg-amber-50">
      {/* 3D Kitchen Viewport */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Top Title Badge */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-2 rounded-2xl bg-white/95 border-2 border-amber-400 shadow-lg font-display font-bold text-lg sm:text-xl text-amber-950 whitespace-nowrap">
        Dapur Ibu · Memasak Sup Sayuran 3D
      </div>

      {/* Bottom Interactive Cooking Tray or Closing Dialogue */}
      {!cooked ? (
        <div className="fixed bottom-4 inset-x-3 z-50 flex justify-center">
          <div className="w-full max-w-2xl bg-white/95 rounded-3xl border-4 border-amber-400 shadow-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <p className="font-display font-bold text-base sm:text-lg text-amber-950">
                Ketuk atau seret sayuran ke atas panci untuk memasak sup!
              </p>
              <span className="font-display font-bold text-emerald-700 tabular-nums">
                {inPot.length} / 4
              </span>
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const vid = e.dataTransfer.getData('text/plain') as VeggieId;
                if (vid) handleAddVeggie(vid);
              }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-3"
            >
              {COOK_VEGGIES.map((id) => {
                const added = inPot.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    draggable={!added}
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', id)}
                    disabled={added}
                    onClick={() => handleAddVeggie(id)}
                    className={`flex flex-col items-center p-3 rounded-2xl border-b-4 transition-all cursor-pointer ${
                      added
                        ? 'bg-emerald-100 border-emerald-400 opacity-60 cursor-default'
                        : 'bg-amber-50 hover:bg-amber-100 border-amber-400 active:translate-y-0.5'
                    }`}
                  >
                    <VeggieIconSvg id={id} className="w-14 h-14" />
                    <span className="mt-1 font-display font-bold text-sm text-slate-900">
                      {added ? 'Di Panci!' : `Masukkan ${VEGGIES_META[id].name}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="fixed bottom-4 inset-x-3 z-50 flex justify-center">
          <div className="w-full max-w-2xl bg-white rounded-3xl border-4 border-emerald-500 shadow-2xl p-5 sm:p-6">
            <span className="inline-block px-4 py-1 rounded-2xl bg-emerald-500 text-white font-display font-bold text-base mb-2">
              Lala & Ibu
            </span>
            <p className="text-base sm:text-xl font-semibold text-slate-800 leading-relaxed">
              Hore! Kita berhasil membuat sup sayuran! Ternyata makan sayur itu menyenangkan. Yuk, teman-teman, kita rajin makan sayur agar tubuh sehat!
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  onCompleteKitchen();
                }}
                className="px-7 py-3 rounded-2xl bg-gradient-to-b from-amber-300 to-orange-500 hover:from-amber-200 hover:to-orange-400 text-amber-950 font-display font-bold text-lg border-b-4 border-orange-700 shadow-md cursor-pointer"
              >
                Ambil Medali Sahabat Sayuran!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
