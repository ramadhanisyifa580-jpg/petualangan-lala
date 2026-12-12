import React, { useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, ShoppingBasket, X } from 'lucide-react';
import { AreaId, VeggieId, VEGGIES_META } from '../types/game';
import { VeggieIconSvg } from './VeggieBadgeSvg';
import { soundEngine } from '../utils/soundEngine';

interface AreaMiniGamesProps {
  areaId: Exclude<AreaId, 'AREA_1_GATE' | 'AREA_6_KITCHEN'>;
  onSuccessComplete: (veggieEarned: VeggieId, countEarned: number) => void;
  onClose: () => void;
}

/* ============================================================================
 * AREA 2 MINI-GAME: Petik Wortel + Masukkan Keranjang + Apa Warna Wortel?
 * ==========================================================================*/
const CarrotMiniGame: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [step, setStep] = useState<'PICK' | 'QUIZ'>('PICK');
  const [picked, setPicked] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  const handlePick = () => {
    soundEngine.playPickup();
    setPicked(true);
    window.setTimeout(() => setStep('QUIZ'), 650);
  };

  const handleAnswer = (color: 'Oranye' | 'Hijau' | 'Merah') => {
    if (color === 'Oranye') {
      soundEngine.playSuccess();
      onDone();
    } else {
      soundEngine.playGentleError();
      setHint(
        color === 'Hijau'
          ? 'Hijau adalah warna daun di atas Wortel! Ayo lihat warna tubuh Wortel.'
          : 'Bukan merah ya, teman! Coba pilih warna cerah seperti buah jeruk!'
      );
    }
  };

  return (
    <div className="text-center">
      {step === 'PICK' ? (
        <>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-emerald-950 mb-2">
            Petik Wortel dan Masukkan ke Keranjang!
          </h2>
          <p className="text-base font-semibold text-slate-600 mb-6">
            Ketuk wortel segar di tanah untuk memasukkannya ke keranjang.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 my-4">
            <motion.button
              type="button"
              onClick={handlePick}
              disabled={picked}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              animate={picked ? { x: 110, y: -20, scale: 0.4, opacity: 0 } : {}}
              transition={{ duration: 0.45 }}
              className="flex flex-col items-center p-6 rounded-3xl bg-amber-50 hover:bg-orange-100 border-4 border-orange-300 shadow-lg cursor-pointer"
            >
              <VeggieIconSvg id="wortel" className="w-24 h-24" />
              <span className="mt-2 font-display font-bold text-lg text-orange-900">
                Petik Wortel!
              </span>
            </motion.button>

            <div className="flex flex-col items-center p-5 rounded-3xl bg-amber-100 border-2 border-amber-400">
              <ShoppingBasket className="w-16 h-16 text-amber-700" />
              <span className="mt-1 font-display font-bold text-sm text-amber-900">
                {picked ? 'Wortel Masuk Keranjang!' : 'Keranjang Sayur'}
              </span>
            </div>
          </div>
        </>
      ) : (
        <>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-emerald-950 mb-2">
            Tantangan Wortel: Apa warna wortel?
          </h2>
          <p className="text-base font-semibold text-slate-600 mb-5">
            Pilih warna tubuh Wortel yang kaya Vitamin A!
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {[
              { name: 'Oranye' as const, dot: 'bg-orange-500', cls: 'bg-orange-100 hover:bg-orange-200 border-orange-400 text-orange-950' },
              { name: 'Hijau' as const, dot: 'bg-emerald-500', cls: 'bg-emerald-100 hover:bg-emerald-200 border-emerald-400 text-emerald-950' },
              { name: 'Merah' as const, dot: 'bg-rose-500', cls: 'bg-rose-100 hover:bg-rose-200 border-rose-400 text-rose-950' },
            ].map((opt) => (
              <button
                key={opt.name}
                type="button"
                onClick={() => handleAnswer(opt.name)}
                className={`flex items-center justify-center gap-3 px-5 py-4 rounded-2xl border-b-4 font-display font-bold text-xl cursor-pointer active:translate-y-0.5 ${opt.cls}`}
              >
                <span className={`w-7 h-7 rounded-full border-2 border-white shadow ${opt.dot}`} />
                <span>{opt.name}</span>
              </button>
            ))}
          </div>

          {hint && (
            <p className="mt-4 px-4 py-2.5 rounded-2xl bg-amber-100 border-2 border-amber-300 text-amber-950 font-semibold">
              {hint}
            </p>
          )}
        </>
      )}
    </div>
  );
};

/* ============================================================================
 * AREA 3 MINI-GAME: Pilih Daun Bayam di Antara Beberapa Tanaman
 * ==========================================================================*/
const SPINACH_CARDS = [
  { id: 's1', kind: 'bunga', label: 'Bunga Mawar' },
  { id: 's2', kind: 'bayam', label: 'Daun Bayam' },
  { id: 's3', kind: 'jamur', label: 'Jamur' },
  { id: 's4', kind: 'bayam', label: 'Daun Bayam' },
  { id: 's5', kind: 'wortel', label: 'Wortel' },
  { id: 's6', kind: 'bayam', label: 'Daun Bayam' },
] as const;

const SpinachMiniGame: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [found, setFound] = useState<string[]>([]);
  const [msg, setMsg] = useState('Klik 3 daun Bayam hijau untuk dimasukkan ke keranjang!');

  const handleSelect = (item: (typeof SPINACH_CARDS)[number]) => {
    if (found.includes(item.id)) return;
    if (item.kind === 'bayam') {
      soundEngine.playPickup();
      const next = [...found, item.id];
      setFound(next);
      setMsg(`Hebat! Terkumpul ${next.length} dari 3 daun Bayam!`);
      if (next.length === 3) {
        soundEngine.playSuccess();
        window.setTimeout(onDone, 500);
      }
    } else {
      soundEngine.playGentleError();
      setMsg(`Itu ${item.label}. Ayo cari daun Bayam yang berwarna hijau!`);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <h2 className="font-display font-bold text-2xl text-emerald-950">
          Pilih Daun Bayam!
        </h2>
        <span className="px-3.5 py-1 rounded-xl bg-emerald-100 border border-emerald-400 font-display font-bold text-emerald-900 tabular-nums">
          {found.length} / 3
        </span>
      </div>

      <p className="text-base font-semibold text-emerald-800 bg-emerald-50 px-4 py-2 rounded-2xl mb-4">
        {msg}
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
        {SPINACH_CARDS.map((card) => {
          const isFound = found.includes(card.id);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleSelect(card)}
              className={`relative flex flex-col items-center justify-center p-4 rounded-2xl border-b-4 transition-all cursor-pointer min-h-[120px] ${
                isFound
                  ? 'bg-emerald-100 border-emerald-500 ring-4 ring-emerald-300'
                  : 'bg-amber-50 hover:bg-amber-100 border-amber-300'
              }`}
            >
              {isFound && (
                <CheckCircle2 className="absolute top-2 right-2 w-6 h-6 text-emerald-600" />
              )}
              {card.kind === 'bayam' && <VeggieIconSvg id="bayam" className="w-16 h-16" />}
              {card.kind === 'wortel' && <VeggieIconSvg id="wortel" className="w-16 h-16" />}
              {card.kind === 'bunga' && (
                <svg viewBox="0 0 64 64" className="w-16 h-16">
                  <path d="M32 32 L32 58" stroke="#16A34A" strokeWidth="5" strokeLinecap="round" />
                  <circle cx="32" cy="14" r="9" fill="#F43F5E" />
                  <circle cx="44" cy="24" r="9" fill="#F43F5E" />
                  <circle cx="40" cy="38" r="9" fill="#F43F5E" />
                  <circle cx="24" cy="38" r="9" fill="#F43F5E" />
                  <circle cx="20" cy="24" r="9" fill="#F43F5E" />
                  <circle cx="32" cy="27" r="8" fill="#FACC15" />
                </svg>
              )}
              {card.kind === 'jamur' && (
                <svg viewBox="0 0 64 64" className="w-16 h-16">
                  <rect x="24" y="34" width="16" height="24" rx="6" fill="#FEF3C7" />
                  <path d="M10 36 C10 14, 54 14, 54 36 Z" fill="#EF4444" />
                  <circle cx="23" cy="24" r="4" fill="#FFFFFF" />
                  <circle cx="39" cy="21" r="3.5" fill="#FFFFFF" />
                </svg>
              )}
              <span className="mt-1 font-display font-bold text-sm text-slate-800">
                {isFound ? 'Daun Bayam!' : 'Ketuk Tanaman'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
 * AREA 4 MINI-GAME: Petik 3 Tomat + Kelompokkan Tomat Berdasarkan Warna
 * ==========================================================================*/
interface TomatoItem {
  id: string;
  color: 'merah' | 'hijau';
}

const SORT_TOMATOES: TomatoItem[] = [
  { id: 't1', color: 'merah' },
  { id: 't2', color: 'hijau' },
  { id: 't3', color: 'merah' },
  { id: 't4', color: 'merah' },
  { id: 't5', color: 'hijau' },
];

const TomatoMiniGame: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [step, setStep] = useState<'PICK' | 'SORT'>('PICK');
  const [pickedCount, setPickedCount] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sortedIds, setSortedIds] = useState<string[]>([]);
  const [hint, setHint] = useState('Pilih tomat, lalu masukkan ke keranjang yang warnanya sama!');

  const handlePickTreeTomato = () => {
    soundEngine.playPickup();
    const next = pickedCount + 1;
    setPickedCount(next);
    if (next >= 3) {
      window.setTimeout(() => setStep('SORT'), 500);
    }
  };

  const handlePlaceInBasket = (itemId: string, basketColor: 'merah' | 'hijau') => {
    const item = SORT_TOMATOES.find((t) => t.id === itemId);
    if (!item || sortedIds.includes(itemId)) return;

    if (item.color === basketColor) {
      soundEngine.playSuccess();
      const next = [...sortedIds, itemId];
      setSortedIds(next);
      setSelectedId(null);
      setHint('Benar! Warnanya cocok sekali!');
      if (next.length === SORT_TOMATOES.length) {
        window.setTimeout(onDone, 500);
      }
    } else {
      soundEngine.playGentleError();
      setSelectedId(null);
      setHint(
        item.color === 'merah'
          ? 'Tomat ini berwarna merah matang! Masukkan ke Keranjang Merah ya.'
          : 'Tomat ini masih berwarna hijau! Masukkan ke Keranjang Hijau ya.'
      );
    }
  };

  return (
    <div>
      {step === 'PICK' ? (
        <div className="text-center">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-emerald-950 mb-2">
            Petik 3 Tomat Merah Matang!
          </h2>
          <p className="text-base font-semibold text-slate-600 mb-4 tabular-nums">
            Terkumpul: {pickedCount} / 3 buah tomat
          </p>

          <div className="flex items-center justify-center gap-4 my-4">
            {[0, 1, 2].map((idx) => {
              const isPicked = idx < pickedCount;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isPicked}
                  onClick={handlePickTreeTomato}
                  className={`flex flex-col items-center p-4 rounded-3xl border-b-4 transition-all cursor-pointer ${
                    isPicked
                      ? 'bg-emerald-100 border-emerald-400 opacity-60 cursor-default'
                      : 'bg-rose-50 hover:bg-rose-100 border-rose-300 hover:-translate-y-1'
                  }`}
                >
                  <VeggieIconSvg id="tomat" className="w-20 h-20" />
                  <span className="mt-1 font-display font-bold text-sm text-rose-900">
                    {isPicked ? 'Terpetik!' : 'Petik Tomat'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h2 className="font-display font-bold text-xl sm:text-2xl text-emerald-950">
              Kelompokkan Tomat Berdasarkan Warna!
            </h2>
            <span className="font-display font-bold text-rose-700 tabular-nums">
              {sortedIds.length} / {SORT_TOMATOES.length}
            </span>
          </div>

          <p className="text-sm sm:text-base font-semibold text-slate-700 bg-rose-50 px-4 py-2 rounded-2xl mb-4">
            {hint}
          </p>

          {/* Tomatoes to sort */}
          <div className="flex flex-wrap items-center justify-center gap-3 mb-5 min-h-[84px]">
            {SORT_TOMATOES.filter((t) => !sortedIds.includes(t.id)).map((t) => {
              const isSel = selectedId === t.id;
              return (
                <div
                  key={t.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', t.id);
                    setSelectedId(t.id);
                  }}
                  onClick={() => {
                    soundEngine.playPop();
                    setSelectedId(t.id);
                  }}
                  role="button"
                  tabIndex={0}
                  className={`flex flex-col items-center p-3 rounded-2xl border-2 cursor-pointer transition-all ${
                    isSel
                      ? 'bg-amber-100 border-amber-500 ring-4 ring-amber-300 scale-110'
                      : 'bg-white border-slate-200 shadow-sm hover:scale-105'
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-full border-4 border-white shadow ${
                      t.color === 'merah' ? 'bg-rose-500' : 'bg-lime-500'
                    }`}
                  />
                  <span className="text-xs font-bold mt-1 text-slate-700">
                    {t.color === 'merah' ? 'Merah' : 'Hijau'}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Color Baskets */}
          <div className="grid grid-cols-2 gap-4">
            {(
              [
                { color: 'merah' as const, label: 'Keranjang Merah (Matang)', cls: 'bg-rose-100 hover:bg-rose-200 border-rose-500 text-rose-950' },
                { color: 'hijau' as const, label: 'Keranjang Hijau (Muda)', cls: 'bg-lime-100 hover:bg-lime-200 border-lime-500 text-lime-950' },
              ] as const
            ).map((b) => (
              <button
                key={b.color}
                type="button"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const tid = e.dataTransfer.getData('text/plain');
                  if (tid) handlePlaceInBasket(tid, b.color);
                }}
                onClick={() => {
                  if (selectedId) {
                    handlePlaceInBasket(selectedId, b.color);
                  } else {
                    soundEngine.playPop();
                    setHint('Ketuk salah satu tomat di atas dulu ya!');
                  }
                }}
                className={`flex flex-col items-center justify-center p-4 rounded-3xl border-b-4 font-display font-bold text-base sm:text-lg cursor-pointer ${b.cls}`}
              >
                <ShoppingBasket className="w-10 h-10 mb-1" />
                <span>{b.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * AREA 5 MINI-GAME: Kumpulkan Brokoli + Cocokkan Gambar & Nama Sayuran
 * ==========================================================================*/
const MATCH_ORDER_IMG: VeggieId[] = ['wortel', 'bayam', 'tomat', 'brokoli'];
const MATCH_ORDER_NAME: VeggieId[] = ['brokoli', 'tomat', 'wortel', 'bayam'];

const BroccoliMiniGame: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [step, setStep] = useState<'PICK' | 'MATCH'>('PICK');
  const [selectedImg, setSelectedImg] = useState<VeggieId | null>(null);
  const [matched, setMatched] = useState<VeggieId[]>([]);
  const [hint, setHint] = useState('Pilih gambar sayuran lalu ketuk atau seret ke namanya!');

  const tryMatch = (imgId: VeggieId, nameId: VeggieId) => {
    if (matched.includes(imgId) || matched.includes(nameId)) return;
    if (imgId === nameId) {
      soundEngine.playSuccess();
      const next = [...matched, imgId];
      setMatched(next);
      setSelectedImg(null);
      setHint(`Benar! Itu ${VEGGIES_META[imgId].name}!`);
      if (next.length === 4) {
        window.setTimeout(onDone, 500);
      }
    } else {
      soundEngine.playGentleError();
      setSelectedImg(null);
      setHint(`Belum cocok! Ayo lihat lagi bentuk ${VEGGIES_META[nameId].name}.`);
    }
  };

  return (
    <div>
      {step === 'PICK' ? (
        <div className="text-center">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-emerald-950 mb-2">
            Kumpulkan Brokoli Segar!
          </h2>
          <p className="text-base font-semibold text-slate-600 mb-5">
            Ketuk Brokoli si pohon hijau kecil untuk memasukkannya ke keranjang.
          </p>
          <button
            type="button"
            onClick={() => {
              soundEngine.playPickup();
              setStep('MATCH');
            }}
            className="inline-flex flex-col items-center p-6 rounded-3xl bg-lime-50 hover:bg-lime-100 border-4 border-lime-400 shadow-lg cursor-pointer"
          >
            <VeggieIconSvg id="brokoli" className="w-24 h-24" />
            <span className="mt-2 font-display font-bold text-lg text-lime-900">
              Ambil Brokoli!
            </span>
          </button>
        </div>
      ) : (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h2 className="font-display font-bold text-xl sm:text-2xl text-emerald-950">
              Cocokkan Gambar dan Nama Sayuran!
            </h2>
            <span className="font-display font-bold text-emerald-700 tabular-nums">
              {matched.length} / 4
            </span>
          </div>
          <p className="text-sm sm:text-base font-semibold text-sky-900 bg-sky-50 px-4 py-2 rounded-2xl mb-4">
            {hint}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="grid grid-cols-2 gap-2.5">
              {MATCH_ORDER_IMG.map((id) => {
                const isDone = matched.includes(id);
                const isSel = selectedImg === id;
                return (
                  <div
                    key={id}
                    draggable={!isDone}
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', id);
                      setSelectedImg(id);
                    }}
                    onClick={() => {
                      if (isDone) return;
                      soundEngine.playPop();
                      setSelectedImg(id);
                    }}
                    role="button"
                    tabIndex={0}
                    className={`flex flex-col items-center justify-center p-3 rounded-2xl border-b-4 cursor-pointer ${
                      isDone
                        ? 'bg-emerald-100 border-emerald-400 opacity-65'
                        : isSel
                          ? 'bg-amber-100 border-amber-500 ring-4 ring-amber-300'
                          : 'bg-white border-slate-300 hover:bg-amber-50'
                    }`}
                  >
                    <VeggieIconSvg id={id} className="w-16 h-16" />
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {MATCH_ORDER_NAME.map((id) => {
                const isDone = matched.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={isDone}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const dragged = e.dataTransfer.getData('text/plain') as VeggieId;
                      if (dragged) tryMatch(dragged, id);
                    }}
                    onClick={() => {
                      if (selectedImg) tryMatch(selectedImg, id);
                    }}
                    className={`px-4 py-3 rounded-2xl border-b-4 font-display font-bold text-lg cursor-pointer ${
                      isDone
                        ? 'bg-emerald-500 text-white border-emerald-700'
                        : selectedImg
                          ? 'bg-sky-100 hover:bg-sky-200 text-sky-950 border-sky-400'
                          : 'bg-slate-100 text-slate-800 border-slate-300'
                    }`}
                  >
                    {VEGGIES_META[id].name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const AreaMiniGames: React.FC<AreaMiniGamesProps> = ({
  areaId,
  onSuccessComplete,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-40 bg-emerald-950/45 flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.88, y: 18, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        className="relative w-full max-w-2xl bg-white rounded-3xl border-4 border-amber-400 shadow-2xl p-5 sm:p-7"
      >
        <button
          type="button"
          onClick={() => {
            soundEngine.playPop();
            onClose();
          }}
          aria-label="Tutup tantangan"
          className="absolute top-4 right-4 p-2 rounded-2xl bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {areaId === 'AREA_2_CARROT' && (
          <CarrotMiniGame onDone={() => onSuccessComplete('wortel', 1)} />
        )}
        {areaId === 'AREA_3_SPINACH' && (
          <SpinachMiniGame onDone={() => onSuccessComplete('bayam', 3)} />
        )}
        {areaId === 'AREA_4_TOMATO' && (
          <TomatoMiniGame onDone={() => onSuccessComplete('tomat', 3)} />
        )}
        {areaId === 'AREA_5_BROCCOLI' && (
          <BroccoliMiniGame onDone={() => onSuccessComplete('brokoli', 1)} />
        )}
      </motion.div>
    </div>
  );
};
