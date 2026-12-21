import React, { useState } from 'react';
import {
  BookOpen,
  Crown,
  Flag,
  Flame,
  Grid,
  Hourglass,
  Languages,
  Plus,
  Trash2,
  UserCircle2,
  X,
} from 'lucide-react';
import { resolveHeroPortraitUrl } from '../assets/heroPortraits';
import { resolveActiveCalendar } from '../core/calendar';
import { resolveWorldAtTurn } from '../core/turnEngine';
import {
  ALL_TURN_CATEGORIES,
  TURN_CATEGORY_LABELS,
  formatRuleModeLabel,
} from '../core/turnRules';
import type {
  ChronicleEra,
  CodexEntry,
  DiplomacyRoute,
  Hero,
  Kingdom,
  Language,
  LayerVisibility,
  Religion,
} from '../core/types';
import { useAtlasStore } from '../store/useAtlasStore';
import { EntityModals, type EditingEntity } from './EntityModals';
import {
  FolioCheckbox,
  FolioSelect,
  FolioSlider,
  type FolioSelectOption,
} from './FolioPrimitives';

const LAYER_TOGGLES: ReadonlyArray<{ key: keyof LayerVisibility; label: string }> = [
  { key: 'kingdoms', label: 'Kingdoms (wash & stripes)' },
  { key: 'religions', label: 'Religions' },
  { key: 'languages', label: 'Languages' },
  { key: 'terrain', label: 'Terrain (8 types)' },
  { key: 'dangerZones', label: 'Danger Zones (stipple dots)' },
  { key: 'grids', label: 'Distance Grids' },
  { key: 'diplomacy', label: 'Diplomacy & Trade' },
  { key: 'heroes', label: 'Hero Medallions' },
  { key: 'pins', label: 'Wax POI Pins' },
  { key: 'portals', label: 'Map Portals' },
  { key: 'stamps', label: 'Tolkien Stamps' },
  { key: 'paths', label: 'Rivers, Roads & Quill Ink' },
  { key: 'labels', label: 'Map Labels' },
  { key: 'baseMaps', label: 'Imported Drawings' },
];

export const SidePanel: React.FC = () => {
  const chronicle = useAtlasStore((s) => s.chronicle);
  const activeMapId = useAtlasStore((s) => s.activeMapId);
  const assetUrls = useAtlasStore((s) => s.assetUrls);
  const viewingTurnNumber = useAtlasStore((s) => s.viewingTurnNumber);
  const sidePanelOpen = useAtlasStore((s) => s.sidePanelOpen);
  const sidePanelTab = useAtlasStore((s) => s.sidePanelTab);
  const layerVisibility = useAtlasStore((s) => s.layerVisibility);
  const layerOpacity = useAtlasStore((s) => s.layerOpacity);
  const calendarPerspective = useAtlasStore((s) => s.calendarPerspective);

  const setSidePanelOpen = useAtlasStore((s) => s.setSidePanelOpen);
  const setSidePanelTab = useAtlasStore((s) => s.setSidePanelTab);
  const toggleLayerVisibility = useAtlasStore((s) => s.toggleLayerVisibility);
  const setLayerOpacity = useAtlasStore((s) => s.setLayerOpacity);
  const setCalendarPerspective = useAtlasStore((s) => s.setCalendarPerspective);
  const addGridToActiveMap = useAtlasStore((s) => s.addGridToActiveMap);
  const updateGrid = useAtlasStore((s) => s.updateGrid);
  const removeGrid = useAtlasStore((s) => s.removeGrid);
  const setActiveTool = useAtlasStore((s) => s.setActiveTool);
  const updateToolOptions = useAtlasStore((s) => s.updateToolOptions);

  const [editing, setEditing] = useState<EditingEntity | null>(null);

  if (!chronicle || !sidePanelOpen) return null;

  const resolved = resolveWorldAtTurn(chronicle, viewingTurnNumber);
  const activeMap = activeMapId ? resolved.state.atlas.maps[activeMapId] : null;
  const entities = resolved.state.entities;
  const activeCal = resolveActiveCalendar(calendarPerspective, entities);
  const isReadOnly = resolved.isHistorical || chronicle.lockState !== 'unlocked';

  const remainingIp = Math.max(
    0,
    chronicle.ruleSettings.influencePerTurn - chronicle.activeDraft.ledger.influenceSpent,
  );

  const calOptions: FolioSelectOption[] = [
    { value: 'base:', label: 'Base Chronicle (Year ×1)' },
    ...Object.values(entities.kingdoms).map((k) => ({
      value: `kingdom:${k.id}`,
      label: `Kingdom: ${k.name} (${k.calendar.unitWord} ×${k.calendar.unitsPerBaseYear})`,
      colorDot: k.color,
    })),
    ...Object.values(entities.religions).map((r) => ({
      value: `religion:${r.id}`,
      label: `Religion: ${r.name} (${r.calendar.unitWord} ×${r.calendar.unitsPerBaseYear})`,
      colorDot: r.color,
    })),
    ...Object.values(entities.languages).map((l) => ({
      value: `language:${l.id}`,
      label: `Language: ${l.name} (${l.calendar.unitWord} ×${l.calendar.unitsPerBaseYear})`,
      colorDot: l.color,
    })),
  ];

  const kingdomGridOptions: FolioSelectOption[] = [
    { value: '', label: 'Color: Neutral Sepia', colorDot: '#5A4330' },
    ...Object.values(entities.kingdoms).map((kg) => ({
      value: kg.id,
      label: `Kingdom: ${kg.name}`,
      colorDot: kg.color,
    })),
  ];

  return (
    <>
      <aside className="fixed sm:static inset-y-0 right-0 z-30 w-80 max-w-[92vw] parchment-surface folio-rule-l flex flex-col shrink-0">
        {/* Engraved Ledger Header & Folded Tabs */}
        <div className="border-b border-ink-700/45 px-3 pt-2.5 pb-0 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink-900 tracking-wide">
              Worldbuilding &amp; Filters
            </h2>
            <button
              type="button"
              onClick={() => setSidePanelOpen(false)}
              className="p-1 rounded hover:bg-parchment-300/60 text-ink-700"
              title="Close ledger"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setSidePanelTab('filters')}
              className={`py-1.5 text-xs font-bold rounded-t-[2px] border-x border-t transition ${
                sidePanelTab === 'filters'
                  ? 'parchment-surface text-ink-900 border-ink-700/60 -mb-px'
                  : 'bg-parchment-300/35 text-ink-700 border-ink-700/20 hover:text-ink-900'
              }`}
            >
              Layers &amp; Grids
            </button>
            <button
              type="button"
              onClick={() => setSidePanelTab('world')}
              className={`py-1.5 text-xs font-bold rounded-t-[2px] border-x border-t transition ${
                sidePanelTab === 'world'
                  ? 'parchment-surface text-ink-900 border-ink-700/60 -mb-px'
                  : 'bg-parchment-300/35 text-ink-700 border-ink-700/20 hover:text-ink-900'
              }`}
            >
              Realm Codex
            </button>
          </div>
        </div>

        {/* Scrollable Margin Ledger */}
        <div className="flex-1 overflow-y-auto parchment-scroll p-3 space-y-4 text-xs">
          {sidePanelTab === 'filters' ? (
            <>
              {/* Calendar Perspective Filter */}
              <section className="space-y-1.5">
                <div className="font-bold uppercase tracking-wider text-[10px] text-ink-700">
                  Calendar Filter
                </div>
                <FolioSelect
                  value={`${calendarPerspective.kind}:${calendarPerspective.entityId ?? ''}`}
                  options={calOptions}
                  onChange={(val) => {
                    const [kind, entityId] = val.split(':') as [
                      'base' | 'kingdom' | 'religion' | 'language',
                      string,
                    ];
                    setCalendarPerspective({ kind, entityId: entityId || null });
                  }}
                />
                <div className="text-[10px] italic text-ink-700">
                  Active: <strong>{activeCal.label}</strong> — 1 turn = 10 base yrs (
                  {10 * activeCal.calendar.unitsPerBaseYear} {activeCal.calendar.unitWord}s)
                </div>
              </section>

              {/* Hand-Inked Layer Checkboxes */}
              <section className="space-y-1.5 pt-2.5 border-t border-ink-700/30">
                <div className="font-bold uppercase tracking-wider text-[10px] text-ink-700">
                  Map Layers
                </div>
                <div className="flex flex-col gap-1.5">
                  {LAYER_TOGGLES.map((item) => (
                    <FolioCheckbox
                      key={item.key}
                      checked={layerVisibility[item.key]}
                      onChange={() => toggleLayerVisibility(item.key)}
                      label={item.label}
                      className="text-xs"
                    />
                  ))}
                </div>
              </section>

              {/* Engraved Brass-Bead Opacity Sliders */}
              <section className="space-y-2 pt-2.5 border-t border-ink-700/30">
                <div className="font-bold uppercase tracking-wider text-[10px] text-ink-700">
                  Pigment Opacity
                </div>
                {(
                  ['kingdoms', 'religions', 'languages', 'terrain', 'dangerZones', 'baseMaps'] as const
                ).map((key) => (
                  <FolioSlider
                    key={key}
                    label={key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}
                    valueText={`${Math.round(layerOpacity[key] * 100)}%`}
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={layerOpacity[key]}
                    onChange={(v) => setLayerOpacity(key, v)}
                  />
                ))}
              </section>

              {/* Multi-Grid Distance Manager */}
              <section className="space-y-2 pt-2.5 border-t border-ink-700/30">
                <div className="flex items-center justify-between">
                  <div className="font-bold uppercase tracking-wider text-[10px] text-ink-700 flex items-center gap-1">
                    <Grid className="w-3.5 h-3.5" />
                    Distance Grids
                  </div>
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={() => addGridToActiveMap()}
                      className="folio-ribbon-btn px-2 py-0.5 rounded-[2px] text-[10px] font-bold flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" /> Add Grid
                    </button>
                  )}
                </div>
                {!activeMap || activeMap.grids.length === 0 ? (
                  <p className="text-[11px] text-ink-600 italic">
                    No grids yet. Add one to measure unitless or Kingdom-colored distances.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {activeMap.grids.map((grid) => {
                      const k = grid.kingdomId ? entities.kingdoms[grid.kingdomId] : null;
                      return (
                        <div
                          key={grid.id}
                          className="folio-card p-2 rounded-[2px] space-y-1.5"
                          style={{ borderColor: k?.color ?? '#5A4330' }}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <FolioCheckbox
                                checked={grid.visible}
                                disabled={isReadOnly}
                                onChange={(checked) => updateGrid(grid.id, { visible: checked })}
                              />
                              <input
                                type="text"
                                value={grid.name}
                                disabled={isReadOnly}
                                onChange={(e) => updateGrid(grid.id, { name: e.target.value })}
                                className="bg-transparent border-b border-transparent focus:border-ink-700 w-28 text-xs font-bold text-ink-900"
                              />
                            </div>
                            {!isReadOnly && (
                              <button
                                type="button"
                                onClick={() => removeGrid(grid.id)}
                                className="p-0.5 text-ink-600 hover:text-pigment-carmine"
                                title="Delete grid"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <FolioSelect
                              compact
                              disabled={isReadOnly}
                              value={grid.shape}
                              options={[
                                { value: 'square', label: 'Square' },
                                { value: 'hex', label: 'Hex' },
                              ]}
                              onChange={(val) =>
                                updateGrid(grid.id, { shape: val as 'square' | 'hex' })
                              }
                            />
                            <input
                              type="number"
                              min={16}
                              max={300}
                              value={grid.cellSizePx}
                              disabled={isReadOnly}
                              onChange={(e) =>
                                updateGrid(grid.id, {
                                  cellSizePx: Math.max(16, Number(e.target.value) || 80),
                                })
                              }
                              title="Cell size in pixels"
                              className="folio-input px-1.5 py-0.5 rounded-[2px] text-[10px]"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={grid.unitLabel ?? ''}
                              disabled={isReadOnly}
                              placeholder="Unit (blank = none)"
                              onChange={(e) =>
                                updateGrid(grid.id, {
                                  unitLabel: e.target.value.trim() ? e.target.value : null,
                                })
                              }
                              className="folio-input px-1.5 py-0.5 rounded-[2px] text-[10px]"
                            />
                            <input
                              type="number"
                              min={0.1}
                              step={0.5}
                              value={grid.scalePerCell}
                              disabled={isReadOnly}
                              onChange={(e) =>
                                updateGrid(grid.id, {
                                  scalePerCell: Math.max(0.01, Number(e.target.value) || 1),
                                })
                              }
                              title="Units per cell"
                              className="folio-input px-1.5 py-0.5 rounded-[2px] text-[10px]"
                            />
                          </div>
                          <FolioSelect
                            compact
                            disabled={isReadOnly}
                            value={grid.kingdomId ?? ''}
                            options={kingdomGridOptions}
                            onChange={(val) => updateGrid(grid.id, { kingdomId: val || null })}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          ) : (
            <>
              {/* Turn Budget Ledger Slip */}
              <div className="folio-card rounded-[2px] p-2.5 space-y-1.5">
                <div className="flex items-center justify-between font-bold text-ink-900">
                  <span>{formatRuleModeLabel(chronicle.ruleSettings.mode)}</span>
                  {chronicle.ruleSettings.mode === 'influence_points' && (
                    <span className="px-2 py-0.5 rounded-full bg-brass-500/25 border border-brass-600 text-ink-900 text-[10px] font-bold">
                      {remainingIp}/{chronicle.ruleSettings.influencePerTurn} IP
                    </span>
                  )}
                </div>
                {chronicle.ruleSettings.mode !== 'influence_points' && (
                  <div className="flex flex-wrap gap-1">
                    {ALL_TURN_CATEGORIES.map((cat) => {
                      const used = chronicle.activeDraft.ledger.creations[cat] ?? 0;
                      return (
                        <span
                          key={cat}
                          className={`px-1.5 py-0.5 rounded-[2px] text-[9px] border ${
                            used > 0
                              ? 'bg-ink-900 text-parchment-50 border-ink-900'
                              : 'bg-parchment-50/70 text-ink-700 border-ink-700/30'
                          }`}
                        >
                          {TURN_CATEGORY_LABELS[cat]}: {used}/1
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Kingdoms */}
              <EntitySection
                title="Kingdoms"
                icon={<Crown className="w-3.5 h-3.5" />}
                onAdd={!isReadOnly ? () => setEditing({ kind: 'kingdom' }) : undefined}
              >
                {Object.values(entities.kingdoms).map((k: Kingdom) => (
                  <div
                    key={k.id}
                    onClick={() => !isReadOnly && setEditing({ kind: 'kingdom', existing: k })}
                    className="folio-card p-2 rounded-[2px] hover:border-ink-900 cursor-pointer space-y-0.5"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-ink-900">
                      <span
                        className="w-3 h-3 rounded-full border border-ink-900/45 shrink-0"
                        style={{ backgroundColor: k.color }}
                      />
                      <span className="truncate">{k.name}</span>
                    </div>
                    <div className="text-[10px] text-ink-700">
                      Leader: <strong>{k.leader || 'Unknown'}</strong> · {k.leaderSupportLevel}
                    </div>
                    {k.laws.length > 0 && (
                      <div className="text-[10px] italic text-ink-600 truncate">
                        Laws: {k.laws[k.laws.length - 1].text}
                      </div>
                    )}
                  </div>
                ))}
              </EntitySection>

              {/* Religions */}
              <EntitySection
                title="Religions"
                icon={<Flame className="w-3.5 h-3.5" />}
                onAdd={!isReadOnly ? () => setEditing({ kind: 'religion' }) : undefined}
              >
                {Object.values(entities.religions).map((r: Religion) => (
                  <div
                    key={r.id}
                    onClick={() => !isReadOnly && setEditing({ kind: 'religion', existing: r })}
                    className="folio-card p-2 rounded-[2px] hover:border-ink-900 cursor-pointer space-y-0.5"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-ink-900">
                      <span
                        className="w-3 h-3 rounded-full border border-ink-900/45 shrink-0"
                        style={{ backgroundColor: r.color }}
                      />
                      <span className="truncate">{r.name}</span>
                    </div>
                    <div className="text-[10px] text-ink-700">
                      Head: {r.leader || 'Unknown'} · {r.followerSupportLevel}
                    </div>
                  </div>
                ))}
              </EntitySection>

              {/* Languages */}
              <EntitySection
                title="Languages"
                icon={<Languages className="w-3.5 h-3.5" />}
                onAdd={!isReadOnly ? () => setEditing({ kind: 'language' }) : undefined}
              >
                {Object.values(entities.languages).map((l: Language) => (
                  <div
                    key={l.id}
                    onClick={() => !isReadOnly && setEditing({ kind: 'language', existing: l })}
                    className="folio-card p-2 rounded-[2px] hover:border-ink-900 cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-ink-900">
                      <span
                        className="w-3 h-3 rounded-full border border-ink-900/45 shrink-0"
                        style={{ backgroundColor: l.color }}
                      />
                      <span>{l.name}</span>
                    </div>
                    <div className="text-[10px] italic text-ink-600">
                      Calendar: {l.calendar.unitWord} ×{l.calendar.unitsPerBaseYear}
                    </div>
                  </div>
                ))}
              </EntitySection>

              {/* Heroes */}
              <EntitySection
                title="Heroes"
                icon={<UserCircle2 className="w-3.5 h-3.5" />}
                onAdd={!isReadOnly ? () => setEditing({ kind: 'hero' }) : undefined}
              >
                {Object.values(entities.heroes).map((h: Hero) => (
                  <div
                    key={h.id}
                    className="folio-card p-2 rounded-[2px] flex items-center gap-2 hover:border-ink-900"
                  >
                    <img
                      src={resolveHeroPortraitUrl(h.portraitRef, assetUrls)}
                      alt={h.name}
                      className="w-10 h-10 rounded-full border border-ink-700 shrink-0 object-cover"
                    />
                    <div
                      className="flex-1 min-w-0 cursor-pointer"
                      onClick={() => !isReadOnly && setEditing({ kind: 'hero', existing: h })}
                    >
                      <div className="font-bold text-ink-900 truncate">{h.name}</div>
                      <div className="text-[10px] italic text-ink-700">
                        Age {h.currentAge} · {h.status}
                      </div>
                    </div>
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={() => {
                          updateToolOptions({ heroIdToPlace: h.id });
                          setActiveTool('hero');
                        }}
                        className="folio-ribbon-btn text-[9px] px-1.5 py-0.5 rounded-[2px]"
                      >
                        Pin
                      </button>
                    )}
                  </div>
                ))}
              </EntitySection>

              {/* Diplomacy & Trade */}
              <EntitySection
                title="Diplomacy & Trade"
                icon={<Flag className="w-3.5 h-3.5" />}
                onAdd={!isReadOnly ? () => setEditing({ kind: 'diplomacy' }) : undefined}
              >
                {Object.values(entities.diplomacy).map((d: DiplomacyRoute) => (
                  <div
                    key={d.id}
                    onClick={() => !isReadOnly && setEditing({ kind: 'diplomacy', existing: d })}
                    className="folio-card p-2 rounded-[2px] hover:border-ink-900 cursor-pointer"
                  >
                    <div className="font-bold text-ink-900">{d.kind}</div>
                    <div className="text-[10px] italic text-ink-700 truncate">
                      {d.status || d.notes}
                    </div>
                  </div>
                ))}
              </EntitySection>

              {/* Eras & Ages */}
              <EntitySection
                title="Eras & Ages"
                icon={<Hourglass className="w-3.5 h-3.5" />}
                onAdd={!isReadOnly ? () => setEditing({ kind: 'era' }) : undefined}
              >
                {Object.values(entities.eras)
                  .sort((a, b) => a.startTurn - b.startTurn)
                  .map((era: ChronicleEra) => (
                    <div
                      key={era.id}
                      onClick={() => !isReadOnly && setEditing({ kind: 'era', existing: era })}
                      className="folio-card p-2 rounded-[2px] hover:border-ink-900 cursor-pointer"
                    >
                      <div className="font-bold text-ink-900">
                        {era.name} (T{era.startTurn})
                      </div>
                      <div className="text-[10px] italic text-ink-600 truncate">
                        {era.description}
                      </div>
                    </div>
                  ))}
              </EntitySection>

              {/* Lore Codex */}
              <EntitySection
                title="Lore Codex"
                icon={<BookOpen className="w-3.5 h-3.5" />}
                onAdd={!isReadOnly ? () => setEditing({ kind: 'codex' }) : undefined}
              >
                {Object.values(entities.codex).map((cdx: CodexEntry) => (
                  <div
                    key={cdx.id}
                    onClick={() => !isReadOnly && setEditing({ kind: 'codex', existing: cdx })}
                    className="folio-card p-2 rounded-[2px] hover:border-ink-900 cursor-pointer"
                  >
                    <div className="font-bold text-ink-900">{cdx.title}</div>
                    <div className="text-[10px] italic text-ink-600">{cdx.category}</div>
                  </div>
                ))}
              </EntitySection>
            </>
          )}
        </div>
      </aside>

      {editing && <EntityModals editing={editing} onClose={() => setEditing(null)} />}
    </>
  );
};

const EntitySection: React.FC<{
  title: string;
  icon: React.ReactNode;
  onAdd?: () => void;
  children: React.ReactNode;
}> = ({ title, icon, onAdd, children }) => {
  const count = React.Children.count(children);
  return (
    <section className="space-y-1.5 pt-2.5 border-t border-ink-700/30 first:border-t-0 first:pt-0">
      <div className="flex items-center justify-between">
        <div className="font-bold uppercase tracking-wider text-[10px] text-ink-700 flex items-center gap-1.5">
          {icon}
          <span>{title}</span>
          <span className="text-ink-500">({count})</span>
        </div>
        {onAdd && (
          <button
            type="button"
            onClick={onAdd}
            className="folio-ribbon-btn px-1.5 py-0.5 rounded-[2px] text-[10px] font-semibold flex items-center gap-0.5"
          >
            <Plus className="w-3 h-3" /> Add
          </button>
        )}
      </div>
      {count === 0 ? (
        <div className="text-[10px] italic text-ink-500 px-1">None inscribed yet.</div>
      ) : (
        <div className="space-y-1.5">{children}</div>
      )}
    </section>
  );
};
