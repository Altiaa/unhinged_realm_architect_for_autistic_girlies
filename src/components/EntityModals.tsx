import React, { useRef, useState } from 'react';
import { Upload, X, Plus } from 'lucide-react';
import { HERO_PORTRAITS, portraitToDataUrl, resolveHeroPortraitUrl } from '../assets/heroPortraits';
import { makeId } from '../core/atlasHierarchy';
import type {
  ChronicleEra,
  CodexCategory,
  CodexEntry,
  DiplomacyKind,
  DiplomacyRoute,
  Hero,
  HeroStatus,
  Kingdom,
  Language,
  LawEntry,
  LeaderSupportLevel,
  Religion,
} from '../core/types';
import { useAtlasStore } from '../store/useAtlasStore';

export type EditingEntity =
  | { kind: 'kingdom'; existing?: Kingdom }
  | { kind: 'religion'; existing?: Religion }
  | { kind: 'language'; existing?: Language }
  | { kind: 'hero'; existing?: Hero }
  | { kind: 'diplomacy'; existing?: DiplomacyRoute }
  | { kind: 'era'; existing?: ChronicleEra }
  | { kind: 'codex'; existing?: CodexEntry };

const SUPPORT_LEVELS: LeaderSupportLevel[] = [
  'Devoted',
  'Stable',
  'Divided',
  'Fearful',
  'Rebellious',
];

export const EntityModals: React.FC<{ editing: EditingEntity; onClose: () => void }> = ({
  editing,
  onClose,
}) => {
  const chronicle = useAtlasStore((s) => s.chronicle);
  const assetUrls = useAtlasStore((s) => s.assetUrls);
  const upsertKingdom = useAtlasStore((s) => s.upsertKingdom);
  const upsertReligion = useAtlasStore((s) => s.upsertReligion);
  const upsertLanguage = useAtlasStore((s) => s.upsertLanguage);
  const upsertHero = useAtlasStore((s) => s.upsertHero);
  const uploadHeroPortrait = useAtlasStore((s) => s.uploadHeroPortrait);
  const upsertDiplomacy = useAtlasStore((s) => s.upsertDiplomacy);
  const upsertEra = useAtlasStore((s) => s.upsertEra);
  const upsertCodex = useAtlasStore((s) => s.upsertCodex);

  if (!chronicle) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3">
      <div className="parchment-surface border-2 border-walnut-800 rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        <div className="walnut-bar px-4 py-2.5 flex items-center justify-between text-parchment-100">
          <h3 className="font-bold text-sm capitalize">
            {editing.existing ? 'Edit' : 'New'} {editing.kind}
          </h3>
          <button type="button" onClick={onClose} className="hover:text-brass-300">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 overflow-y-auto parchment-scroll text-xs space-y-3">
          {editing.kind === 'kingdom' && (
            <KingdomForm
              existing={editing.existing}
              turnNumber={chronicle.currentTurnNumber}
              onSave={(data) => {
                if (upsertKingdom(data)) onClose();
              }}
              onCancel={onClose}
            />
          )}
          {editing.kind === 'religion' && (
            <ReligionForm
              existing={editing.existing}
              turnNumber={chronicle.currentTurnNumber}
              onSave={(data) => {
                if (upsertReligion(data)) onClose();
              }}
              onCancel={onClose}
            />
          )}
          {editing.kind === 'language' && (
            <LanguageForm
              existing={editing.existing}
              onSave={(data) => {
                if (upsertLanguage(data)) onClose();
              }}
              onCancel={onClose}
            />
          )}
          {editing.kind === 'hero' && (
            <HeroForm
              existing={editing.existing}
              turnNumber={chronicle.currentTurnNumber}
              assetUrls={assetUrls}
              kingdoms={Object.values(chronicle.entities.kingdoms)}
              religions={Object.values(chronicle.entities.religions)}
              languages={Object.values(chronicle.entities.languages)}
              onUploadPortrait={uploadHeroPortrait}
              onSave={(data) => {
                if (upsertHero(data)) onClose();
              }}
              onCancel={onClose}
            />
          )}
          {editing.kind === 'diplomacy' && (
            <DiplomacyForm
              existing={editing.existing}
              entities={[
                ...Object.values(chronicle.entities.kingdoms),
                ...Object.values(chronicle.entities.religions),
              ]}
              onSave={(data) => {
                if (upsertDiplomacy(data)) onClose();
              }}
              onCancel={onClose}
            />
          )}
          {editing.kind === 'era' && (
            <EraForm
              existing={editing.existing}
              turnNumber={chronicle.currentTurnNumber}
              onSave={(data) => {
                if (upsertEra(data)) onClose();
              }}
              onCancel={onClose}
            />
          )}
          {editing.kind === 'codex' && (
            <CodexForm
              existing={editing.existing}
              onSave={(data) => {
                if (upsertCodex(data)) onClose();
              }}
              onCancel={onClose}
            />
          )}
        </div>
      </div>
    </div>
  );
};

const CalendarInputs: React.FC<{
  unitWord: string;
  unitsPerBaseYear: number;
  epochOffset: number;
  onChange: (next: { unitWord: string; unitsPerBaseYear: number; epochOffset: number }) => void;
}> = ({ unitWord, unitsPerBaseYear, epochOffset, onChange }) => (
  <div className="p-2.5 rounded border border-walnut-600/35 bg-parchment-200/50 space-y-1.5">
    <div className="font-bold text-[10px] uppercase tracking-wider text-walnut-700">
      Custom Calendar (e.g. 1 Base Yr = 2 &ldquo;Half-Years&rdquo;)
    </div>
    <div className="grid grid-cols-3 gap-2">
      <label className="space-y-0.5">
        <span className="text-[10px] text-walnut-700">Unit Word</span>
        <input
          value={unitWord}
          onChange={(e) => onChange({ unitWord: e.target.value, unitsPerBaseYear, epochOffset })}
          className="w-full px-2 py-1 rounded border border-walnut-600/40 bg-parchment-50"
        />
      </label>
      <label className="space-y-0.5">
        <span className="text-[10px] text-walnut-700">Per Base Yr</span>
        <input
          type="number"
          step={0.1}
          min={0.1}
          value={unitsPerBaseYear}
          onChange={(e) =>
            onChange({ unitWord, unitsPerBaseYear: Number(e.target.value) || 1, epochOffset })
          }
          className="w-full px-2 py-1 rounded border border-walnut-600/40 bg-parchment-50"
        />
      </label>
      <label className="space-y-0.5">
        <span className="text-[10px] text-walnut-700">Offset</span>
        <input
          type="number"
          value={epochOffset}
          onChange={(e) =>
            onChange({ unitWord, unitsPerBaseYear, epochOffset: Number(e.target.value) || 0 })
          }
          className="w-full px-2 py-1 rounded border border-walnut-600/40 bg-parchment-50"
        />
      </label>
    </div>
  </div>
);

const KingdomForm: React.FC<{
  existing?: Kingdom;
  turnNumber: number;
  onSave: (data: Omit<Kingdom, 'id' | 'createdTurn'> & { id?: string; isStructuralUpdate?: boolean }) => void;
  onCancel: () => void;
}> = ({ existing, turnNumber, onSave, onCancel }) => {
  const [name, setName] = useState(existing?.name ?? '');
  const [color, setColor] = useState(existing?.color ?? '#8F2424');
  const [leader, setLeader] = useState(existing?.leader ?? '');
  const [leaderSupportLevel, setLeaderSupportLevel] = useState<LeaderSupportLevel>(
    existing?.leaderSupportLevel ?? 'Stable',
  );
  const [leaderSupportNotes, setLeaderSupportNotes] = useState(existing?.leaderSupportNotes ?? '');
  const [laws, setLaws] = useState<LawEntry[]>(existing?.laws ?? []);
  const [newLaw, setNewLaw] = useState('');
  const [calendar, setCalendar] = useState(
    existing?.calendar ?? { unitWord: 'Year', unitsPerBaseYear: 1, epochOffset: 0 },
  );
  const [notes, setNotes] = useState(existing?.notes ?? '');

  const structuralChanged =
    Boolean(existing) &&
    (leader !== existing?.leader ||
      leaderSupportLevel !== existing?.leaderSupportLevel ||
      laws.length !== existing?.laws.length);

  return (
    <form
      className="space-y-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          id: existing?.id,
          name,
          color,
          leader,
          leaderSupportLevel,
          leaderSupportNotes,
          laws,
          calendar,
          notes,
          isStructuralUpdate: structuralChanged,
        });
      }}
    >
      <div className="flex gap-2">
        <label className="flex-1 space-y-0.5">
          <span className="font-bold">Kingdom Name</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
        </label>
        <label className="space-y-0.5">
          <span className="font-bold">Color</span>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="block h-7 w-12 rounded border border-walnut-600/50 bg-parchment-50" />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-0.5">
          <span className="font-bold">Leader</span>
          <input value={leader} onChange={(e) => setLeader(e.target.value)} placeholder="Who rules?" className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
        </label>
        <label className="space-y-0.5">
          <span className="font-bold">Public Support</span>
          <select value={leaderSupportLevel} onChange={(e) => setLeaderSupportLevel(e.target.value as LeaderSupportLevel)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50">
            {SUPPORT_LEVELS.map((lvl) => <option key={lvl} value={lvl}>{lvl}</option>)}
          </select>
        </label>
      </div>
      <label className="block space-y-0.5">
        <span className="font-bold">How People Support the Leader</span>
        <textarea rows={2} value={leaderSupportNotes} onChange={(e) => setLeaderSupportNotes(e.target.value)} placeholder="Taxation, loyalty, divine mandate, fear..." className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
      </label>
      <div className="space-y-1">
        <span className="font-bold">Laws &amp; Edicts</span>
        {laws.map((l) => (
          <div key={l.id} className="flex items-center justify-between px-2 py-1 rounded bg-parchment-50 border border-walnut-600/30">
            <span><strong>T{l.turnEnacted}:</strong> {l.text}</span>
          </div>
        ))}
        <div className="flex gap-1">
          <input value={newLaw} onChange={(e) => setNewLaw(e.target.value)} placeholder="Enact new law..." className="flex-1 px-2 py-1 rounded border border-walnut-600/40 bg-parchment-50" />
          <button
            type="button"
            onClick={() => {
              if (!newLaw.trim()) return;
              setLaws([...laws, { id: makeId('law'), text: newLaw.trim(), turnEnacted: turnNumber }]);
              setNewLaw('');
            }}
            className="px-2 py-1 rounded bg-walnut-800 text-parchment-100 flex items-center gap-1"
          >
            <Plus className="w-3 h-3" /> Add Law
          </button>
        </div>
      </div>
      <CalendarInputs {...calendar} onChange={setCalendar} />
      <label className="block space-y-0.5">
        <span className="font-bold">Notes</span>
        <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
      </label>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded border border-walnut-700/50">Cancel</button>
        <button type="submit" className="brass-btn px-4 py-1.5 rounded font-bold">Save Kingdom</button>
      </div>
    </form>
  );
};

const ReligionForm: React.FC<{
  existing?: Religion;
  turnNumber: number;
  onSave: (data: Omit<Religion, 'id' | 'createdTurn'> & { id?: string; isStructuralUpdate?: boolean }) => void;
  onCancel: () => void;
}> = ({ existing, turnNumber, onSave, onCancel }) => {
  const [name, setName] = useState(existing?.name ?? '');
  const [color, setColor] = useState(existing?.color ?? '#5A3278');
  const [leader, setLeader] = useState(existing?.leader ?? '');
  const [followerSupportLevel, setFollowerSupportLevel] = useState<LeaderSupportLevel>(
    existing?.followerSupportLevel ?? 'Devoted',
  );
  const [followerSupportNotes, setFollowerSupportNotes] = useState(existing?.followerSupportNotes ?? '');
  const [tenets, setTenets] = useState<LawEntry[]>(existing?.tenets ?? []);
  const [newTenet, setNewTenet] = useState('');
  const [calendar, setCalendar] = useState(
    existing?.calendar ?? { unitWord: 'Year', unitsPerBaseYear: 1, epochOffset: 0 },
  );
  const [notes, setNotes] = useState(existing?.notes ?? '');

  const structuralChanged =
    Boolean(existing) &&
    (leader !== existing?.leader ||
      followerSupportLevel !== existing?.followerSupportLevel ||
      tenets.length !== existing?.tenets.length);

  return (
    <form
      className="space-y-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          id: existing?.id,
          name,
          color,
          leader,
          followerSupportLevel,
          followerSupportNotes,
          tenets,
          calendar,
          notes,
          isStructuralUpdate: structuralChanged,
        });
      }}
    >
      <div className="flex gap-2">
        <label className="flex-1 space-y-0.5">
          <span className="font-bold">Religion Name</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
        </label>
        <label className="space-y-0.5">
          <span className="font-bold">Color</span>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="block h-7 w-12 rounded border border-walnut-600/50 bg-parchment-50" />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-0.5">
          <span className="font-bold">Spiritual Leader / Order</span>
          <input value={leader} onChange={(e) => setLeader(e.target.value)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
        </label>
        <label className="space-y-0.5">
          <span className="font-bold">Devotion</span>
          <select value={followerSupportLevel} onChange={(e) => setFollowerSupportLevel(e.target.value as LeaderSupportLevel)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50">
            {SUPPORT_LEVELS.map((lvl) => <option key={lvl} value={lvl}>{lvl}</option>)}
          </select>
        </label>
      </div>
      <label className="block space-y-0.5">
        <span className="font-bold">How Followers Support It</span>
        <textarea rows={2} value={followerSupportNotes} onChange={(e) => setFollowerSupportNotes(e.target.value)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
      </label>
      <div className="space-y-1">
        <span className="font-bold">Tenets &amp; Sacred Laws</span>
        {tenets.map((t) => (
          <div key={t.id} className="px-2 py-1 rounded bg-parchment-50 border border-walnut-600/30">
            <strong>T{t.turnEnacted}:</strong> {t.text}
          </div>
        ))}
        <div className="flex gap-1">
          <input value={newTenet} onChange={(e) => setNewTenet(e.target.value)} placeholder="Add tenet..." className="flex-1 px-2 py-1 rounded border border-walnut-600/40 bg-parchment-50" />
          <button
            type="button"
            onClick={() => {
              if (!newTenet.trim()) return;
              setTenets([...tenets, { id: makeId('tnt'), text: newTenet.trim(), turnEnacted: turnNumber }]);
              setNewTenet('');
            }}
            className="px-2 py-1 rounded bg-walnut-800 text-parchment-100"
          >
            + Tenet
          </button>
        </div>
      </div>
      <CalendarInputs {...calendar} onChange={setCalendar} />
      <label className="block space-y-0.5">
        <span className="font-bold">Notes</span>
        <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
      </label>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded border border-walnut-700/50">Cancel</button>
        <button type="submit" className="brass-btn px-4 py-1.5 rounded font-bold">Save Religion</button>
      </div>
    </form>
  );
};

const LanguageForm: React.FC<{
  existing?: Language;
  onSave: (data: Omit<Language, 'id' | 'createdTurn'> & { id?: string }) => void;
  onCancel: () => void;
}> = ({ existing, onSave, onCancel }) => {
  const [name, setName] = useState(existing?.name ?? '');
  const [color, setColor] = useState(existing?.color ?? '#1F4B7A');
  const [speakers, setSpeakers] = useState(existing?.speakers ?? '');
  const [scriptAndDialects, setScriptAndDialects] = useState(existing?.scriptAndDialects ?? '');
  const [calendar, setCalendar] = useState(
    existing?.calendar ?? { unitWord: 'Year', unitsPerBaseYear: 1, epochOffset: 0 },
  );
  const [notes, setNotes] = useState(existing?.notes ?? '');

  return (
    <form
      className="space-y-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ id: existing?.id, name, color, speakers, scriptAndDialects, calendar, notes });
      }}
    >
      <div className="flex gap-2">
        <label className="flex-1 space-y-0.5">
          <span className="font-bold">Language Name</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
        </label>
        <label className="space-y-0.5">
          <span className="font-bold">Color</span>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="block h-7 w-12 rounded border border-walnut-600/50 bg-parchment-50" />
        </label>
      </div>
      <label className="block space-y-0.5">
        <span className="font-bold">Speakers</span>
        <input value={speakers} onChange={(e) => setSpeakers(e.target.value)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
      </label>
      <label className="block space-y-0.5">
        <span className="font-bold">Script &amp; Dialects</span>
        <input value={scriptAndDialects} onChange={(e) => setScriptAndDialects(e.target.value)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
      </label>
      <CalendarInputs {...calendar} onChange={setCalendar} />
      <label className="block space-y-0.5">
        <span className="font-bold">Notes</span>
        <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
      </label>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded border border-walnut-700/50">Cancel</button>
        <button type="submit" className="brass-btn px-4 py-1.5 rounded font-bold">Save Language</button>
      </div>
    </form>
  );
};

const HeroForm: React.FC<{
  existing?: Hero;
  turnNumber: number;
  assetUrls: Record<string, string>;
  kingdoms: Kingdom[];
  religions: Religion[];
  languages: Language[];
  onUploadPortrait: (file: File) => Promise<string | null>;
  onSave: (data: Omit<Hero, 'id' | 'createdTurn'> & { id?: string }) => void;
  onCancel: () => void;
}> = ({ existing, turnNumber, assetUrls, kingdoms, religions, languages, onUploadPortrait, onSave, onCancel }) => {
  const [name, setName] = useState(existing?.name ?? '');
  const [portraitRef, setPortraitRef] = useState(existing?.portraitRef ?? 'bank:queen');
  const [startingAge, setStartingAge] = useState(existing?.startingAge ?? 24);
  const [status, setStatus] = useState<HeroStatus>(existing?.status ?? 'Alive');
  const [kingdomId, setKingdomId] = useState<string | null>(existing?.kingdomId ?? null);
  const [religionId, setReligionId] = useState<string | null>(existing?.religionId ?? null);
  const [languageId, setLanguageId] = useState<string | null>(existing?.languageId ?? null);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [deeds, setDeeds] = useState(existing?.deeds ?? []);
  const [newDeed, setNewDeed] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  return (
    <form
      className="space-y-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          id: existing?.id,
          name,
          portraitRef,
          birthTurn: existing?.birthTurn ?? turnNumber,
          startingAge,
          currentAge: existing ? existing.currentAge : startingAge,
          status,
          kingdomId,
          religionId,
          languageId,
          mapPlacement: existing?.mapPlacement ?? null,
          deeds,
          notes,
        });
      }}
    >
      <div className="flex items-center gap-3">
        <img
          src={resolveHeroPortraitUrl(portraitRef, assetUrls)}
          alt="Portrait preview"
          className="w-16 h-16 rounded-full border-2 border-brass-600 object-cover shrink-0"
        />
        <div className="flex-1 space-y-1.5">
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Hero name..." className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50 font-bold" />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50 hover:bg-parchment-200 flex items-center gap-1 text-[10px]"
            >
              <Upload className="w-3 h-3" /> Import Drawing
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) {
                  const ref = await onUploadPortrait(f);
                  if (ref) setPortraitRef(ref);
                }
                e.target.value = '';
              }}
            />
          </div>
        </div>
      </div>

      {/* Offline 20-Portrait Woodcut Bank */}
      <div>
        <div className="font-bold text-[10px] uppercase tracking-wider text-walnut-700 mb-1">
          Offline Woodcut Portrait Bank (20)
        </div>
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1 p-1.5 rounded border border-walnut-600/30 bg-parchment-200/40 max-h-28 overflow-y-auto">
          {HERO_PORTRAITS.map((p) => {
            const ref = `bank:${p.id}`;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPortraitRef(ref)}
                title={`${p.name} — ${p.archetype}`}
                className={`rounded-full p-0.5 border ${
                  portraitRef === ref ? 'border-brass-600 ring-2 ring-brass-400' : 'border-transparent hover:border-walnut-600'
                }`}
              >
                <img src={portraitToDataUrl(p)} alt={p.name} className="w-full h-full rounded-full" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-0.5">
          <span className="font-bold">{existing ? 'Current Age (auto +10/turn)' : 'Starting Age'}</span>
          <input
            type="number"
            min={0}
            value={existing ? existing.currentAge : startingAge}
            disabled={Boolean(existing)}
            onChange={(e) => setStartingAge(Math.max(0, Number(e.target.value) || 0))}
            className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50 disabled:opacity-60"
          />
        </label>
        <label className="space-y-0.5">
          <span className="font-bold">Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as HeroStatus)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50">
            <option value="Alive">Alive (+10 yrs/turn)</option>
            <option value="Fallen">Fallen (age frozen)</option>
            <option value="Legendary">Legendary (frozen)</option>
            <option value="Missing">Missing (frozen)</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-3 gap-1.5 text-[10px]">
        <select value={kingdomId ?? ''} onChange={(e) => setKingdomId(e.target.value || null)} className="px-1.5 py-1 rounded border border-walnut-600/40 bg-parchment-50">
          <option value="">No Kingdom</option>
          {kingdoms.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
        </select>
        <select value={religionId ?? ''} onChange={(e) => setReligionId(e.target.value || null)} className="px-1.5 py-1 rounded border border-walnut-600/40 bg-parchment-50">
          <option value="">No Religion</option>
          {religions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <select value={languageId ?? ''} onChange={(e) => setLanguageId(e.target.value || null)} className="px-1.5 py-1 rounded border border-walnut-600/40 bg-parchment-50">
          <option value="">No Language</option>
          {languages.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </div>

      <div className="space-y-1">
        <span className="font-bold">Deeds</span>
        {deeds.map((d) => (
          <div key={d.id} className="px-2 py-1 rounded bg-parchment-50 border border-walnut-600/25">
            <strong>T{d.turn}:</strong> {d.text}
          </div>
        ))}
        <div className="flex gap-1">
          <input value={newDeed} onChange={(e) => setNewDeed(e.target.value)} placeholder="Record a deed..." className="flex-1 px-2 py-1 rounded border border-walnut-600/40 bg-parchment-50" />
          <button
            type="button"
            onClick={() => {
              if (!newDeed.trim()) return;
              setDeeds([...deeds, { id: makeId('deed'), turn: turnNumber, text: newDeed.trim() }]);
              setNewDeed('');
            }}
            className="px-2 py-1 rounded bg-walnut-800 text-parchment-100"
          >
            + Deed
          </button>
        </div>
      </div>

      <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Hero lore & notes..." className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded border border-walnut-700/50">Cancel</button>
        <button type="submit" className="brass-btn px-4 py-1.5 rounded font-bold">Save Hero</button>
      </div>
    </form>
  );
};

const DiplomacyForm: React.FC<{
  existing?: DiplomacyRoute;
  entities: Array<{ id: string; name: string }>;
  onSave: (data: Omit<DiplomacyRoute, 'id' | 'createdTurn'> & { id?: string }) => void;
  onCancel: () => void;
}> = ({ existing, entities, onSave, onCancel }) => {
  const [kind, setKind] = useState<DiplomacyKind>(existing?.kind ?? 'Trade Route');
  const [fromEntityId, setFrom] = useState(existing?.fromEntityId ?? entities[0]?.id ?? '');
  const [toEntityId, setTo] = useState(existing?.toEntityId ?? entities[1]?.id ?? entities[0]?.id ?? '');
  const [status, setStatus] = useState(existing?.status ?? 'Active');
  const [notes, setNotes] = useState(existing?.notes ?? '');

  return (
    <form
      className="space-y-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          id: existing?.id,
          kind,
          fromEntityId,
          toEntityId,
          status,
          notes,
          mapId: existing?.mapId ?? null,
          points: existing?.points ?? [],
        });
      }}
    >
      <label className="block space-y-0.5">
        <span className="font-bold">Relation / Route Kind</span>
        <select value={kind} onChange={(e) => setKind(e.target.value as DiplomacyKind)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50">
          {(['Alliance', 'War', 'Truce', 'Vassal', 'Trade Route', 'Rivalry'] as DiplomacyKind[]).map((k) => (
            <option key={k} value={k}>{k}</option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-0.5">
          <span className="font-bold">From</span>
          <select value={fromEntityId} onChange={(e) => setFrom(e.target.value)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50">
            <option value="">Custom</option>
            {entities.map((en) => <option key={en.id} value={en.id}>{en.name}</option>)}
          </select>
        </label>
        <label className="space-y-0.5">
          <span className="font-bold">To</span>
          <select value={toEntityId} onChange={(e) => setTo(e.target.value)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50">
            <option value="">Custom</option>
            {entities.map((en) => <option key={en.id} value={en.id}>{en.name}</option>)}
          </select>
        </label>
      </div>
      <label className="block space-y-0.5">
        <span className="font-bold">Status</span>
        <input value={status} onChange={(e) => setStatus(e.target.value)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
      </label>
      <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Treaty terms or cargo..." className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded border border-walnut-700/50">Cancel</button>
        <button type="submit" className="brass-btn px-4 py-1.5 rounded font-bold">Save Relation</button>
      </div>
    </form>
  );
};

const EraForm: React.FC<{
  existing?: ChronicleEra;
  turnNumber: number;
  onSave: (data: Omit<ChronicleEra, 'id' | 'createdTurn'> & { id?: string }) => void;
  onCancel: () => void;
}> = ({ existing, turnNumber, onSave, onCancel }) => {
  const [name, setName] = useState(existing?.name ?? '');
  const [startTurn, setStartTurn] = useState(existing?.startTurn ?? turnNumber);
  const [description, setDescription] = useState(existing?.description ?? '');

  return (
    <form
      className="space-y-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ id: existing?.id, name, startTurn, description });
      }}
    >
      <label className="block space-y-0.5">
        <span className="font-bold">Era / Age Name</span>
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Age of Ash" className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
      </label>
      <label className="block space-y-0.5">
        <span className="font-bold">Starting Turn</span>
        <input type="number" min={1} value={startTurn} onChange={(e) => setStartTurn(Math.max(1, Number(e.target.value) || 1))} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
      </label>
      <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What defines this Age?" className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded border border-walnut-700/50">Cancel</button>
        <button type="submit" className="brass-btn px-4 py-1.5 rounded font-bold">Save Era</button>
      </div>
    </form>
  );
};

const CodexForm: React.FC<{
  existing?: CodexEntry;
  onSave: (data: Omit<CodexEntry, 'id' | 'linkedTurn'> & { id?: string }) => void;
  onCancel: () => void;
}> = ({ existing, onSave, onCancel }) => {
  const activeMapId = useAtlasStore((s) => s.activeMapId);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [category, setCategory] = useState<CodexCategory>(existing?.category ?? 'Place');
  const [body, setBody] = useState(existing?.body ?? '');

  return (
    <form
      className="space-y-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ id: existing?.id, title, category, body, linkedMapId: existing?.linkedMapId ?? activeMapId });
      }}
    >
      <label className="block space-y-0.5">
        <span className="font-bold">Title</span>
        <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
      </label>
      <label className="block space-y-0.5">
        <span className="font-bold">Category</span>
        <select value={category} onChange={(e) => setCategory(e.target.value as CodexCategory)} className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50">
          {(['Place', 'Artifact', 'Creature', 'Event', 'Custom'] as CodexCategory[]).map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </label>
      <textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write lore notes..." className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50" />
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded border border-walnut-700/50">Cancel</button>
        <button type="submit" className="brass-btn px-4 py-1.5 rounded font-bold">Save Entry</button>
      </div>
    </form>
  );
};
