import React from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  History,
  Lock,
  MapPin,
  RotateCcw,
} from 'lucide-react';
import {
  BASE_YEARS_PER_TURN,
  formatTurnDate,
  formatTurnSpan,
  resolveActiveCalendar,
} from '../core/calendar';
import { ensureParchmentContrast } from '../core/colors';
import { resolveWorldAtTurn } from '../core/turnEngine';
import { useAtlasStore } from '../store/useAtlasStore';
import { FolioFleuronDivider } from './FolioPrimitives';

export const ChronicleBar: React.FC = () => {
  const chronicle = useAtlasStore((s) => s.chronicle);
  const expanded = useAtlasStore((s) => s.chronicleBarExpanded);
  const viewingTurnNumber = useAtlasStore((s) => s.viewingTurnNumber);
  const calendarPerspective = useAtlasStore((s) => s.calendarPerspective);
  const focusedPinId = useAtlasStore((s) => s.focusedPinId);

  const setExpanded = useAtlasStore((s) => s.setChronicleBarExpanded);
  const setViewingTurn = useAtlasStore((s) => s.setViewingTurn);
  const setDraftLogText = useAtlasStore((s) => s.setDraftLogText);
  const toggleDraftPinLink = useAtlasStore((s) => s.toggleDraftPinLink);
  const panToWorldPoint = useAtlasStore((s) => s.panToWorldPoint);
  const setFocusedPin = useAtlasStore((s) => s.setFocusedPin);
  const setModal = useAtlasStore((s) => s.setModal);

  if (!chronicle) return null;

  const resolved = resolveWorldAtTurn(chronicle, viewingTurnNumber);
  const activeCal = resolveActiveCalendar(calendarPerspective, resolved.state.entities);
  const eras = Object.values(chronicle.entities.eras).sort((a, b) => b.startTurn - a.startTurn);
  const currentEra =
    eras.find((e) => e.startTurn <= chronicle.currentTurnNumber) ?? eras[eras.length - 1];
  const activePlayer =
    chronicle.players.find((p) => p.id === chronicle.activePlayerId) ?? chronicle.players[0];
  const activeContrast = ensureParchmentContrast(activePlayer?.color ?? '#1A472A');
  const allPins = Object.values(chronicle.entities.pins);

  return (
    <section className="parchment-surface shrink-0 z-20 flex flex-col">
      <FolioFleuronDivider className="px-3 -mt-1.5" />

      {/* Header */}
      <div className="px-3 sm:px-4 py-1 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="p-0.5 rounded hover:bg-parchment-300/60 text-ink-800"
            title={expanded ? 'Collapse Chronicle Footer' : 'Expand Chronicle Footer'}
          >
            {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
          <span className="font-bold text-ink-900 tracking-wide truncate">
            Chronicle — {currentEra?.name ?? 'First Age'}
          </span>
          <span className="hidden sm:inline text-[11px] italic text-ink-700">
            ({formatTurnSpan(BASE_YEARS_PER_TURN, activeCal.calendar)} / turn)
          </span>
        </div>

        {viewingTurnNumber !== null ? (
          <button
            type="button"
            onClick={() => setViewingTurn(null)}
            className="px-2.5 py-0.5 rounded-full bg-pigment-carmine text-parchment-50 text-[11px] font-bold flex items-center gap-1 shadow-wax"
          >
            <RotateCcw className="w-3 h-3" />
            Viewing Era T{viewingTurnNumber} — Return to Present
          </button>
        ) : (
          <span className="text-[11px] italic text-ink-700 shrink-0">
            T{chronicle.currentTurnNumber} ·{' '}
            {formatTurnDate(chronicle.currentBaseYear, activeCal.calendar)}
          </span>
        )}
      </div>

      {/* Rule-change warning notice */}
      {chronicle.pendingRuleWarnings.length > 0 && viewingTurnNumber === null && (
        <div className="mx-3 sm:mx-4 mb-1 px-2.5 py-1 bg-[#F7ECD0] border border-brass-600/60 text-[#6B460B] text-[11px] flex items-center gap-2 rounded-[2px]">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <div className="truncate">
            <strong>Rule Settings Changed Last Turn:</strong>{' '}
            {chronicle.pendingRuleWarnings.map((w) => w.summary).join(' • ')}
          </div>
        </div>
      )}

      {/* Ruled Ledger Log Body */}
      {expanded && (
        <div className="max-h-40 sm:max-h-44 overflow-y-auto parchment-scroll px-3 sm:px-4 pb-2.5 space-y-1.5 text-xs folio-ledger-lines">
          {chronicle.logs.length === 0 ? (
            <div className="text-[11px] italic text-ink-600 py-0.5">
              No sealed turns yet. Inscribe the first decade below and press the antique padlock to seal it.
            </div>
          ) : (
            chronicle.logs.map((log) => {
              const contrast = ensureParchmentContrast(log.authorColor);
              const isSelected = viewingTurnNumber === log.turnNumber;
              return (
                <div
                  key={log.id}
                  onClick={() => setViewingTurn(isSelected ? null : log.turnNumber)}
                  className={`py-1.5 px-2 rounded-[2px] cursor-pointer transition flex items-start gap-2.5 border-b border-ink-700/15 ${
                    isSelected
                      ? 'bg-parchment-200/75 ring-1 ring-brass-600'
                      : 'hover:bg-parchment-200/45'
                  }`}
                >
                  {/* Pressed Wax Seal Swatch */}
                  <span
                    className="w-4 h-4 rounded-full border border-ink-900/50 shrink-0 mt-0.5 shadow-wax"
                    style={{ backgroundColor: contrast.swatchHex }}
                    title={`${log.authorName} (${contrast.contrastRatio}:1 contrast)`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="font-bold" style={{ color: contrast.inkHex }}>
                        Turn {log.turnNumber} ({formatTurnDate(log.baseYear, activeCal.calendar)}):
                      </span>
                      <span
                        className="whitespace-pre-wrap break-words font-medium"
                        style={{ color: contrast.inkHex }}
                      >
                        {log.text}
                      </span>
                      <span className="text-[10px] italic text-ink-600">
                        — {log.authorName}
                      </span>
                      {isSelected && (
                        <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-pigment-carmine">
                          <History className="w-3 h-3" /> Time-Travel View
                        </span>
                      )}
                    </div>
                    {log.linkedPinIds.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {log.linkedPinIds.map((pid) => {
                          const pin = chronicle.entities.pins[pid];
                          if (!pin) return null;
                          return (
                            <button
                              key={pid}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setFocusedPin(pid);
                                panToWorldPoint(pin.mapId, pin.x, pin.y, 1.6);
                              }}
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[10px] ${
                                focusedPinId === pid
                                  ? 'bg-ink-900 text-parchment-50 border-ink-900'
                                  : 'folio-ribbon-btn'
                              }`}
                            >
                              <MapPin className="w-2.5 h-2.5" />
                              {pin.title}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {/* Active Draft Turn Inscription */}
          {viewingTurnNumber === null && (
            <div className="pt-1.5 border-t border-ink-700/25 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span
                  className="font-bold flex items-center gap-1.5"
                  style={{ color: activeContrast.inkHex }}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-ink-900/50 shadow-wax"
                    style={{ backgroundColor: activeContrast.swatchHex }}
                  />
                  Turn {chronicle.currentTurnNumber} Draft (
                  {formatTurnDate(chronicle.currentBaseYear, activeCal.calendar)}) —{' '}
                  {activePlayer?.name}
                </span>
                {chronicle.lockState === 'unlocked' && (
                  <button
                    type="button"
                    onClick={() => setModal({ sealOpen: true })}
                    className="brass-btn px-2.5 py-0.5 rounded-[2px] text-[10px] font-bold flex items-center gap-1"
                  >
                    <Lock className="w-3 h-3" /> Seal &amp; Export
                  </button>
                )}
              </div>

              {chronicle.lockState === 'awaiting_import' ? (
                <div className="text-[11px] italic text-[#6B460B] bg-[#F7ECD0]/80 border border-brass-600/40 rounded-[2px] px-2.5 py-1.5">
                  🔒 This folio is sealed awaiting your friend&rsquo;s{' '}
                  <code>.chronicle</code> bundle. Pan, tilt, inspect, and rewind past eras freely while you wait!
                </div>
              ) : (
                <>
                  <textarea
                    rows={2}
                    value={chronicle.activeDraft.logText}
                    onChange={(e) => setDraftLogText(e.target.value)}
                    disabled={chronicle.lockState !== 'unlocked'}
                    placeholder="Inscribe the chronicle of these 10 years..."
                    style={{ color: activeContrast.inkHex }}
                    className="w-full px-2 py-1 rounded-[2px] bg-transparent border-b border-ink-700/45 focus:border-brass-600 focus:outline-none text-xs font-medium placeholder:italic placeholder:text-ink-500 resize-none"
                  />
                  {allPins.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 text-[10px]">
                      <span className="italic text-ink-600">Link POI Pins:</span>
                      {allPins.map((pin) => {
                        const linked = chronicle.activeDraft.linkedPinIds.includes(pin.id);
                        return (
                          <button
                            key={pin.id}
                            type="button"
                            onClick={() => toggleDraftPinLink(pin.id)}
                            className={`px-1.5 py-0.5 rounded-full border inline-flex items-center gap-0.5 ${
                              linked
                                ? 'bg-daisy-green text-parchment-50 border-ink-900 shadow-wax'
                                : 'folio-ribbon-btn'
                            }`}
                          >
                            <MapPin className="w-2.5 h-2.5" />
                            {pin.title}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
