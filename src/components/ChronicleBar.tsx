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
  const currentEra = eras.find((e) => e.startTurn <= chronicle.currentTurnNumber) ?? eras[eras.length - 1];
  const activePlayer =
    chronicle.players.find((p) => p.id === chronicle.activePlayerId) ?? chronicle.players[0];
  const activeContrast = ensureParchmentContrast(activePlayer?.color ?? '#1A472A');
  const allPins = Object.values(chronicle.entities.pins);

  return (
    <section className="parchment-surface border-t-2 border-walnut-700 shadow-[0_-4px_14px_rgba(46,33,24,0.18)] shrink-0 z-20 flex flex-col">
      {/* Header Bar */}
      <div className="px-3 py-1.5 bg-parchment-200/80 border-b border-walnut-600/30 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="p-0.5 rounded hover:bg-parchment-300 text-walnut-800"
            title={expanded ? 'Collapse Chronicle Bar' : 'Expand Chronicle Bar'}
          >
            {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
          <span className="font-bold text-walnut-900 truncate">
            Chronicle — {currentEra?.name ?? 'First Age'}
          </span>
          <span className="hidden sm:inline text-[11px] text-walnut-700">
            ({formatTurnSpan(BASE_YEARS_PER_TURN, activeCal.calendar)} / turn)
          </span>
        </div>

        {/* Historical View Indicator */}
        {viewingTurnNumber !== null ? (
          <button
            type="button"
            onClick={() => setViewingTurn(null)}
            className="px-2.5 py-0.5 rounded-full bg-amber-800 text-parchment-50 text-[11px] font-bold flex items-center gap-1 hover:bg-amber-900"
          >
            <RotateCcw className="w-3 h-3" />
            Viewing Era T{viewingTurnNumber} — Return to Present
          </button>
        ) : (
          <span className="text-[11px] text-walnut-700 shrink-0">
            T{chronicle.currentTurnNumber} · {formatTurnDate(chronicle.currentBaseYear, activeCal.calendar)}
          </span>
        )}
      </div>

      {/* Rule-change warning banner for incoming player */}
      {chronicle.pendingRuleWarnings.length > 0 && viewingTurnNumber === null && (
        <div className="px-3 py-1.5 bg-amber-100 border-b border-amber-700/40 text-amber-950 text-[11px] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
          <div className="truncate">
            <strong>Rule Settings Changed Last Turn:</strong>{' '}
            {chronicle.pendingRuleWarnings.map((w) => w.summary).join(' • ')}
          </div>
        </div>
      )}

      {/* Body */}
      {expanded && (
        <div className="max-h-44 sm:max-h-48 overflow-y-auto parchment-scroll p-2.5 space-y-2 text-xs">
          {/* Sealed Historical Logs */}
          {chronicle.logs.length === 0 ? (
            <div className="text-[11px] italic text-walnut-600 px-1">
              No sealed turns yet. Write your first 10-year chronicle entry below and click the Seal Turn padlock!
            </div>
          ) : (
            chronicle.logs.map((log) => {
              const contrast = ensureParchmentContrast(log.authorColor);
              const isSelected = viewingTurnNumber === log.turnNumber;
              return (
                <div
                  key={log.id}
                  onClick={() => setViewingTurn(isSelected ? null : log.turnNumber)}
                  className={`p-2 rounded border cursor-pointer transition flex items-start gap-2.5 ${
                    isSelected
                      ? 'bg-parchment-50 border-brass-600 ring-1 ring-brass-400'
                      : 'bg-parchment-50/75 border-walnut-600/25 hover:border-brass-500'
                  }`}
                >
                  {/* Wax Seal Swatch */}
                  <span
                    className="w-4 h-4 rounded-full border border-walnut-900/40 shrink-0 mt-0.5 shadow-inner"
                    style={{ backgroundColor: contrast.swatchHex }}
                    title={`${log.authorName} (${contrast.contrastRatio}:1 contrast)`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="font-bold" style={{ color: contrast.inkHex }}>
                        Turn {log.turnNumber} ({formatTurnDate(log.baseYear, activeCal.calendar)})
                      </span>
                      <span className="text-walnut-600">— {log.authorName}</span>
                      <span className="px-1.5 py-0 rounded bg-parchment-200 text-walnut-700 text-[9px] font-mono">
                        T{log.turnNumber}
                      </span>
                      {isSelected && (
                        <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-amber-800">
                          <History className="w-3 h-3" /> Time-Travel View
                        </span>
                      )}
                    </div>
                    <p
                      className="mt-0.5 whitespace-pre-wrap break-words font-medium"
                      style={{ color: contrast.inkHex }}
                    >
                      {log.text}
                    </p>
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
                                  ? 'bg-walnut-800 text-brass-300 border-brass-500'
                                  : 'bg-parchment-200 text-walnut-900 border-walnut-600/40'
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

          {/* Active Draft Turn Composer */}
          {viewingTurnNumber === null && (
            <div
              className="p-2 rounded border-2 bg-parchment-50 space-y-1.5"
              style={{ borderColor: activeContrast.swatchHex }}
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold flex items-center gap-1.5" style={{ color: activeContrast.inkHex }}>
                  <span
                    className="w-3 h-3 rounded-full border border-walnut-900/40"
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
                    className="brass-btn px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1"
                  >
                    <Lock className="w-3 h-3" /> Seal &amp; Export
                  </button>
                )}
              </div>

              {chronicle.lockState === 'awaiting_import' ? (
                <div className="text-[11px] text-amber-900 bg-amber-100/80 border border-amber-700/30 rounded p-2">
                  🔒 This device is locked awaiting your friend&rsquo;s sealed{' '}
                  <code>.chronicle</code> file. You can freely pan, zoom, inspect, and rewind past
                  eras while you wait!
                </div>
              ) : (
                <>
                  <textarea
                    rows={2}
                    value={chronicle.activeDraft.logText}
                    onChange={(e) => setDraftLogText(e.target.value)}
                    disabled={chronicle.lockState !== 'unlocked'}
                    placeholder="Record the events of this 10-year turn..."
                    style={{ color: activeContrast.inkHex }}
                    className="w-full px-2 py-1 rounded border border-walnut-600/40 bg-parchment-100/70 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-brass-500"
                  />
                  {allPins.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 text-[10px]">
                      <span className="text-walnut-600">Link POI Pins:</span>
                      {allPins.map((pin) => {
                        const linked = chronicle.activeDraft.linkedPinIds.includes(pin.id);
                        return (
                          <button
                            key={pin.id}
                            type="button"
                            onClick={() => toggleDraftPinLink(pin.id)}
                            className={`px-1.5 py-0.5 rounded-full border inline-flex items-center gap-0.5 ${
                              linked
                                ? 'bg-daisy-green text-parchment-50 border-walnut-900'
                                : 'bg-parchment-200 text-walnut-800 border-walnut-600/30'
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
