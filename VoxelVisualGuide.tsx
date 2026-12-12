import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { ExtendedVeggieId } from '../../three/models/VeggiesAndNpcModels';

export type VisualActivityKind =
  | 'walk_basket'
  | 'walk_sink'
  | 'wash'
  | 'walk_board'
  | 'chop'
  | 'walk_stove'
  | 'pot_add'
  | 'stir_cook'
  | 'serve_soup'
  | 'walk_blender'
  | 'blender_add'
  | 'blender_spin'
  | 'pour_juice'
  | 'garnish_juice'
  | 'meronce'
  | 'stamp_dip'
  | 'stamp_press'
  | 'color_art'
  | 'brush_paint'
  | 'shop_walk'
  | 'shop_count'
  | 'shop_group'
  | 'pay_cashier'
  | 'walk_planter'
  | 'pick_tools'
  | 'pick_seed'
  | 'dig'
  | 'plant_seed'
  | 'cover_soil'
  | 'water_plant'
  | 'grow_sun'
  | 'harvest'
  | 'done';

/** Blocky Minecraft/Voxel SVG icon for all 6 vegetables */
export const VoxelVeggiePicture: React.FC<{
  id: ExtendedVeggieId;
  dirty?: boolean;
  sliced?: boolean;
  className?: string;
}> = ({ id, dirty = false, sliced = false, className = 'w-11 h-11' }) => {
  return (
    <svg viewBox="0 0 48 48" className={className} shapeRendering="crispEdges">
      {id === 'wortel' && (
        <>
          <rect x="20" y="4" width="8" height="10" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          <rect x="12" y="6" width="8" height="8" fill="#4ADE80" stroke="#14532D" strokeWidth="2" />
          <rect x="28" y="6" width="8" height="8" fill="#16A34A" stroke="#14532D" strokeWidth="2" />
          {sliced ? (
            <>
              <rect x="8" y="18" width="10" height="12" fill="#FB923C" stroke="#7C2D12" strokeWidth="2" />
              <rect x="20" y="18" width="10" height="12" fill="#FDBA74" stroke="#7C2D12" strokeWidth="2" />
              <rect x="32" y="20" width="8" height="10" fill="#FB923C" stroke="#7C2D12" strokeWidth="2" />
            </>
          ) : (
            <>
              <rect x="14" y="14" width="20" height="12" fill="#FF7B1C" stroke="#7C2D12" strokeWidth="2" />
              <rect x="17" y="26" width="14" height="10" fill="#EA580C" stroke="#7C2D12" strokeWidth="2" />
              <rect x="20" y="36" width="8" height="8" fill="#C2410C" stroke="#7C2D12" strokeWidth="2" />
            </>
          )}
        </>
      )}
      {id === 'tomat' && (
        <>
          <rect x="20" y="6" width="8" height="8" fill="#16A34A" stroke="#14532D" strokeWidth="2" />
          <rect x="14" y="10" width="20" height="4" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          {sliced ? (
            <>
              <rect x="8" y="18" width="14" height="18" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2" />
              <rect x="26" y="18" width="14" height="18" fill="#FCA5A5" stroke="#7F1D1D" strokeWidth="2" />
            </>
          ) : (
            <>
              <rect x="10" y="14" width="28" height="26" fill="#EF2B2D" stroke="#7F1D1D" strokeWidth="2" />
              <rect x="14" y="18" width="6" height="6" fill="#FCA5A5" />
            </>
          )}
        </>
      )}
      {id === 'kentang' && (
        <>
          {sliced ? (
            <>
              <rect x="8" y="16" width="14" height="18" fill="#D9A05B" stroke="#78350F" strokeWidth="2" />
              <rect x="26" y="16" width="14" height="18" fill="#FEF08A" stroke="#78350F" strokeWidth="2" />
            </>
          ) : (
            <>
              <rect x="10" y="14" width="28" height="22" fill="#D9A05B" stroke="#78350F" strokeWidth="2" />
              <rect x="16" y="20" width="5" height="5" fill="#926239" />
              <rect x="28" y="26" width="5" height="5" fill="#926239" />
            </>
          )}
        </>
      )}
      {id === 'mentimun' && (
        <>
          {sliced ? (
            <>
              <rect x="8" y="18" width="10" height="14" fill="#16A34A" stroke="#14532D" strokeWidth="2" />
              <rect x="20" y="18" width="10" height="14" fill="#BEF264" stroke="#14532D" strokeWidth="2" />
              <rect x="32" y="18" width="10" height="14" fill="#16A34A" stroke="#14532D" strokeWidth="2" />
            </>
          ) : (
            <>
              <rect x="16" y="6" width="16" height="36" fill="#16A34A" stroke="#14532D" strokeWidth="2" />
              <rect x="20" y="12" width="4" height="16" fill="#4ADE80" />
            </>
          )}
        </>
      )}
      {id === 'bayam' && (
        <>
          <rect x="21" y="32" width="6" height="12" fill="#4ADE80" stroke="#14532D" strokeWidth="2" />
          <rect x="10" y="10" width="28" height="24" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          <rect x="16" y="6" width="16" height="8" fill="#4ADE80" stroke="#14532D" strokeWidth="2" />
          <rect x="22" y="14" width="4" height="16" fill="#15803D" />
        </>
      )}
      {id === 'brokoli' && (
        <>
          <rect x="18" y="26" width="12" height="16" fill="#84CC16" stroke="#365314" strokeWidth="2" />
          <rect x="8" y="12" width="32" height="16" fill="#15803D" stroke="#052E16" strokeWidth="2" />
          <rect x="14" y="6" width="20" height="12" fill="#22C55E" stroke="#052E16" strokeWidth="2" />
        </>
      )}
      {id === 'jagung' && (
        <>
          <rect x="16" y="8" width="16" height="28" fill="#FACC15" stroke="#A16207" strokeWidth="2" />
          <rect x="12" y="26" width="24" height="14" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          <rect x="10" y="18" width="8" height="18" fill="#4ADE80" stroke="#14532D" strokeWidth="2" />
        </>
      )}
      {id === 'jeruk' && (
        <>
          <rect x="10" y="12" width="28" height="28" fill="#F59E0B" stroke="#9A3412" strokeWidth="2" />
          <rect x="20" y="6" width="12" height="6" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          <rect x="16" y="18" width="6" height="6" fill="#FDE047" />
        </>
      )}
      {id === 'apel' && (
        <>
          <rect x="22" y="6" width="4" height="8" fill="#78350F" />
          <rect x="26" y="6" width="10" height="6" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          <rect x="10" y="14" width="28" height="26" fill="#E11D48" stroke="#881337" strokeWidth="2" />
          <rect x="14" y="18" width="6" height="6" fill="#FDA4AF" />
        </>
      )}
      {dirty && (
        <>
          <rect x="12" y="18" width="7" height="7" fill="#6B3F22" />
          <rect x="27" y="24" width="8" height="8" fill="#6B3F22" />
          <rect x="18" y="30" width="6" height="6" fill="#78350F" />
        </>
      )}
    </svg>
  );
};

interface VoxelSceneIllustrationProps {
  kind: VisualActivityKind;
  veggieId?: ExtendedVeggieId;
  colorHex?: string;
}

/** Big animated voxel illustration depicting the exact activity & tools */
export const VoxelSceneIllustration: React.FC<VoxelSceneIllustrationProps> = ({
  kind,
  veggieId = 'wortel',
  colorHex = '#F97316',
}) => {
  if (kind === 'wash' || kind === 'walk_sink') {
    return (
      <div className="relative w-24 h-20 rounded-2xl bg-sky-100 border-2 border-sky-300 flex items-center justify-center overflow-hidden shrink-0">
        <svg viewBox="0 0 96 80" className="w-full h-full" shapeRendering="crispEdges">
          {/* Voxel Faucet & Sink */}
          <rect x="38" y="4" width="8" height="16" fill="#94A3B8" stroke="#334155" strokeWidth="2" />
          <rect x="38" y="14" width="20" height="8" fill="#94A3B8" stroke="#334155" strokeWidth="2" />
          <rect x="12" y="54" width="72" height="20" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
          {/* Flowing water blocks */}
          <rect x="50" y="22" width="6" height="10" fill="#38BDF8" />
          <rect x="48" y="34" width="8" height="10" fill="#0EA5E9" />
          {/* Carrot + Sponge */}
          <rect x="30" y="38" width="26" height="14" fill="#FF7B1C" stroke="#7C2D12" strokeWidth="2" />
          <rect x="22" y="40" width="8" height="10" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          {/* Foam bubbles */}
          <rect x="26" y="32" width="6" height="6" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.5" />
          <rect x="56" y="34" width="6" height="6" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.5" />
        </svg>
        <motion.div
          animate={{ x: [-8, 8, -8] }}
          transition={{ duration: 1.1, repeat: Infinity }}
          className="absolute bottom-5 w-7 h-4 rounded-sm bg-yellow-300 border-2 border-amber-700 shadow"
        />
      </div>
    );
  }

  if (kind === 'chop' || kind === 'walk_board') {
    return (
      <div className="relative w-24 h-20 rounded-2xl bg-orange-100 border-2 border-orange-300 flex items-center justify-center overflow-hidden shrink-0">
        <svg viewBox="0 0 96 80" className="w-full h-full" shapeRendering="crispEdges">
          {/* Table & Cutting Board */}
          <rect x="8" y="56" width="80" height="18" fill="#B45309" stroke="#78350F" strokeWidth="2" />
          <rect x="16" y="46" width="64" height="10" fill="#FDE68A" stroke="#D97706" strokeWidth="2" />
          {/* Sliced Carrot Pieces */}
          <rect x="22" y="34" width="12" height="12" fill="#FF7B1C" stroke="#7C2D12" strokeWidth="2" />
          <rect x="38" y="34" width="12" height="12" fill="#FDBA74" stroke="#7C2D12" strokeWidth="2" />
          <rect x="54" y="34" width="12" height="12" fill="#FF7B1C" stroke="#7C2D12" strokeWidth="2" />
          <rect x="66" y="36" width="8" height="8" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
        </svg>
        {/* Moving Toy Knife */}
        <motion.div
          animate={{ y: [-7, 5, -7] }}
          transition={{ duration: 0.9, repeat: Infinity }}
          className="absolute top-2 right-5 flex items-center"
        >
          <div className="w-4 h-3 bg-amber-500 border border-amber-900" />
          <div className="w-7 h-4 bg-slate-100 border border-slate-600" />
        </motion.div>
      </div>
    );
  }

  if (kind === 'pot_add' || kind === 'stir_cook' || kind === 'walk_stove') {
    return (
      <div className="relative w-24 h-20 rounded-2xl bg-amber-100 border-2 border-amber-400 flex items-center justify-center overflow-hidden shrink-0">
        <svg viewBox="0 0 96 80" className="w-full h-full" shapeRendering="crispEdges">
          {/* Stove & Flames */}
          <rect x="14" y="60" width="68" height="14" fill="#E2E8F0" stroke="#475569" strokeWidth="2" />
          <rect x="28" y="50" width="10" height="10" fill="#F97316" />
          <rect x="43" y="48" width="10" height="12" fill="#FACC15" />
          <rect x="58" y="50" width="10" height="10" fill="#F97316" />
          {/* Pot & Broth */}
          <rect x="22" y="24" width="52" height="28" fill="#CBD5E1" stroke="#334155" strokeWidth="2" />
          <rect x="26" y="20" width="44" height="6" fill="#FB923C" />
          {/* Steam & Bubbles */}
          <rect x="34" y="10" width="6" height="6" fill="#FFFFFF" />
          <rect x="56" y="8" width="6" height="6" fill="#FFFFFF" />
        </svg>
        <motion.div
          animate={{ x: [-7, 7, -7] }}
          transition={{ duration: 1.0, repeat: Infinity }}
          className="absolute top-1 left-1/2 -translate-x-1/2 w-2.5 h-8 bg-amber-800 border border-amber-950 rotate-12"
        />
      </div>
    );
  }

  if (kind === 'serve_soup') {
    return (
      <div className="relative w-24 h-20 rounded-2xl bg-emerald-100 border-2 border-emerald-400 flex items-center justify-center overflow-hidden shrink-0">
        <svg viewBox="0 0 96 80" className="w-full h-full" shapeRendering="crispEdges">
          {/* Bowl & Orange Soup */}
          <rect x="22" y="42" width="52" height="24" fill="#FFFFFF" stroke="#475569" strokeWidth="2" />
          <rect x="26" y="38" width="44" height="8" fill="#F97316" stroke="#C2410C" strokeWidth="2" />
          {/* Ladle pouring */}
          <rect x="44" y="16" width="8" height="22" fill="#FB923C" />
          <rect x="34" y="6" width="18" height="12" fill="#94A3B8" stroke="#334155" strokeWidth="2" />
        </svg>
      </div>
    );
  }

  if (kind === 'walk_blender' || kind === 'blender_add' || kind === 'blender_spin') {
    return (
      <div className="relative w-24 h-20 rounded-2xl bg-cyan-100 border-2 border-cyan-400 flex items-center justify-center overflow-hidden shrink-0">
        <svg viewBox="0 0 96 80" className="w-full h-full" shapeRendering="crispEdges">
          <rect x="28" y="54" width="40" height="18" fill="#06B6D4" stroke="#155E75" strokeWidth="2" />
          <rect x="32" y="18" width="32" height="36" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
          <rect x="36" y="28" width="24" height="24" fill={colorHex} />
          <rect x="30" y="10" width="36" height="8" fill="#0F172A" />
        </svg>
      </div>
    );
  }

  if (kind === 'pour_juice' || kind === 'garnish_juice') {
    return (
      <div className="relative w-24 h-20 rounded-2xl bg-cyan-100 border-2 border-cyan-400 flex items-center justify-center overflow-hidden shrink-0">
        <svg viewBox="0 0 96 80" className="w-full h-full" shapeRendering="crispEdges">
          <rect x="34" y="30" width="28" height="40" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
          <rect x="38" y="40" width="20" height="26" fill={colorHex} />
          {/* Pink straw */}
          <rect x="52" y="10" width="5" height="26" fill="#EC4899" stroke="#831843" strokeWidth="1.5" />
        </svg>
      </div>
    );
  }

  if (kind === 'meronce') {
    return (
      <div className="relative w-24 h-20 rounded-2xl bg-purple-100 border-2 border-purple-400 flex items-center justify-center overflow-hidden shrink-0">
        <svg viewBox="0 0 96 80" className="w-full h-full" shapeRendering="crispEdges">
          <rect x="8" y="54" width="80" height="18" fill="#B45309" stroke="#78350F" strokeWidth="2" />
          <rect x="14" y="34" width="68" height="4" fill="#D97706" />
          <rect x="20" y="26" width="16" height="16" fill="#EF4444" stroke="#FFFFFF" strokeWidth="2" />
          <rect x="40" y="26" width="16" height="16" fill="#22C55E" stroke="#FFFFFF" strokeWidth="2" />
          <rect x="60" y="26" width="16" height="16" fill="#FB923C" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      </div>
    );
  }

  if (kind === 'stamp_dip' || kind === 'stamp_press' || kind === 'color_art' || kind === 'brush_paint') {
    return (
      <div className="relative w-24 h-20 rounded-2xl bg-amber-100 border-2 border-amber-400 flex items-center justify-center overflow-hidden shrink-0">
        <svg viewBox="0 0 96 80" className="w-full h-full" shapeRendering="crispEdges">
          <rect x="10" y="42" width="44" height="30" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
          <rect x="18" y="50" width="14" height="14" fill="#F97316" />
          <rect x="22" y="46" width="6" height="4" fill="#22C55E" />
          <rect x="60" y="46" width="26" height="16" fill={colorHex} stroke="#334155" strokeWidth="2" />
          <rect x="68" y="14" width="10" height="18" fill="#B45309" stroke="#78350F" strokeWidth="2" />
          <rect x="63" y="30" width="20" height="10" fill={colorHex} stroke="#334155" strokeWidth="2" />
        </svg>
      </div>
    );
  }

  if (kind === 'pay_cashier') {
    return (
      <div className="relative w-24 h-20 rounded-2xl bg-amber-100 border-2 border-amber-400 flex items-center justify-center overflow-hidden shrink-0">
        <svg viewBox="0 0 96 80" className="w-full h-full" shapeRendering="crispEdges">
          <rect x="12" y="44" width="72" height="24" fill="#B45309" stroke="#78350F" strokeWidth="2" />
          <rect x="50" y="20" width="28" height="24" fill="#94A3B8" stroke="#334155" strokeWidth="2" />
          <rect x="56" y="12" width="16" height="8" fill="#22C55E" />
          <rect x="18" y="24" width="18" height="18" fill="#FACC15" stroke="#A16207" strokeWidth="2" />
        </svg>
      </div>
    );
  }

  if (kind === 'shop_walk' || kind === 'shop_count' || kind === 'shop_group') {
    return (
      <div className="relative w-24 h-20 rounded-2xl bg-rose-100 border-2 border-rose-400 flex items-center justify-center overflow-hidden shrink-0">
        <svg viewBox="0 0 96 80" className="w-full h-full" shapeRendering="crispEdges">
          <rect x="12" y="14" width="72" height="14" fill="#B45309" stroke="#78350F" strokeWidth="2" />
          <rect x="20" y="6" width="10" height="10" fill="#FB923C" />
          <rect x="42" y="6" width="10" height="10" fill="#22C55E" />
          <rect x="64" y="6" width="10" height="10" fill="#EF4444" />
          <rect x="24" y="42" width="48" height="24" fill="#D97706" stroke="#78350F" strokeWidth="2" />
          <rect x="32" y="34" width="12" height="10" fill="#FB923C" />
          <rect x="48" y="34" width="12" height="10" fill="#EF4444" />
        </svg>
      </div>
    );
  }

  if (kind === 'pick_tools') {
    return (
      <div className="relative w-24 h-20 rounded-2xl bg-emerald-100 border-2 border-emerald-400 flex items-center justify-center overflow-hidden shrink-0">
        <svg viewBox="0 0 96 80" className="w-full h-full" shapeRendering="crispEdges">
          <rect x="16" y="18" width="10" height="36" fill="#B45309" />
          <rect x="12" y="50" width="18" height="16" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
          <rect x="40" y="24" width="22" height="26" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2" />
          <rect x="68" y="30" width="20" height="20" fill="#0EA5E9" stroke="#0369A1" strokeWidth="2" />
        </svg>
      </div>
    );
  }

  if (kind === 'dig' || kind === 'walk_planter' || kind === 'cover_soil') {
    return (
      <div className="relative w-24 h-20 rounded-2xl bg-amber-100 border-2 border-amber-500 flex items-center justify-center overflow-hidden shrink-0">
        <svg viewBox="0 0 96 80" className="w-full h-full" shapeRendering="crispEdges">
          <rect x="12" y="48" width="72" height="22" fill="#78350F" stroke="#451A03" strokeWidth="2" />
          <rect x="32" y="48" width="32" height="10" fill="#3B2110" />
        </svg>
        <motion.div
          animate={{ y: [-5, 5, -5] }}
          transition={{ duration: 0.9, repeat: Infinity }}
          className="absolute top-2 flex flex-col items-center"
        >
          <div className="w-2.5 h-6 bg-amber-800" />
          <div className="w-7 h-5 bg-slate-300 border border-slate-600" />
        </motion.div>
      </div>
    );
  }

  if (kind === 'pick_seed' || kind === 'plant_seed') {
    return (
      <div className="relative w-24 h-20 rounded-2xl bg-emerald-100 border-2 border-emerald-400 flex items-center justify-center overflow-hidden shrink-0">
        <svg viewBox="0 0 96 80" className="w-full h-full" shapeRendering="crispEdges">
          <rect x="12" y="50" width="72" height="20" fill="#78350F" stroke="#451A03" strokeWidth="2" />
          <rect x="32" y="48" width="32" height="10" fill="#3B2110" />
          <rect x="36" y="24" width="24" height="18" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2" />
          <rect x="44" y="46" width="8" height="6" fill="#FACC15" />
        </svg>
      </div>
    );
  }

  if (kind === 'water_plant') {
    return (
      <div className="relative w-24 h-20 rounded-2xl bg-sky-100 border-2 border-sky-400 flex items-center justify-center overflow-hidden shrink-0">
        <svg viewBox="0 0 96 80" className="w-full h-full" shapeRendering="crispEdges">
          <rect x="12" y="54" width="72" height="16" fill="#78350F" />
          {/* Watering can */}
          <rect x="16" y="14" width="28" height="22" fill="#0EA5E9" stroke="#0369A1" strokeWidth="2" />
          <rect x="44" y="20" width="16" height="8" fill="#38BDF8" stroke="#0369A1" strokeWidth="2" />
          {/* Water droplets */}
          <rect x="56" y="34" width="6" height="8" fill="#38BDF8" />
          <rect x="48" y="42" width="6" height="8" fill="#0EA5E9" />
          {/* Little Sprout */}
          <rect x="56" y="46" width="6" height="10" fill="#22C55E" />
        </svg>
      </div>
    );
  }

  if (kind === 'grow_sun' || kind === 'harvest') {
    return (
      <div className="relative w-24 h-20 rounded-2xl bg-emerald-100 border-2 border-emerald-500 flex items-center justify-center overflow-hidden shrink-0">
        <div className="flex items-center gap-1">
          <VoxelVeggiePicture id={veggieId} className="w-14 h-14" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-24 h-20 rounded-2xl bg-amber-100 border-2 border-amber-400 flex items-center justify-center overflow-hidden shrink-0">
      <VoxelVeggiePicture id={veggieId} className="w-14 h-14" />
    </div>
  );
};

interface VoxelVisualGuideProps {
  kind: VisualActivityKind;
  title: string;
  shortCue: string;
  veggieId?: ExtendedVeggieId;
  colorHex?: string;
  stepPictures?: { label: string; kind: 'tool' | 'action' | 'result'; icon: React.ReactNode }[];
}

/**
 * Top Visual Picture Banner for children age 5-6:
 * Shows BIG voxel illustration + 3-step picture sequence + short title & simple cue
 * while leaving the 3D scene center completely clear!
 */
export const VoxelVisualGuide: React.FC<VoxelVisualGuideProps> = ({
  kind,
  title,
  shortCue,
  veggieId = 'wortel',
  colorHex = '#F97316',
  stepPictures,
}) => {
  return (
    <div className="w-full max-w-2xl mx-auto bg-white/95 rounded-2xl border-2 border-amber-400 shadow-lg px-3 py-2 flex items-center gap-3">
      {/* Big Animated Voxel Illustration */}
      <VoxelSceneIllustration kind={kind} veggieId={veggieId} colorHex={colorHex} />

      {/* Title + Simple Cue + Optional Picture Strip */}
      <div className="flex-1 min-w-0 text-left">
        <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 leading-tight truncate">
          {title}
        </h3>
        <p className="text-xs sm:text-sm font-bold text-amber-800 leading-snug">
          {shortCue}
        </p>

        {stepPictures && stepPictures.length > 0 && (
          <div className="mt-1.5 flex items-center gap-1.5 overflow-x-auto">
            {stepPictures.map((sp, idx) => (
              <React.Fragment key={sp.label}>
                <div className="flex items-center gap-1 bg-amber-50 rounded-lg border border-amber-200 px-2 py-0.5 shrink-0">
                  {sp.icon}
                  <span className="font-display font-bold text-[11px] text-slate-700">
                    {sp.label}
                  </span>
                </div>
                {idx < stepPictures.length - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                )}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
