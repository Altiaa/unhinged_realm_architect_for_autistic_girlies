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
} from 'lucide-react';
import type { BlendMode } from '../core/types';
import {
  getOnlineReleaseAdapter,
  type FriendRecord,
  type OnlineSessionInfo,
} from '../platform/onlineAdapter';
import { useAtlasStore } from '../store/useAtlasStore';
import {
  FolioCheckbox,
  FolioModalShell,
  FolioSelect,
} from './FolioPrimitives';

export const CadenasModals: React.FC<{
  onlineSession?: OnlineSessionInfo | null;
  friends?: FriendRecord[];
}> = ({ onlineSession = null, friends = [] }) => {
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
  const [recipientEmail, setRecipientEmail] = useState('');
  const showToast = useAtlasStore((s) => s.showToast);

  if (!chronicle) return null;

  const activePlayer =
    chronicle.players.find((p) => p.id === chronicle.activePlayerId) ?? chronicle.players[0];

  const handleSeal = async () => {
    setSealing(true);
    try {
      const sealed = await sealAndExportCurrentTurn();
      const online = getOnlineReleaseAdapter();
      if (sealed && recipientEmail && online && onlineSession?.authenticated) {
        try {
          await online.pushSealedTurnBundle({
            recipientEmail,
            chronicleId: sealed.chronicleId,
            chronicleTitle: sealed.chronicleTitle,
            turnNumber: sealed.turnNumber,
            unlockCode: sealed.unlockCode,
            filename: sealed.filename,
            bytes: sealed.bytes,
          });
          showToast(`Turn ${sealed.turnNumber} also sent to ${recipientEmail}!`, 'success');
          setRecipientEmail('');
        } catch (err) {
          showToast(
            err instanceof Error ? err.message : 'Local export succeeded, but online send failed.',
            'warning',
          );
        }
      }
    } finally {
      setSealing(false);
    }
  };

  return (
    <>
      {/* 1. Blended Unfolded Parchment Decree — Seal & Export Turn */}
      {modals.sealOpen && (
        <FolioModalShell
          title={
            <>
              <Lock className="w-4 h-4 text-brass-600" />
              <span>Cadenas — Seal Turn {chronicle.currentTurnNumber}</span>
            </>
          }
          subtitle={`Freezes Year ${chronicle.currentBaseYear}, advances +10 base years & auto-ages living Heroes`}
          onClose={() => setModal({ sealOpen: false })}
          maxWidthClass="max-w-md"
        >
          <label className="block space-y-1">
            <span className="font-bold text-ink-900">Turn Chronicle Inscription</span>
            <textarea
              rows={4}
              value={chronicle.activeDraft.logText}
              onChange={(e) => setDraftLogText(e.target.value)}
              placeholder="Let the annals record the deeds, borders, and portents of these 10 years..."
              className="folio-input folio-ledger-lines w-full px-3 py-2 rounded-[2px] text-xs leading-6 font-medium text-daisy-green"
            />
          </label>

          {chronicle.activeDraft.ruleChangesThisTurn.length > 0 && (
            <div className="p-2.5 rounded-[2px] bg-[#F7ECD0] border border-brass-600/60 text-[#6B460B] text-[11px] flex gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>Rule change notice attached:</strong> The next player will see a warning
                banner about your rule updates.
              </div>
            </div>
          )}

          {chronicle.playMode === 'cadenas' &&
            onlineSession?.authenticated &&
            getOnlineReleaseAdapter() && (
              <label className="block space-y-1">
                <span className="font-bold text-ink-900">
                  Also Send to Friend&rsquo;s Online Inbox (Optional)
                </span>
                <FolioSelect
                  value={recipientEmail}
                  options={[
                    { value: '', label: 'Download .chronicle file only' },
                    ...friends.map((f) => ({
                      value: f.email,
                      label: `${f.displayName} (${f.email})`,
                    })),
                  ]}
                  onChange={setRecipientEmail}
                />
              </label>
            )}

          <div className="folio-card rounded-[2px] p-2.5 text-[11px] italic text-ink-800">
            {chronicle.playMode === 'cadenas' ? (
              <>
                Your folio will seal into <strong>Awaiting Friend&rsquo;s Turn</strong> and export
                a lightweight <code>.chronicle</code> bundle carrying a SHA-256 unlock code.
              </>
            ) : (
              <>
                <strong>Hot-Seat Mode:</strong> Sealing rotates to the next player behind a
                Pass-the-Folio screen so you can play together offline.
              </>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => void exportCurrentSnapshotBackup()}
              className="text-[11px] underline text-ink-700 hover:text-ink-900 flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" /> Export Backup
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setModal({ sealOpen: false })}
                className="folio-ribbon-btn px-3 py-1.5 rounded-[2px]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sealing}
                onClick={() => void handleSeal()}
                className="brass-btn px-4 py-1.5 rounded-[2px] font-bold flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" />
                {sealing
                  ? 'Sealing...'
                  : chronicle.playMode === 'cadenas'
                    ? 'Seal & Export'
                    : 'Seal Turn'}
              </button>
            </div>
          </div>
        </FolioModalShell>
      )}

      {/* 2. Break the Seal Import Decree */}
      {modals.importOpen && modals.pendingImport && (
        <FolioModalShell
          title={
            <>
              <Unlock className="w-4 h-4 text-brass-600" />
              <span>Break the Seal — Import .chronicle</span>
            </>
          }
          onClose={() => setModal({ importOpen: false, pendingImport: null })}
          maxWidthClass="max-w-md"
        >
          {modals.pendingImport.verdict === 'invalid_tampered' ? (
            <div className="p-3 rounded-[2px] bg-[#F5E0DC] border border-pigment-carmine text-pigment-carmine space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                Seal Verification Failed
              </div>
              <p>{modals.pendingImport.reason}</p>
            </div>
          ) : (
            <>
              <div className="folio-card rounded-[2px] p-3 space-y-1">
                <div className="font-bold text-ink-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-daisy-green" />
                  {modals.pendingImport.manifest?.chronicleTitle}
                </div>
                <div className="text-ink-800">
                  Turn {modals.pendingImport.manifest?.latestTurn} sealed by{' '}
                  <strong>{modals.pendingImport.manifest?.lastAuthorName}</strong>
                </div>
                <div className="text-[10px] italic text-ink-600">
                  Unlock Code: {modals.pendingImport.manifest?.unlockCode}
                </div>
              </div>

              {modals.pendingImport.manifest?.hasRuleWarnings && (
                <div className="p-2.5 rounded-[2px] bg-[#F7ECD0] border border-brass-600/60 text-[#6B460B] flex gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <strong>Heads up:</strong> Turn rule settings were altered last turn. You will
                    see the summary banner once unsealed.
                  </div>
                </div>
              )}

              <p className="text-ink-800 italic">{modals.pendingImport.reason}</p>
            </>
          )}

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModal({ importOpen: false, pendingImport: null })}
              className="folio-ribbon-btn px-3 py-1.5 rounded-[2px]"
            >
              Cancel
            </button>
            {modals.pendingImport.verdict === 'conflict_older_or_diverged' && (
              <>
                <button
                  type="button"
                  onClick={() => void applyPendingImport('copy')}
                  className="folio-ribbon-btn px-3 py-1.5 rounded-[2px] font-semibold flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" /> Import as Copy
                </button>
                <button
                  type="button"
                  onClick={() => void applyPendingImport('replace')}
                  className="px-3 py-1.5 rounded-[2px] bg-pigment-carmine text-parchment-50 font-semibold shadow-wax"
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
                className="brass-btn px-4 py-1.5 rounded-[2px] font-bold flex items-center gap-1.5"
              >
                <Unlock className="w-3.5 h-3.5" /> Break Seal &amp; Unlock Turn
              </button>
            )}
          </div>
        </FolioModalShell>
      )}

      {/* 3. Second Drawing Dual-Mode Import */}
      {modals.secondDrawingFile && (
        <FolioModalShell
          title={
            <>
              <Upload className="w-4 h-4 text-brass-600" />
              <span>Import Second Drawing</span>
            </>
          }
          subtitle={modals.secondDrawingFile.name}
          onClose={() => setModal({ secondDrawingFile: null })}
          maxWidthClass="max-w-md"
        >
          <label className="block space-y-0.5">
            <span className="font-bold">Asset / Stamp Name</span>
            <input
              value={stampName}
              onChange={(e) => setStampName(e.target.value)}
              className="folio-input w-full px-2.5 py-1 rounded-[2px]"
            />
          </label>
          <FolioCheckbox
            checked={knockoutWhite}
            onChange={setKnockoutWhite}
            label="Knock out white paper background (blend pure ink onto parchment)"
          />
          <label className="block space-y-0.5">
            <span className="font-bold">Blend Mode (when placed on map)</span>
            <FolioSelect
              value={blendMode}
              options={[
                { value: 'multiply', label: 'Multiply (melts sketch into vellum)' },
                { value: 'normal', label: 'Normal (opaque drawing)' },
              ]}
              onChange={(val) => setBlendMode(val as BlendMode)}
            />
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
              className="brass-btn py-2 px-3 rounded-[2px] font-bold flex items-center justify-center gap-1.5"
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
              className="folio-ribbon-btn py-2 px-3 rounded-[2px] font-bold flex items-center justify-center gap-1.5"
            >
              <Upload className="w-4 h-4" /> Place Directly on Map
            </button>
          </div>
        </FolioModalShell>
      )}

      {/* 4. Hot-Seat Pass-the-Folio Gate */}
      {chronicle.lockState === 'hot_seat_handoff' && (
        <FolioModalShell
          title={`Turn ${chronicle.currentTurnNumber - 1} Sealed`}
          maxWidthClass="max-w-sm"
        >
          <div className="text-center space-y-4 py-2">
            <Lock className="w-9 h-9 mx-auto text-brass-600" />
            <p className="text-sm text-ink-800">
              Pass the folio to <strong>{activePlayer?.name}</strong> for{' '}
              <strong>Turn {chronicle.currentTurnNumber}</strong> (Year {chronicle.currentBaseYear}
              ).
            </p>
            <button
              type="button"
              onClick={unlockHotSeatNextTurn}
              className="brass-btn w-full py-2.5 rounded-[2px] font-bold text-sm"
            >
              Unlock Turn {chronicle.currentTurnNumber}
            </button>
          </div>
        </FolioModalShell>
      )}
    </>
  );
};
