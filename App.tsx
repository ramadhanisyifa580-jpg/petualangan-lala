import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Sparkles } from 'lucide-react';
import {
  AreaId,
  BadgeId,
  DialoguePayload,
  HandActivityPose,
  HarvestCounts,
  MISSION_ZONES,
  MissionZone,
  VeggieId,
  VillageHouse,
  VillageHouseId,
} from './types/game';
import { GameCanvas, PlayerHudSync } from './components/GameCanvas';
import { AdventureHud } from './components/AdventureHud';
import { TouchControls } from './components/VirtualJoystick';
import { AreaMiniGames } from './components/AreaMiniGames';
import { Kitchen3DStage } from './components/Kitchen3DStage';
import { StarBurst } from './components/StarBurst';
import { VictoryModal } from './components/VictoryModal';
import {
  HouseInteriorShell,
  InteriorStateSync,
  StationId,
  StoreRackId,
} from './components/village/HouseInteriorShell';
import {
  DapurSehatActivity,
  JusSegarActivity,
  MeronceActivity,
} from './components/village/ActivitiesPartOne';
import {
  KebunMenanamActivity,
  SeniKreativitasActivity,
  TokoSayurActivity,
} from './components/village/ActivitiesPartTwo';
import { soundEngine } from './utils/soundEngine';

const INITIAL_HARVEST: HarvestCounts = {
  wortel: 0,
  bayam: 0,
  tomat: 0,
  brokoli: 0,
};

const STORAGE_PROGRESS_KEY = 'lala_3d_adventure_progress_v1';

export default function App() {
  const [worldReady, setWorldReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const [hasStarted, setHasStarted] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);
  const [completedAreas, setCompletedAreas] = useState<AreaId[]>([]);
  const [harvest, setHarvest] = useState<HarvestCounts>(INITIAL_HARVEST);
  const [earnedBadges, setEarnedBadges] = useState<BadgeId[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_PROGRESS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.earnedBadges)) return parsed.earnedBadges;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [dialogue, setDialogue] = useState<DialoguePayload | null>(null);
  const [activeMiniGameArea, setActiveMiniGameArea] = useState<
    Exclude<AreaId, 'AREA_1_GATE' | 'AREA_6_KITCHEN'> | null
  >(null);
  const [inKitchen3D, setInKitchen3D] = useState(false);
  const [showVictory, setShowVictory] = useState(false);

  // Desa Aktivitas House Enter/Exit & Interior State
  const [activeHouse, setActiveHouse] = useState<VillageHouse | null>(null);
  const [enteringHouse, setEnteringHouse] = useState<VillageHouse | null>(null);
  const [openHouseId, setOpenHouseId] = useState<VillageHouseId | null>(null);
  const [teleportTarget, setTeleportTarget] = useState<{
    x: number;
    z: number;
    yaw: number;
    seq: number;
  } | null>(null);
  const [interiorState, setInteriorState] = useState<InteriorStateSync>({});
  const [nearStation, setNearStation] = useState<StationId | null>(null);
  const [nearRackId, setNearRackId] = useState<StoreRackId | null>(null);
  const [showVillageMap, setShowVillageMap] = useState(false);

  const [celebratingHappy, setCelebratingHappy] = useState(false);
  const [starBurstActive, setStarBurstActive] = useState(false);
  const [starBurstMessage, setStarBurstMessage] = useState('Hebat! Kamu berhasil!');
  const [resetSignal, setResetSignal] = useState(0);

  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.7);
  const [voiceOn, setVoiceOn] = useState(true);

  const [playerSync, setPlayerSync] = useState<PlayerHudSync>({
    x: 0,
    z: 26.2,
    yaw: Math.PI,
    nearZone: null,
    nearHouse: null,
  });

  // Mutable refs for 60fps GameCanvas & HouseInteriorShell reading without re-renders
  const joystickVectorRef = useRef({ x: 0, y: 0 });
  const handPoseRef = useRef<HandActivityPose>({ active: false, x: 0, y: 0 });
  const jumpSignalRef = useRef(false);
  const interactSignalRef = useRef(false);
  const enterTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (enterTimerRef.current) window.clearTimeout(enterTimerRef.current);
      soundEngine.stopMusic();
      soundEngine.stopBirds();
      soundEngine.stopSpeaking();
    };
  }, []);

  // Save lightweight progress snapshot in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_PROGRESS_KEY,
        JSON.stringify({ completedAreas, harvest, earnedBadges })
      );
    } catch {
      // Ignore storage errors
    }
  }, [completedAreas, harvest, earnedBadges]);

  // Determine next recommended mission beacon
  const activeMissionId = useMemo<AreaId | null>(() => {
    if (!gateOpen) return 'AREA_1_GATE';
    const next = MISSION_ZONES.find((z) => !completedAreas.includes(z.id));
    return next ? next.id : null;
  }, [gateOpen, completedAreas]);

  const harvestedAreas = useMemo<Record<VeggieId, boolean>>(
    () => ({
      wortel: completedAreas.includes('AREA_2_CARROT'),
      bayam: completedAreas.includes('AREA_3_SPINACH'),
      tomat: completedAreas.includes('AREA_4_TOMATO'),
      brokoli: completedAreas.includes('AREA_5_BROCCOLI'),
    }),
    [completedAreas]
  );

  const triggerCelebrate = useCallback((msg = 'Hebat! Kamu berhasil!') => {
    setStarBurstMessage(msg);
    setCelebratingHappy(true);
    setStarBurstActive(true);
    window.setTimeout(() => setCelebratingHappy(false), 2000);
    window.setTimeout(() => setStarBurstActive(false), 1800);
  }, []);

  const markAreaCompleted = useCallback((areaId: AreaId) => {
    setCompletedAreas((prev) => (prev.includes(areaId) ? prev : [...prev, areaId]));
  }, []);

  const handleStartAdventure = () => {
    soundEngine.unlockAndStart();
    soundEngine.playGateOpen();
    setHasStarted(true);
    setGateOpen(true);
    markAreaCompleted('AREA_1_GATE');
    soundEngine.speak(
      'Gerbang kebun sudah terbuka! Ayo berjalan maju ke kebun sayur atau ke kanan menuju Desa Aktivitas!'
    );
  };

  const handleEnterHouse = useCallback(
    (house: VillageHouse) => {
      if (enteringHouse || activeHouse) return;
      soundEngine.unlockAndStart();
      soundEngine.playGateOpen();
      soundEngine.speak(`Ayo masuk ke ${house.name}!`);
      setShowVillageMap(false);
      setOpenHouseId(house.id);
      setEnteringHouse(house);

      if (enterTimerRef.current) window.clearTimeout(enterTimerRef.current);
      enterTimerRef.current = window.setTimeout(() => {
        setEnteringHouse(null);
        setInteriorState({});
        setNearStation(null);
        setNearRackId(null);
        handPoseRef.current = { active: false, x: 0, y: 0 };
        setActiveHouse(house);
      }, 750);
    },
    [enteringHouse, activeHouse]
  );

  const handleExitHouse = useCallback(() => {
    if (activeHouse) {
      const targetHouse = activeHouse;
      setTeleportTarget((prev) => ({
        x: targetHouse.doorX,
        z: targetHouse.doorZ,
        yaw: targetHouse.facingYaw,
        seq: (prev?.seq ?? 0) + 1,
      }));
    }
    setActiveHouse(null);
    setEnteringHouse(null);
    setOpenHouseId(null);
    setInteriorState({});
    setNearStation(null);
    setNearRackId(null);
    handPoseRef.current = { active: false, x: 0, y: 0 };
  }, [activeHouse]);

  const handleSyncInterior = useCallback((patch: InteriorStateSync) => {
    setInteriorState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleEarnBadge = useCallback(
    (badgeId: BadgeId, badgeName: string) => {
      setEarnedBadges((prev) => (prev.includes(badgeId) ? prev : [...prev, badgeId]));
      triggerCelebrate(`Hore! Lencana ${badgeName}!`);
      soundEngine.speak(`Hebat! Kamu mendapatkan lencana ${badgeName}!`);
    },
    [triggerCelebrate]
  );

  const handleWalkToVillage = useCallback(() => {
    setShowVillageMap(false);
    if (!gateOpen) {
      soundEngine.unlockAndStart();
      setGateOpen(true);
      markAreaCompleted('AREA_1_GATE');
    }
    setTeleportTarget((prev) => ({
      x: 32,
      z: 0,
      yaw: Math.PI / 2,
      seq: (prev?.seq ?? 0) + 1,
    }));
    soundEngine.speak('Selamat datang di Desa Aktivitas! Pilih rumah mana pun yang ingin kamu masuki!');
  }, [gateOpen, markAreaCompleted]);

  const handleZoneInteract = useCallback(
    (zone: MissionZone) => {
      soundEngine.playPop();

      if (zone.id === 'AREA_1_GATE') {
        if (!gateOpen) {
          handleStartAdventure();
        } else {
          const text = 'Gerbang kebun sudah terbuka! Ayo jelajahi kebun sayur atau Desa Aktivitas!';
          soundEngine.speak(text);
          setDialogue({
            speaker: 'Lala',
            speakerTheme: 'bg-amber-300 text-amber-950 border-amber-500',
            text,
            buttonLabel: 'Ayo Jalan!',
            onContinue: () => setDialogue(null),
          });
        }
        return;
      }

      if (zone.id === 'AREA_2_CARROT') {
        const text =
          'Halo Lala! Aku Wortel. Warnaku oranye dan aku tumbuh di dalam tanah. Bagian yang dimakan adalah akar. Aku mengandung vitamin A yang membantu menjaga kesehatan mata!';
        soundEngine.speak(text);
        setDialogue({
          speaker: 'Wortel',
          speakerTheme: 'bg-orange-400 text-white border-orange-600',
          text,
          buttonLabel: 'Mulai Misi Wortel!',
          onContinue: () => {
            setDialogue(null);
            setActiveMiniGameArea('AREA_2_CARROT');
          },
        });
        return;
      }

      if (zone.id === 'AREA_3_SPINACH') {
        const text =
          'Hai Lala! Aku Bayam. Daunku berwarna hijau. Bagian yang dimakan adalah daun. Aku mengandung zat besi dan berbagai vitamin yang baik untuk tubuh.';
        soundEngine.speak(text);
        setDialogue({
          speaker: 'Bayam',
          speakerTheme: 'bg-emerald-500 text-white border-emerald-700',
          text,
          buttonLabel: 'Mulai Misi Bayam!',
          onContinue: () => {
            setDialogue(null);
            setActiveMiniGameArea('AREA_3_SPINACH');
          },
        });
        return;
      }

      if (zone.id === 'AREA_4_TOMATO') {
        const text =
          'Halo! Aku Tomat. Bentukku bulat dan warnaku merah. Aku mengandung vitamin C yang membantu menjaga kesehatan tubuh.';
        soundEngine.speak(text);
        setDialogue({
          speaker: 'Tomat',
          speakerTheme: 'bg-rose-500 text-white border-rose-700',
          text,
          buttonLabel: 'Mulai Misi Tomat!',
          onContinue: () => {
            setDialogue(null);
            setActiveMiniGameArea('AREA_4_TOMATO');
          },
        });
        return;
      }

      if (zone.id === 'AREA_5_BROCCOLI') {
        const text =
          'Hai! Aku Brokoli. Aku berwarna hijau dan bentukku seperti pohon kecil. Bagian yang dimakan adalah bungaku.';
        soundEngine.speak(text);
        setDialogue({
          speaker: 'Brokoli',
          speakerTheme: 'bg-lime-500 text-lime-950 border-lime-700',
          text,
          buttonLabel: 'Mulai Misi Brokoli!',
          onContinue: () => {
            setDialogue(null);
            setActiveMiniGameArea('AREA_5_BROCCOLI');
          },
        });
        return;
      }

      if (zone.id === 'AREA_6_KITCHEN') {
        const readyToCook =
          completedAreas.includes('AREA_2_CARROT') &&
          completedAreas.includes('AREA_3_SPINACH') &&
          completedAreas.includes('AREA_4_TOMATO') &&
          completedAreas.includes('AREA_5_BROCCOLI');

        if (!readyToCook) {
          const text =
            'Halo Lala! Ayo kumpulkan Wortel, Bayam, Tomat, dan Brokoli dari kebun dulu sebelum kita memasak bersama Ibu!';
          soundEngine.speak(text);
          setDialogue({
            speaker: 'Ibu',
            speakerTheme: 'bg-emerald-500 text-white border-emerald-700',
            text,
            buttonLabel: 'Siap, Ibu!',
            onContinue: () => setDialogue(null),
          });
          return;
        }

        const text = 'Wah, Lala membawa banyak sayuran! Ayo kita memasak bersama!';
        soundEngine.speak(text);
        setDialogue({
          speaker: 'Ibu',
          speakerTheme: 'bg-pink-500 text-white border-pink-700',
          text,
          buttonLabel: 'Masuk Dapur Ibu!',
          onContinue: () => {
            setDialogue(null);
            setInKitchen3D(true);
          },
        });
      }
    },
    [gateOpen, completedAreas]
  );

  const handleMiniGameComplete = (veggie: VeggieId, countEarned: number) => {
    const areaMap: Record<VeggieId, AreaId> = {
      wortel: 'AREA_2_CARROT',
      bayam: 'AREA_3_SPINACH',
      tomat: 'AREA_4_TOMATO',
      brokoli: 'AREA_5_BROCCOLI',
    };
    const areaId = areaMap[veggie];
    const alreadyDone = completedAreas.includes(areaId);

    setActiveMiniGameArea(null);
    if (!alreadyDone) {
      markAreaCompleted(areaId);
      setHarvest((prev) => ({
        ...prev,
        [veggie]: prev[veggie] + countEarned,
      }));
    }
    triggerCelebrate('Hebat! Kamu berhasil!');
    soundEngine.speak('Hebat! Kamu berhasil!');
  };

  const handleKitchenComplete = () => {
    setInKitchen3D(false);
    markAreaCompleted('AREA_6_KITCHEN');
    setShowVictory(true);
  };

  const handleRestartGame = () => {
    if (enterTimerRef.current) window.clearTimeout(enterTimerRef.current);
    soundEngine.stopSpeaking();
    setHasStarted(false);
    setGateOpen(false);
    setCompletedAreas([]);
    setHarvest(INITIAL_HARVEST);
    setDialogue(null);
    setActiveMiniGameArea(null);
    setInKitchen3D(false);
    setShowVictory(false);
    setActiveHouse(null);
    setEnteringHouse(null);
    setOpenHouseId(null);
    setInteriorState({});
    setNearStation(null);
    setNearRackId(null);
    handPoseRef.current = { active: false, x: 0, y: 0 };
    setShowVillageMap(false);
    setCelebratingHappy(false);
    setResetSignal((n) => n + 1);
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleChangeVolume = (v: number) => {
    setVolume(v);
    if (muted && v > 0) {
      setMuted(false);
      soundEngine.setMuted(false);
    }
    soundEngine.setVolume(v);
  };

  const handleToggleVoice = () => {
    const next = !voiceOn;
    setVoiceOn(next);
    soundEngine.setVoiceEnabled(next);
    soundEngine.playPop();
  };

  const isPausedForUi =
    !hasStarted ||
    dialogue !== null ||
    activeMiniGameArea !== null ||
    inKitchen3D ||
    showVictory ||
    activeHouse !== null ||
    enteringHouse !== null ||
    showVillageMap;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-sky-200">
      {/* 1. Live 3D Three.js Garden & Desa Aktivitas World Canvas */}
      <GameCanvas
        gateOpen={gateOpen}
        activeMissionId={activeMissionId}
        harvestedAreas={harvestedAreas}
        earnedBadges={earnedBadges}
        openHouseId={openHouseId}
        enteringHouse={enteringHouse}
        teleportTarget={teleportTarget}
        isDialogueOrModalOpen={isPausedForUi}
        celebratingHappy={celebratingHappy}
        joystickVectorRef={joystickVectorRef}
        jumpSignalRef={jumpSignalRef}
        interactSignalRef={interactSignalRef}
        resetSignal={resetSignal}
        onWorldReady={() => setWorldReady(true)}
        onPlayerSync={setPlayerSync}
        onTriggerZoneInteract={handleZoneInteract}
        onTriggerHousePrompt={handleEnterHouse}
        onContextLostChange={setContextLost}
      />

      {/* 2. Loading Splash while Three.js World Boots */}
      {!worldReady && (
        <div className="fixed inset-0 z-50 bg-gradient-to-b from-sky-300 to-emerald-200 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 rounded-full border-4 border-white border-t-amber-400 animate-spin mb-4" />
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-emerald-950">
            Menyiapkan Kebun Sayur & Desa Aktivitas 3D...
          </h2>
          <p className="mt-1 font-semibold text-emerald-800">
            Lala sedang bersiap-siap!
          </p>
        </div>
      )}

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 bg-sky-100 flex flex-col items-center justify-center p-6 text-center">
          <h2 className="font-display font-bold text-2xl text-emerald-950 mb-2">
            Tampilan 3D Sedang Memuat Ulang
          </h2>
          <p className="text-slate-700 font-semibold">
            Mohon tunggu sebentar ya...
          </p>
        </div>
      )}

      {/* 3. Area 1 Opening Overlay over the Live 3D Gate Scene */}
      {worldReady && !hasStarted && (
        <div className="fixed inset-0 z-30 flex flex-col justify-between items-center p-4 sm:p-8 pointer-events-none">
          {/* Top Title Banner */}
          <div className="mt-2 sm:mt-4 text-center bg-white/95 rounded-3xl border-4 border-amber-400 shadow-2xl px-6 py-4 max-w-2xl pointer-events-auto">
            <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-display font-bold text-emerald-700 mb-1">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>3D Adventure Game · Anak Usia 5–6 Tahun</span>
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-4xl text-emerald-950 leading-tight">
              PETUALANGAN LALA: JELAJAHI KEBUN SAYUR AJAIB!
            </h1>
            <p className="mt-1 font-display font-bold text-sm sm:text-lg text-orange-700">
              Berpetualang, Mengenal Sayuran, dan Belajar Hidup Sehat!
            </p>
          </div>

          {/* Bottom Lala Intro Dialogue + MULAI PETUALANGAN */}
          <div className="w-full max-w-2xl bg-white/95 rounded-3xl border-4 border-emerald-500 shadow-2xl p-5 sm:p-6 pointer-events-auto">
            <span className="inline-block px-4 py-1 rounded-2xl bg-amber-300 text-amber-950 font-display font-bold text-base border-b-4 border-amber-500 mb-2">
              Lala
            </span>
            <p className="text-base sm:text-xl font-semibold text-slate-800 leading-relaxed">
              Halo teman-teman! Namaku Lala. Hari ini kita akan menjelajahi kebun sayur ajaib dan Desa Aktivitas yang seru! Yuk, ikut aku!
            </p>

            <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs sm:text-sm font-bold text-slate-500">
                Kontrol: WASD / Panah / Joystick · Spasi Lompat · E Interaksi
              </span>
              <button
                type="button"
                onClick={handleStartAdventure}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl bg-gradient-to-b from-amber-300 to-orange-500 hover:from-amber-200 hover:to-orange-400 active:translate-y-0.5 text-amber-950 font-display font-bold text-xl border-b-4 border-orange-700 shadow-lg cursor-pointer whitespace-nowrap"
              >
                <Play className="w-6 h-6 fill-amber-950" />
                <span>MULAI PETUALANGAN</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. In-Game Adventure HUD, Extended Minimap & Touch/Virtual Joystick */}
      {worldReady && hasStarted && !inKitchen3D && !showVictory && !activeHouse && (
        <>
          <AdventureHud
            completedAreas={completedAreas}
            activeMissionId={activeMissionId}
            harvest={harvest}
            earnedBadges={earnedBadges}
            playerSync={playerSync}
            dialogue={dialogue}
            showVillageMap={showVillageMap}
            muted={muted}
            volume={volume}
            voiceOn={voiceOn}
            onToggleMute={handleToggleMute}
            onChangeVolume={handleChangeVolume}
            onToggleVoice={handleToggleVoice}
            onRestart={handleRestartGame}
            onTriggerInteract={() => {
              interactSignalRef.current = true;
            }}
            onEnterHouse={handleEnterHouse}
            onToggleVillageMap={() => setShowVillageMap((v) => !v)}
            onWalkToVillage={handleWalkToVillage}
          />

          <TouchControls
            vectorRef={joystickVectorRef}
            onJump={() => {
              jumpSignalRef.current = true;
            }}
            onInteract={() => {
              interactSignalRef.current = true;
            }}
            nearZone={playerSync.nearZone}
            nearHouse={playerSync.nearHouse}
            disabled={isPausedForUi}
          />
        </>
      )}

      {/* 5. Mini-Games Modal for Garden Areas 2–5 */}
      {activeMiniGameArea && (
        <AreaMiniGames
          areaId={activeMiniGameArea}
          onSuccessComplete={handleMiniGameComplete}
          onClose={() => setActiveMiniGameArea(null)}
        />
      )}

      {/* 6. Area 6: 3D Kitchen Interactive Cooking */}
      {inKitchen3D && <Kitchen3DStage onCompleteKitchen={handleKitchenComplete} />}

      {/* 7. DESA AKTIVITAS: 3D House Interior Shell & 6 Interactive House Activities */}
      {activeHouse && (
        <HouseInteriorShell
          house={activeHouse}
          badgeEarned={earnedBadges.includes(activeHouse.badgeId)}
          interiorState={interiorState}
          handPoseRef={handPoseRef}
          joystickVectorRef={joystickVectorRef}
          onNearStationChange={setNearStation}
          onNearRackChange={setNearRackId}
          onExit={handleExitHouse}
        >
          {activeHouse.id === 'HOUSE_DAPUR_SEHAT' && (
            <DapurSehatActivity
              handPoseRef={handPoseRef}
              nearStation={nearStation}
              onEarnBadge={() => handleEarnBadge(activeHouse.badgeId, activeHouse.badgeName)}
              onSyncInterior={handleSyncInterior}
            />
          )}

          {activeHouse.id === 'HOUSE_JUS_SEGAR' && (
            <JusSegarActivity
              handPoseRef={handPoseRef}
              nearStation={nearStation}
              onEarnBadge={() => handleEarnBadge(activeHouse.badgeId, activeHouse.badgeName)}
              onSyncInterior={handleSyncInterior}
            />
          )}

          {activeHouse.id === 'HOUSE_MERONCE' && (
            <MeronceActivity
              handPoseRef={handPoseRef}
              nearStation={nearStation}
              onEarnBadge={() => handleEarnBadge(activeHouse.badgeId, activeHouse.badgeName)}
              onSyncInterior={handleSyncInterior}
            />
          )}

          {activeHouse.id === 'HOUSE_SENI' && (
            <SeniKreativitasActivity
              handPoseRef={handPoseRef}
              nearStation={nearStation}
              onEarnBadge={() => handleEarnBadge(activeHouse.badgeId, activeHouse.badgeName)}
              onSyncInterior={handleSyncInterior}
            />
          )}

          {activeHouse.id === 'HOUSE_TOKO_SAYUR' && (
            <TokoSayurActivity
              handPoseRef={handPoseRef}
              nearStation={nearStation}
              nearRackId={nearRackId}
              onEarnBadge={() => handleEarnBadge(activeHouse.badgeId, activeHouse.badgeName)}
              onSyncInterior={handleSyncInterior}
            />
          )}

          {activeHouse.id === 'HOUSE_TANAM' && (
            <KebunMenanamActivity
              handPoseRef={handPoseRef}
              nearStation={nearStation}
              onEarnBadge={() => handleEarnBadge(activeHouse.badgeId, activeHouse.badgeName)}
              onSyncInterior={handleSyncInterior}
            />
          )}

          {(interiorState.walkEnabled || interiorState.storeWalkEnabled) && (
            <TouchControls
              vectorRef={joystickVectorRef}
              onJump={() => {}}
              onInteract={() => {
                if (nearStation || nearRackId) {
                  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' }));
                }
              }}
              nearZone={null}
              hasInteriorInteract={Boolean(nearStation || nearRackId)}
              hideJump={true}
              disabled={false}
            />
          )}
        </HouseInteriorShell>
      )}

      {/* 8. Celebratory StarBurst */}
      <StarBurst active={starBurstActive} message={starBurstMessage} />

      {/* 9. Victory & Medali Sahabat Sayuran */}
      {showVictory && (
        <VictoryModal harvest={harvest} onPlayAgain={handleRestartGame} />
      )}
    </div>
  );
}
