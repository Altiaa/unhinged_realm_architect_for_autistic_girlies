import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  ChevronRight,
  FolderOpen,
  ImagePlus,
  Lock,
  PanelRight,
  Settings,
  Unlock,
  User,
  Upload,
} from 'lucide-react';
import { getMapBreadcrumbs } from '../core/atlasHierarchy';
import { resolveActiveCalendar } from '../core/calendar';
import { ensureParchmentContrast } from '../core/colors';
import { resolveWorldAtTurn } from '../core/turnEngine';
import { getActivePlatformAdapter } from '../platform/adapter';
import { useAtlasStore } from '../store/useAtlasStore';

export const TopBar: React.FC = () => {
  const chronicle = useAtlasStore((s) => s.chronicle);
  const activeMapId = useAtlasStore((s) => s.activeMapId);
  const viewMode = useAtlasStore((s) => s.viewMode);
  const viewingTurnNumber = useAtlasStore((s) => s.viewingTurnNumber);
  const calendarPerspective = useAtlasStore((s) => s.calendarPerspective);
  const sidePanelOpen = useAtlasStore((s) => s.sidePanelOpen);

  const setViewMode = useAtlasStore((s) => s.setViewMode);
  const setActiveMapId = useAtlasStore((s) => s.setActiveMapId);
  const ascendMapLevel = useAtlasStore((s) => s.ascendMapLevel);
  const renameMap = useAtlasStore((s) => s.renameMap);
  const setCalendarPerspective = useAtlasStore((s) => s.setCalendarPerspective);
  const setSidePanelOpen = useAtlasStore((s) => s.setSidePanelOpen);
  const setModal = useAtlasStore((s) => s.setModal);
  const importBaseMapForActiveMap = useAtlasStore((s) => s.importBaseMapForActiveMap);
  const inspectChronicleFile = useAtlasStore((s) => s.inspectChronicleFile);

  const baseFileRef = useRef<HTMLInputElement | null>(null);
  const secondFileRef = useRef<HTMLInputElement | null>(null);
  const [importMenuOpen, setImportMenuOpen] = useState(false);

  if (!chronicle) return null;

  const resolved = resolveWorldAtTurn(chronicle, viewingTurnNumber);
  const breadcrumbs =
    activeMapId && resolved.state.atlas.maps[activeMapId]
      ? getMapBreadcrumbs(resolved.state.atlas, activeMapId)
      : [];

  const activePlayer =
    chronicle.players.find((p) => p.id === chronicle.activePlayerId) ?? chronicle.players[0];
  const activeCal = resolveActiveCalendar(calendarPerspective, resolved.state.entities);
  const activePlayerColor = activePlayer ? ensureParchmentContrast(activePlayer.color).swatchHex : '#4A3728';

  const handleImportChronicleClick = async () => {
    setImportMenuOpen(false);
    const picked = await getActivePlatformAdapter().pickChronicleFile();
    if (picked) {
      await inspectChronicleFile(picked.bytes);
    }
  };

  return (
    <header className="walnut-bar border-b-2 px-2.5 sm:px-3.5 py-2 flex items-center justify-between gap-2 text-parchment-100 z-30 shrink-0">
      {/* Left: Brand & WoW Breadcrumbs */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={() => setModal({ campaignsOpen: true })}
          className="flex items-center gap-2 shrink-0 hover:text-brass-300 transition"
          title="Switch / Create Chronicle"
        >
          <img src="./icon.svg" alt="" className="w-7 h-7 rounded border border-brass-500/60" />
          <div className="hidden xl:block text-left leading-tight">
            <div className="text-xs font-bold tracking-wide text-parchment-50">
              Unhinged Realm Architect
            </div>
            <div className="text-[10px] text-brass-300/90">For Autistic Girlies</div>
          </div>
        </button>

        <div className="h-6 w-px bg-brass-500/30 hidden sm:block" />

        {/* Breadcrumb trail */}
        <nav className="flex items-center gap-1 text-xs min-w-0 overflow-x-auto whitespace-nowrap">
          <button
            type="button"
            onClick={() => setViewMode('cosmos')}
            className={`px-1.5 py-0.5 rounded hover:bg-walnut-700 ${
              viewMode === 'cosmos' ? 'text-brass-300 font-bold' : 'text-parchment-200'
            }`}
          >
            Cosmos
          </button>
          {viewMode === 'map' &&
            breadcrumbs.map((node, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <React.Fragment key={node.id}>
                  <ChevronRight className="w-3.5 h-3.5 text-brass-400/70 shrink-0" />
                  {isLast ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (resolved.isHistorical || chronicle.lockState !== 'unlocked') return;
                        const next = window.prompt('Rename map (blank = "Unknown"):', node.name);
                        if (next !== null) renameMap(node.id, next);
                      }}
                      title="Click to rename map"
                      className="px-1.5 py-0.5 rounded bg-walnut-700/80 border border-brass-500/40 font-semibold text-parchment-50 hover:border-brass-300"
                    >
                      {node.name}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveMapId(node.id)}
                      className="px-1 py-0.5 rounded hover:bg-walnut-700 text-parchment-200"
                    >
                      {node.name}
                    </button>
                  )}
                </React.Fragment>
              );
            })}
          {viewMode === 'map' && (
            <button
              type="button"
              onClick={ascendMapLevel}
              title="Ascend Map Level (WoW-style zoom out)"
              className="ml-1 p-1 rounded border border-brass-500/40 text-brass-300 hover:bg-walnut-700"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          )}
        </nav>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Import dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setImportMenuOpen((v) => !v)}
            className="px-2 sm:px-2.5 py-1 rounded border border-brass-500/60 bg-walnut-700 hover:bg-walnut-600 text-xs flex items-center gap-1.5"
            title="Import Base Map, Second Drawing, or .chronicle file"
          >
            <ImagePlus className="w-3.5 h-3.5 text-brass-300" />
            <span className="hidden md:inline">Import</span>
          </button>
          {importMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setImportMenuOpen(false)}
              />
              <div className="absolute right-0 mt-1 w-56 parchment-surface text-walnut-900 border border-walnut-700 rounded-md shadow-parchment z-50 py-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setImportMenuOpen(false);
                    baseFileRef.current?.click();
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-parchment-200 flex items-center gap-2"
                >
                  <ImagePlus className="w-4 h-4 text-walnut-700" />
                  Import Base Map Image
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setImportMenuOpen(false);
                    secondFileRef.current?.click();
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-parchment-200 flex items-center gap-2"
                >
                  <Upload className="w-4 h-4 text-walnut-700" />
                  Import Second Drawing (Stamp / Layer)
                </button>
                <div className="my-1 border-t border-walnut-600/25" />
                <button
                  type="button"
                  onClick={handleImportChronicleClick}
                  className="w-full text-left px-3 py-2 hover:bg-parchment-200 flex items-center gap-2 font-semibold text-daisy-green"
                >
                  <FolderOpen className="w-4 h-4" />
                  Import .chronicle Turn File
                </button>
              </div>
            </>
          )}
          <input
            ref={baseFileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importBaseMapForActiveMap(f);
              e.target.value = '';
            }}
          />
          <input
            ref={secondFileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setModal({ secondDrawingFile: f });
              e.target.value = '';
            }}
          />
        </div>

        {/* Active Calendar Selector */}
        <select
          aria-label="Active Calendar Perspective"
          value={`${calendarPerspective.kind}:${calendarPerspective.entityId ?? ''}`}
          onChange={(e) => {
            const [kind, entityId] = e.target.value.split(':') as [
              'base' | 'kingdom' | 'religion' | 'language',
              string,
            ];
            setCalendarPerspective({ kind, entityId: entityId || null });
          }}
          className="hidden lg:block px-2 py-1 rounded border border-brass-500/50 bg-walnut-700 text-parchment-100 text-xs max-w-[175px]"
          title={`Active calendar: ${activeCal.label}`}
        >
          <option value="base:">Calendar: Base Years</option>
          {Object.values(resolved.state.entities.kingdoms).map((k) => (
            <option key={k.id} value={`kingdom:${k.id}`}>
              {k.name} ({k.calendar.unitWord} ×{k.calendar.unitsPerBaseYear})
            </option>
          ))}
          {Object.values(resolved.state.entities.religions).map((r) => (
            <option key={r.id} value={`religion:${r.id}`}>
              {r.name} ({r.calendar.unitWord} ×{r.calendar.unitsPerBaseYear})
            </option>
          ))}
          {Object.values(resolved.state.entities.languages).map((l) => (
            <option key={l.id} value={`language:${l.id}`}>
              {l.name} ({l.calendar.unitWord} ×{l.calendar.unitsPerBaseYear})
            </option>
          ))}
        </select>

        {/* Active player pill */}
        <button
          type="button"
          onClick={() => setModal({ profileOpen: true })}
          className="px-2 py-1 rounded border border-brass-500/50 bg-walnut-700 hover:bg-walnut-600 text-xs flex items-center gap-1.5"
          title="Player Profile & Daisy Dark Green PIN"
        >
          <span
            className="w-3 h-3 rounded-full border border-parchment-100/80"
            style={{ backgroundColor: activePlayerColor }}
          />
          <User className="w-3.5 h-3.5 sm:hidden" />
          <span className="hidden sm:inline max-w-[85px] truncate">{activePlayer?.name}</span>
        </button>

        {/* World Settings */}
        <button
          type="button"
          onClick={() => setModal({ settingsOpen: true })}
          className="p-1.5 rounded border border-brass-500/40 hover:bg-walnut-700 text-parchment-200"
          title="House Rules & Chronicle Settings"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Cadenas Padlock Button */}
        {chronicle.lockState === 'awaiting_import' ? (
          <button
            type="button"
            onClick={handleImportChronicleClick}
            className="brass-btn px-2.5 sm:px-3 py-1 rounded font-bold text-xs flex items-center gap-1.5"
            title="Sealed & waiting — import your friend's .chronicle file to unlock"
          >
            <Unlock className="w-3.5 h-3.5" />
            <span>Unlock Turn</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setModal({ sealOpen: true })}
            className="brass-btn px-2.5 sm:px-3 py-1 rounded font-bold text-xs flex items-center gap-1.5"
            title="Cadenas — Seal turn & export .chronicle"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Seal Turn</span>
          </button>
        )}

        {/* Right Side Panel Toggle */}
        <button
          type="button"
          onClick={() => setSidePanelOpen(!sidePanelOpen)}
          className={`p-1.5 rounded border ${
            sidePanelOpen
              ? 'border-brass-300 bg-walnut-700 text-brass-300'
              : 'border-brass-500/40 text-parchment-200 hover:bg-walnut-700'
          }`}
          title="Toggle Worldbuilding & Filters panel"
        >
          <PanelRight className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
