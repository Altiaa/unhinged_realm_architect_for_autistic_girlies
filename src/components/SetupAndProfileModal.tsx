import React, { useRef, useState } from 'react';
import {
  FolderOpen,
  ImagePlus,
  KeyRound,
  Plus,
  Settings,
  Trash2,
  User,
  X,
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
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3">
          <div className="parchment-surface border-2 border-walnut-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="walnut-bar px-4 py-3 flex items-center justify-between text-parchment-100">
              <span className="font-bold flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-brass-300" />
                Saved Chronicles
              </span>
              <button type="button" onClick={() => setModal({ campaignsOpen: false })}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              {summaries.length === 0 ? (
                <p className="text-walnut-700 italic">No chronicles yet.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto parchment-scroll">
                  {summaries.map((s) => (
                    <div
                      key={s.id}
                      className={`p-2.5 rounded border flex items-center justify-between gap-2 ${
                        chronicle?.id === s.id
                          ? 'bg-parchment-50 border-brass-600'
                          : 'bg-parchment-100/80 border-walnut-600/35'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void switchChronicle(s.id)}
                        className="text-left flex-1 min-w-0"
                      >
                        <div className="font-bold text-walnut-900 truncate">{s.title}</div>
                        <div className="text-[10px] text-walnut-600">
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
                        className="p-1 text-walnut-600 hover:text-[#8F2424]"
                        title="Delete chronicle"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-walnut-600/25">
                <button
                  type="button"
                  onClick={() => setModal({ campaignsOpen: false, setupOpen: true })}
                  className="brass-btn py-2 rounded font-bold flex items-center justify-center gap-1.5"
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
                  className="py-2 rounded border border-walnut-800 bg-parchment-50 font-bold flex items-center justify-center gap-1.5"
                >
                  <FolderOpen className="w-4 h-4" /> Import .chronicle
                </button>
              </div>
            </div>
          </div>
        </div>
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
        window.alert('Dark Green is reserved for Daisy! Enter PIN 6969 to unlock it, or choose another color.');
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
    <div className="fixed inset-0 z-50 bg-walnut-900/90 flex items-center justify-center p-3">
      <form
        onSubmit={handleSubmit}
        className="parchment-surface border-2 border-brass-500 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden"
      >
        <div className="walnut-bar px-4 py-3 flex items-center justify-between text-parchment-100">
          <div>
            <h2 className="font-bold text-sm tracking-wide">
              Unhinged Realm Architect For Autistic Girlies
            </h2>
            <p className="text-[10px] text-brass-300">
              100% Offline Worldbuilding &amp; Tolkien Cartography
            </p>
          </div>
          {hasExisting && (
            <button type="button" onClick={onClose}>
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-4 space-y-3 text-xs max-h-[80vh] overflow-y-auto parchment-scroll">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="space-y-0.5">
              <span className="font-bold">Chronicle Title</span>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-walnut-600/50 bg-parchment-50"
              />
            </label>
            <label className="space-y-0.5">
              <span className="font-bold">First World Name</span>
              <input
                value={worldName}
                onChange={(e) => setWorldName(e.target.value)}
                placeholder="Unknown"
                className="w-full px-2.5 py-1.5 rounded border border-walnut-600/50 bg-parchment-50"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="p-2.5 rounded border border-walnut-700/60 bg-parchment-50 hover:bg-parchment-200 flex items-center justify-center gap-2 font-semibold"
            >
              <ImagePlus className="w-4 h-4 text-walnut-700" />
              {baseMapFile ? baseMapFile.name.slice(0, 18) : 'Import Base Map (Optional)'}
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
              className="p-2.5 rounded border border-daisy-green bg-parchment-50 hover:bg-parchment-200 flex items-center justify-center gap-2 font-bold text-daisy-green"
            >
              <FolderOpen className="w-4 h-4" /> Open .chronicle File
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-0.5">
              <span className="font-bold">Play Mode</span>
              <select
                value={playMode}
                onChange={(e) => setPlayMode(e.target.value as PlayMode)}
                className="w-full px-2 py-1.5 rounded border border-walnut-600/50 bg-parchment-50"
              >
                <option value="cadenas">Offline Cadenas (File Handoff)</option>
                <option value="hot_seat">Hot-Seat / Couch Co-op</option>
              </select>
            </label>
            <label className="space-y-0.5">
              <span className="font-bold">Turn Rules</span>
              <select
                value={ruleMode}
                onChange={(e) => setRuleMode(e.target.value as TurnRuleMode)}
                className="w-full px-2 py-1.5 rounded border border-walnut-600/50 bg-parchment-50"
              >
                <option value="advisory">Advisory Pips (0/1)</option>
                <option value="hard_block">Hard Block (1 per category)</option>
                <option value="influence_points">Influence Points (10 IP/turn)</option>
              </select>
            </label>
          </div>

          <div className="p-2.5 rounded border border-walnut-600/35 bg-parchment-200/50 space-y-2">
            <div className="flex items-center gap-2">
              <label className="flex-1 space-y-0.5">
                <span className="font-bold">Your Player Name</span>
                <input
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50"
                />
              </label>
              <label className="space-y-0.5">
                <span className="font-bold">Ink Color</span>
                <input
                  type="color"
                  value={playerColor}
                  onChange={(e) => setPlayerColor(e.target.value)}
                  className="block h-7 w-12 rounded border border-walnut-600/50"
                />
              </label>
            </div>
            {isReservedDarkGreen(playerColor) && !daisyUnlocked && (
              <div className="flex items-center gap-2 bg-parchment-50 border border-daisy-green/50 rounded p-2">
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
                  className="w-20 px-2 py-1 rounded border border-daisy-green bg-white text-center font-mono"
                />
              </div>
            )}
          </div>

          <button type="submit" className="brass-btn w-full py-2.5 rounded-lg font-bold text-sm">
            Begin Chronicle (Turn 1 · Year 0)
          </button>
        </div>
      </form>
    </div>
  );
};

const ProfileModal: React.FC<{
  onClose: () => void;
  onApply: (player: { name: string; color: string; isDaisy: boolean; daisyUnlocked: boolean }) => void;
  onNotify: (msg: string, tone: 'info' | 'warning' | 'success' | 'error') => void;
}> = ({ onClose, onApply, onNotify }) => {
  const chronicle = useAtlasStore((s) => s.chronicle)!;
  const active = chronicle.players.find((p) => p.id === chronicle.activePlayerId) ?? chronicle.players[0];

  const [name, setName] = useState(active?.name ?? '');
  const [color, setColor] = useState(active?.color ?? '#5A3278');
  const [daisyUnlocked, setDaisyUnlocked] = useState(active?.daisyUnlocked ?? false);
  const [pin, setPin] = useState('');

  const contrast = ensureParchmentContrast(color);
  const needsPin = !canPlayerUseColor(color, daisyUnlocked);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3">
      <div className="parchment-surface border-2 border-walnut-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="walnut-bar px-4 py-3 flex items-center justify-between text-parchment-100">
          <span className="font-bold flex items-center gap-2">
            <User className="w-4 h-4 text-brass-300" />
            Player Profile &amp; Ink Color
          </span>
          <button type="button" onClick={onClose}>
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-3 text-xs">
          <label className="block space-y-0.5">
            <span className="font-bold">Player Name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded border border-walnut-600/50 bg-parchment-50"
            />
          </label>

          <div className="space-y-1.5">
            <span className="font-bold block">Choose Log Color</span>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_PLAYER_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setColor(c.hex)}
                  title={c.label}
                  className={`w-7 h-7 rounded-full border-2 ${
                    color.toUpperCase() === c.hex ? 'border-brass-500 scale-110' : 'border-walnut-900/40'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
              <button
                type="button"
                onClick={() => setColor(DAISY_DARK_GREEN)}
                title="Dark Green — Reserved for Daisy (PIN 6969)"
                className={`px-2 py-1 rounded-full border-2 text-[10px] font-bold text-parchment-50 flex items-center gap-1 ${
                  isReservedDarkGreen(color) ? 'border-brass-400 ring-1 ring-brass-400' : 'border-walnut-900/50'
                }`}
                style={{ backgroundColor: DAISY_DARK_GREEN }}
              >
                <KeyRound className="w-3 h-3" /> Daisy
              </button>
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-7 w-10 rounded border border-walnut-600/50"
              />
            </div>

            {needsPin && (
              <div className="p-2.5 rounded bg-parchment-200 border border-daisy-green/60 flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-daisy-green shrink-0" />
                <span className="text-[11px] flex-1">
                  Dark Green is reserved for Daisy. Enter PIN to unlock:
                </span>
                <input
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="PIN"
                  className="w-16 px-2 py-1 rounded border border-daisy-green bg-white text-center font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (verifyDaisyPin(pin)) {
                      setDaisyUnlocked(true);
                      onNotify("Daisy's Dark Green unlocked!", 'success');
                    } else {
                      onNotify('Incorrect PIN — pick another color.', 'error');
                    }
                  }}
                  className="px-2 py-1 rounded bg-daisy-green text-parchment-50 font-bold"
                >
                  Unlock
                </button>
              </div>
            )}

            <div className="p-2 rounded border border-walnut-600/30 bg-parchment-100 flex items-center gap-2">
              <span
                className="w-4 h-4 rounded-full border border-walnut-900/40 shrink-0"
                style={{ backgroundColor: contrast.swatchHex }}
              />
              <span style={{ color: contrast.inkHex }} className="font-semibold">
                Preview on parchment ({contrast.contrastRatio}:1 contrast
                {contrast.wasDarkened ? ', auto-darkened for readability' : ''})
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded border border-walnut-700/50">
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
              className="brass-btn px-4 py-1.5 rounded font-bold disabled:opacity-40"
            >
              Save Profile
            </button>
          </div>
        </div>
      </div>
    </div>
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
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3">
      <div className="parchment-surface border-2 border-walnut-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="walnut-bar px-4 py-3 flex items-center justify-between text-parchment-100">
          <span className="font-bold flex items-center gap-2">
            <Settings className="w-4 h-4 text-brass-300" />
            Turn Rules &amp; House Settings
          </span>
          <button type="button" onClick={onClose}>
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-3 text-xs">
          <p className="text-[11px] text-amber-900 bg-amber-100/80 border border-amber-700/30 rounded p-2">
            Changing these settings automatically warns the next player with a banner on the
            following turn!
          </p>

          <div className="space-y-1.5">
            {(['advisory', 'hard_block', 'influence_points'] as TurnRuleMode[]).map((m) => (
              <label
                key={m}
                className={`p-2.5 rounded border flex items-start gap-2 cursor-pointer ${
                  mode === m ? 'bg-parchment-50 border-brass-600' : 'border-walnut-600/30'
                }`}
              >
                <input
                  type="radio"
                  name="ruleMode"
                  checked={mode === m}
                  onChange={() => setMode(m)}
                  className="mt-0.5 accent-walnut-800"
                />
                <div>
                  <div className="font-bold">{formatRuleModeLabel(m)}</div>
                  <div className="text-[10px] text-walnut-700">
                    {m === 'advisory'
                      ? 'Shows friendly 0/1 pips per category without blocking extra additions.'
                      : m === 'hard_block'
                        ? 'Enforces max 1 new entry per category per turn + 1 structural update per existing Kingdom/Religion.'
                        : 'Gives each player an Influence Point budget per turn to spend by importance.'}
                  </div>
                </div>
              </label>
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
                className="w-28 px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50"
              />
            </label>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded border border-walnut-700/50">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onSave({ ...current, mode, influencePerTurn: ip })}
              className="brass-btn px-4 py-1.5 rounded font-bold"
            >
              Save Rules
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
