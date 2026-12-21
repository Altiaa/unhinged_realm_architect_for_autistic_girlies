import React, { useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Download,
  Lock,
  ShieldCheck,
  Stamp,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import type { BlendMode } from '../core/types';
import { useAtlasStore } from '../store/useAtlasStore';

export const CadenasModals: React.FC = () => {
  const chronicle = useAtlasStore((s) => s.chronicle);
  const modals = useAtlasStore((s) => s.modals);
  const setModal = useAtlasStore((s) => s.setModal);
  const setDraftLogText = useAtlasStore((s) => s.setDraftLogText);
  const sealAndExportCurrentTurn = useAtlasStore((s) => s.sealAndExportCurrentTurn);
  const applyPendingImport = useAtlasStore((s) => s.applyPendingImport);
  const unlockHotSeatNextTurn = useAtlasStore((s) => s.unlockHotSeatNextTurn);
  const importSecondDrawingAsStamp = useAtlasStore((s) => s.importSecondDrawingAsStamp);
  const importSecondDrawingOntoMap = useAtlasStore((s) => s.importSecondDrawingOntoMap);
  const exportCurrentSnapshotBackup = useAtlasStore((s) => s.exportCurrentSnapshotBackup);

  const [sealing, setSealing] = useState(false);
  const [stampName, setStampName] = useState('Custom Drawing');
  const [knockoutWhite, setKnockoutWhite] = useState(true);
  const [blendMode, setBlendMode] = useState<BlendMode>('multiply');

  if (!chronicle) return null;

  const activePlayer =
    chronicle.players.find((p) => p.id === chronicle.activePlayerId) ?? chronicle.players[0];

  const handleSeal = async () => {
    setSealing(true);
    try {
      await sealAndExportCurrentTurn();
    } finally {
      setSealing(false);
    }
  };

  return (
    <>
      {/* 1. Seal & Export Turn Modal (Cadenas) */}
      {modals.sealOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3">
          <div className="parchment-surface border-2 border-walnut-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="walnut-bar px-4 py-3 flex items-center justify-between text-parchment-100">
              <div className="flex items-center gap-2 font-bold">
                <Lock className="w-4 h-4 text-brass-300" />
                <span>Cadenas — Seal Turn {chronicle.currentTurnNumber}</span>
              </div>
              <button type="button" onClick={() => setModal({ sealOpen: false })}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <p className="text-walnut-800">
                Sealing permanently freezes <strong>Turn {chronicle.currentTurnNumber}</strong>{' '}
                (Base Year {chronicle.currentBaseYear}) into the chronicle history, advances time by{' '}
                <strong>+10 base years</strong>, and auto-ages all living Heroes.
              </p>

              <label className="block space-y-1">
                <span className="font-bold text-walnut-900">Turn Chronicle Entry</span>
                <textarea
                  rows={4}
                  value={chronicle.activeDraft.logText}
                  onChange={(e) => setDraftLogText(e.target.value)}
                  placeholder="Summarize the lore, battles, treaties, or disasters of these 10 years..."
                  className="w-full px-2.5 py-2 rounded border border-walnut-600/50 bg-parchment-50 text-walnut-900"
                />
              </label>

              {chronicle.activeDraft.ruleChangesThisTurn.length > 0 && (
                <div className="p-2 rounded bg-amber-100 border border-amber-700/40 text-amber-950 text-[11px] flex gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700 mt-0.5" />
                  <div>
                    <strong>Rule change notice attached:</strong> The next player will see a
                    warning banner about your rule updates.
                  </div>
                </div>
              )}

              <div className="p-2.5 rounded bg-parchment-200/70 border border-walnut-600/30 text-[11px] text-walnut-800">
                {chronicle.playMode === 'cadenas' ? (
                  <>
                    🔒 Your device will lock into <strong>Awaiting Friend&rsquo;s Turn</strong> and
                    export a lightweight <code>.chronicle</code> bundle with an embedded SHA-256
                    unlock code. Send that file to your friend to continue!
                  </>
                ) : (
                  <>
                    🛋️ <strong>Hot-Seat Mode:</strong> Sealing switches to the next player behind a
                    Pass-the-Device screen so you can keep playing together offline.
                  </>
                )}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => void exportCurrentSnapshotBackup()}
                  className="text-[11px] underline text-walnut-700 flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> Export Backup Only
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModal({ sealOpen: false })}
                    className="px-3 py-1.5 rounded border border-walnut-700/50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={sealing}
                    onClick={() => void handleSeal()}
                    className="brass-btn px-4 py-1.5 rounded font-bold flex items-center gap-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    {sealing ? 'Sealing...' : chronicle.playMode === 'cadenas' ? 'Seal & Export' : 'Seal Turn'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Break the Seal Import Modal */}
      {modals.importOpen && modals.pendingImport && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3">
          <div className="parchment-surface border-2 border-walnut-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="walnut-bar px-4 py-3 flex items-center justify-between text-parchment-100">
              <div className="flex items-center gap-2 font-bold">
                <Unlock className="w-4 h-4 text-brass-300" />
                <span>Break the Seal — Import .chronicle</span>
              </div>
              <button
                type="button"
                onClick={() => setModal({ importOpen: false, pendingImport: null })}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              {modals.pendingImport.verdict === 'invalid_tampered' ? (
                <div className="p-3 rounded bg-red-100 border border-red-700/40 text-red-950 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    Seal Verification Failed
                  </div>
                  <p>{modals.pendingImport.reason}</p>
                </div>
              ) : (
                <>
                  <div className="p-3 rounded bg-parchment-50 border border-brass-600/60 space-y-1">
                    <div className="font-bold text-walnut-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-daisy-green" />
                      {modals.pendingImport.manifest?.chronicleTitle}
                    </div>
                    <div className="text-walnut-700">
                      Turn {modals.pendingImport.manifest?.latestTurn} sealed by{' '}
                      <strong>{modals.pendingImport.manifest?.lastAuthorName}</strong>
                    </div>
                    <div className="text-[10px] font-mono text-walnut-600">
                      Unlock Code: {modals.pendingImport.manifest?.unlockCode}
                    </div>
                  </div>

                  {modals.pendingImport.manifest?.hasRuleWarnings && (
                    <div className="p-2.5 rounded bg-amber-100 border border-amber-700/40 text-amber-950 flex gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700 mt-0.5" />
                      <div>
                        <strong>Heads up:</strong> The turn rule settings were changed last turn.
                        You&rsquo;ll see the full summary banner once unlocked.
                      </div>
                    </div>
                  )}

                  <p className="text-walnut-800">{modals.pendingImport.reason}</p>
                </>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModal({ importOpen: false, pendingImport: null })}
                  className="px-3 py-1.5 rounded border border-walnut-700/50"
                >
                  Cancel
                </button>
                {modals.pendingImport.verdict === 'conflict_older_or_diverged' && (
                  <>
                    <button
                      type="button"
                      onClick={() => void applyPendingImport('copy')}
                      className="px-3 py-1.5 rounded border border-walnut-700 bg-parchment-50 font-semibold flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" /> Import as Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => void applyPendingImport('replace')}
                      className="px-3 py-1.5 rounded bg-[#8F2424] text-parchment-50 font-semibold"
                    >
                      Replace Local
                    </button>
                  </>
                )}
                {(modals.pendingImport.verdict === 'unlock_new_turn' ||
                  modals.pendingImport.verdict === 'new_chronicle') && (
                  <button
                    type="button"
                    onClick={() => void applyPendingImport('accept')}
                    className="brass-btn px-4 py-1.5 rounded font-bold flex items-center gap-1.5"
                  >
                    <Unlock className="w-3.5 h-3.5" /> Break Seal &amp; Unlock Turn
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Second Drawing Dual-Mode Import Modal */}
      {modals.secondDrawingFile && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3">
          <div className="parchment-surface border-2 border-walnut-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="walnut-bar px-4 py-3 flex items-center justify-between text-parchment-100">
              <div className="flex items-center gap-2 font-bold">
                <Upload className="w-4 h-4 text-brass-300" />
                <span>Import Second Drawing</span>
              </div>
              <button type="button" onClick={() => setModal({ secondDrawingFile: null })}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <p className="text-walnut-800">
                File: <strong>{modals.secondDrawingFile.name}</strong>
              </p>
              <label className="block space-y-0.5">
                <span className="font-bold">Asset / Stamp Name</span>
                <input
                  value={stampName}
                  onChange={(e) => setStampName(e.target.value)}
                  className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50"
                />
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={knockoutWhite}
                  onChange={(e) => setKnockoutWhite(e.target.checked)}
                  className="accent-walnut-800"
                />
                <span>Knock out white paper background (transparent ink)</span>
              </label>
              <label className="block space-y-0.5">
                <span className="font-bold">Blend Mode (when placed on map)</span>
                <select
                  value={blendMode}
                  onChange={(e) => setBlendMode(e.target.value as BlendMode)}
                  className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50"
                >
                  <option value="multiply">Multiply (ink fuses into parchment)</option>
                  <option value="normal">Normal (solid drawing)</option>
                </select>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    void importSecondDrawingAsStamp(
                      modals.secondDrawingFile!,
                      stampName,
                      knockoutWhite,
                    )
                  }
                  className="brass-btn py-2 px-3 rounded font-bold flex items-center justify-center gap-1.5"
                >
                  <Stamp className="w-4 h-4" /> Save as Custom Stamp
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void importSecondDrawingOntoMap(
                      modals.secondDrawingFile!,
                      knockoutWhite,
                      blendMode,
                    )
                  }
                  className="py-2 px-3 rounded border border-walnut-800 bg-parchment-50 hover:bg-parchment-200 font-bold flex items-center justify-center gap-1.5"
                >
                  <Upload className="w-4 h-4" /> Place Directly on Map
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. Hot-Seat Pass-the-Device Gate */}
      {chronicle.lockState === 'hot_seat_handoff' && (
        <div className="fixed inset-0 z-50 bg-walnut-900/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="parchment-surface border-2 border-brass-500 rounded-xl shadow-2xl max-w-sm w-full p-6 text-center space-y-4">
            <Lock className="w-10 h-10 mx-auto text-brass-600" />
            <h3 className="text-xl font-bold text-walnut-900">
              Turn {chronicle.currentTurnNumber - 1} Sealed!
            </h3>
            <p className="text-sm text-walnut-800">
              Pass the device to <strong>{activePlayer?.name}</strong> for{' '}
              <strong>Turn {chronicle.currentTurnNumber}</strong> (Year {chronicle.currentBaseYear}
              ).
            </p>
            <button
              type="button"
              onClick={unlockHotSeatNextTurn}
              className="brass-btn w-full py-2.5 rounded-lg font-bold text-sm"
            >
              Unlock Turn {chronicle.currentTurnNumber}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
