import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { Award, RotateCcw } from 'lucide-react';
import { HarvestCounts, VeggieId, VEGGIES_META } from '../types/game';
import { VeggieIconSvg } from './VeggieBadgeSvg';
import { soundEngine } from '../utils/soundEngine';

interface VictoryModalProps {
  harvest: HarvestCounts;
  onPlayAgain: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({ harvest, onPlayAgain }) => {
  useEffect(() => {
    soundEngine.playFanfare();
  }, []);

  const total = harvest.wortel + harvest.bayam + harvest.tomat + harvest.brokoli;

  return (
    <div className="fixed inset-0 z-50 bg-emerald-950/60 flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.85, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        className="w-full max-w-2xl bg-white rounded-[2rem] border-4 border-amber-400 shadow-2xl p-6 sm:p-8 text-center"
      >
        <motion.div
          animate={{ rotate: [-4, 4, -4], scale: [1, 1.05, 1] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          className="mx-auto w-32 h-32 mb-2"
        >
          <svg viewBox="0 0 180 190" className="w-full h-full drop-shadow-lg">
            <path d="M52 10 L82 76 L58 84 L32 22 Z" fill="#10B981" />
            <path d="M128 10 L98 76 L122 84 L148 22 Z" fill="#059669" />
            <circle cx="90" cy="112" r="58" fill="#F59E0B" stroke="#FEF08A" strokeWidth="6" />
            <circle cx="90" cy="112" r="46" fill="#FACC15" stroke="#D97706" strokeWidth="3" />
            <path
              d="M90 78 L99 98 L121 101 L105 116 L109 138 L90 127 L71 138 L75 116 L59 101 L81 98 Z"
              fill="#FFFBEB"
              stroke="#D97706"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </svg>
        </motion.div>

        <div className="inline-flex items-center gap-2 px-4 py-1 rounded-2xl bg-amber-100 border-2 border-amber-400 text-amber-950 font-display font-bold text-sm mb-2">
          <Award className="w-4 h-4 text-amber-600" />
          <span>Penghargaan Petualangan 3D</span>
        </div>

        <h1 className="font-display font-bold text-3xl sm:text-4xl text-emerald-950">
          MEDALI SAHABAT SAYURAN!
        </h1>
        <p className="mt-2 text-base sm:text-lg font-semibold text-slate-700">
          Hebat! Kamu menyelesaikan semua 6 area di Kebun Sayur Ajaib dan mengumpulkan {total} sayuran segar bersama Lala!
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-5">
          {(['wortel', 'bayam', 'tomat', 'brokoli'] as VeggieId[]).map((v) => (
            <div
              key={v}
              className="flex flex-col items-center p-3 rounded-2xl bg-emerald-50 border-2 border-emerald-200"
            >
              <VeggieIconSvg id={v} className="w-12 h-12" />
              <span className="font-display font-bold text-sm text-emerald-950 mt-1">
                {VEGGIES_META[v].name}
              </span>
              <span className="text-xs font-bold text-emerald-700 tabular-nums">
                {harvest[v]} dipanen
              </span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playPop();
            onPlayAgain();
          }}
          className="inline-flex items-center gap-2.5 px-8 py-4 rounded-3xl bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 text-white font-display font-bold text-xl border-b-[6px] border-emerald-800 shadow-lg cursor-pointer"
        >
          <RotateCcw className="w-6 h-6" />
          <span>Main Lagi</span>
        </button>
      </motion.div>
    </div>
  );
};
