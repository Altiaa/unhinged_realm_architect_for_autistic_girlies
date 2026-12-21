import React, { useState } from 'react';
import {
  BookOpen,
  Crown,
  Flame,
  Flag,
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

const LAYER_TOGGLES: ReadonlyArray<{ key: keyof LayerVisibility; label: string }> = [
  { key: 'kingdoms', label: 'Kingdoms (core & stripes)' },
  { key: 'religions', label: 'Religions' },
  { key: 'languages', label: 'Languages' },
  { key: 'terrain', label: 'Terrain (8 types)' },
  { key: 'dangerZones', label: 'Danger Zones (dots)' },
  { key: 'grids', label: 'Distance Grids' },
  { key: 'diplomacy', label: 'Diplomacy & Trade' },
  { key: 'heroes', label: 'Hero Tokens' },
  { key: 'pins', label: 'POI Pins' },
  { key: 'portals', label: 'Map Portals' },
  { key: 'stamps', label: 'Tolkien Stamps' },
  { key: 'paths', label: 'Rivers, Roads & Ink' },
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

  return (
    <>
      <aside className="fixed sm:static inset-y-0 right-0 z-30 w-80 max-w-[92vw] parchment-surface border-l-2 border-walnut-700 shadow-parchment flex flex-col shrink-0">
        {/* Header & Tabs */}
        <div className="border-b border-walnut-700/40 px-3 pt-2.5 pb-0 flex flex-col gap-2 bg-parchment-200/70">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-walnut-900 tracking-wide">
              Worldbuilding &amp; Filters
            </h2>
            <button
              type="button"
              onClick={() => setSidePanelOpen(false)}
              className="p-1 rounded hover:bg-parchment-300 text-walnut-700"
              title="Close panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => setSidePanelTab('filters')}
              className={`py-1.5 text-xs font-bold rounded-t border-x border-t ${
                sidePanelTab === 'filters'
                  ? 'bg-parchment-100 text-walnut-900 border-walnut-700/50 -mb-px'
                  : 'bg-parchment-300/40 text-walnut-700 border-transparent hover:text-walnut-900'
              }`}
            >
              Layers &amp; Grids
            </button>
            <button
              type="button"
              onClick={() => setSidePanelTab('world')}
              className={`py-1.5 text-xs font-bold rounded-t border-x border-t ${
                sidePanelTab === 'world'
                  ? 'bg-parchment-100 text-walnut-900 border-walnut-700/50 -mb-px'
                  : 'bg-parchment-300/40 text-walnut-700 border-transparent hover:text-walnut-900'
              }`}
            >
              Realm Codex
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto parchment-scroll p-3 space-y-4 text-xs">
          {sidePanelTab === 'filters' ? (
            <>
              {/* Active Calendar Filter */}
              <section className="space-y-1.5">
                <div className="font-bold uppercase tracking-wider text-[10px] text-walnut-700">
                  Calendar Filter
                </div>
                <select
                  value={`${calendarPerspective.kind}:${calendarPerspective.entityId ?? ''}`}
                  onChange={(e) => {
                    const [kind, entityId] = e.target.value.split(':') as [
                      'base' | 'kingdom' | 'religion' | 'language',
                      string,
                    ];
                    setCalendarPerspective({ kind, entityId: entityId || null });
                  }}
                  className="w-full px-2 py-1.5 rounded border border-walnut-600/50 bg-parchment-50 text-walnut-900 text-xs"
                >
                  <option value="base:">Base Chronicle (Year ×1)</option>
                  {Object.values(entities.kingdoms).map((k) => (
                    <option key={k.id} value={`kingdom:${k.id}`}>
                      Kingdom: {k.name} ({k.calendar.unitWord} ×{k.calendar.unitsPerBaseYear})
                    </option>
                  ))}
                  {Object.values(entities.religions).map((r) => (
                    <option key={r.id} value={`religion:${r.id}`}>
                      Religion: {r.name} ({r.calendar.unitWord} ×{r.calendar.unitsPerBaseYear})
                    </option>
                  ))}
                  {Object.values(entities.languages).map((l) => (
                    <option key={l.id} value={`language:${l.id}`}>
                      Language: {l.name} ({l.calendar.unitWord} ×{l.calendar.unitsPerBaseYear})
                    </option>
                  ))}
                </select>
                <div className="text-[10px] text-walnut-600">
                  Active: <strong>{activeCal.label}</strong> — 1 turn = 10 base yrs (
                  {10 * activeCal.calendar.unitsPerBaseYear} {activeCal.calendar.unitWord}s)
                </div>
              </section>

              {/* Layer Checkboxes */}
              <section className="space-y-1.5 pt-2 border-t border-walnut-600/25">
                <div className="font-bold uppercase tracking-wider text-[10px] text-walnut-700">
                  Map Layers
                </div>
                <div className="space-y-1">
                  {LAYER_TOGGLES.map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-2 py-0.5 cursor-pointer hover:text-walnut-900"
                    >
                      <input
                        type="checkbox"
                        checked={layerVisibility[item.key]}
                        onChange={() => toggleLayerVisibility(item.key)}
                        className="accent-walnut-800 rounded"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </section>

              {/* Overlay Opacity Sliders */}
              <section className="space-y-1.5 pt-2 border-t border-walnut-600/25">
                <div className="font-bold uppercase tracking-wider text-[10px] text-walnut-700">
                  Overlay Opacity
                </div>
                {(['kingdoms', 'religions', 'languages', 'terrain', 'dangerZones', 'baseMaps'] as const).map(
                  (key) => (
                    <label key={key} className="block">
                      <div className="flex justify-between text-[10px] text-walnut-700 capitalize">
                        <span>{key.replace(/([A-Z])/g, ' $1')}</span>
                        <span>{Math.round(layerOpacity[key] * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={layerOpacity[key]}
                        onChange={(e) => setLayerOpacity(key, Number(e.target.value))}
                        className="w-full accent-walnut-800 h-1.5"
                      />
                    </label>
                  ),
                )}
              </section>

              {/* Multi-Grid Distance Manager */}
              <section className="space-y-2 pt-2 border-t border-walnut-600/25">
                <div className="flex items-center justify-between">
                  <div className="font-bold uppercase tracking-wider text-[10px] text-walnut-700 flex items-center gap-1">
                    <Grid className="w-3.5 h-3.5" />
                    Distance Grids
                  </div>
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={() => addGridToActiveMap()}
                      className="brass-btn px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" /> Add Grid
                    </button>
                  )}
                </div>
                {!activeMap || activeMap.grids.length === 0 ? (
                  <p className="text-[11px] text-walnut-600 italic">
                    No grids on this map. Add one to calculate unitless or Kingdom-colored distances.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {activeMap.grids.map((grid) => {
                      const k = grid.kingdomId ? entities.kingdoms[grid.kingdomId] : null;
                      return (
                        <div
                          key={grid.id}
                          className="p-2 rounded border bg-parchment-50/90 space-y-1.5"
                          style={{ borderColor: k?.color ?? '#4A3728' }}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <label className="flex items-center gap-1.5 font-bold text-walnut-900">
                              <input
                                type="checkbox"
                                checked={grid.visible}
                                disabled={isReadOnly}
                                onChange={(e) =>
                                  updateGrid(grid.id, { visible: e.target.checked })
                                }
                                className="accent-walnut-800"
                              />
                              <input
                                type="text"
                                value={grid.name}
                                disabled={isReadOnly}
                                onChange={(e) => updateGrid(grid.id, { name: e.target.value })}
                                className="bg-transparent border-b border-transparent focus:border-walnut-600 w-28 text-xs font-bold"
                              />
                            </label>
                            {!isReadOnly && (
                              <button
                                type="button"
                                onClick={() => removeGrid(grid.id)}
                                className="p-0.5 text-walnut-600 hover:text-[#8F2424]"
                                title="Delete grid"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <div className="grid grid-cols-2 gap-1 text-[10px]">
                            <select
                              value={grid.shape}
                              disabled={isReadOnly}
                              onChange={(e) =>
                                updateGrid(grid.id, { shape: e.target.value as 'square' | 'hex' })
                              }
                              className="px-1.5 py-0.5 rounded border border-walnut-600/40 bg-parchment-100"
                            >
                              <option value="square">Square</option>
                              <option value="hex">Hex</option>
                            </select>
                            <input
                              type="number"
                              min={16}
                              max={300}
                              value={grid.cellSizePx}
                              disabled={isReadOnly}
                              onChange={(e) =>
                                updateGrid(grid.id, { cellSizePx: Math.max(16, Number(e.target.value) || 80) })
                              }
                              title="Cell size in pixels"
                              className="px-1.5 py-0.5 rounded border border-walnut-600/40 bg-parchment-100"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-1 text-[10px]">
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
                              className="px-1.5 py-0.5 rounded border border-walnut-600/40 bg-parchment-100"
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
                              className="px-1.5 py-0.5 rounded border border-walnut-600/40 bg-parchment-100"
                            />
                          </div>
                          <select
                            value={grid.kingdomId ?? ''}
                            disabled={isReadOnly}
                            onChange={(e) =>
                              updateGrid(grid.id, { kingdomId: e.target.value || null })
                            }
                            className="w-full px-1.5 py-0.5 rounded border border-walnut-600/40 bg-parchment-100 text-[10px]"
                          >
                            <option value="">Color: Neutral Sepia</option>
                            {Object.values(entities.kingdoms).map((kg) => (
                              <option key={kg.id} value={kg.id}>
                                Kingdom: {kg.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          ) : (
            <>
              {/* Turn Budget HUD */}
              <div className="p-2.5 rounded-lg border border-brass-600/60 bg-parchment-50 space-y-1.5">
                <div className="flex items-center justify-between font-bold text-walnut-900">
                  <span>{formatRuleModeLabel(chronicle.ruleSettings.mode)}</span>
                  {chronicle.ruleSettings.mode === 'influence_points' && (
                    <span className="px-2 py-0.5 rounded-full bg-walnut-800 text-brass-300 text-[10px]">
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
                          className={`px-1.5 py-0.5 rounded text-[9px] border ${
                            used > 0
                              ? 'bg-walnut-800 text-brass-300 border-walnut-900'
                              : 'bg-parchment-100 text-walnut-700 border-walnut-600/30'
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
                    className="p-2 rounded border border-walnut-600/35 bg-parchment-50 hover:border-brass-600 cursor-pointer space-y-0.5"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-walnut-900">
                      <span
                        className="w-3 h-3 rounded-full border border-walnut-900/40 shrink-0"
                        style={{ backgroundColor: k.color }}
                      />
                      <span className="truncate">{k.name}</span>
                    </div>
                    <div className="text-[10px] text-walnut-700">
                      Leader: <strong>{k.leader || 'Unknown'}</strong> ({k.leaderSupportLevel})
                    </div>
                    {k.laws.length > 0 && (
                      <div className="text-[10px] text-walnut-600 truncate">
                        Laws: {k.laws.length} ({k.laws[k.laws.length - 1].text})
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
                    className="p-2 rounded border border-walnut-600/35 bg-parchment-50 hover:border-brass-600 cursor-pointer space-y-0.5"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-walnut-900">
                      <span
                        className="w-3 h-3 rounded-full border border-walnut-900/40 shrink-0"
                        style={{ backgroundColor: r.color }}
                      />
                      <span className="truncate">{r.name}</span>
                    </div>
                    <div className="text-[10px] text-walnut-700">
                      Head: {r.leader || 'Unknown'} • {r.followerSupportLevel}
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
                    className="p-2 rounded border border-walnut-600/35 bg-parchment-50 hover:border-brass-600 cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-walnut-900">
                      <span
                        className="w-3 h-3 rounded-full border border-walnut-900/40 shrink-0"
                        style={{ backgroundColor: l.color }}
                      />
                      <span>{l.name}</span>
                    </div>
                    <div className="text-[10px] text-walnut-600">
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
                    className="p-2 rounded border border-walnut-600/35 bg-parchment-50 flex items-center gap-2 hover:border-brass-600"
                  >
                    <img
                      src={resolveHeroPortraitUrl(h.portraitRef, assetUrls)}
                      alt={h.name}
                      className="w-10 h-10 rounded-full border border-walnut-700 shrink-0 object-cover"
                    />
                    <div
                      className="flex-1 min-w-0 cursor-pointer"
                      onClick={() => !isReadOnly && setEditing({ kind: 'hero', existing: h })}
                    >
                      <div className="font-bold text-walnut-900 truncate">{h.name}</div>
                      <div className="text-[10px] text-walnut-700">
                        Age {h.currentAge} • {h.status}
                      </div>
                    </div>
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={() => {
                          updateToolOptions({ heroIdToPlace: h.id });
                          setActiveTool('hero');
                        }}
                        className="text-[9px] px-1.5 py-0.5 rounded border border-walnut-600/40 bg-parchment-100 hover:bg-parchment-200"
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
                    className="p-2 rounded border border-walnut-600/35 bg-parchment-50 hover:border-brass-600 cursor-pointer"
                  >
                    <div className="font-bold text-walnut-900">{d.kind}</div>
                    <div className="text-[10px] text-walnut-700 truncate">{d.status || d.notes}</div>
                  </div>
                ))}
              </EntitySection>

              {/* Chronicle Eras */}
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
                      className="p-2 rounded border border-walnut-600/35 bg-parchment-50 hover:border-brass-600 cursor-pointer"
                    >
                      <div className="font-bold text-walnut-900">
                        {era.name} (T{era.startTurn})
                      </div>
                      <div className="text-[10px] text-walnut-600 truncate">{era.description}</div>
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
                    className="p-2 rounded border border-walnut-600/35 bg-parchment-50 hover:border-brass-600 cursor-pointer"
                  >
                    <div className="font-bold text-walnut-900">{cdx.title}</div>
                    <div className="text-[10px] text-walnut-600">{cdx.category}</div>
                  </div>
                ))}
              </EntitySection>
            </>
          )}
        </div>
      </aside>

      {editing && (
        <EntityModals editing={editing} onClose={() => setEditing(null)} />
      )}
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
    <section className="space-y-1.5 pt-2 border-t border-walnut-600/25 first:border-t-0 first:pt-0">
      <div className="flex items-center justify-between">
        <div className="font-bold uppercase tracking-wider text-[10px] text-walnut-700 flex items-center gap-1.5">
          {icon}
          <span>{title}</span>
          <span className="text-walnut-500">({count})</span>
        </div>
        {onAdd && (
          <button
            type="button"
            onClick={onAdd}
            className="px-1.5 py-0.5 rounded border border-walnut-600/50 bg-parchment-50 hover:bg-parchment-200 text-[10px] font-semibold flex items-center gap-0.5"
          >
            <Plus className="w-3 h-3" /> Add
          </button>
        )}
      </div>
      {count === 0 ? (
        <div className="text-[10px] italic text-walnut-500 px-1">None yet.</div>
      ) : (
        <div className="space-y-1.5">{children}</div>
      )}
    </section>
  );
};
