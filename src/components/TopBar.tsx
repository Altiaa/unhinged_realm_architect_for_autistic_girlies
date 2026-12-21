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
  Upload,
} from 'lucide-react';
import { getMapBreadcrumbs } from '../core/atlasHierarchy';
import { resolveActiveCalendar } from '../core/calendar';
import { ensureParchmentContrast } from '../core/colors';
import { resolveWorldAtTurn } from '../core/turnEngine';
import { getActivePlatformAdapter } from '../platform/adapter';
import { getOnlineReleaseAdapter, type OnlineSessionInfo } from '../platform/onlineAdapter';
import { useAtlasStore } from '../store/useAtlasStore';
import { FolioSelect, type FolioSelectOption } from './FolioPrimitives';

export const TopBar: React.FC<{
  onlineSession?: OnlineSessionInfo | null;
  inboxCount?: number;
  onOpenOnlineModal?: () => void;
}> = ({ onlineSession = null, inboxCount = 0, onOpenOnlineModal }) => {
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
  const activeContrast = ensureParchmentContrast(activePlayer?.color ?? '#1A472A');

  const calendarOptions: FolioSelectOption[] = [
    { value: 'base:', label: 'Calendar: Base Years' },
    ...Object.values(resolved.state.entities.kingdoms).map((k) => ({
      value: `kingdom:${k.id}`,
      label: `${k.name} (${k.calendar.unitWord} ×${k.calendar.unitsPerBaseYear})`,
      colorDot: k.color,
    })),
    ...Object.values(resolved.state.entities.religions).map((r) => ({
      value: `religion:${r.id}`,
      label: `${r.name} (${r.calendar.unitWord} ×${r.calendar.unitsPerBaseYear})`,
      colorDot: r.color,
    })),
    ...Object.values(resolved.state.entities.languages).map((l) => ({
      value: `language:${l.id}`,
      label: `${l.name} (${l.calendar.unitWord} ×${l.calendar.unitsPerBaseYear})`,
      colorDot: l.color,
    })),
  ];

  const handleImportChronicleClick = async () => {
    setImportMenuOpen(false);
    const picked = await getActivePlatformAdapter().pickChronicleFile();
    if (picked) await inspectChronicleFile(picked.bytes);
  };

  return (
    <header className="parchment-surface folio-rule-b px-3 sm:px-4 py-2 flex items-center justify-between gap-2 text-ink-900 z-30 shrink-0">
      {/* Left: Calligraphic Title & Engraved WoW Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setModal({ campaignsOpen: true })}
          className="text-left shrink-0 hover:opacity-80 transition"
          title="Switch / Create Chronicle"
        >
          <div className="text-sm sm:text-base font-bold tracking-wide text-ink-900 leading-tight">
            Unhinged Realm Architect
          </div>
          <div className="flex items-center gap-1 text-[10px] text-ink-700 leading-tight">
            <span>For Autistic Girlies</span>
          </div>
        </button>

        <div className="h-7 w-px bg-ink-700/35 hidden md:block" />

        {/* Breadcrumb trail directly inked onto parchment */}
        <nav className="flex items-center gap-1 text-xs min-w-0 overflow-x-auto whitespace-nowrap">
          <button
            type="button"
            onClick={() => setViewMode('cosmos')}
            className={`px-1.5 py-0.5 rounded-[2px] hover:bg-parchment-300/50 transition ${
              viewMode === 'cosmos' ? 'font-bold underline decoration-pigment-carmine' : 'text-ink-800'
            }`}
          >
            Cosmos
          </button>
          {viewMode === 'map' &&
            breadcrumbs.map((node, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <React.Fragment key={node.id}>
                  <ChevronRight className="w-3.5 h-3.5 text-ink-600 shrink-0" />
                  {isLast ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (resolved.isHistorical || chronicle.lockState !== 'unlocked') return;
                        const next = window.prompt('Rename map (blank = "Unknown"):', node.name);
                        if (next !== null) renameMap(node.id, next);
                      }}
                      title="Click to rename map"
                      className="px-1.5 py-0.5 rounded-[2px] border-b border-ink-700/55 font-bold text-ink-900 hover:bg-parchment-300/40"
                    >
                      {node.name}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveMapId(node.id)}
                      className="px-1 py-0.5 hover:underline text-ink-800"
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
              className="ml-1 p-1 rounded-[2px] text-ink-700 hover:text-ink-900 hover:bg-parchment-300/50"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          )}
        </nav>
      </div>

      {/* Right: Folded Parchment Ribbons & Wax Seals */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Import Sketch Ribbon */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setImportMenuOpen((v) => !v)}
            className="folio-ribbon-btn px-2.5 py-1 rounded-[2px] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            title="Import Base Map, Second Drawing, or .chronicle file"
          >
            <ImagePlus className="w-3.5 h-3.5 text-ink-700" />
            <span className="hidden md:inline">Import Sketch</span>
          </button>
          {importMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setImportMenuOpen(false)} />
              <div className="absolute right-0 mt-1 w-60 parchment-surface folio-frame rounded-[2px] shadow-decree z-50 py-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setImportMenuOpen(false);
                    baseFileRef.current?.click();
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-parchment-300/55 flex items-center gap-2 text-ink-900"
                >
                  <ImagePlus className="w-4 h-4 text-ink-700" />
                  Import Base Map Image
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setImportMenuOpen(false);
                    secondFileRef.current?.click();
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-parchment-300/55 flex items-center gap-2 text-ink-900"
                >
                  <Upload className="w-4 h-4 text-ink-700" />
                  Import Second Drawing (Stamp / Layer)
                </button>
                <div className="my-1 border-t border-ink-700/25" />
                <button
                  type="button"
                  onClick={handleImportChronicleClick}
                  className="w-full text-left px-3 py-2 hover:bg-parchment-300/55 flex items-center gap-2 font-bold text-daisy-green"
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

        {/* Single-line Custom Parchment Calendar Dropdown */}
        <FolioSelect
          ariaLabel="Active Calendar Perspective"
          title={`Active calendar: ${activeCal.label}`}
          value={`${calendarPerspective.kind}:${calendarPerspective.entityId ?? ''}`}
          options={calendarOptions}
          onChange={(val) => {
            const [kind, entityId] = val.split(':') as [
              'base' | 'kingdom' | 'religion' | 'language',
              string,
            ];
            setCalendarPerspective({ kind, entityId: entityId || null });
          }}
          className="hidden lg:block w-48"
        />

        {/* Build-gated Google Login / Daisy Account Ribbon (online release only) */}
        {getOnlineReleaseAdapter() && onOpenOnlineModal && (
          <button
            type="button"
            onClick={onOpenOnlineModal}
            className="folio-ribbon-btn px-2.5 py-1 rounded-[2px] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
            title="Google Account, Friends & Turn Inbox"
          >
            {onlineSession?.authenticated && onlineSession.user ? (
              <>
                {onlineSession.user.avatarUrl && (
                  <img
                    src={onlineSession.user.avatarUrl}
                    alt=""
                    className="w-4 h-4 rounded-full border border-ink-800"
                  />
                )}
                <span className="hidden sm:inline max-w-[78px] truncate">
                  {onlineSession.user.name}
                </span>
                {inboxCount > 0 && (
                  <span className="px-1.5 py-0 rounded-full bg-pigment-carmine text-parchment-50 text-[10px]">
                    {inboxCount}
                  </span>
                )}
              </>
            ) : (
              <>
                <span className="font-serif font-bold text-daisy-green">G</span>
                <span className="hidden sm:inline">Google Login</span>
              </>
            )}
          </button>
        )}

        {/* Pressed Wax-Seal Player Pill */}
        <button
          type="button"
          onClick={() => setModal({ profileOpen: true })}
          className="px-2.5 py-1 rounded-full text-xs font-bold text-parchment-50 border border-ink-900/60 shadow-wax flex items-center gap-1.5 whitespace-nowrap hover:brightness-110 transition"
          style={{ backgroundColor: activeContrast.swatchHex }}
          title="Player Profile & Daisy Dark Green PIN"
        >
          <span className="max-w-[85px] truncate">{activePlayer?.name}</span>
        </button>

        {/* House Rules Settings */}
        <button
          type="button"
          onClick={() => setModal({ settingsOpen: true })}
          className="p-1.5 rounded-[2px] text-ink-800 hover:bg-parchment-300/55 border border-transparent hover:border-ink-700/40"
          title="House Rules & Chronicle Settings"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Antique Brass Wax-Seal Padlock Button */}
        {chronicle.lockState === 'awaiting_import' ? (
          <button
            type="button"
            onClick={handleImportChronicleClick}
            className="brass-btn px-3 py-1 rounded-[2px] font-bold text-xs flex items-center gap-1.5 whitespace-nowrap"
            title="Sealed & waiting — import your friend's .chronicle file to unlock"
          >
            <Unlock className="w-3.5 h-3.5" />
            <span>Unlock Turn</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setModal({ sealOpen: true })}
            className="brass-btn px-3 py-1 rounded-[2px] font-bold text-xs flex items-center gap-1.5 whitespace-nowrap"
            title="Cadenas — Seal turn & export .chronicle"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Seal Turn</span>
          </button>
        )}

        {/* Right Margin Ledger Toggle */}
        <button
          type="button"
          onClick={() => setSidePanelOpen(!sidePanelOpen)}
          className={`p-1.5 rounded-[2px] border transition ${
            sidePanelOpen
              ? 'border-ink-800 bg-parchment-300/60 text-ink-900'
              : 'border-transparent text-ink-700 hover:bg-parchment-300/50'
          }`}
          title="Toggle Worldbuilding & Filters panel"
        >
          <PanelRight className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
