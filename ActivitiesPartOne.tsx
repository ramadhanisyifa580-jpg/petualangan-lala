import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Droplets,
  Flame,
  RotateCcw,
  Scissors,
  Footprints,
  Award,
  CheckCircle2,
  Hand,
} from 'lucide-react';
import { HandActivityPose } from '../../types/game';
import { ExtendedVeggieId } from '../../three/models/VeggiesAndNpcModels';
import { soundEngine } from '../../utils/soundEngine';
import {
  Bead3DItem,
  Draggable3DConfig,
  Interior3DEvent,
  InteriorStateSync,
  StationId,
  useInterior3D,
} from './HouseInteriorShell';
import {
  VisualActivityKind,
  VoxelVeggiePicture,
  VoxelVisualGuide,
} from './VoxelVisualGuide';

interface ActivityProps {
  handPoseRef: React.MutableRefObject<HandActivityPose>;
  nearStation: StationId | null;
  onEarnBadge: () => void;
  onSyncInterior: (patch: InteriorStateSync) => void;
}

/* ============================================================================
 * RUMAH 1: DAPUR SEHAT (Lencana: Koki Cilik)
 * Direct 3D Cooking-Mama Flow (Zero 2D veggie cards / zero dashed boxes!):
 * 1) Keranjang -> Seret sayuran 3D langsung ke nampan persiapan
 * 2) Wastafel -> Gosok kotoran langsung di atas sayur 3D di bawah air mengalir
 * 3) Talenan -> Geser pisau 3D naik-turun memotong sayur
 * 4) Kompor -> Seret potongan sayur 3D langsung masuk ke dalam Panci besar
 *            -> Ketuk kenop kompor 3D -> Aduk melingkar di atas panci
 * 5) Saji -> Sendok sup dari panci ke mangkuk 3D
 * ==========================================================================*/
type SoupVegId = 'wortel' | 'tomat' | 'kentang';
const BASKET_VEGGIE_IDS: ExtendedVeggieId[] = ['wortel', 'tomat', 'kentang', 'brokoli', 'bayam'];
const SOUP_VEGGIES: { id: SoupVegId; name: string }[] = [
  { id: 'wortel', name: 'Wortel' },
  { id: 'tomat', name: 'Tomat' },
  { id: 'kentang', name: 'Kentang' },
];

type DapurPhase =
  | 'WALK_BASKET'
  | 'PICK_BASKET'
  | 'WALK_SINK'
  | 'SCRUB'
  | 'WALK_BOARD'
  | 'CHOP'
  | 'WALK_STOVE'
  | 'POT_DRAG'
  | 'STOVE_COOK'
  | 'SERVE'
  | 'DONE';

export const DapurSehatActivity: React.FC<ActivityProps> = ({
  nearStation,
  onEarnBadge,
  onSyncInterior,
}) => {
  const { subscribe } = useInterior3D();
  const [phase, setPhase] = useState<DapurPhase>('WALK_BASKET');
  const [prepTray, setPrepTray] = useState<SoupVegId[]>([]);
  const [basketTip, setBasketTip] = useState(
    'Seret Wortel, Tomat, dan Kentang 3D ke nampan kuning!'
  );

  const [scrubIdx, setScrubIdx] = useState(0);
  const [scrubPct, setScrubPct] = useState(0);

  const [chopIdx, setChopIdx] = useState(0);
  const [sliceCount, setSliceCount] = useState(0);

  const [inPot, setInPot] = useState<SoupVegId[]>([]);
  const [stoveOn, setStoveOn] = useState(false);
  const [stirPct, setStirPct] = useState(0);
  const [servePct, setServePct] = useState(0);

  const currentScrubVeg = SOUP_VEGGIES[scrubIdx] ?? SOUP_VEGGIES[0];
  const currentChopVeg = SOUP_VEGGIES[chopIdx] ?? SOUP_VEGGIES[0];

  const basketDraggables = useMemo<Draggable3DConfig[]>(
    () =>
      BASKET_VEGGIE_IDS.filter(
        (id) => !(id === 'wortel' || id === 'tomat' || id === 'kentang' ? prepTray.includes(id) : false)
      ).map((id) => ({
        id: `basket_${id}`,
        targetId: 'prepTray',
        propKind: id,
      })),
    [prepTray]
  );

  const potDraggables = useMemo<Draggable3DConfig[]>(
    () =>
      SOUP_VEGGIES.filter((v) => !inPot.includes(v.id)).map((v) => ({
        id: `pot_veg_${v.id}`,
        targetId: 'pot',
        propKind: `sliced_${v.id}` as Draggable3DConfig['propKind'],
      })),
    [inPot]
  );

  useEffect(() => {
    if (phase === 'WALK_BASKET') {
      onSyncInterior({
        walkEnabled: true,
        targetStation: 'basket',
        focusStation: null,
        cameraMode: 'room',
        closeupMode: 'none',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: 'idle',
        heldProp: 'none',
        basketPrepItems: prepTray,
        waterRunning: false,
        sinkVeggie: null,
        boardVeggie: null,
        sliceCount: 0,
      });
    } else if (phase === 'PICK_BASKET') {
      onSyncInterior({
        walkEnabled: false,
        targetStation: null,
        focusStation: 'basket',
        cameraMode: 'closeup',
        closeupMode: 'drag_items',
        activeDraggables: basketDraggables,
        activeDropTargetId: 'prepTray',
        lalaAnim: 'bendPick',
        heldProp: 'none',
        basketPrepItems: prepTray,
      });
    } else if (phase === 'WALK_SINK') {
      onSyncInterior({
        walkEnabled: true,
        targetStation: 'sink',
        focusStation: null,
        cameraMode: 'room',
        closeupMode: 'none',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: 'carry',
        heldProp: 'wortel',
        waterRunning: false,
      });
    } else if (phase === 'SCRUB') {
      onSyncInterior({
        walkEnabled: false,
        targetStation: null,
        focusStation: 'sink',
        cameraMode: 'closeup',
        closeupMode: 'scrub',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: 'scrub',
        heldProp: 'sponge',
        waterRunning: true,
        sinkVeggie: currentScrubVeg.id,
        dirtAmount: Math.max(0, 1 - scrubPct / 100),
      });
    } else if (phase === 'WALK_BOARD') {
      onSyncInterior({
        walkEnabled: true,
        targetStation: 'board',
        focusStation: null,
        cameraMode: 'room',
        closeupMode: 'none',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: 'carry',
        heldProp: 'wortel',
        waterRunning: false,
        sinkVeggie: null,
      });
    } else if (phase === 'CHOP') {
      onSyncInterior({
        walkEnabled: false,
        targetStation: null,
        focusStation: 'board',
        cameraMode: 'closeup',
        closeupMode: 'chop',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: 'chop',
        heldProp: 'knife',
        boardVeggie: currentChopVeg.id,
        sliceCount,
      });
    } else if (phase === 'WALK_STOVE') {
      onSyncInterior({
        walkEnabled: true,
        targetStation: 'stove',
        focusStation: null,
        cameraMode: 'room',
        closeupMode: 'none',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: 'carry',
        heldProp: 'bowl',
        boardVeggie: null,
      });
    } else if (phase === 'POT_DRAG') {
      onSyncInterior({
        walkEnabled: false,
        targetStation: null,
        focusStation: 'stove',
        cameraMode: 'closeup',
        closeupMode: 'drag_items',
        activeDraggables: potDraggables,
        activeDropTargetId: 'pot',
        lalaAnim: 'bendPick',
        heldProp: 'none',
        inPotVeggies: inPot,
      });
    } else if (phase === 'STOVE_COOK') {
      onSyncInterior({
        walkEnabled: false,
        targetStation: null,
        focusStation: 'stove',
        cameraMode: 'closeup',
        closeupMode: stoveOn ? 'stir' : 'none',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: stoveOn ? 'stir' : 'idle',
        heldProp: stoveOn ? 'spoon' : 'none',
        stoveOn,
        potBoiling: stoveOn,
        inPotVeggies: inPot,
        soupReady: stirPct >= 100,
      });
    } else if (phase === 'SERVE') {
      onSyncInterior({
        walkEnabled: false,
        targetStation: null,
        focusStation: 'serve',
        cameraMode: 'closeup',
        closeupMode: 'pour_ladle',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: 'pour',
        heldProp: 'ladle',
        stoveOn: false,
        potBoiling: false,
        soupReady: true,
        serveProgress: servePct,
        soupServed: servePct >= 100,
      });
    } else if (phase === 'DONE') {
      onSyncInterior({
        walkEnabled: false,
        targetStation: null,
        focusStation: 'serve',
        cameraMode: 'showcase',
        closeupMode: 'none',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaHappy: true,
        lalaAnim: 'happy',
        heldProp: 'bowl',
        serveProgress: 100,
        soupServed: true,
      });
    }
  }, [
    phase,
    prepTray,
    basketDraggables,
    potDraggables,
    currentScrubVeg.id,
    scrubPct,
    currentChopVeg.id,
    sliceCount,
    inPot,
    stoveOn,
    stirPct,
    servePct,
    onSyncInterior,
  ]);

  const handle3DEventRef = useRef<(ev: Interior3DEvent) => void>(() => {});
  handle3DEventRef.current = (ev) => {
    if (ev.type === 'drop' && phase === 'PICK_BASKET' && ev.targetId === 'prepTray') {
      const vegId = ev.itemId.replace('basket_', '') as ExtendedVeggieId;
      if (vegId !== 'wortel' && vegId !== 'tomat' && vegId !== 'kentang') {
        soundEngine.playGentleError();
        setBasketTip('Untuk sup ini, ambil Wortel, Tomat, dan Kentang ya!');
        return;
      }
      if (prepTray.includes(vegId)) return;
      soundEngine.playPickup();
      const next = [...prepTray, vegId];
      setPrepTray(next);
      if (next.length >= 3) {
        soundEngine.playSuccess();
        setBasketTip('Sayur sup lengkap! Ayo bawa ke wastafel!');
        window.setTimeout(() => setPhase('WALK_SINK'), 480);
      } else {
        setBasketTip(`Bagus! Ambil ${3 - next.length} sayur sup lagi ke nampan!`);
      }
    } else if (ev.type === 'gesture_progress' && phase === 'SCRUB' && ev.mode === 'scrub') {
      setScrubPct((prev) => {
        const next = Math.min(100, prev + ev.deltaPct * 1.45);
        if (next >= 100 && prev < 100) {
          soundEngine.playSplash();
          if (scrubIdx + 1 < SOUP_VEGGIES.length) {
            window.setTimeout(() => {
              setScrubIdx((i) => i + 1);
              setScrubPct(0);
            }, 350);
          } else {
            soundEngine.playSuccess();
            window.setTimeout(() => setPhase('WALK_BOARD'), 420);
          }
        }
        return next;
      });
    } else if (ev.type === 'chop_stroke' && phase === 'CHOP') {
      const strokeNum = Math.min(3, sliceCount + 1);
      soundEngine.playChop(strokeNum);
      setSliceCount((prev) => {
        const next = Math.min(3, prev + 1);
        if (next >= 3 && prev < 3) {
          if (chopIdx + 1 < SOUP_VEGGIES.length) {
            window.setTimeout(() => soundEngine.playSuccess(), 160);
            window.setTimeout(() => {
              setChopIdx((i) => i + 1);
              setSliceCount(0);
            }, 420);
          } else {
            window.setTimeout(() => {
              soundEngine.playSuccess();
              soundEngine.speak('Semua sayur sudah dipotong! Ayo bawa ke panci kompor!');
            }, 180);
            window.setTimeout(() => setPhase('WALK_STOVE'), 480);
          }
        }
        return next;
      });
    } else if (ev.type === 'drop' && phase === 'POT_DRAG' && ev.targetId === 'pot') {
      const vegId = ev.itemId.replace('pot_veg_', '') as SoupVegId;
      if (inPot.includes(vegId)) return;
      const next = [...inPot, vegId];
      soundEngine.playPotPlop(next.length);
      setInPot(next);
      if (next.length >= 3) {
        window.setTimeout(() => {
          soundEngine.playSuccess();
          soundEngine.speak('Semua sayuran masuk ke panci! Ayo nyalakan kompor dan aduk supnya!');
        }, 220);
        window.setTimeout(() => setPhase('STOVE_COOK'), 650);
      }
    } else if (ev.type === 'tap' && phase === 'STOVE_COOK' && ev.targetId === 'stove_knob') {
      if (!stoveOn) {
        soundEngine.playSplash();
        setStoveOn(true);
      }
    } else if (ev.type === 'gesture_progress' && phase === 'STOVE_COOK' && ev.mode === 'stir' && stoveOn) {
      setStirPct((prev) => {
        const next = Math.min(100, prev + ev.deltaPct * 1.15);
        if (next >= 100 && prev < 100) {
          soundEngine.playSuccess();
          window.setTimeout(() => setPhase('SERVE'), 450);
        }
        return next;
      });
    } else if (ev.type === 'gesture_progress' && phase === 'SERVE' && ev.mode === 'pour_ladle') {
      setServePct((prev) => {
        const next = Math.min(100, prev + ev.deltaPct * 1.45);
        if (next >= 100 && prev < 100) {
          soundEngine.playFanfare();
          window.setTimeout(() => {
            setPhase('DONE');
            onEarnBadge();
          }, 420);
        }
        return next;
      });
    }
  };

  useEffect(() => subscribe((ev) => handle3DEventRef.current(ev)), [subscribe]);

  const handleEngageBasket = () => {
    soundEngine.playPop();
    setPhase('PICK_BASKET');
  };
  const handleEngageSink = () => {
    soundEngine.playSplash();
    setScrubIdx(0);
    setScrubPct(0);
    setPhase('SCRUB');
  };
  const handleEngageBoard = () => {
    soundEngine.playPop();
    soundEngine.speak('Ayo potong sayuran di atas talenan dengan pisau mainan!');
    setChopIdx(0);
    setSliceCount(0);
    setPhase('CHOP');
  };
  const handleEngageStove = () => {
    soundEngine.playPop();
    soundEngine.speak('Tarik potongan wortel, tomat, dan kentang ke dalam panci!');
    setPhase('POT_DRAG');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyE') return;
      if (phase === 'WALK_BASKET' && nearStation === 'basket') handleEngageBasket();
      else if (phase === 'WALK_SINK' && nearStation === 'sink') handleEngageSink();
      else if (phase === 'WALK_BOARD' && nearStation === 'board') handleEngageBoard();
      else if (phase === 'WALK_STOVE' && nearStation === 'stove') handleEngageStove();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const isWalkingPhase =
    phase === 'WALK_BASKET' ||
    phase === 'WALK_SINK' ||
    phase === 'WALK_BOARD' ||
    phase === 'WALK_STOVE';

  const guideProps = (() => {
    switch (phase) {
      case 'WALK_BASKET':
        return {
          kind: 'walk_basket' as VisualActivityKind,
          title: 'Ayo ke Keranjang Sayur!',
          shortCue: 'Jalan menuju kotak kuning di keranjang besar!',
          veggieId: 'wortel' as const,
        };
      case 'PICK_BASKET':
        return {
          kind: 'walk_basket' as VisualActivityKind,
          title: 'Ambil Sayur 3D di Meja!',
          shortCue: basketTip,
          veggieId: 'wortel' as const,
          stepPictures: [
            { label: `Wortel ${prepTray.includes('wortel') ? '✓' : ''}`, kind: 'tool' as const, icon: <VoxelVeggiePicture id="wortel" className="w-5 h-5" /> },
            { label: `Tomat ${prepTray.includes('tomat') ? '✓' : ''}`, kind: 'action' as const, icon: <VoxelVeggiePicture id="tomat" className="w-5 h-5" /> },
            { label: `Kentang ${prepTray.includes('kentang') ? '✓' : ''}`, kind: 'result' as const, icon: <VoxelVeggiePicture id="kentang" className="w-5 h-5" /> },
          ],
        };
      case 'WALK_SINK':
        return {
          kind: 'walk_sink' as VisualActivityKind,
          title: 'Bawa ke Wastafel!',
          shortCue: 'Jalan ke kotak kuning wastafel!',
          veggieId: 'wortel' as const,
        };
      case 'SCRUB':
        return {
          kind: 'wash' as VisualActivityKind,
          title: `Cuci ${currentScrubVeg.name}!`,
          shortCue: 'Gosok langsung sayuran 3D di bawah air mengalir!',
          veggieId: currentScrubVeg.id,
          stepPictures: [
            { label: 'Kotor', kind: 'tool' as const, icon: <VoxelVeggiePicture id={currentScrubVeg.id} dirty className="w-5 h-5" /> },
            { label: 'Busa', kind: 'action' as const, icon: <Droplets className="w-4 h-4 text-sky-500" /> },
            { label: 'Bersih', kind: 'result' as const, icon: <VoxelVeggiePicture id={currentScrubVeg.id} className="w-5 h-5" /> },
          ],
        };
      case 'WALK_BOARD':
        return {
          kind: 'walk_board' as VisualActivityKind,
          title: 'Bawa ke Talenan!',
          shortCue: 'Jalan ke kotak kuning talenan!',
          veggieId: 'wortel' as const,
        };
      case 'CHOP':
        return {
          kind: 'chop' as VisualActivityKind,
          title: `Potong ${currentChopVeg.name}!`,
          shortCue: 'Geser naik-turun di atas talenan 3D untuk memotong!',
          veggieId: currentChopVeg.id,
          stepPictures: [
            { label: 'Utuh', kind: 'tool' as const, icon: <VoxelVeggiePicture id={currentChopVeg.id} className="w-5 h-5" /> },
            { label: 'Pisau', kind: 'action' as const, icon: <Scissors className="w-4 h-4 text-orange-500" /> },
            { label: 'Potongan', kind: 'result' as const, icon: <VoxelVeggiePicture id={currentChopVeg.id} sliced className="w-5 h-5" /> },
          ],
        };
      case 'WALK_STOVE':
        return {
          kind: 'walk_stove' as VisualActivityKind,
          title: 'Bawa ke Panci Kompor!',
          shortCue: 'Jalan ke kotak kuning kompor!',
          veggieId: 'wortel' as const,
        };
      case 'POT_DRAG':
        return {
          kind: 'pot_add' as VisualActivityKind,
          title: 'Masukkan Sayuran ke Panci!',
          shortCue: 'Tarik langsung potongan sayur 3D dari papan kuning ke panci besar!',
          veggieId: 'wortel' as const,
          stepPictures: [
            { label: `Wortel ${inPot.includes('wortel') ? '✓' : ''}`, kind: 'tool' as const, icon: <VoxelVeggiePicture id="wortel" sliced className="w-5 h-5" /> },
            { label: `Tomat ${inPot.includes('tomat') ? '✓' : ''}`, kind: 'action' as const, icon: <VoxelVeggiePicture id="tomat" sliced className="w-5 h-5" /> },
            { label: `Kentang ${inPot.includes('kentang') ? '✓' : ''}`, kind: 'result' as const, icon: <VoxelVeggiePicture id="kentang" sliced className="w-5 h-5" /> },
          ],
        };
      case 'STOVE_COOK':
        return {
          kind: 'stir_cook' as VisualActivityKind,
          title: stoveOn ? 'Aduk Sup Sayur!' : 'Nyalakan Kompor!',
          shortCue: stoveOn
            ? 'Putar sendok melingkar langsung di atas panci sampai matang!'
            : 'Ketuk kenop merah di depan kompor 3D untuk menyalakan api!',
          veggieId: 'wortel' as const,
        };
      case 'SERVE':
        return {
          kind: 'serve_soup' as VisualActivityKind,
          title: 'Tuang Sup ke Mangkuk!',
          shortCue: 'Gerakkan sendok bolak-balik antara panci dan mangkuk 3D!',
          veggieId: 'wortel' as const,
        };
      default:
        return {
          kind: 'serve_soup' as VisualActivityKind,
          title: 'Sup Sayur Hangat Siap!',
          shortCue: 'Kamu mendapat lencana Koki Cilik!',
          veggieId: 'wortel' as const,
        };
    }
  })();

  return (
    <>
      <div className="pointer-events-auto">
        <VoxelVisualGuide {...guideProps} />
      </div>

      {/* Ultra-minimal bottom cue/progress bar so the 3D workbench fills the screen */}
      <div
        className={`pointer-events-auto w-full max-w-md mx-auto ${
          isWalkingPhase ? 'mb-28 sm:mb-0' : ''
        } bg-white/95 rounded-2xl border-2 border-orange-400 shadow-lg px-4 py-2 text-center`}
      >
        {phase === 'WALK_BASKET' &&
          (nearStation === 'basket' ? (
            <button
              type="button"
              onClick={handleEngageBasket}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-display font-bold text-base border-b-4 border-orange-700 cursor-pointer"
            >
              Buka Keranjang Sayur! (E)
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Footprints className="w-4 h-4 text-amber-500" />
              <span>Jalan ke kotak kuning Keranjang</span>
            </span>
          ))}

        {phase === 'PICK_BASKET' && (
          <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-display font-bold text-orange-950">
            <Hand className="w-4 h-4 text-orange-500" />
            <span>Seret sayur 3D di meja ke nampan kuning ({prepTray.length}/3)</span>
          </div>
        )}

        {phase === 'WALK_SINK' &&
          (nearStation === 'sink' ? (
            <button
              type="button"
              onClick={handleEngageSink}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-display font-bold text-base border-b-4 border-sky-700 cursor-pointer"
            >
              Cuci di Wastafel! (E)
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Footprints className="w-4 h-4 text-sky-500" />
              <span>Jalan ke kotak kuning Wastafel</span>
            </span>
          ))}

        {phase === 'SCRUB' && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-display font-bold text-sky-900">
              <span>Cuci {currentScrubVeg.name} ({scrubIdx + 1}/3)</span>
              <span className="tabular-nums">{Math.round(scrubPct)}%</span>
            </div>
            <div className="w-full h-3 bg-sky-100 rounded-full overflow-hidden border border-sky-300">
              <div style={{ width: `${scrubPct}%` }} className="h-full bg-sky-500 transition-all duration-75" />
            </div>
          </div>
        )}

        {phase === 'WALK_BOARD' &&
          (nearStation === 'board' ? (
            <button
              type="button"
              onClick={handleEngageBoard}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-display font-bold text-base border-b-4 border-amber-600 cursor-pointer"
            >
              Taruh di Talenan! (E)
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Footprints className="w-4 h-4 text-amber-500" />
              <span>Jalan ke kotak kuning Talenan</span>
            </span>
          ))}

        {phase === 'CHOP' && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-display font-bold text-orange-900">
              <span>Potong {currentChopVeg.name} ({chopIdx + 1}/3)</span>
              <span className="tabular-nums">{sliceCount}/3 irisan</span>
            </div>
            <div className="w-full h-3 bg-orange-100 rounded-full overflow-hidden border border-orange-300">
              <div style={{ width: `${(sliceCount / 3) * 100}%` }} className="h-full bg-orange-500 transition-all duration-100" />
            </div>
          </div>
        )}

        {phase === 'WALK_STOVE' &&
          (nearStation === 'stove' ? (
            <button
              type="button"
              onClick={handleEngageStove}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-display font-bold text-base border-b-4 border-emerald-700 cursor-pointer"
            >
              Masak di Kompor! (E)
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Footprints className="w-4 h-4 text-emerald-500" />
              <span>Jalan ke kotak kuning Kompor</span>
            </span>
          ))}

        {phase === 'POT_DRAG' && (
          <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-display font-bold text-orange-950">
            <Hand className="w-4 h-4 text-orange-500" />
            <span>Tarik potongan sayur 3D ke panci ({inPot.length}/3)</span>
          </div>
        )}

        {phase === 'STOVE_COOK' &&
          (!stoveOn ? (
            <button
              type="button"
              onClick={() => {
                soundEngine.playSplash();
                setStoveOn(true);
              }}
              className="inline-flex items-center gap-2 px-6 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-display font-bold text-sm border-b-4 border-orange-700 cursor-pointer"
            >
              <Flame className="w-4 h-4" />
              <span>Ketuk Kenop Merah / Klik untuk Nyalakan Api!</span>
            </button>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-display font-bold text-amber-900">
                <span>Aduk Sup Melingkar di Panci 3D</span>
                <span className="tabular-nums">{Math.round(stirPct)}%</span>
              </div>
              <div className="w-full h-3 bg-amber-100 rounded-full overflow-hidden border border-amber-300">
                <div style={{ width: `${stirPct}%` }} className="h-full bg-amber-500 transition-all duration-75" />
              </div>
            </div>
          ))}

        {phase === 'SERVE' && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-display font-bold text-orange-900">
              <span>Sendok & Tuang ke Mangkuk 3D</span>
              <span className="tabular-nums">{Math.round(servePct)}%</span>
            </div>
            <div className="w-full h-3 bg-orange-100 rounded-full overflow-hidden border border-orange-300">
              <div style={{ width: `${servePct}%` }} className="h-full bg-orange-500 transition-all duration-75" />
            </div>
          </div>
        )}

        {phase === 'DONE' && (
          <p className="font-display font-bold text-base sm:text-lg text-emerald-700 py-0.5">
            Hebat! Kamu mendapat lencana Koki Cilik!
          </p>
        )}
      </div>
    </>
  );
};

/* ============================================================================
 * RUMAH 2: JUS SEGAR (Lencana: Ahli Jus)
 * Direct 3D Blender & Glass Interactions
 * ==========================================================================*/
type JuiceIngredientId = 'wortel' | 'tomat' | 'mentimun' | 'bayam' | 'jeruk' | 'apel';
const JUICE_ITEMS: { id: JuiceIngredientId; name: string; hex: string }[] = [
  { id: 'wortel', name: 'Wortel', hex: '#FB923C' },
  { id: 'tomat', name: 'Tomat', hex: '#EF4444' },
  { id: 'mentimun', name: 'Mentimun', hex: '#84CC16' },
  { id: 'bayam', name: 'Bayam', hex: '#22C55E' },
  { id: 'jeruk', name: 'Jeruk', hex: '#F59E0B' },
  { id: 'apel', name: 'Apel', hex: '#E11D48' },
];
const JUICE_NAMES = ['Jus Pelangi Lala', 'Jus Energi Kebun', 'Jus Segar Ceria'];

type JusPhase =
  | 'WALK_BASKET'
  | 'CHOOSE'
  | 'WALK_SINK'
  | 'SCRUB'
  | 'WALK_BOARD'
  | 'CHOP'
  | 'WALK_BLENDER'
  | 'LOAD_BLENDER'
  | 'LID_AND_BLEND'
  | 'POUR'
  | 'GARNISH'
  | 'DONE';

export const JusSegarActivity: React.FC<ActivityProps> = ({
  nearStation,
  onEarnBadge,
  onSyncInterior,
}) => {
  const { subscribe } = useInterior3D();
  const [phase, setPhase] = useState<JusPhase>('WALK_BASKET');
  const [chosen, setChosen] = useState<JuiceIngredientId[]>([]);

  const [vegIdx, setVegIdx] = useState(0);
  const [scrubPct, setScrubPct] = useState(0);
  const [sliceCount, setSliceCount] = useState(0);

  const [inJar, setInJar] = useState<JuiceIngredientId[]>([]);
  const [lidClosed, setLidClosed] = useState(false);
  const [holdingBlend, setHoldingBlend] = useState(false);
  const [blendPct, setBlendPct] = useState(0);
  const [pourPct, setPourPct] = useState(0);

  const [garnish, setGarnish] = useState('Sedotan Warna');
  const [garnishApplied, setGarnishApplied] = useState(false);
  const [juiceTitle, setJuiceTitle] = useState(JUICE_NAMES[0]);

  const juiceColor = JUICE_ITEMS.find((i) => i.id === chosen[0])?.hex ?? '#FB923C';
  const activeVeg = chosen[vegIdx] ?? chosen[0] ?? 'wortel';
  const activeVegName = JUICE_ITEMS.find((i) => i.id === activeVeg)?.name ?? 'Wortel';

  const chooseDraggables = useMemo<Draggable3DConfig[]>(
    () =>
      chosen.length >= 3
        ? []
        : JUICE_ITEMS.filter((it) => !chosen.includes(it.id)).map((it) => ({
            id: `basket_${it.id}`,
            targetId: 'prepTray',
            propKind: it.id,
          })),
    [chosen]
  );

  const jarDraggables = useMemo<Draggable3DConfig[]>(
    () =>
      chosen
        .filter((id) => !inJar.includes(id))
        .map((id) => ({
          id: `juice_veg_${id}`,
          targetId: 'blenderJar',
          propKind: `sliced_${id}` as Draggable3DConfig['propKind'],
        })),
    [chosen, inJar]
  );

  const garnishDraggables = useMemo<Draggable3DConfig[]>(
    () => [
      { id: 'garnish_Sedotan Warna', targetId: 'glassCup', propKind: 'garnishStraw' },
      { id: 'garnish_Irisan Jeruk', targetId: 'glassCup', propKind: 'garnishOrange' },
      { id: 'garnish_Payung Mini', targetId: 'glassCup', propKind: 'garnishUmbrella' },
    ],
    []
  );

  useEffect(() => {
    if (!holdingBlend || phase !== 'LID_AND_BLEND' || !lidClosed) return;
    const id = window.setInterval(() => {
      setBlendPct((prev) => {
        const next = Math.min(100, prev + 5);
        if (next >= 100 && prev < 100) {
          setHoldingBlend(false);
          soundEngine.playSuccess();
          window.setTimeout(() => setPhase('POUR'), 350);
        }
        return next;
      });
    }, 80);
    return () => window.clearInterval(id);
  }, [holdingBlend, phase, lidClosed]);

  useEffect(() => {
    if (phase === 'WALK_BASKET') {
      onSyncInterior({
        walkEnabled: true,
        targetStation: 'basket',
        focusStation: null,
        cameraMode: 'room',
        closeupMode: 'none',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: 'idle',
        heldProp: 'none',
        waterRunning: false,
      });
    } else if (phase === 'CHOOSE') {
      onSyncInterior({
        walkEnabled: false,
        targetStation: null,
        focusStation: 'basket',
        cameraMode: 'closeup',
        closeupMode: 'drag_items',
        activeDraggables: chooseDraggables,
        activeDropTargetId: chosen.length < 3 ? 'prepTray' : null,
        lalaAnim: 'bendPick',
        heldProp: 'none',
        basketPrepItems: chosen,
      });
    } else if (phase === 'WALK_SINK') {
      onSyncInterior({
        walkEnabled: true,
        targetStation: 'sink',
        focusStation: null,
        cameraMode: 'room',
        closeupMode: 'none',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: 'carry',
        heldProp: chosen[0] ?? 'wortel',
        waterRunning: false,
      });
    } else if (phase === 'SCRUB') {
      onSyncInterior({
        walkEnabled: false,
        targetStation: null,
        focusStation: 'sink',
        cameraMode: 'closeup',
        closeupMode: 'scrub',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: 'scrub',
        heldProp: 'sponge',
        waterRunning: true,
        sinkVeggie: activeVeg,
        dirtAmount: Math.max(0, 1 - scrubPct / 100),
      });
    } else if (phase === 'WALK_BOARD') {
      onSyncInterior({
        walkEnabled: true,
        targetStation: 'board',
        focusStation: null,
        cameraMode: 'room',
        closeupMode: 'none',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: 'carry',
        heldProp: chosen[0] ?? 'wortel',
        waterRunning: false,
        sinkVeggie: null,
      });
    } else if (phase === 'CHOP') {
      onSyncInterior({
        walkEnabled: false,
        targetStation: null,
        focusStation: 'board',
        cameraMode: 'closeup',
        closeupMode: 'chop',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: 'chop',
        heldProp: 'knife',
        boardVeggie: activeVeg,
        sliceCount,
      });
    } else if (phase === 'WALK_BLENDER') {
      onSyncInterior({
        walkEnabled: true,
        targetStation: 'blender',
        focusStation: null,
        cameraMode: 'room',
        closeupMode: 'none',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: 'carry',
        heldProp: 'bowl',
        boardVeggie: null,
      });
    } else if (phase === 'LOAD_BLENDER') {
      onSyncInterior({
        walkEnabled: false,
        targetStation: null,
        focusStation: 'blender',
        cameraMode: 'closeup',
        closeupMode: 'drag_items',
        activeDraggables: jarDraggables,
        activeDropTargetId: 'blenderJar',
        lalaAnim: 'interact',
        heldProp: 'none',
        inBlenderVeggies: inJar,
        blenderLidClosed: false,
        blenderSpinning: false,
        juiceColor,
        juiceReady: false,
      });
    } else if (phase === 'LID_AND_BLEND') {
      onSyncInterior({
        walkEnabled: false,
        targetStation: null,
        focusStation: 'blender',
        cameraMode: 'closeup',
        closeupMode: lidClosed ? 'none' : 'drag_items',
        activeDraggables: lidClosed
          ? []
          : [{ id: 'blender_lid', targetId: 'blenderLidTop', propKind: 'blenderLid' }],
        activeDropTargetId: lidClosed ? null : 'blenderLidTop',
        lalaAnim: holdingBlend ? 'interact' : 'idle',
        heldProp: 'none',
        inBlenderVeggies: inJar,
        blenderLidClosed: lidClosed,
        blenderSpinning: holdingBlend,
        juiceColor,
        juiceReady: blendPct >= 100,
      });
    } else if (phase === 'POUR') {
      onSyncInterior({
        walkEnabled: false,
        targetStation: null,
        focusStation: 'blender',
        cameraMode: 'closeup',
        closeupMode: 'pour_blender',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: 'pour',
        heldProp: 'cup',
        blenderLidClosed: true,
        blenderSpinning: false,
        juiceColor,
        juiceReady: true,
        juicePourProgress: pourPct,
        juicePoured: pourPct >= 20,
      });
    } else if (phase === 'GARNISH') {
      onSyncInterior({
        walkEnabled: false,
        targetStation: null,
        focusStation: 'blender',
        cameraMode: 'closeup',
        closeupMode: 'drag_items',
        activeDraggables: garnishDraggables,
        activeDropTargetId: 'glassCup',
        lalaAnim: garnishApplied ? 'happy' : 'interact',
        heldProp: 'none',
        juiceColor,
        juiceReady: true,
        juicePourProgress: 100,
        juicePoured: true,
        juiceGarnish: garnishApplied ? garnish : undefined,
      });
    } else if (phase === 'DONE') {
      onSyncInterior({
        walkEnabled: false,
        targetStation: null,
        focusStation: 'blender',
        cameraMode: 'showcase',
        closeupMode: 'none',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: 'happy',
        lalaHappy: true,
        heldProp: 'cup',
        juiceColor,
        juiceReady: true,
        juicePourProgress: 100,
        juicePoured: true,
        juiceGarnish: garnish,
      });
    }
  }, [
    phase,
    chosen,
    chooseDraggables,
    jarDraggables,
    garnishDraggables,
    activeVeg,
    scrubPct,
    sliceCount,
    inJar,
    lidClosed,
    holdingBlend,
    blendPct,
    pourPct,
    juiceColor,
    garnish,
    garnishApplied,
    onSyncInterior,
  ]);

  const handle3DEventRef = useRef<(ev: Interior3DEvent) => void>(() => {});
  handle3DEventRef.current = (ev) => {
    if (ev.type === 'drop' && phase === 'CHOOSE' && ev.targetId === 'prepTray') {
      const id = ev.itemId.replace('basket_', '') as JuiceIngredientId;
      if (chosen.includes(id) || chosen.length >= 3) return;
      soundEngine.playPickup();
      setChosen((prev) => [...prev, id]);
    } else if (ev.type === 'gesture_progress' && phase === 'SCRUB' && ev.mode === 'scrub') {
      setScrubPct((prev) => {
        const next = Math.min(100, prev + ev.deltaPct * 1.6);
        if (next >= 100 && prev < 100) {
          soundEngine.playSplash();
          if (vegIdx + 1 < chosen.length) {
            window.setTimeout(() => {
              setVegIdx((i) => i + 1);
              setScrubPct(0);
            }, 320);
          } else {
            soundEngine.playSuccess();
            window.setTimeout(() => setPhase('WALK_BOARD'), 400);
          }
        }
        return next;
      });
    } else if (ev.type === 'chop_stroke' && phase === 'CHOP') {
      soundEngine.playChop(Math.min(3, sliceCount + 1));
      setSliceCount((prev) => {
        const next = Math.min(3, prev + 1);
        if (next >= 3 && prev < 3) {
          if (vegIdx + 1 < chosen.length) {
            soundEngine.playSuccess();
            window.setTimeout(() => {
              setVegIdx((i) => i + 1);
              setSliceCount(0);
            }, 340);
          } else {
            soundEngine.playSuccess();
            window.setTimeout(() => setPhase('WALK_BLENDER'), 400);
          }
        }
        return next;
      });
    } else if (ev.type === 'drop' && phase === 'LOAD_BLENDER' && ev.targetId === 'blenderJar') {
      const id = ev.itemId.replace('juice_veg_', '') as JuiceIngredientId;
      if (inJar.includes(id)) return;
      soundEngine.playPop();
      const next = [...inJar, id];
      setInJar(next);
      if (next.length >= chosen.length) {
        soundEngine.playSuccess();
        window.setTimeout(() => setPhase('LID_AND_BLEND'), 420);
      }
    } else if (ev.type === 'drop' && phase === 'LID_AND_BLEND' && ev.itemId === 'blender_lid') {
      soundEngine.playPop();
      setLidClosed(true);
    } else if (ev.type === 'hold_change' && phase === 'LID_AND_BLEND' && ev.targetId === 'blender_power' && lidClosed) {
      if (ev.held) soundEngine.playSplash();
      setHoldingBlend(ev.held);
    } else if (ev.type === 'gesture_progress' && phase === 'POUR' && ev.mode === 'pour_blender') {
      setPourPct((prev) => {
        const next = Math.min(100, prev + ev.deltaPct * 1.45);
        if (next >= 100 && prev < 100) {
          soundEngine.playSplash();
          window.setTimeout(() => setPhase('GARNISH'), 380);
        }
        return next;
      });
    } else if (ev.type === 'drop' && phase === 'GARNISH' && ev.targetId === 'glassCup') {
      const g = ev.itemId.replace('garnish_', '');
      soundEngine.playFanfare();
      setGarnish(g);
      setGarnishApplied(true);
    }
  };

  useEffect(() => subscribe((ev) => handle3DEventRef.current(ev)), [subscribe]);

  const handleEngageBasket = () => {
    soundEngine.playPop();
    setPhase('CHOOSE');
  };
  const handleEngageSink = () => {
    soundEngine.playSplash();
    setVegIdx(0);
    setScrubPct(0);
    setPhase('SCRUB');
  };
  const handleEngageBoard = () => {
    soundEngine.playPop();
    setVegIdx(0);
    setSliceCount(0);
    setPhase('CHOP');
  };
  const handleEngageBlender = () => {
    soundEngine.playPop();
    setPhase('LOAD_BLENDER');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyE') return;
      if (phase === 'WALK_BASKET' && nearStation === 'basket') handleEngageBasket();
      else if (phase === 'WALK_SINK' && nearStation === 'sink') handleEngageSink();
      else if (phase === 'WALK_BOARD' && nearStation === 'board') handleEngageBoard();
      else if (phase === 'WALK_BLENDER' && nearStation === 'blender') handleEngageBlender();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const isWalkingPhase =
    phase === 'WALK_BASKET' ||
    phase === 'WALK_SINK' ||
    phase === 'WALK_BOARD' ||
    phase === 'WALK_BLENDER';

  const guideProps = (() => {
    switch (phase) {
      case 'WALK_BASKET':
        return {
          kind: 'walk_basket' as VisualActivityKind,
          title: 'Ayo ke Keranjang Buah & Sayur!',
          shortCue: 'Jalan menuju kotak kuning di keranjang!',
          veggieId: 'wortel' as const,
        };
      case 'CHOOSE':
        return {
          kind: 'walk_basket' as VisualActivityKind,
          title: 'Pilih 2–3 Bahan Jus 3D!',
          shortCue: 'Seret sayur atau buah 3D dari keranjang ke nampan kuning!',
          veggieId: chosen[0] ?? 'wortel',
        };
      case 'WALK_SINK':
        return {
          kind: 'walk_sink' as VisualActivityKind,
          title: 'Ayo ke Wastafel!',
          shortCue: 'Bawa bahan ke kotak kuning wastafel!',
          veggieId: activeVeg,
        };
      case 'SCRUB':
        return {
          kind: 'wash' as VisualActivityKind,
          title: `Cuci ${activeVegName}!`,
          shortCue: 'Gosok bahannya langsung di bawah air wastafel!',
          veggieId: activeVeg,
        };
      case 'WALK_BOARD':
        return {
          kind: 'walk_board' as VisualActivityKind,
          title: 'Ayo ke Talenan!',
          shortCue: 'Bawa bahan bersih ke talenan!',
          veggieId: activeVeg,
        };
      case 'CHOP':
        return {
          kind: 'chop' as VisualActivityKind,
          title: `Potong ${activeVegName}!`,
          shortCue: 'Geser naik-turun di talenan 3D!',
          veggieId: activeVeg,
        };
      case 'WALK_BLENDER':
        return {
          kind: 'walk_blender' as VisualActivityKind,
          title: 'Ayo ke Blender!',
          shortCue: 'Jalan ke kotak kuning blender!',
          veggieId: activeVeg,
          colorHex: juiceColor,
        };
      case 'LOAD_BLENDER':
        return {
          kind: 'blender_add' as VisualActivityKind,
          title: 'Masukkan Potongan ke Blender!',
          shortCue: 'Tarik potongan 3D ke dalam wadah blender!',
          veggieId: activeVeg,
          colorHex: juiceColor,
        };
      case 'LID_AND_BLEND':
        return {
          kind: 'blender_spin' as VisualActivityKind,
          title: lidClosed ? 'Putar Blender!' : 'Tutup Wadah Blender!',
          shortCue: lidClosed
            ? 'Tekan & tahan tombol hijau blender 3D sampai halus!'
            : 'Seret tutup hitam 3D ke atas wadah blender!',
          colorHex: juiceColor,
        };
      case 'POUR':
        return {
          kind: 'pour_juice' as VisualActivityKind,
          title: 'Tuang Jus ke Gelas!',
          shortCue: 'Geser di atas gelas & blender 3D untuk menuang jus!',
          colorHex: juiceColor,
        };
      case 'GARNISH':
        return {
          kind: 'garnish_juice' as VisualActivityKind,
          title: 'Hias Gelas Jus!',
          shortCue: 'Seret sedotan, jeruk, atau payung 3D ke atas gelas!',
          colorHex: juiceColor,
        };
      default:
        return {
          kind: 'garnish_juice' as VisualActivityKind,
          title: `${juiceTitle} Siap!`,
          shortCue: 'Kamu mendapat lencana Ahli Jus!',
          colorHex: juiceColor,
        };
    }
  })();

  return (
    <>
      <div className="pointer-events-auto">
        <VoxelVisualGuide {...guideProps} />
      </div>

      <div
        className={`pointer-events-auto w-full max-w-md mx-auto ${
          isWalkingPhase ? 'mb-28 sm:mb-0' : ''
        } bg-white/95 rounded-2xl border-2 border-cyan-400 shadow-lg px-4 py-2 text-center`}
      >
        {phase === 'WALK_BASKET' &&
          (nearStation === 'basket' ? (
            <button
              type="button"
              onClick={handleEngageBasket}
              className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-display font-bold text-base border-b-4 border-cyan-700 cursor-pointer"
            >
              Pilih Bahan Jus! (E)
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Footprints className="w-4 h-4 text-cyan-600" />
              <span>Jalan ke kotak kuning Keranjang</span>
            </span>
          ))}

        {phase === 'CHOOSE' && (
          <div className="flex items-center justify-between gap-2">
            <span className="font-display font-bold text-xs sm:text-sm text-cyan-950">
              Bahan dipilih: {chosen.length}/3
            </span>
            {chosen.length >= 2 && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSuccess();
                  setPhase('WALK_SINK');
                }}
                className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-display font-bold text-xs sm:text-sm border-b-4 border-emerald-700 cursor-pointer"
              >
                Lanjut ke Wastafel!
              </button>
            )}
          </div>
        )}

        {phase === 'WALK_SINK' &&
          (nearStation === 'sink' ? (
            <button
              type="button"
              onClick={handleEngageSink}
              className="px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-display font-bold text-base border-b-4 border-sky-700 cursor-pointer"
            >
              Cuci di Wastafel! (E)
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Footprints className="w-4 h-4 text-sky-600" />
              <span>Jalan ke kotak kuning Wastafel</span>
            </span>
          ))}

        {phase === 'SCRUB' && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-display font-bold text-sky-900">
              <span>Cuci {activeVegName} ({vegIdx + 1}/{chosen.length})</span>
              <span className="tabular-nums">{Math.round(scrubPct)}%</span>
            </div>
            <div className="w-full h-3 bg-sky-100 rounded-full overflow-hidden border border-sky-300">
              <div style={{ width: `${scrubPct}%` }} className="h-full bg-sky-500 transition-all duration-75" />
            </div>
          </div>
        )}

        {phase === 'WALK_BOARD' &&
          (nearStation === 'board' ? (
            <button
              type="button"
              onClick={handleEngageBoard}
              className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-display font-bold text-base border-b-4 border-amber-600 cursor-pointer"
            >
              Taruh di Talenan! (E)
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Footprints className="w-4 h-4 text-amber-500" />
              <span>Jalan ke kotak kuning Talenan</span>
            </span>
          ))}

        {phase === 'CHOP' && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-display font-bold text-orange-900">
              <span>Potong {activeVegName} ({vegIdx + 1}/{chosen.length})</span>
              <span className="tabular-nums">{sliceCount}/3 irisan</span>
            </div>
            <div className="w-full h-3 bg-orange-100 rounded-full overflow-hidden border border-orange-300">
              <div style={{ width: `${(sliceCount / 3) * 100}%` }} className="h-full bg-orange-500 transition-all duration-100" />
            </div>
          </div>
        )}

        {phase === 'WALK_BLENDER' &&
          (nearStation === 'blender' ? (
            <button
              type="button"
              onClick={handleEngageBlender}
              className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-display font-bold text-base border-b-4 border-cyan-700 cursor-pointer"
            >
              Buat Jus di Blender! (E)
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Footprints className="w-4 h-4 text-cyan-600" />
              <span>Jalan ke kotak kuning Blender</span>
            </span>
          ))}

        {phase === 'LOAD_BLENDER' && (
          <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-display font-bold text-cyan-950">
            <Hand className="w-4 h-4 text-cyan-600" />
            <span>Tarik potongan 3D ke wadah blender ({inJar.length}/{chosen.length})</span>
          </div>
        )}

        {phase === 'LID_AND_BLEND' &&
          (!lidClosed ? (
            <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-display font-bold text-cyan-950">
              <Hand className="w-4 h-4 text-cyan-600" />
              <span>Seret tutup hitam 3D ke atas wadah blender!</span>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                <div
                  style={{ width: `${blendPct}%`, backgroundColor: juiceColor }}
                  className="h-full transition-all duration-75"
                />
              </div>
              <button
                type="button"
                onPointerDown={() => {
                  soundEngine.playSplash();
                  setHoldingBlend(true);
                }}
                onPointerUp={() => setHoldingBlend(false)}
                onPointerLeave={() => setHoldingBlend(false)}
                onPointerCancel={() => setHoldingBlend(false)}
                className={`px-5 py-2 rounded-xl font-display font-bold text-sm border-b-4 select-none touch-none cursor-pointer ${
                  holdingBlend
                    ? 'bg-emerald-600 border-emerald-800 text-white scale-95'
                    : 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700 text-white'
                }`}
              >
                {holdingBlend ? `Memblender... (${blendPct}%)` : 'TEKAN & TAHAN Blender (atau Tombol Hijau 3D)!'}
              </button>
            </div>
          ))}

        {phase === 'POUR' && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-display font-bold text-cyan-900">
              <span>Tuang Jus ke Gelas 3D</span>
              <span className="tabular-nums">{Math.round(pourPct)}%</span>
            </div>
            <div className="w-full h-3 bg-cyan-100 rounded-full overflow-hidden border border-cyan-300">
              <div style={{ width: `${pourPct}%`, backgroundColor: juiceColor }} className="h-full transition-all duration-75" />
            </div>
          </div>
        )}

        {phase === 'GARNISH' && (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {JUICE_NAMES.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  setJuiceTitle(n);
                }}
                className={`px-2.5 py-1 rounded-lg font-bold text-xs border cursor-pointer ${
                  juiceTitle === n
                    ? 'bg-emerald-200 border-emerald-500 text-emerald-950'
                    : 'bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              disabled={!garnishApplied}
              onClick={() => {
                soundEngine.playFanfare();
                setPhase('DONE');
                onEarnBadge();
              }}
              className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-white font-display font-bold text-xs sm:text-sm border-b-4 border-emerald-700 cursor-pointer"
            >
              Selesai!
            </button>
          </div>
        )}

        {phase === 'DONE' && (
          <p className="font-display font-bold text-base sm:text-lg text-emerald-700 py-0.5">
            Luar biasa! Kamu mendapat lencana Ahli Jus!
          </p>
        )}
      </div>
    </>
  );
};

/* ============================================================================
 * RUMAH 3: KERAJINAN MERONCE (Lencana: Peronce Kreatif)
 * Direct 3D Bead-to-Cord-Hole Threading
 * ==========================================================================*/
interface BeadOption {
  id: string;
  shapeLabel: string;
  shape: 'wortel' | 'tomat' | 'brokoli' | 'bunga' | 'jagung';
  vegId?: 'wortel' | 'tomat' | 'brokoli' | 'jagung';
  colorName: 'merah' | 'hijau' | 'oranye' | 'kuning' | 'ungu';
  hex: string;
  size: 'sm' | 'lg';
}

const BEAD_PALETTE: BeadOption[] = [
  { id: 'b1', shapeLabel: 'Tomat', shape: 'tomat', vegId: 'tomat', colorName: 'merah', hex: '#EF4444', size: 'lg' },
  { id: 'b2', shapeLabel: 'Jagung', shape: 'jagung', vegId: 'jagung', colorName: 'kuning', hex: '#FACC15', size: 'sm' },
  { id: 'b3', shapeLabel: 'Brokoli', shape: 'brokoli', vegId: 'brokoli', colorName: 'hijau', hex: '#22C55E', size: 'lg' },
  { id: 'b4', shapeLabel: 'Wortel', shape: 'wortel', vegId: 'wortel', colorName: 'oranye', hex: '#FB923C', size: 'sm' },
  { id: 'b5', shapeLabel: 'Bunga', shape: 'bunga', colorName: 'ungu', hex: '#A855F7', size: 'lg' },
];

const NECKLACE_STORAGE_KEY = 'lala_necklace_collection_v1';

export const MeronceActivity: React.FC<ActivityProps> = ({
  onEarnBadge,
  onSyncInterior,
}) => {
  const { subscribe } = useInterior3D();
  const [stage, setStage] = useState<'PATTERN' | 'FREE' | 'DONE'>('PATTERN');
  const [stringBeads, setStringBeads] = useState<BeadOption[]>([]);
  const [cueText, setCueText] = useState(
    'Seret manik 3D MERAH & KUNING langsung ke lubang ujung tali!'
  );
  const [savedCount, setSavedCount] = useState<number>(() => {
    try {
      const raw = window.localStorage.getItem(NECKLACE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.length : 0;
      }
    } catch {
      // ignore
    }
    return 0;
  });

  const beadDraggables = useMemo<Draggable3DConfig[]>(
    () =>
      stage === 'DONE'
        ? []
        : BEAD_PALETTE.map((b) => ({
            id: `bead_${b.id}`,
            targetId: 'cordHole',
            propKind: 'bead',
            beadColor: b.hex,
          })),
    [stage]
  );

  useEffect(() => {
    const beadItems: Bead3DItem[] = stringBeads.map((b) => ({
      shape: b.shape,
      hex: b.hex,
      size: b.size,
    }));
    onSyncInterior({
      walkEnabled: false,
      focusStation: null,
      cameraMode: stage === 'DONE' ? 'showcase' : 'closeup',
      closeupMode: stage === 'DONE' ? 'none' : 'drag_items',
      activeDraggables: beadDraggables,
      activeDropTargetId: stage === 'DONE' ? null : 'cordHole',
      lalaAnim: stage === 'DONE' ? 'happy' : 'sitCraft',
      heldProp: stage === 'DONE' ? 'necklace' : 'none',
      lalaHappy: stage === 'DONE',
      beadColors: stringBeads.map((b) => b.hex),
      beadItems,
    });
  }, [stage, stringBeads, beadDraggables, onSyncInterior]);

  const handle3DEventRef = useRef<(ev: Interior3DEvent) => void>(() => {});
  handle3DEventRef.current = (ev) => {
    if (ev.type !== 'drop' || ev.targetId !== 'cordHole' || stage === 'DONE') return;
    const id = ev.itemId.replace('bead_', '');
    const bead = BEAD_PALETTE.find((b) => b.id === id);
    if (!bead) return;

    if (stage === 'PATTERN') {
      const expected: 'merah' | 'kuning' = stringBeads.length % 2 === 0 ? 'merah' : 'kuning';
      if (bead.colorName !== expected) {
        soundEngine.playGentleError();
        setCueText(
          expected === 'merah'
            ? 'Ikuti pola: sekarang seret manik MERAH (Tomat)!'
            : 'Ikuti pola: sekarang seret manik KUNING (Jagung)!'
        );
        return;
      }
    }

    soundEngine.playPop();
    setStringBeads((prev) => {
      const next = [...prev, bead];
      if (stage === 'PATTERN' && next.length >= 4) {
        soundEngine.playSuccess();
        window.setTimeout(() => {
          setStringBeads([]);
          setStage('FREE');
          setCueText('Bagus! Sekarang rangkai 5 manik warna bebas sesukamu!');
        }, 550);
      }
      return next;
    });
  };

  useEffect(() => subscribe((ev) => handle3DEventRef.current(ev)), [subscribe]);

  const handleFinishNecklace = () => {
    soundEngine.playFanfare();
    try {
      const raw = window.localStorage.getItem(NECKLACE_STORAGE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      const nextList = Array.isArray(list)
        ? [...list, stringBeads.map((b) => b.hex)]
        : [stringBeads.map((b) => b.hex)];
      window.localStorage.setItem(NECKLACE_STORAGE_KEY, JSON.stringify(nextList));
      setSavedCount(nextList.length);
    } catch {
      // ignore storage errors
    }
    setStage('DONE');
    onEarnBadge();
  };

  return (
    <>
      <div className="pointer-events-auto">
        <VoxelVisualGuide
          kind="meronce"
          title={
            stage === 'PATTERN'
              ? 'Meronce: Pola Merah - Kuning'
              : stage === 'FREE'
                ? 'Meronce Kalung Sayur!'
                : 'Kalung Tersimpan di Koleksi!'
          }
          shortCue={cueText}
        />
      </div>

      <div className="pointer-events-auto w-full max-w-md mx-auto bg-white/95 rounded-2xl border-2 border-purple-400 shadow-lg px-4 py-2 text-center">
        {stage === 'PATTERN' && (
          <div className="flex items-center justify-center gap-2">
            <span className="text-xs font-display font-bold text-purple-900">Pola ({stringBeads.length}/4):</span>
            {['#EF4444', '#FACC15', '#EF4444', '#FACC15'].map((hex, i) => (
              <div
                key={i}
                style={{ backgroundColor: hex }}
                className={`w-6 h-6 rounded-md border-2 border-white shadow flex items-center justify-center ${
                  i === stringBeads.length ? 'ring-2 ring-purple-600 scale-110' : i < stringBeads.length ? 'opacity-100' : 'opacity-50'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-slate-900/70" />
              </div>
            ))}
          </div>
        )}

        {stage === 'FREE' && (
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setStringBeads([])}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ulang</span>
            </button>
            <button
              type="button"
              disabled={stringBeads.length < 5}
              onClick={handleFinishNecklace}
              className="inline-flex items-center gap-1.5 px-5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-45 text-white font-display font-bold text-sm border-b-4 border-purple-800 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Selesai! ({stringBeads.length}/5)</span>
            </button>
          </div>
        )}

        {stage === 'DONE' && (
          <div className="flex flex-col items-center gap-0.5">
            <p className="font-display font-bold text-base sm:text-lg text-emerald-700">
              Hore! Kamu mendapat lencana Peronce Kreatif!
            </p>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-800">
              <Award className="w-4 h-4" />
              <span>Koleksi Kalung Lala: {savedCount} karya tersimpan</span>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
