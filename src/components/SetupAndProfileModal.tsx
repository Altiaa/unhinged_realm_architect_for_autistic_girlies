import React, { useRef, useState } from 'react';
import {
  FolderOpen,
  ImagePlus,
  KeyRound,
  Plus,
  Settings,
  Trash2,
  User,
} from 'lucide-react';
import {
  DAISY_DARK_GREEN,
  PRESET_PLAYER_COLORS,
  canPlayerUseColor,
  ensureParchmentContrast,
  isReservedDarkGreen,
  verifyDaisyPin,
} from '../core/colors';
import { DEFAULT_RULE_SETTINGS, formatRuleModeLabel } from '../core/turnRules';
import type { PlayMode, TurnRuleMode, TurnRuleSettings } from '../core/types';
import { getActivePlatformAdapter } from '../platform/adapter';
import { useAtlasStore } from '../store/useAtlasStore';
import {
  FolioModalShell,
  FolioRadio,
  FolioSelect,
} from './FolioPrimitives';

export const SetupAndProfileModal: React.FC = () => {
  const chronicle = useAtlasStore((s) => s.chronicle);
  const summaries = useAtlasStore((s) => s.chronicleSummaries);
  const modals = useAtlasStore((s) => s.modals);
  const setModal = useAtlasStore((s) => s.setModal);
  const createChronicle = useAtlasStore((s) => s.createChronicle);
  const switchChronicle = useAtlasStore((s) => s.switchChronicle);
  const removeChronicle = useAtlasStore((s) => s.removeChronicle);
  const updateRuleSettings = useAtlasStore((s) => s.updateRuleSettings);
  const addOrSwitchPlayer = useAtlasStore((s) => s.addOrSwitchPlayer);
  const inspectChronicleFile = useAtlasStore((s) => s.inspectChronicleFile);
  const showToast = useAtlasStore((s) => s.showToast);

  return (
    <>
      {modals.setupOpen && (
        <SetupWizard
          hasExisting={Boolean(chronicle)}
          onClose={() => setModal({ setupOpen: false })}
          onCreate={createChronicle}
          onImportFile={async () => {
            const picked = await getActivePlatformAdapter().pickChronicleFile();
            if (picked) {
              setModal({ setupOpen: false });
              await inspectChronicleFile(picked.bytes);
            }
          }}
        />
      )}

      {modals.campaignsOpen && (
        <FolioModalShell
          title={
            <>
              <FolderOpen className="w-4 h-4 text-brass-600" />
              <span>Saved Chronicles</span>
            </>
          }
          onClose={() => setModal({ campaignsOpen: false })}
          maxWidthClass="max-w-md"
        >
          {summaries.length === 0 ? (
            <p className="text-ink-700 italic">No chronicles inscribed yet.</p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto parchment-scroll">
              {summaries.map((s) => (
                <div
                  key={s.id}
                  className={`folio-card p-2.5 rounded-[2px] flex items-center justify-between gap-2 ${
                    chronicle?.id === s.id ? 'ring-1 ring-brass-600 bg-parchment-50/85' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void switchChronicle(s.id)}
                    className="text-left flex-1 min-w-0"
                  >
                    <div className="font-bold text-ink-900 truncate">{s.title}</div>
                    <div className="text-[10px] italic text-ink-600">
                      Turn {s.currentTurnNumber} · Year {s.currentBaseYear} · {s.playMode}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete "${s.title}" from this device?`)) {
                        void removeChronicle(s.id);
                      }
                    }}
                    className="p-1 text-ink-600 hover:text-pigment-carmine"
                    title="Delete chronicle"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-ink-700/25">
            <button
              type="button"
              onClick={() => setModal({ campaignsOpen: false, setupOpen: true })}
              className="brass-btn py-2 rounded-[2px] font-bold flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> New Chronicle
            </button>
            <button
              type="button"
              onClick={async () => {
                const picked = await getActivePlatformAdapter().pickChronicleFile();
                if (picked) {
                  setModal({ campaignsOpen: false });
                  await inspectChronicleFile(picked.bytes);
                }
              }}
              className="folio-ribbon-btn py-2 rounded-[2px] font-bold flex items-center justify-center gap-1.5"
            >
              <FolderOpen className="w-4 h-4" /> Import .chronicle
            </button>
          </div>
        </FolioModalShell>
      )}

      {modals.profileOpen && chronicle && (
        <ProfileModal
          onClose={() => setModal({ profileOpen: false })}
          onApply={(player) => {
            addOrSwitchPlayer(player);
            setModal({ profileOpen: false });
          }}
          onNotify={showToast}
        />
      )}

      {modals.settingsOpen && chronicle && (
        <SettingsModal
          current={chronicle.ruleSettings}
          onClose={() => setModal({ settingsOpen: false })}
          onSave={(next) => {
            updateRuleSettings(next);
            setModal({ settingsOpen: false });
          }}
        />
      )}
    </>
  );
};

const SetupWizard: React.FC<{
  hasExisting: boolean;
  onClose: () => void;
  onImportFile: () => Promise<void>;
  onCreate: (opts: {
    title: string;
    playMode: PlayMode;
    ruleSettings: TurnRuleSettings;
    firstPlayerName: string;
    firstPlayerColor: string;
    firstPlayerIsDaisy: boolean;
    initialWorldName: string;
    baseMapFile?: File | null;
  }) => Promise<void>;
}> = ({ hasExisting, onClose, onImportFile, onCreate }) => {
  const [title, setTitle] = useState('Chronicle of the Unknown');
  const [worldName, setWorldName] = useState('Unknown');
  const [playMode, setPlayMode] = useState<PlayMode>('cadenas');
  const [ruleMode, setRuleMode] = useState<TurnRuleMode>('advisory');
  const [playerName, setPlayerName] = useState('Daisy');
  const [playerColor, setPlayerColor] = useState(DAISY_DARK_GREEN);
  const [pinInput, setPinInput] = useState('');
  const [daisyUnlocked, setDaisyUnlocked] = useState(false);
  const [baseMapFile, setBaseMapFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const needsPin = isReservedDarkGreen(playerColor) && !daisyUnlocked;
    if (needsPin) {
      if (!verifyDaisyPin(pinInput)) {
        window.alert(
          'Dark Green is reserved for Daisy! Enter PIN 6969 to unlock it, or choose another pigment.',
        );
        return;
      }
      setDaisyUnlocked(true);
    }
    const finalIsDaisy = isReservedDarkGreen(playerColor);
    await onCreate({
      title,
      playMode,
      ruleSettings: { ...DEFAULT_RULE_SETTINGS, mode: ruleMode },
      firstPlayerName: playerName,
      firstPlayerColor: playerColor,
      firstPlayerIsDaisy: finalIsDaisy,
      initialWorldName: worldName.trim() || 'Unknown',
      baseMapFile,
    });
  };

  return (
    <FolioModalShell
      title="Unhinged Realm Architect For Autistic Girlies"
      subtitle="100% Offline Tolkien Cartography & Collaborative Worldbuilding Folio"
      onClose={hasExisting ? onClose : undefined}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label className="space-y-0.5">
            <span className="font-bold">Chronicle Title</span>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="folio-input w-full px-2.5 py-1.5 rounded-[2px]"
            />
          </label>
          <label className="space-y-0.5">
            <span className="font-bold">First World Name</span>
            <input
              value={worldName}
              onChange={(e) => setWorldName(e.target.value)}
              placeholder="Unknown"
              className="folio-input w-full px-2.5 py-1.5 rounded-[2px]"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="folio-ribbon-btn p-2.5 rounded-[2px] flex items-center justify-center gap-2 font-semibold"
          >
            <ImagePlus className="w-4 h-4 text-ink-700" />
            <span className="truncate">
              {baseMapFile ? baseMapFile.name : 'Import Base Map'}
            </span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => setBaseMapFile(e.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            onClick={() => void onImportFile()}
            className="folio-ribbon-btn p-2.5 rounded-[2px] flex items-center justify-center gap-2 font-bold text-daisy-green"
          >
            <FolderOpen className="w-4 h-4" /> Open .chronicle File
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="space-y-0.5">
            <span className="font-bold">Play Mode</span>
            <FolioSelect
              value={playMode}
              options={[
                { value: 'cadenas', label: 'Offline Cadenas' },
                { value: 'hot_seat', label: 'Hot-Seat / Co-op' },
              ]}
              onChange={(val) => setPlayMode(val as PlayMode)}
            />
          </label>
          <label className="space-y-0.5">
            <span className="font-bold">Turn Rules</span>
            <FolioSelect
              value={ruleMode}
              options={[
                { value: 'advisory', label: 'Advisory Pips (0/1)' },
                { value: 'hard_block', label: 'Hard Block (1/cat)' },
                { value: 'influence_points', label: 'Influence (10 IP)' },
              ]}
              onChange={(val) => setRuleMode(val as TurnRuleMode)}
            />
          </label>
        </div>

        <div className="folio-card p-3 rounded-[2px] space-y-2.5">
          <div className="flex items-center gap-2">
            <label className="flex-1 space-y-0.5">
              <span className="font-bold">Your Player Name</span>
              <input
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="folio-input w-full px-2 py-1 rounded-[2px]"
              />
            </label>
            <label className="space-y-0.5">
              <span className="font-bold">Ink Pigment</span>
              <input
                type="color"
                value={playerColor}
                onChange={(e) => setPlayerColor(e.target.value)}
                className="block h-7 w-12 rounded-[2px] border border-ink-700/50 bg-parchment-50 cursor-pointer"
              />
            </label>
          </div>
          {isReservedDarkGreen(playerColor) && !daisyUnlocked && (
            <div className="flex items-center gap-2 bg-[#E6ECE1] border border-daisy-green/60 rounded-[2px] p-2">
              <KeyRound className="w-4 h-4 text-daisy-green shrink-0" />
              <span className="text-[11px] text-daisy-green font-semibold flex-1">
                Dark Green is reserved for Daisy. Enter PIN:
              </span>
              <input
                type="password"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="PIN"
                className="w-20 px-2 py-1 rounded-[2px] border border-daisy-green bg-parchment-50 text-center font-mono"
              />
            </div>
          )}
        </div>

        <button type="submit" className="brass-btn w-full py-2.5 rounded-[2px] font-bold text-sm">
          Begin Chronicle (Turn 1 · Year 0)
        </button>
      </form>
    </FolioModalShell>
  );
};

const ProfileModal: React.FC<{
  onClose: () => void;
  onApply: (player: { name: string; color: string; isDaisy: boolean; daisyUnlocked: boolean }) => void;
  onNotify: (msg: string, tone: 'info' | 'warning' | 'success' | 'error') => void;
}> = ({ onClose, onApply, onNotify }) => {
  const chronicle = useAtlasStore((s) => s.chronicle)!;
  const active =
    chronicle.players.find((p) => p.id === chronicle.activePlayerId) ?? chronicle.players[0];

  const [name, setName] = useState(active?.name ?? '');
  const [color, setColor] = useState(active?.color ?? '#592B47');
  const [daisyUnlocked, setDaisyUnlocked] = useState(active?.daisyUnlocked ?? false);
  const [pin, setPin] = useState('');

  const contrast = ensureParchmentContrast(color);
  const needsPin = !canPlayerUseColor(color, daisyUnlocked);

  return (
    <FolioModalShell
      title={
        <>
          <User className="w-4 h-4 text-brass-600" />
          <span>Player Profile &amp; Watercolor Pigment</span>
        </>
      }
      onClose={onClose}
      maxWidthClass="max-w-md"
    >
      <label className="block space-y-0.5">
        <span className="font-bold">Player Name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="folio-input w-full px-2.5 py-1.5 rounded-[2px]"
        />
      </label>

      <div className="space-y-2">
        <span className="font-bold block">Historical Ink Pigment Swatches</span>
        <div className="flex flex-wrap items-center gap-2">
          {PRESET_PLAYER_COLORS.map((c) => (
            <button
              key={c.hex}
              type="button"
              onClick={() => setColor(c.hex)}
              title={`${c.label} (${c.hex})`}
              className={`w-7 h-7 rounded-full border-2 shadow-wax transition ${
                color.toUpperCase() === c.hex
                  ? 'border-brass-500 scale-110 ring-1 ring-ink-900'
                  : 'border-ink-900/50'
              }`}
              style={{ backgroundColor: c.hex }}
            />
          ))}
          <button
            type="button"
            onClick={() => setColor(DAISY_DARK_GREEN)}
            title="Dark Green — Reserved for Daisy (PIN 6969)"
            className={`px-2.5 py-1 rounded-full border-2 text-[10px] font-bold text-parchment-50 flex items-center gap-1 shadow-wax ${
              isReservedDarkGreen(color)
                ? 'border-brass-400 ring-1 ring-brass-400'
                : 'border-ink-900/60'
            }`}
            style={{ backgroundColor: DAISY_DARK_GREEN }}
          >
            <KeyRound className="w-3 h-3" /> Daisy (PIN 6969)
          </button>
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-7 w-10 rounded-[2px] border border-ink-700/50 cursor-pointer"
          />
        </div>

        {needsPin && (
          <div className="p-2.5 rounded-[2px] bg-[#E6ECE1] border border-daisy-green/60 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-daisy-green shrink-0" />
            <span className="text-[11px] flex-1">Enter Daisy&rsquo;s PIN to unlock:</span>
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="PIN"
              className="w-16 px-2 py-1 rounded-[2px] border border-daisy-green bg-parchment-50 text-center font-mono"
            />
            <button
              type="button"
              onClick={() => {
                if (verifyDaisyPin(pin)) {
                  setDaisyUnlocked(true);
                  onNotify("Daisy's Dark Green unlocked!", 'success');
                } else {
                  onNotify('Incorrect PIN — pick another pigment.', 'error');
                }
              }}
              className="px-2 py-1 rounded-[2px] bg-daisy-green text-parchment-50 font-bold"
            >
              Unlock
            </button>
          </div>
        )}

        <div className="folio-card p-2 rounded-[2px] flex items-center gap-2">
          <span
            className="w-4 h-4 rounded-full border border-ink-900/45 shadow-wax shrink-0"
            style={{ backgroundColor: contrast.swatchHex }}
          />
          <span style={{ color: contrast.inkHex }} className="font-semibold">
            Preview on parchment ({contrast.contrastRatio}:1 contrast
            {contrast.wasDarkened ? ', auto-darkened for readability' : ''})
          </span>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onClose} className="folio-ribbon-btn px-3 py-1.5 rounded-[2px]">
          Cancel
        </button>
        <button
          type="button"
          disabled={needsPin}
          onClick={() =>
            onApply({
              name: name.trim() || 'Chronicler',
              color,
              isDaisy: isReservedDarkGreen(color) && daisyUnlocked,
              daisyUnlocked,
            })
          }
          className="brass-btn px-4 py-1.5 rounded-[2px] font-bold disabled:opacity-40"
        >
          Save Profile
        </button>
      </div>
    </FolioModalShell>
  );
};

const SettingsModal: React.FC<{
  current: TurnRuleSettings;
  onClose: () => void;
  onSave: (next: TurnRuleSettings) => void;
}> = ({ current, onClose, onSave }) => {
  const [mode, setMode] = useState<TurnRuleMode>(current.mode);
  const [ip, setIp] = useState(current.influencePerTurn);

  return (
    <FolioModalShell
      title={
        <>
          <Settings className="w-4 h-4 text-brass-600" />
          <span>Turn Rules &amp; House Settings</span>
        </>
      }
      onClose={onClose}
      maxWidthClass="max-w-md"
    >
      <p className="text-[11px] italic text-[#6B460B] bg-[#F7ECD0] border border-brass-600/50 rounded-[2px] p-2">
        Changing these settings automatically warns the next player with a banner on the following
        turn!
      </p>

      <div className="space-y-2">
        {(['advisory', 'hard_block', 'influence_points'] as TurnRuleMode[]).map((m) => (
          <div
            key={m}
            className={`folio-card p-2.5 rounded-[2px] ${
              mode === m ? 'ring-1 ring-pigment-carmine bg-parchment-50/85' : ''
            }`}
          >
            <FolioRadio
              checked={mode === m}
              onChange={() => setMode(m)}
              label={
                <div>
                  <div className="font-bold text-ink-900">{formatRuleModeLabel(m)}</div>
                  <div className="text-[10px] text-ink-700">
                    {m === 'advisory'
                      ? 'Shows friendly 0/1 pips per category without blocking extra additions.'
                      : m === 'hard_block'
                        ? 'Enforces max 1 new entry per category per turn + 1 structural update per existing Kingdom/Religion.'
                        : 'Gives each player an Influence Point budget per turn to spend by importance.'}
                  </div>
                </div>
              }
            />
          </div>
        ))}
      </div>

      {mode === 'influence_points' && (
        <label className="block space-y-0.5">
          <span className="font-bold">Influence Points Per Turn</span>
          <input
            type="number"
            min={1}
            max={100}
            value={ip}
            onChange={(e) => setIp(Math.max(1, Number(e.target.value) || 10))}
            className="folio-input w-28 px-2 py-1 rounded-[2px]"
          />
        </label>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onClose} className="folio-ribbon-btn px-3 py-1.5 rounded-[2px]">
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onSave({ ...current, mode, influencePerTurn: ip })}
          className="brass-btn px-4 py-1.5 rounded-[2px] font-bold"
        >
          Save Rules
        </button>
      </div>
    </FolioModalShell>
  );
};
