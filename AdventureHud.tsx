import React from 'react';
import {
  Star,
  Volume2,
  VolumeX,
  RotateCcw,
  MessageCircle,
  Compass,
  Hand,
  Home,
  Award,
  MapPin,
  DoorOpen,
  X,
  CheckCircle2,
} from 'lucide-react';
import {
  AreaId,
  BadgeId,
  DialoguePayload,
  HarvestCounts,
  MISSION_ZONES,
  VILLAGE_HOUSES,
  VeggieId,
  VillageHouse,
} from '../types/game';
import { PlayerHudSync } from './GameCanvas';
import { VeggieIconSvg } from './VeggieBadgeSvg';
import { soundEngine } from '../utils/soundEngine';

interface AdventureHudProps {
  completedAreas: AreaId[];
  activeMissionId: AreaId | null;
  harvest: HarvestCounts;
  earnedBadges: BadgeId[];
  playerSync: PlayerHudSync;
  dialogue: DialoguePayload | null;
  showVillageMap: boolean;
  muted: boolean;
  volume: number;
  voiceOn: boolean;
  onToggleMute: () => void;
  onChangeVolume: (v: number) => void;
  onToggleVoice: () => void;
  onRestart: () => void;
  onTriggerInteract: () => void;
  onEnterHouse: (house: VillageHouse) => void;
  onToggleVillageMap: () => void;
  onWalkToVillage: () => void;
}

export const AdventureHud: React.FC<AdventureHudProps> = ({
  completedAreas,
  activeMissionId,
  harvest,
  earnedBadges,
  playerSync,
  dialogue,
  showVillageMap,
  muted,
  volume,
  voiceOn,
  onToggleMute,
  onChangeVolume,
  onToggleVoice,
  onRestart,
  onTriggerInteract,
  onEnterHouse,
  onToggleVillageMap,
  onWalkToVillage,
}) => {
  const activeZone = MISSION_ZONES.find((z) => z.id === activeMissionId);
  const totalVeggies = harvest.wortel + harvest.bayam + harvest.tomat + harvest.brokoli;

  // Map full Garden + Desa Aktivitas world coordinates (x ∈ [-32, 60], z ∈ [-32, 32])
  const toMapXPct = (val: number) => ((val + 32) / 92) * 88 + 6;
  const toMapZPct = (val: number) => ((val + 32) / 64) * 88 + 6;

  return (
    <>
      {/* TOP BAR: Mission Trail + Vegetable Counters + Village Badges (Left) & Minimap + Audio (Right) */}
      <div className="fixed top-3 inset-x-3 z-20 flex items-start justify-between gap-2 pointer-events-none">
        {/* Top-Left: Mission Progress, Harvest & Village Badge Bar */}
        <div className="flex flex-col gap-2 pointer-events-auto max-w-[66vw]">
          <div className="flex flex-wrap items-center gap-1.5 bg-white/95 rounded-2xl border-2 border-emerald-600/30 shadow-md px-3 py-2">
            {MISSION_ZONES.map((zone) => {
              const isDone = completedAreas.includes(zone.id);
              const isCurrent = activeMissionId === zone.id;
              return (
                <div
                  key={zone.id}
                  title={zone.title}
                  className={`flex items-center gap-1 px-2 py-1 rounded-xl font-display font-bold text-xs transition-transform ${
                    isDone
                      ? 'bg-amber-300 text-amber-950 border border-amber-500'
                      : isCurrent
                        ? 'bg-emerald-500 text-white scale-105 shadow-sm'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {isDone ? (
                    <Star className="w-3.5 h-3.5 fill-amber-600 text-amber-800" />
                  ) : (
                    <span>{zone.order}</span>
                  )}
                  <span className="hidden sm:inline">{zone.shortLabel}</span>
                </div>
              );
            })}
          </div>

          {/* Harvest Collection + Desa Aktivitas Badges Button */}
          <div className="flex flex-wrap items-center gap-2 bg-white/95 rounded-2xl border-2 border-amber-400/50 shadow-md px-3 py-1.5">
            {(['wortel', 'bayam', 'tomat', 'brokoli'] as VeggieId[]).map((v) => (
              <div
                key={v}
                className="flex items-center gap-1 text-xs sm:text-sm font-display font-bold text-slate-800 tabular-nums"
              >
                <VeggieIconSvg id={v} className="w-6 h-6" />
                <span>{harvest[v]}</span>
              </div>
            ))}
            <span className="text-slate-300">|</span>
            <span className="text-xs sm:text-sm font-bold text-emerald-900 tabular-nums">
              Total: {totalVeggies}
            </span>

            <span className="text-slate-300">|</span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playPop();
                onToggleVillageMap();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-300 hover:bg-amber-200 text-amber-950 font-display font-bold text-xs border-b-2 border-amber-500 cursor-pointer"
            >
              <Award className="w-3.5 h-3.5 text-orange-700" />
              <span className="tabular-nums">Desa ({earnedBadges.length}/6)</span>
            </button>

            {activeZone && (
              <>
                <span className="hidden lg:inline text-slate-300">·</span>
                <span className="hidden lg:inline text-xs font-bold text-orange-700">
                  Tujuan: {activeZone.title}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Top-Right: Audio Controls + Restart + Extended Garden & Village 3D Minimap */}
        <div className="flex flex-col items-end gap-2 pointer-events-auto">
          <div className="flex items-center gap-1.5 bg-white/95 rounded-2xl border-2 border-sky-400/40 shadow-md px-2.5 py-1.5">
            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? 'Nyalakan Suara' : 'Matikan Suara'}
              aria-label={muted ? 'Nyalakan Suara' : 'Matikan Suara'}
              className={`p-2 rounded-xl cursor-pointer transition-colors ${
                muted ? 'bg-slate-200 text-slate-600' : 'bg-emerald-500 text-white'
              }`}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
              aria-label="Pengaturan Volume"
              className="hidden sm:block w-16 accent-emerald-500 cursor-pointer"
            />

            <button
              type="button"
              onClick={onToggleVoice}
              title={voiceOn ? 'Narasi Suara: Nyala' : 'Narasi Suara: Mati'}
              aria-label={voiceOn ? 'Matikan narasi suara' : 'Nyalakan narasi suara'}
              className={`p-2 rounded-xl cursor-pointer transition-colors ${
                voiceOn ? 'bg-sky-500 text-white' : 'bg-slate-200 text-slate-600'
              }`}
            >
              <MessageCircle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playPop();
                onRestart();
              }}
              title="Mulai Ulang Petualangan"
              aria-label="Mulai Ulang Petualangan"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-display font-bold text-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ulang</span>
            </button>
          </div>

          {/* Extended Mini-Map Radar (Kebun + Desa Aktivitas) */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playPop();
              onToggleVillageMap();
            }}
            title="Buka Peta Desa Aktivitas"
            aria-label="Peta Kecil Kebun dan Desa Aktivitas"
            className="hidden sm:block relative w-44 h-32 rounded-2xl bg-emerald-100/95 border-4 border-white shadow-lg overflow-hidden cursor-pointer"
          >
            {/* Garden vertical spine at x=0 */}
            <div
              style={{ left: `${toMapXPct(0)}%`, top: '12%', bottom: '12%' }}
              className="absolute w-1.5 -translate-x-1/2 bg-amber-300/80 rounded-full"
            />
            {/* East Avenue from Garden (x=0) to Desa Aktivitas (x=52) */}
            <div
              style={{
                left: `${toMapXPct(0)}%`,
                width: `${toMapXPct(52) - toMapXPct(0)}%`,
                top: '50%',
              }}
              className="absolute h-1.5 -translate-y-1/2 bg-amber-300/85 rounded-full"
            />

            {/* Garden Mission Dots */}
            {MISSION_ZONES.map((z) => {
              const isDone = completedAreas.includes(z.id);
              const isActive = activeMissionId === z.id;
              return (
                <div
                  key={z.id}
                  style={{
                    left: `${toMapXPct(z.x)}%`,
                    top: `${toMapZPct(z.z)}%`,
                    backgroundColor: isDone ? '#FACC15' : z.colorHex,
                  }}
                  title={z.title}
                  className={`absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white ${
                    isActive ? 'ring-2 ring-amber-400 scale-125' : ''
                  }`}
                />
              );
            })}

            {/* 6 Desa Aktivitas Houses */}
            {VILLAGE_HOUSES.map((h) => {
              const badgeDone = earnedBadges.includes(h.badgeId);
              return (
                <div
                  key={h.id}
                  style={{
                    left: `${toMapXPct(h.x)}%`,
                    top: `${toMapZPct(h.z)}%`,
                    backgroundColor: badgeDone ? '#FACC15' : h.accentColor,
                  }}
                  title={h.name}
                  className={`absolute w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-white shadow-sm ${
                    badgeDone ? 'ring-2 ring-amber-500' : ''
                  }`}
                />
              );
            })}

            {/* Lala Player Dot */}
            <div
              style={{
                left: `${toMapXPct(playerSync.x)}%`,
                top: `${toMapZPct(playerSync.z)}%`,
              }}
              className="absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-500 border-2 border-white shadow"
            />
            <span className="absolute bottom-1 left-1.5 text-[9px] font-display font-bold text-emerald-900/80">
              Kebun · Desa
            </span>
            <Compass className="absolute bottom-1 right-1 w-3.5 h-3.5 text-emerald-800/70" />
          </button>
        </div>
      </div>

      {/* HOUSE PROXIMITY PROMPT (Desa Aktivitas: Icon + Nama Rumah + Ajakan + Tombol MASUK) */}
      {!dialogue && !showVillageMap && playerSync.nearHouse && (
        <div className="fixed bottom-28 inset-x-3 z-20 flex justify-center pointer-events-none">
          <div className="pointer-events-auto w-full max-w-md bg-white/95 rounded-3xl border-4 border-amber-400 shadow-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                style={{ backgroundColor: playerSync.nearHouse.accentColor }}
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 border-b-4 border-black/20 shadow"
              >
                <Home className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 truncate">
                  {playerSync.nearHouse.name}
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-slate-600 leading-snug">
                  {playerSync.nearHouse.invitation}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onEnterHouse(playerSync.nearHouse!)}
              className="inline-flex items-center gap-1.5 px-5 py-3 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 active:translate-y-0.5 text-white font-display font-bold text-base border-b-4 border-emerald-800 shadow-lg cursor-pointer shrink-0 whitespace-nowrap"
            >
              <DoorOpen className="w-5 h-5" />
              <span>MASUK</span>
            </button>
          </div>
        </div>
      )}

      {/* GARDEN PROXIMITY INTERACTION PROMPT (when near a garden zone & no house/dialogue open) */}
      {!dialogue && !showVillageMap && !playerSync.nearHouse && playerSync.nearZone && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
          <button
            type="button"
            onClick={onTriggerInteract}
            className="inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl bg-amber-300 hover:bg-amber-200 text-amber-950 font-display font-bold text-base sm:text-lg border-4 border-white border-b-orange-500 shadow-xl cursor-pointer whitespace-nowrap"
          >
            <Hand className="w-5 h-5" />
            <span>
              {playerSync.nearZone.id === 'AREA_1_GATE'
                ? 'Tekan E atau Ketuk: Buka Gerbang!'
                : `Tekan E atau Ketuk: Bicara di ${playerSync.nearZone.title}`}
            </span>
          </button>
        </div>
      )}

      {/* DESA AKTIVITAS MAP & BADGE COLLECTION MODAL */}
      {showVillageMap && (
        <div className="fixed inset-0 z-40 bg-emerald-950/55 flex items-center justify-center p-4 pointer-events-auto">
          <div className="w-full max-w-2xl bg-white rounded-3xl border-4 border-amber-400 shadow-2xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display font-bold text-2xl text-emerald-950 flex items-center gap-2">
                  <Award className="w-7 h-7 text-amber-500" />
                  <span>Desa Aktivitas & Lencana ({earnedBadges.length}/6)</span>
                </h2>
                <p className="text-sm font-semibold text-slate-600">
                  Jelajahi ke arah timur dari Kebun Sayur untuk mengunjungi 6 rumah seru!
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleVillageMap}
                aria-label="Tutup Peta Desa"
                className="p-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
              {VILLAGE_HOUSES.map((h) => {
                const earned = earnedBadges.includes(h.badgeId);
                return (
                  <div
                    key={h.id}
                    className={`p-3.5 rounded-2xl border-2 flex items-start gap-3 ${
                      earned ? 'bg-amber-50 border-amber-400' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div
                      style={{ backgroundColor: h.accentColor }}
                      className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shrink-0 font-display font-bold text-lg shadow"
                    >
                      {h.order}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display font-bold text-sm sm:text-base text-slate-900 truncate">
                          {h.name}
                        </h3>
                        {earned && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-600 mt-0.5 leading-snug">
                        {h.invitation}
                      </p>
                      <span
                        className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-xl text-xs font-display font-bold ${
                          earned
                            ? 'bg-amber-300 text-amber-950'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        Lencana: {h.badgeName} {earned ? '(Terkumpul!)' : ''}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  onWalkToVillage();
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-b from-amber-300 to-orange-500 hover:from-amber-200 hover:to-orange-400 text-amber-950 font-display font-bold text-base border-b-4 border-orange-700 shadow cursor-pointer"
              >
                <MapPin className="w-5 h-5" />
                <span>Pergi ke Alun-Alun Desa Aktivitas</span>
              </button>

              <button
                type="button"
                onClick={onToggleVillageMap}
                className="px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-display font-bold text-base border-b-4 border-emerald-700 cursor-pointer"
              >
                Lanjutkan Bermain
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHARACTER DIALOGUE PANEL */}
      {dialogue && (
        <div className="fixed bottom-4 inset-x-3 z-30 flex justify-center pointer-events-auto">
          <div className="w-full max-w-2xl bg-white rounded-3xl border-4 border-amber-400 shadow-[0_16px_40px_rgba(0,0,0,0.28)] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span
                className={`inline-block px-4 py-1 rounded-2xl font-display font-bold text-base border-b-4 ${dialogue.speakerTheme}`}
              >
                {dialogue.speaker}
              </span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  soundEngine.speak(dialogue.text);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-900 font-bold text-xs cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span>Baca Suara</span>
              </button>
            </div>

            <p className="text-base sm:text-xl font-semibold text-slate-800 leading-relaxed">
              {dialogue.text}
            </p>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  dialogue.onContinue();
                }}
                className="px-7 py-3 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 active:translate-y-0.5 text-white font-display font-bold text-lg border-b-4 border-emerald-800 shadow-md cursor-pointer"
              >
                {dialogue.buttonLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
