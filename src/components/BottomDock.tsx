import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BINDING_FINISHES } from '../data/presets';
import { BindingFinishId, CameraPresetId } from '../types/book';

interface BottomDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  isOpen: boolean;
  onToggleOpen: () => void;
  spreadIndex: number;
  sheetCount: number;
  onPrevSpread: () => void;
  onNextSpread: () => void;
  onSelectSpread: (spread: number) => void;
  finishId: BindingFinishId;
  onSelectFinish: (finish: BindingFinishId) => void;
  cameraPreset: CameraPresetId;
  onSelectCamera: (preset: CameraPresetId) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

const CAMERA_OPTIONS: { id: CameraPresetId; label: string }[] = [
  { id: 'pov', label: 'POV' },
  { id: 'reading', label: 'Lesen' },
  { id: 'studio', label: 'Studio' },
  { id: 'spine', label: 'Rücken' },
  { id: 'top', label: 'Oben' },
];

export function BottomDock({
  collapsed,
  onToggleCollapse,
  isOpen,
  onToggleOpen,
  spreadIndex,
  sheetCount,
  onPrevSpread,
  onNextSpread,
  onSelectSpread,
  finishId,
  onSelectFinish,
  cameraPreset,
  onSelectCamera,
  soundEnabled,
  onToggleSound,
}: BottomDockProps) {
  const totalPages = sheetCount * 2;
  const spreadLabel = !isOpen
    ? 'Geschlossen'
    : spreadIndex === 0
      ? `Deckblatt · 1 / ${totalPages}`
      : spreadIndex >= sheetCount
        ? `${totalPages} / ${totalPages} · Schluss`
        : `${spreadIndex * 2}–${spreadIndex * 2 + 1} / ${totalPages}`;

  return (
    <div
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none"
      style={{ maxWidth: 'min(960px, 94vw)' }}
    >
      {/* Collapse / Expand Handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        title="Steuerung ein- oder ausblenden (Taste H)"
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg rounded-b-sm bg-[#15171d] border border-white/12 text-[11px] font-medium text-[#b5afa4] hover:text-[#f4f1ea] hover:border-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Steuerung einblenden</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Leiste ausblenden</span>
          </>
        )}
      </button>

      {/* Unified Horizontal Control Dock (Solid dark surface — zero backdrop-blur over WebGL) */}
      <div
        className={`pointer-events-auto w-full transition-transform duration-200 ease-out ${
          collapsed ? 'translate-y-[140%] opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#14161c]/95 border border-white/12 shadow-2xl">
          {/* 1. Open/Close + Page Navigation */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleOpen}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                isOpen
                  ? 'bg-[#d9b56c]/15 text-[#ead29d] border border-[#d9b56c]/40 hover:bg-[#d9b56c]/25'
                  : 'bg-[#d9b56c] text-[#171410] hover:bg-[#e5c37c]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isOpen ? 'Schließen' : 'Aufschlagen'}</span>
            </button>

            <div className="h-5 w-px bg-white/10 mx-0.5 hidden sm:block" aria-hidden="true" />

            <button
              type="button"
              onClick={onPrevSpread}
              disabled={isOpen && spreadIndex <= 0}
              aria-label="Vorherige Seite"
              className="p-2 rounded-lg border border-white/10 bg-[#1c1f27] text-[#e6e1d6] hover:bg-[#252934] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="flex flex-col items-center min-w-[120px] px-1">
              <span className="font-mono-tabular text-[11px] text-[#ded8cc] whitespace-nowrap">
                {spreadLabel}
              </span>
              <input
                type="range"
                min={0}
                max={sheetCount}
                value={spreadIndex}
                onChange={(e) => onSelectSpread(Number(e.target.value))}
                aria-label="Seitenposition"
                className="w-28 h-1 mt-1 accent-[#d9b56c] cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={onNextSpread}
              disabled={isOpen && spreadIndex >= sheetCount}
              aria-label="Nächste Seite"
              className="p-2 rounded-lg border border-white/10 bg-[#1c1f27] text-[#e6e1d6] hover:bg-[#252934] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="h-6 w-px bg-white/10 hidden lg:block" aria-hidden="true" />

          {/* 2. Binding Finish Swatches */}
          <div className="flex items-center gap-2 shrink-0" role="group" aria-label="Einbandmaterial">
            <span className="text-[11px] text-[#9b968d] hidden xl:inline whitespace-nowrap">
              Einband
            </span>
            <div className="flex items-center gap-1.5">
              {(Object.keys(BINDING_FINISHES) as BindingFinishId[]).map((id) => {
                const fin = BINDING_FINISHES[id];
                const active = finishId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectFinish(id)}
                    title={fin.label}
                    aria-label={fin.label}
                    aria-pressed={active}
                    className={`w-6 h-6 rounded-md border transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      active
                        ? 'border-[#e6c57a] scale-110 ring-1 ring-[#e6c57a]/50'
                        : 'border-white/20 hover:scale-105'
                    }`}
                    style={{ backgroundColor: fin.swatchHex }}
                  />
                );
              })}
            </div>
          </div>

          <div className="h-6 w-px bg-white/10 hidden lg:block" aria-hidden="true" />

          {/* 3. Camera Presets + Sound */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="flex items-center gap-1 p-1 rounded-lg bg-[#1a1d24] border border-white/10"
              role="group"
              aria-label="Kamera-Ansichten"
            >
              {CAMERA_OPTIONS.map((cam) => {
                const active = cameraPreset === cam.id;
                return (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => onSelectCamera(cam.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      active
                        ? 'bg-[#2a2f3a] text-[#f4f1ea]'
                        : 'text-[#9b968d] hover:text-[#e6e1d6]'
                    }`}
                  >
                    {cam.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onToggleSound}
              title={soundEnabled ? 'Blätterton stummschalten' : 'Blätterton aktivieren'}
              aria-label={soundEnabled ? 'Blätterton stummschalten' : 'Blätterton aktivieren'}
              aria-pressed={soundEnabled}
              className="p-2 rounded-lg border border-white/10 bg-[#1c1f27] text-[#cfc9bd] hover:text-[#f4f1ea] hover:bg-[#252934] transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#7c776e]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
