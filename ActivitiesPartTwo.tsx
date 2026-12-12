import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Palette,
  Paintbrush,
  Eraser,
  CheckCircle2,
  ShoppingBasket,
  Sun,
  Footprints,
  Award,
  Hand,
  Image as ImageIcon,
} from 'lucide-react';
import { HandActivityPose } from '../../types/game';
import { ExtendedVeggieId } from '../../three/models/VeggiesAndNpcModels';
import { soundEngine } from '../../utils/soundEngine';
import {
  Draggable3DConfig,
  Interior3DEvent,
  InteriorStateSync,
  StationId,
  StoreRackId,
  useInterior3D,
} from './HouseInteriorShell';
import {
  VisualActivityKind,
  VoxelVeggiePicture,
  VoxelVisualGuide,
} from './VoxelVisualGuide';

interface PartTwoActivityProps {
  handPoseRef: React.MutableRefObject<HandActivityPose>;
  nearStation?: StationId | null;
  onEarnBadge: () => void;
  onSyncInterior: (patch: InteriorStateSync) => void;
}

/* ============================================================================
 * RUMAH 4: SENI DAN KREATIVITAS (Lencana: Seniman Sayur)
 * Direct 3D Desk Painting & Stamping directly onto the 3D Paper Mesh!
 * ==========================================================================*/
type StampKind = 'wortel' | 'kentang' | 'tomat' | 'brokoli' | 'bayam';

const PAINT_COLORS = [
  { name: 'Oranye', hex: '#F97316' },
  { name: 'Merah', hex: '#EF4444' },
  { name: 'Hijau', hex: '#22C55E' },
  { name: 'Kuning', hex: '#FACC15' },
  { name: 'Ungu', hex: '#A855F7' },
  { name: 'Biru', hex: '#38BDF8' },
];

const STAMP_OPTIONS: { id: StampKind; label: string }[] = [
  { id: 'wortel', label: 'Wortel' },
  { id: 'kentang', label: 'Kentang' },
  { id: 'tomat', label: 'Tomat' },
  { id: 'brokoli', label: 'Brokoli' },
  { id: 'bayam', label: 'Bayam' },
];

const ART_GALLERY_STORAGE_KEY = 'lala_art_gallery_v1';

export const SeniKreativitasActivity: React.FC<PartTwoActivityProps> = ({
  onEarnBadge,
  onSyncInterior,
}) => {
  const { subscribe, getPaperDataUrl, clearPaperCanvas, stampOutlineOnPaper } = useInterior3D();
  const [mode, setMode] = useState<'STAMP' | 'BRUSH' | 'DONE'>('STAMP');
  const [selectedColor, setSelectedColor] = useState(PAINT_COLORS[0].hex);
  const [selectedStamp, setSelectedStamp] = useState<StampKind>('wortel');
  const [brushSize, setBrushSize] = useState<number>(10);
  const [inkLoaded, setInkLoaded] = useState(false);
  const [stampCount, setStampCount] = useState(0);
  const [paintStrokeCount, setPaintStrokeCount] = useState(0);
  const [hint, setHint] = useState(
    'Ketuk mangkuk cat 3D di meja untuk mencelup, lalu ketuk kertas di atas meja!'
  );
  const [savedArtworkUrl, setSavedArtworkUrl] = useState<string | null>(null);
  const [galleryCount, setGalleryCount] = useState<number>(() => {
    try {
      const raw = window.localStorage.getItem(ART_GALLERY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.length : 0;
      }
    } catch {
      // ignore storage errors
    }
    return 0;
  });

  useEffect(() => {
    onSyncInterior({
      walkEnabled: false,
      focusStation: null,
      cameraMode: mode === 'DONE' ? 'showcase' : 'closeup',
      closeupMode: mode === 'DONE' ? 'none' : mode === 'BRUSH' ? 'paint_brush' : 'paint_stamp',
      activeDraggables: [],
      activeDropTargetId: null,
      lalaAnim: mode === 'DONE' ? 'happy' : 'sitCraft',
      heldProp: mode === 'DONE' ? 'none' : mode === 'BRUSH' ? 'brush' : 'stamp',
      lalaHappy: mode === 'DONE',
      stampKind: selectedStamp,
      stampCount,
      stampColor: selectedColor,
      stampDipped: inkLoaded,
      brushDipped: mode === 'BRUSH',
      brushColor: selectedColor,
      brushSize,
      paintStrokeCount,
    });
  }, [mode, selectedStamp, stampCount, paintStrokeCount, selectedColor, brushSize, inkLoaded, onSyncInterior]);

  const handle3DEventRef = useRef<(ev: Interior3DEvent) => void>(() => {});
  handle3DEventRef.current = (ev) => {
    if (mode === 'DONE') return;
    if (ev.type === 'paint_dip') {
      setSelectedColor(ev.hex);
      setInkLoaded(true);
      setHint(
        mode === 'STAMP'
          ? 'Stempel tercelup cat! Ketuk kertas 3D di meja untuk mencetak!'
          : 'Cat kuas siap! Lukis langsung di atas kertas 3D!'
      );
    } else if (ev.type === 'paint_stamp') {
      setStampCount(ev.count);
      setInkLoaded(false);
      setHint('Bagus! Celup mangkuk cat lagi atau pindah ke Kuas!');
    } else if (ev.type === 'paint_brush') {
      setPaintStrokeCount(ev.count);
    }
  };

  useEffect(() => subscribe((ev) => handle3DEventRef.current(ev)), [subscribe]);

  const readyToFinish = stampCount >= 3 && paintStrokeCount >= 3;

  const handleFinishArt = () => {
    soundEngine.playFanfare();
    const dataUrl = getPaperDataUrl();
    if (dataUrl) {
      setSavedArtworkUrl(dataUrl);
      try {
        const raw = window.localStorage.getItem(ART_GALLERY_STORAGE_KEY);
        const list = raw ? JSON.parse(raw) : [];
        const nextList = Array.isArray(list) ? [...list, dataUrl].slice(-6) : [dataUrl];
        window.localStorage.setItem(ART_GALLERY_STORAGE_KEY, JSON.stringify(nextList));
        setGalleryCount(nextList.length);
      } catch {
        // ignore storage quota errors
      }
    }
    setMode('DONE');
    onEarnBadge();
  };

  const guideKind: VisualActivityKind =
    mode === 'DONE'
      ? 'done'
      : mode === 'BRUSH'
        ? 'brush_paint'
        : inkLoaded
          ? 'stamp_press'
          : 'stamp_dip';

  const guideTitle =
    mode === 'DONE'
      ? 'Lukisan Sayur Disimpan ke Galeri!'
      : mode === 'BRUSH'
        ? 'Lukis Langsung di Kertas Meja!'
        : inkLoaded
          ? 'Ketuk Kertas 3D untuk Mencetak!'
          : 'Celup Stempel ke Mangkuk Cat 3D!';

  return (
    <>
      <div className="pointer-events-auto">
        <VoxelVisualGuide
          kind={guideKind}
          title={guideTitle}
          shortCue={hint}
          colorHex={selectedColor}
          veggieId={selectedStamp}
          stepPictures={
            mode !== 'DONE'
              ? [
                  {
                    label: 'Cat',
                    kind: 'tool',
                    icon: (
                      <span
                        className="w-4 h-4 rounded-sm border border-slate-700 inline-block"
                        style={{ backgroundColor: selectedColor }}
                      />
                    ),
                  },
                  {
                    label: mode === 'STAMP' ? `Stempel ${stampCount}/3` : `Kuas ${paintStrokeCount}/3`,
                    kind: 'action',
                    icon:
                      mode === 'STAMP' ? (
                        <VoxelVeggiePicture id={selectedStamp} className="w-5 h-5" />
                      ) : (
                        <Paintbrush className="w-4 h-4 text-emerald-700" />
                      ),
                  },
                  {
                    label: 'Galeri',
                    kind: 'result',
                    icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
                  },
                ]
              : undefined
          }
        />
      </div>

      {/* Compact Tool Strip at Bottom — 3D Desk & Paper occupy the full center viewport */}
      <div className="pointer-events-auto w-full max-w-2xl mx-auto bg-white/95 rounded-2xl border-2 border-amber-400 shadow-lg px-3 py-2">
        {mode !== 'DONE' ? (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPop();
                    setMode('STAMP');
                    setHint('Ketuk mangkuk cat 3D, lalu ketuk kertas di atas meja!');
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-display font-bold text-xs cursor-pointer ${
                    mode === 'STAMP'
                      ? 'bg-amber-400 text-amber-950 border-b-2 border-amber-600'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>1. Stempel ({stampCount}/3)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPop();
                    setMode('BRUSH');
                    setHint('Gerakkan jarimu atau mouse langsung di kertas 3D untuk melukis!');
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-display font-bold text-xs cursor-pointer ${
                    mode === 'BRUSH'
                      ? 'bg-emerald-500 text-white border-b-2 border-emerald-700'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <Paintbrush className="w-3.5 h-3.5" />
                  <span>2. Kuas ({paintStrokeCount}/3)</span>
                </button>
              </div>

              <div className="flex items-center gap-1">
                {PAINT_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => {
                      soundEngine.playSplash();
                      setSelectedColor(c.hex);
                      setInkLoaded(true);
                    }}
                    aria-label={c.name}
                    style={{ backgroundColor: c.hex }}
                    className={`w-6 h-6 rounded-md border-2 cursor-pointer ${
                      selectedColor === c.hex ? 'border-slate-900 scale-110' : 'border-white'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {mode === 'STAMP' ? (
                <div className="flex flex-wrap gap-1">
                  {STAMP_OPTIONS.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playPop();
                        setSelectedStamp(st.id);
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg font-display font-bold text-[11px] border cursor-pointer ${
                        selectedStamp === st.id
                          ? 'bg-orange-100 border-orange-500 text-orange-950'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <VoxelVeggiePicture id={st.id} className="w-5 h-5" />
                      <span className="hidden sm:inline">{st.label}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  {[
                    { label: 'Sedang', size: 8 },
                    { label: 'Tebal', size: 16 },
                  ].map((b) => (
                    <button
                      key={b.size}
                      type="button"
                      onClick={() => {
                        soundEngine.playPop();
                        setBrushSize(b.size);
                      }}
                      className={`px-2.5 py-1 rounded-lg font-display font-bold text-xs border cursor-pointer ${
                        brushSize === b.size
                          ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playPop();
                      stampOutlineOnPaper();
                      setHint('Sketsa muncul di kertas 3D! Warnai pakai kuas!');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 border border-amber-400 text-amber-950 font-display font-bold text-xs cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Sketsa</span>
                  </button>
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    clearPaperCanvas();
                    setStampCount(0);
                    setPaintStrokeCount(0);
                    soundEngine.playPop();
                  }}
                  aria-label="Bersihkan kertas"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!readyToFinish}
                  onClick={handleFinishArt}
                  className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-white font-display font-bold text-xs sm:text-sm border-b-2 border-emerald-700 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Simpan Karya!</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5 py-0.5">
            {savedArtworkUrl && (
              <img
                src={savedArtworkUrl}
                alt="Hasil Lukisan Lala"
                className="w-48 h-16 object-contain rounded-lg border-2 border-amber-300 bg-[#FFFDF5] shadow"
              />
            )}
            <p className="font-display font-bold text-base sm:text-lg text-emerald-700">
              Hebat! Kamu mendapat lencana Seniman Sayur!
            </p>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
              <Award className="w-4 h-4" />
              <span>Galeri Karya Lala: {galleryCount} lukisan tersimpan</span>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

/* ============================================================================
 * RUMAH 5: TOKO SAYUR 3D (Lencana: Pembeli Cerdas)
 * Direct 3D Basket Pick -> 3D Store Walk & Rack Pick -> Math & Color -> 3D Coin Cashier
 * ==========================================================================*/
interface TokoSayurProps extends PartTwoActivityProps {
  nearRackId: StoreRackId | null;
}

const SHOPPING_TARGET: Record<'wortel' | 'brokoli' | 'tomat', number> = {
  wortel: 2,
  brokoli: 1,
  tomat: 3,
};

const RACK_NAMES: Record<StoreRackId, string> = {
  wortel: 'Wortel',
  brokoli: 'Brokoli',
  tomat: 'Tomat',
  bayam: 'Bayam',
  mentimun: 'Mentimun',
  kentang: 'Kentang',
  jagung: 'Jagung',
};

type ShopPhase =
  | 'PICK_BASKET'
  | 'SHOP'
  | 'COUNT'
  | 'GROUP'
  | 'WALK_CASHIER'
  | 'PAY_CASHIER'
  | 'DONE';

export const TokoSayurActivity: React.FC<TokoSayurProps> = ({
  nearStation,
  nearRackId,
  onEarnBadge,
  onSyncInterior,
}) => {
  const { subscribe } = useInterior3D();
  const [phase, setPhase] = useState<ShopPhase>('PICK_BASKET');
  const [basket, setBasket] = useState({ wortel: 0, brokoli: 0, tomat: 0 });
  const [feedback, setFeedback] = useState(
    'Seret keranjang belanja 3D menuju tangan Lala!'
  );
  const [cashierPaid, setCashierPaid] = useState(false);

  const basketItems = useMemo<ExtendedVeggieId[]>(() => {
    const items: ExtendedVeggieId[] = [];
    for (let i = 0; i < basket.wortel; i++) items.push('wortel');
    for (let i = 0; i < basket.brokoli; i++) items.push('brokoli');
    for (let i = 0; i < basket.tomat; i++) items.push('tomat');
    return items;
  }, [basket]);

  useEffect(() => {
    if (phase === 'PICK_BASKET') {
      onSyncInterior({
        walkEnabled: false,
        storeWalkEnabled: false,
        targetStation: null,
        focusStation: null,
        cameraMode: 'closeup',
        closeupMode: 'drag_items',
        activeDraggables: [{ id: 'pick_basket', targetId: 'lalaHandsBasket', propKind: 'basket' }],
        activeDropTargetId: 'lalaHandsBasket',
        heldProp: 'none',
        lalaAnim: 'idle',
        lalaHappy: false,
        basketItems,
        cashierPaid: false,
      });
    } else if (phase === 'SHOP') {
      onSyncInterior({
        walkEnabled: false,
        storeWalkEnabled: true,
        targetStation: null,
        focusStation: null,
        cameraMode: 'room',
        closeupMode: 'none',
        activeDraggables: [],
        activeDropTargetId: null,
        heldProp: 'basket',
        lalaAnim: 'carry',
        basketItems,
      });
    } else if (phase === 'COUNT' || phase === 'GROUP') {
      onSyncInterior({
        walkEnabled: false,
        storeWalkEnabled: false,
        targetStation: null,
        focusStation: null,
        cameraMode: 'room',
        closeupMode: 'none',
        activeDraggables: [],
        activeDropTargetId: null,
        heldProp: 'basket',
        lalaAnim: 'carry',
        basketItems,
      });
    } else if (phase === 'WALK_CASHIER') {
      onSyncInterior({
        walkEnabled: true,
        storeWalkEnabled: false,
        targetStation: 'cashier',
        focusStation: null,
        cameraMode: 'room',
        closeupMode: 'none',
        activeDraggables: [],
        activeDropTargetId: null,
        heldProp: 'basket',
        lalaAnim: 'carry',
        basketItems,
      });
    } else if (phase === 'PAY_CASHIER') {
      onSyncInterior({
        walkEnabled: false,
        storeWalkEnabled: false,
        targetStation: null,
        focusStation: 'cashier',
        cameraMode: 'closeup',
        closeupMode: cashierPaid ? 'none' : 'drag_items',
        activeDraggables: cashierPaid
          ? []
          : [{ id: 'cashier_coin', targetId: 'cashRegister', propKind: 'coin' }],
        activeDropTargetId: cashierPaid ? null : 'cashRegister',
        heldProp: 'none',
        lalaAnim: 'interact',
        basketItems,
        cashierPaid,
      });
    } else {
      onSyncInterior({
        walkEnabled: false,
        storeWalkEnabled: false,
        targetStation: null,
        focusStation: 'cashier',
        cameraMode: 'showcase',
        closeupMode: 'none',
        activeDraggables: [],
        activeDropTargetId: null,
        heldProp: 'basket',
        lalaAnim: 'happy',
        lalaHappy: true,
        basketItems,
        cashierPaid: true,
      });
    }
  }, [phase, basketItems, cashierPaid, onSyncInterior]);

  const handlePickFromRack = (rack: StoreRackId) => {
    if (rack !== 'wortel' && rack !== 'brokoli' && rack !== 'tomat') {
      soundEngine.playGentleError();
      setFeedback(`${RACK_NAMES[rack]} tidak ada di daftar belanja!`);
      return;
    }
    if (basket[rack] >= SHOPPING_TARGET[rack]) {
      soundEngine.playGentleError();
      setFeedback(`${RACK_NAMES[rack]} di keranjang sudah cukup!`);
      return;
    }

    soundEngine.playPickup();
    const next = { ...basket, [rack]: basket[rack] + 1 };
    setBasket(next);
    setFeedback(`1 ${RACK_NAMES[rack]} masuk ke keranjang Lala!`);

    if (
      next.wortel === SHOPPING_TARGET.wortel &&
      next.brokoli === SHOPPING_TARGET.brokoli &&
      next.tomat === SHOPPING_TARGET.tomat
    ) {
      soundEngine.playSuccess();
      window.setTimeout(() => {
        setPhase('COUNT');
        setFeedback('Semua sayur lengkap! Ayo hitung jumlahnya!');
      }, 600);
    }
  };

  const handle3DEventRef = useRef<(ev: Interior3DEvent) => void>(() => {});
  handle3DEventRef.current = (ev) => {
    if (ev.type === 'drop' && phase === 'PICK_BASKET' && ev.targetId === 'lalaHandsBasket') {
      soundEngine.playPickup();
      setPhase('SHOP');
      setFeedback('Bagus! Jalan ke rak 3D wortel, brokoli, dan tomat!');
    } else if (ev.type === 'drop' && phase === 'PAY_CASHIER' && ev.targetId === 'cashRegister') {
      soundEngine.playFanfare();
      setCashierPaid(true);
      setFeedback('Ting! Pembayaran selesai! Sayur siap dibawa pulang!');
      onEarnBadge();
      window.setTimeout(() => setPhase('DONE'), 450);
    }
  };

  useEffect(() => subscribe((ev) => handle3DEventRef.current(ev)), [subscribe]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyE') return;
      if (phase === 'SHOP' && nearRackId) {
        handlePickFromRack(nearRackId);
      } else if (phase === 'WALK_CASHIER' && nearStation === 'cashier') {
        soundEngine.playPop();
        setPhase('PAY_CASHIER');
        setFeedback('Seret koin emas 3D ke mesin kasir untuk membayar!');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const guideKind: VisualActivityKind =
    phase === 'PICK_BASKET'
      ? 'walk_basket'
      : phase === 'SHOP'
        ? 'shop_walk'
        : phase === 'COUNT'
          ? 'shop_count'
          : phase === 'GROUP'
            ? 'shop_group'
            : phase === 'WALK_CASHIER' || phase === 'PAY_CASHIER'
              ? 'pay_cashier'
              : 'done';

  const guideTitle =
    phase === 'PICK_BASKET'
      ? 'Ambil Keranjang Belanja 3D!'
      : phase === 'SHOP'
        ? 'Ayo Belanja Sayur!'
        : phase === 'COUNT'
          ? 'Hitung Isi Keranjang!'
          : phase === 'GROUP'
            ? 'Pilih Sayur Berwarna Hijau!'
            : phase === 'WALK_CASHIER'
              ? 'Jalan ke Meja Kasir!'
              : phase === 'PAY_CASHIER'
                ? 'Bayar dengan Koin 3D!'
                : 'Belanja Selesai!';

  const isWalkingPhase = phase === 'SHOP' || phase === 'WALK_CASHIER';

  return (
    <>
      <div className="pointer-events-auto">
        <VoxelVisualGuide
          kind={guideKind}
          title={guideTitle}
          shortCue={feedback}
          veggieId={nearRackId ?? 'wortel'}
          stepPictures={[
            {
              label: `${basket.wortel}/2`,
              kind: 'tool',
              icon: <VoxelVeggiePicture id="wortel" className="w-5 h-5" />,
            },
            {
              label: `${basket.brokoli}/1`,
              kind: 'action',
              icon: <VoxelVeggiePicture id="brokoli" className="w-5 h-5" />,
            },
            {
              label: `${basket.tomat}/3`,
              kind: 'result',
              icon: <VoxelVeggiePicture id="tomat" className="w-5 h-5" />,
            },
          ]}
        />
      </div>

      <div
        className={`pointer-events-auto w-full max-w-lg mx-auto ${
          isWalkingPhase ? 'mb-28 sm:mb-0' : ''
        } bg-white/95 rounded-2xl border-2 border-rose-400 shadow-lg px-4 py-2.5 text-center`}
      >
        {phase === 'PICK_BASKET' && (
          <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-display font-bold text-rose-950">
            <Hand className="w-4 h-4 text-rose-500" />
            <span>Seret keranjang 3D ke lingkaran hijau di tangan Lala!</span>
          </div>
        )}

        {phase === 'SHOP' &&
          (nearRackId ? (
            <button
              type="button"
              onClick={() => handlePickFromRack(nearRackId)}
              className="inline-flex items-center justify-center gap-2 px-6 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-display font-bold text-base border-b-4 border-emerald-700 cursor-pointer"
            >
              <VoxelVeggiePicture id={nearRackId} className="w-6 h-6" />
              <span>Ambil {RACK_NAMES[nearRackId]}! (E)</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Footprints className="w-4 h-4 text-rose-500" />
              <span>Dekati rak Wortel, Brokoli, atau Tomat di toko!</span>
            </div>
          ))}

        {phase === 'COUNT' && (
          <div>
            <div className="flex items-center justify-center gap-2 mb-2 flex-wrap">
              <span className="inline-flex items-center gap-1 bg-orange-50 px-2 py-0.5 rounded-lg border border-orange-200 font-display font-bold text-sm">
                <VoxelVeggiePicture id="wortel" className="w-5 h-5" /> 2
              </span>
              <span className="font-bold">+</span>
              <span className="inline-flex items-center gap-1 bg-lime-50 px-2 py-0.5 rounded-lg border border-lime-200 font-display font-bold text-sm">
                <VoxelVeggiePicture id="brokoli" className="w-5 h-5" /> 1
              </span>
              <span className="font-bold">+</span>
              <span className="inline-flex items-center gap-1 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200 font-display font-bold text-sm">
                <VoxelVeggiePicture id="tomat" className="w-5 h-5" /> 3
              </span>
              <span className="font-display font-bold">= ?</span>
            </div>
            <div className="flex justify-center gap-3">
              {[4, 6, 8].map((ans) => (
                <button
                  key={ans}
                  type="button"
                  onClick={() => {
                    if (ans === 6) {
                      soundEngine.playSuccess();
                      setPhase('GROUP');
                      setFeedback('Tepat! Jumlahnya 6 sayuran segar!');
                    } else {
                      soundEngine.playGentleError();
                      setFeedback('Ayo hitung pelan-pelan: 2 + 1 + 3 = ...');
                    }
                  }}
                  className="px-6 py-1.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-amber-950 font-display font-bold text-xl border-b-4 border-amber-500 cursor-pointer"
                >
                  {ans}
                </button>
              ))}
            </div>
          </div>
        )}

        {phase === 'GROUP' && (
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-950 font-display font-bold text-xs mb-2">
              <ShoppingBasket className="w-4 h-4" />
              <span>Mana kelompok sayuran HIJAU?</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Brokoli & Bayam', a: 'brokoli' as const, b: 'bayam' as const, ok: true },
                { label: 'Wortel & Tomat', a: 'wortel' as const, b: 'tomat' as const, ok: false },
                { label: 'Tomat & Kentang', a: 'tomat' as const, b: 'kentang' as const, ok: false },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => {
                    if (opt.ok) {
                      soundEngine.playSuccess();
                      setPhase('WALK_CASHIER');
                      setFeedback('Benar! Sekarang bawa belanjaan ke meja kasir!');
                    } else {
                      soundEngine.playGentleError();
                      setFeedback('Lihat warna gambarnya, cari yang hijau!');
                    }
                  }}
                  className="flex flex-col items-center p-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-950 font-display font-bold text-xs border-b-2 border-emerald-400 cursor-pointer"
                >
                  <div className="flex items-center gap-1 mb-0.5">
                    <VoxelVeggiePicture id={opt.a} className="w-6 h-6" />
                    <VoxelVeggiePicture id={opt.b} className="w-6 h-6" />
                  </div>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {phase === 'WALK_CASHIER' &&
          (nearStation === 'cashier' ? (
            <button
              type="button"
              onClick={() => {
                soundEngine.playPop();
                setPhase('PAY_CASHIER');
                setFeedback('Seret koin emas 3D ke mesin kasir untuk membayar!');
              }}
              className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-display font-bold text-base border-b-4 border-amber-600 cursor-pointer"
            >
              Bayar di Kasir! (E)
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Footprints className="w-4 h-4 text-amber-600" />
              <span>Jalan ke kotak kuning Meja Kasir</span>
            </div>
          ))}

        {phase === 'PAY_CASHIER' && (
          <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-display font-bold text-amber-950">
            <Hand className="w-4 h-4 text-amber-600" />
            <span>Tarik koin emas 3D di meja langsung ke mesin kasir!</span>
          </div>
        )}

        {phase === 'DONE' && (
          <p className="font-display font-bold text-base sm:text-lg text-emerald-700 py-0.5">
            Hebat! Kamu mendapat lencana Pembeli Cerdas!
          </p>
        )}
      </div>
    </>
  );
};

/* ============================================================================
 * RUMAH 6: KEBUN MENANAM (Lencana: Sahabat Tanaman)
 * Direct 3D Shovel, Watering Can, Seed Pack, Soil Dig/Cover/Water, Sun Orb & Harvest!
 * ==========================================================================*/
const SEED_OPTIONS = [
  { id: 'wortel', name: 'Wortel' },
  { id: 'tomat', name: 'Tomat' },
  { id: 'bayam', name: 'Bayam' },
  { id: 'brokoli', name: 'Brokoli' },
] as const;

type ToolKind = 'shovel' | 'wateringCan';

type GardenStep =
  | 'WALK_PLANTER'
  | 'PICK_TOOLS'
  | 'DIG'
  | 'PLANT_DRAG'
  | 'COVER'
  | 'WATER'
  | 'GROW'
  | 'HARVEST'
  | 'DONE';

export const KebunMenanamActivity: React.FC<PartTwoActivityProps> = ({
  nearStation,
  onEarnBadge,
  onSyncInterior,
}) => {
  const { subscribe } = useInterior3D();
  const [step, setStep] = useState<GardenStep>('WALK_PLANTER');
  const [toolsCollected, setToolsCollected] = useState<ToolKind[]>([]);
  const [seed, setSeed] = useState<'wortel' | 'tomat' | 'bayam' | 'brokoli' | null>(null);
  const [digPct, setDigPct] = useState(0);
  const [coverPct, setCoverPct] = useState(0);
  const [waterPct, setWaterPct] = useState(0);
  const [growStage, setGrowStage] = useState(1);

  const activeSeed = seed ?? 'wortel';
  const chosenName = SEED_OPTIONS.find((s) => s.id === activeSeed)?.name ?? 'Wortel';

  const toolDraggables = useMemo<Draggable3DConfig[]>(() => {
    const list: Draggable3DConfig[] = [];
    if (!toolsCollected.includes('shovel')) {
      list.push({ id: 'tool_shovel', targetId: 'toolTray', propKind: 'shovel' });
    }
    if (!toolsCollected.includes('wateringCan')) {
      list.push({ id: 'tool_wateringCan', targetId: 'toolTray', propKind: 'wateringCan' });
    }
    return list;
  }, [toolsCollected]);

  const harvestDraggables = useMemo<Draggable3DConfig[]>(
    () => [{ id: 'ripe_harvest', targetId: 'harvestCrate', propKind: activeSeed }],
    [activeSeed]
  );

  useEffect(() => {
    if (step === 'WALK_PLANTER') {
      onSyncInterior({
        walkEnabled: true,
        targetStation: 'planter',
        focusStation: null,
        cameraMode: 'room',
        closeupMode: 'none',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: 'idle',
        heldProp: 'none',
        toolsPicked: [],
        holeDug: false,
        digProgress: 0,
        soilWet: false,
        plantStage: 0,
        isWatering: false,
      });
    } else if (step === 'PICK_TOOLS') {
      onSyncInterior({
        walkEnabled: false,
        targetStation: null,
        focusStation: 'planter',
        cameraMode: 'closeup',
        closeupMode: 'drag_items',
        activeDraggables: toolDraggables,
        activeDropTargetId: toolsCollected.length < 2 ? 'toolTray' : null,
        toolsPicked: toolsCollected,
        lalaAnim: 'interact',
        heldProp: 'none',
        seedKind: activeSeed,
        holeDug: false,
        digProgress: 0,
        soilWet: false,
        plantStage: 0,
      });
    } else if (step === 'DIG') {
      onSyncInterior({
        walkEnabled: false,
        focusStation: 'planter',
        cameraMode: 'closeup',
        closeupMode: 'dig',
        activeDraggables: [],
        activeDropTargetId: null,
        toolsPicked: toolsCollected,
        lalaAnim: 'dig',
        heldProp: 'shovel',
        seedKind: activeSeed,
        holeDug: digPct > 15,
        digProgress: digPct,
        soilWet: false,
        plantStage: 0,
      });
    } else if (step === 'PLANT_DRAG') {
      onSyncInterior({
        walkEnabled: false,
        focusStation: 'planter',
        cameraMode: 'closeup',
        closeupMode: 'drag_items',
        activeDraggables: [{ id: 'seed_pack', targetId: 'soilHole', propKind: 'seedPack' }],
        activeDropTargetId: 'soilHole',
        toolsPicked: toolsCollected,
        lalaAnim: 'bendPick',
        heldProp: 'none',
        seedKind: activeSeed,
        holeDug: true,
        digProgress: 100,
        soilWet: false,
        plantStage: 0,
      });
    } else if (step === 'COVER') {
      onSyncInterior({
        walkEnabled: false,
        focusStation: 'planter',
        cameraMode: 'closeup',
        closeupMode: 'cover',
        activeDraggables: [],
        activeDropTargetId: null,
        toolsPicked: toolsCollected,
        lalaAnim: 'dig',
        heldProp: 'shovel',
        seedKind: activeSeed,
        holeDug: coverPct < 88,
        digProgress: Math.max(10, 100 - coverPct),
        soilWet: false,
        plantStage: 1,
      });
    } else if (step === 'WATER') {
      onSyncInterior({
        walkEnabled: false,
        focusStation: 'planter',
        cameraMode: 'closeup',
        closeupMode: 'water',
        activeDraggables: [],
        activeDropTargetId: null,
        toolsPicked: toolsCollected,
        lalaAnim: 'pour',
        heldProp: 'wateringCan',
        seedKind: activeSeed,
        holeDug: false,
        soilWet: waterPct >= 45,
        plantStage: 1,
        isWatering: waterPct > 5,
      });
    } else if (step === 'GROW') {
      onSyncInterior({
        walkEnabled: false,
        focusStation: 'planter',
        cameraMode: 'closeup',
        closeupMode: 'tap_sun',
        activeDraggables: [],
        activeDropTargetId: null,
        toolsPicked: toolsCollected,
        lalaAnim: 'idle',
        heldProp: 'none',
        seedKind: activeSeed,
        holeDug: false,
        soilWet: true,
        isWatering: false,
        plantStage: Math.min(5, growStage),
      });
    } else if (step === 'HARVEST') {
      onSyncInterior({
        walkEnabled: false,
        focusStation: 'planter',
        cameraMode: 'closeup',
        closeupMode: 'drag_items',
        activeDraggables: harvestDraggables,
        activeDropTargetId: 'harvestCrate',
        toolsPicked: toolsCollected,
        lalaAnim: 'bendPick',
        heldProp: 'none',
        seedKind: activeSeed,
        soilWet: true,
        plantStage: 5,
      });
    } else if (step === 'DONE') {
      onSyncInterior({
        walkEnabled: false,
        focusStation: 'planter',
        cameraMode: 'showcase',
        closeupMode: 'none',
        activeDraggables: [],
        activeDropTargetId: null,
        lalaAnim: 'happy',
        lalaHappy: true,
        heldProp: activeSeed,
        seedKind: activeSeed,
        soilWet: true,
        plantStage: 0,
      });
    }
  }, [
    step,
    toolsCollected,
    toolDraggables,
    harvestDraggables,
    activeSeed,
    digPct,
    coverPct,
    waterPct,
    growStage,
    onSyncInterior,
  ]);

  const handleEngagePlanter = () => {
    soundEngine.playPop();
    setStep('PICK_TOOLS');
  };

  useEffect(() => {
    if (step !== 'WALK_PLANTER') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyE' && nearStation === 'planter') {
        handleEngagePlanter();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, nearStation]);

  const handleGrowStep = () => {
    soundEngine.playPop();
    const next = Math.min(5, growStage + 1);
    setGrowStage(next);
    if (next >= 5) {
      soundEngine.playSuccess();
      window.setTimeout(() => setStep('HARVEST'), 500);
    }
  };

  const handle3DEventRef = useRef<(ev: Interior3DEvent) => void>(() => {});
  handle3DEventRef.current = (ev) => {
    if (ev.type === 'drop' && step === 'PICK_TOOLS' && ev.targetId === 'toolTray') {
      const tool = ev.itemId.replace('tool_', '') as ToolKind;
      if (toolsCollected.includes(tool)) return;
      soundEngine.playPickup();
      const nextTools = [...toolsCollected, tool];
      setToolsCollected(nextTools);
      if (nextTools.length >= 2 && seed !== null) {
        soundEngine.playSuccess();
        window.setTimeout(() => {
          setDigPct(0);
          setStep('DIG');
        }, 420);
      }
    } else if (ev.type === 'gesture_progress' && step === 'DIG' && ev.mode === 'dig') {
      setDigPct((prev) => {
        const next = Math.min(100, prev + ev.deltaPct * 1.35);
        if (next >= 100 && prev < 100) {
          soundEngine.playSuccess();
          window.setTimeout(() => setStep('PLANT_DRAG'), 380);
        }
        return next;
      });
    } else if (ev.type === 'drop' && step === 'PLANT_DRAG' && ev.targetId === 'soilHole') {
      soundEngine.playPop();
      setCoverPct(0);
      setStep('COVER');
    } else if (ev.type === 'gesture_progress' && step === 'COVER' && ev.mode === 'cover') {
      setCoverPct((prev) => {
        const next = Math.min(100, prev + ev.deltaPct * 1.5);
        if (next >= 100 && prev < 100) {
          soundEngine.playSuccess();
          window.setTimeout(() => {
            setWaterPct(0);
            setStep('WATER');
          }, 380);
        }
        return next;
      });
    } else if (ev.type === 'gesture_progress' && step === 'WATER' && ev.mode === 'water') {
      setWaterPct((prev) => {
        const next = Math.min(100, prev + ev.deltaPct * 1.4);
        if (next >= 100 && prev < 100) {
          soundEngine.playSplash();
          window.setTimeout(() => {
            setGrowStage(1);
            setStep('GROW');
          }, 400);
        }
        return next;
      });
    } else if (ev.type === 'tap' && step === 'GROW' && ev.targetId === 'sun_orb') {
      handleGrowStep();
    } else if (ev.type === 'drop' && step === 'HARVEST' && ev.targetId === 'harvestCrate') {
      soundEngine.playFanfare();
      setStep('DONE');
      onEarnBadge();
    }
  };

  useEffect(() => subscribe((ev) => handle3DEventRef.current(ev)), [subscribe]);

  const handleChooseSeed = (id: 'wortel' | 'tomat' | 'bayam' | 'brokoli') => {
    soundEngine.playPop();
    setSeed(id);
    if (toolsCollected.length >= 2) {
      soundEngine.playSuccess();
      window.setTimeout(() => {
        setDigPct(0);
        setStep('DIG');
      }, 360);
    }
  };

  const growLabels = [
    'Benih',
    'Tunas Kecil',
    'Batang & Daun',
    'Tanaman Besar',
    'Siap Panen!',
  ];

  const guideProps = (() => {
    switch (step) {
      case 'WALK_PLANTER':
        return {
          kind: 'walk_planter' as VisualActivityKind,
          title: 'Ayo ke Petak Kebun!',
          shortCue: 'Jalan menuju kotak kuning tanah kebun!',
          veggieId: activeSeed,
        };
      case 'PICK_TOOLS':
        return {
          kind: 'pick_tools' as VisualActivityKind,
          title: 'Ambil Sekop & Gembor 3D!',
          shortCue: 'Seret Sekop + Gembor 3D ke alas hijau, lalu pilih benih sayur!',
          veggieId: activeSeed,
        };
      case 'DIG':
        return {
          kind: 'dig' as VisualActivityKind,
          title: 'Gali Lubang Tanah!',
          shortCue: 'Geser naik-turun langsung di atas tanah kebun 3D!',
          veggieId: activeSeed,
        };
      case 'PLANT_DRAG':
        return {
          kind: 'plant_seed' as VisualActivityKind,
          title: `Tanam Benih ${chosenName}!`,
          shortCue: 'Seret kantong benih 3D langsung ke lubang tanah!',
          veggieId: activeSeed,
        };
      case 'COVER':
        return {
          kind: 'cover_soil' as VisualActivityKind,
          title: 'Tutup Lubang Tanah!',
          shortCue: 'Geser sekop bolak-balik di atas tanah 3D untuk menutup benih!',
          veggieId: activeSeed,
        };
      case 'WATER':
        return {
          kind: 'water_plant' as VisualActivityKind,
          title: 'Siram Tanaman!',
          shortCue: 'Gerakkan gembor di atas tanah 3D agar membasahi benih!',
          veggieId: activeSeed,
        };
      case 'GROW':
        return {
          kind: 'grow_sun' as VisualActivityKind,
          title: `Rawat Pertumbuhan ${chosenName}!`,
          shortCue: `Tahap ${growStage}/5: ${growLabels[growStage - 1]}. Ketuk Matahari 3D di atas tanaman!`,
          veggieId: activeSeed,
        };
      case 'HARVEST':
        return {
          kind: 'harvest' as VisualActivityKind,
          title: `Panen ${chosenName}!`,
          shortCue: `Tarik ${chosenName} 3D matang langsung ke peti panen kayu!`,
          veggieId: activeSeed,
        };
      default:
        return {
          kind: 'done' as VisualActivityKind,
          title: `Panen ${chosenName} Berhasil!`,
          shortCue: 'Kamu mendapat lencana Sahabat Tanaman!',
          veggieId: activeSeed,
        };
    }
  })();

  return (
    <>
      <div className="pointer-events-auto">
        <VoxelVisualGuide {...guideProps} />
      </div>

      <div
        className={`pointer-events-auto w-full max-w-lg mx-auto ${
          step === 'WALK_PLANTER' ? 'mb-28 sm:mb-0' : ''
        } bg-white/95 rounded-2xl border-2 border-emerald-500 shadow-lg px-4 py-2 text-center`}
      >
        {step === 'WALK_PLANTER' &&
          (nearStation === 'planter' ? (
            <button
              type="button"
              onClick={handleEngagePlanter}
              className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-display font-bold text-base border-b-4 border-emerald-700 cursor-pointer"
            >
              Mulai Berkebun! (E)
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Footprints className="w-4 h-4 text-emerald-500" />
              <span>Jalan menuju kotak kuning di Petak Kebun</span>
            </div>
          ))}

        {step === 'PICK_TOOLS' && (
          <div className="space-y-1.5">
            <div className="text-xs font-display font-bold text-emerald-950">
              Alat di alas hijau ({toolsCollected.length}/2) — Pilih benih:
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {SEED_OPTIONS.map((s) => {
                const isSelected = seed === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleChooseSeed(s.id)}
                    className={`flex flex-col items-center p-1 rounded-xl border-2 cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-200 border-emerald-600'
                        : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300'
                    }`}
                  >
                    <VoxelVeggiePicture id={s.id} className="w-7 h-7" />
                    <span className="font-display font-bold text-[11px] text-emerald-950">
                      {s.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 'DIG' && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-display font-bold text-amber-950">
              <span>Gali Lubang di Tanah 3D</span>
              <span className="tabular-nums">{Math.round(digPct)}%</span>
            </div>
            <div className="w-full h-3 bg-amber-100 rounded-full overflow-hidden border border-amber-300">
              <div style={{ width: `${digPct}%` }} className="h-full bg-amber-600 transition-all duration-75" />
            </div>
          </div>
        )}

        {step === 'PLANT_DRAG' && (
          <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-display font-bold text-emerald-950">
            <Hand className="w-4 h-4 text-emerald-600" />
            <span>Seret kantong benih 3D ke lubang tanah!</span>
          </div>
        )}

        {step === 'COVER' && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-display font-bold text-amber-950">
              <span>Tutup Lubang Tanah 3D</span>
              <span className="tabular-nums">{Math.round(coverPct)}%</span>
            </div>
            <div className="w-full h-3 bg-amber-100 rounded-full overflow-hidden border border-amber-300">
              <div style={{ width: `${coverPct}%` }} className="h-full bg-amber-600 transition-all duration-75" />
            </div>
          </div>
        )}

        {step === 'WATER' && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-display font-bold text-sky-900">
              <span>Siram Tanaman di Kebun 3D</span>
              <span className="tabular-nums">{Math.round(waterPct)}%</span>
            </div>
            <div className="w-full h-3 bg-sky-100 rounded-full overflow-hidden border border-sky-300">
              <div style={{ width: `${waterPct}%` }} className="h-full bg-sky-500 transition-all duration-75" />
            </div>
          </div>
        )}

        {step === 'GROW' && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((stageIdx) => (
                <span
                  key={stageIdx}
                  className={`px-1.5 py-0.5 rounded border font-display font-bold text-[11px] ${
                    growStage >= stageIdx
                      ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                      : 'bg-slate-100 border-slate-300 text-slate-500'
                  }`}
                >
                  {stageIdx}
                </span>
              ))}
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={handleGrowStep}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-display font-bold text-xs sm:text-sm border-b-4 border-amber-600 cursor-pointer"
            >
              <Sun className="w-4 h-4 text-orange-600" />
              <span>Ketuk Matahari 3D / Klik ({growStage}/5)</span>
            </motion.button>
          </div>
        )}

        {step === 'HARVEST' && (
          <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-display font-bold text-emerald-950">
            <Hand className="w-4 h-4 text-emerald-600" />
            <span>Tarik {chosenName} 3D matang ke peti kayu di kanan!</span>
          </div>
        )}

        {step === 'DONE' && (
          <p className="font-display font-bold text-base sm:text-lg text-emerald-700 py-0.5">
            Hore! Kamu mendapat lencana Sahabat Tanaman!
          </p>
        )}
      </div>
    </>
  );
};
