import React from 'react';
import {
  AlertTriangle,
  Compass,
  DoorOpen,
  Eraser,
  Flag,
  Layers,
  MapPin,
  MousePointer2,
  Paintbrush,
  PenTool,
  Redo2,
  Route,
  Ruler,
  Shield,
  Stamp,
  Type,
  Undo2,
  UserCircle2,
  Waves,
} from 'lucide-react';
import { TOLKIEN_STAMPS, stampToDataUrl, type StampCategory } from '../assets/tolkienStamps';
import { DANGER_META, TERRAIN_META } from '../canvas/overlayPatterns';
import type {
  ActiveTool,
  DangerCategory,
  InfluenceEntityKind,
  LabelTier,
  TerrainType,
} from '../core/types';
import { useAtlasStore } from '../store/useAtlasStore';
import { FolioSlider } from './FolioPrimitives';

const TOOL_GROUPS: ReadonlyArray<
  ReadonlyArray<{
    id: ActiveTool;
    label: string;
    icon: React.FC<{ className?: string }>;
  }>
> = [
  [
    { id: 'select', label: 'Pan / Select', icon: MousePointer2 },
    { id: 'ruler', label: 'Brass Dividers Ruler', icon: Ruler },
  ],
  [
    { id: 'stamp', label: 'Tolkien Ink Stamps', icon: Stamp },
    { id: 'river', label: 'River Ink', icon: Waves },
    { id: 'road', label: 'Road Dash', icon: Route },
    { id: 'ink', label: 'Freehand Quill Ink', icon: PenTool },
    { id: 'cover_brush', label: 'Parchment Cover', icon: Paintbrush },
    { id: 'eraser', label: 'Eraser', icon: Eraser },
    { id: 'label', label: 'Map Label', icon: Type },
  ],
  [
    { id: 'terrain', label: 'Terrain (8 Types)', icon: Layers },
    { id: 'influence', label: 'Influence Stripes', icon: Shield },
    { id: 'danger', label: 'Danger Dots', icon: AlertTriangle },
  ],
  [
    { id: 'pin', label: 'Wax POI Pin', icon: MapPin },
    { id: 'portal', label: 'Map Portal', icon: DoorOpen },
    { id: 'hero', label: 'Place Hero', icon: UserCircle2 },
    { id: 'diplomacy', label: 'Diplomacy / Trade Line', icon: Flag },
  ],
];

const STAMP_CATEGORIES: ReadonlyArray<{ id: StampCategory; label: string }> = [
  { id: 'landforms', label: 'Peaks' },
  { id: 'flora', label: 'Flora' },
  { id: 'water', label: 'Water' },
  { id: 'civilization', label: 'Realms' },
];

const TERRAIN_LIST: TerrainType[] = [
  'Mountain',
  'Plains',
  'Swamp',
  'Desert',
  'Forest',
  'Jungle',
  'River',
  'Ocean',
];

const DANGER_LIST: DangerCategory[] = [
  'Volcano',
  'Flood',
  'Blight',
  'Monster',
  'Seismic',
  'Arcane',
  'Custom',
];

export const ToolRail: React.FC = () => {
  const activeTool = useAtlasStore((s) => s.activeTool);
  const setActiveTool = useAtlasStore((s) => s.setActiveTool);
  const toolOptions = useAtlasStore((s) => s.toolOptions);
  const updateToolOptions = useAtlasStore((s) => s.updateToolOptions);
  const chronicle = useAtlasStore((s) => s.chronicle);
  const assetUrls = useAtlasStore((s) => s.assetUrls);
  const undoAtlas = useAtlasStore((s) => s.undoAtlas);
  const redoAtlas = useAtlasStore((s) => s.redoAtlas);
  const undoCount = useAtlasStore((s) => s.undoStack.length);
  const redoCount = useAtlasStore((s) => s.redoStack.length);
  const setViewMode = useAtlasStore((s) => s.setViewMode);

  const [stampCat, setStampCat] = React.useState<StampCategory>('landforms');

  const kingdoms = Object.values(chronicle?.entities.kingdoms ?? {});
  const religions = Object.values(chronicle?.entities.religions ?? {});
  const languages = Object.values(chronicle?.entities.languages ?? {});
  const heroes = Object.values(chronicle?.entities.heroes ?? {});
  const routes = Object.values(chronicle?.entities.diplomacy ?? {});
  const customStamps = Object.values(chronicle?.entities.customStamps ?? {});

  const influenceEntities =
    toolOptions.influenceEntityKind === 'kingdom'
      ? kingdoms
      : toolOptions.influenceEntityKind === 'religion'
        ? religions
        : languages;

  const showDrawer =
    activeTool !== 'select' &&
    activeTool !== 'eraser' &&
    activeTool !== 'ruler' &&
    activeTool !== 'pin' &&
    activeTool !== 'portal';

  return (
    <div className="relative flex h-full shrink-0 z-20">
      {/* Left Parchment Margin Icon Column */}
      <aside className="w-12 sm:w-14 parchment-surface folio-rule-r flex flex-col items-center py-2.5 gap-1.5 overflow-y-auto parchment-scroll">
        <button
          type="button"
          onClick={() => setViewMode('cosmos')}
          className="w-9 h-9 rounded-full flex items-center justify-center text-brass-600 hover:bg-parchment-300/60 border border-ink-700/40 mb-1"
          title="Cosmos Multi-World Astrolabe"
        >
          <Compass className="w-4 h-4" />
        </button>

        {TOOL_GROUPS.map((group, gIdx) => (
          <React.Fragment key={gIdx}>
            {gIdx > 0 && <div className="w-6 border-t border-ink-700/30 my-0.5" />}
            {group.map(({ id, label, icon: Icon }) => {
              const active = activeTool === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTool(id)}
                  title={label}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
                    active
                      ? 'folio-active-ring text-pigment-carmine bg-parchment-50/75'
                      : 'text-ink-800 hover:bg-parchment-300/50 hover:text-ink-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </React.Fragment>
        ))}

        <div className="mt-auto pt-2 flex flex-col gap-1 border-t border-ink-700/30 w-8 items-center">
          <button
            type="button"
            onClick={undoAtlas}
            disabled={undoCount === 0}
            title="Undo cartography step"
            className="w-8 h-8 rounded flex items-center justify-center text-ink-800 disabled:opacity-30 hover:bg-parchment-300/55"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={redoAtlas}
            disabled={redoCount === 0}
            title="Redo cartography step"
            className="w-8 h-8 rounded flex items-center justify-center text-ink-800 disabled:opacity-30 hover:bg-parchment-300/55"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>

      {/* Pinned Sunlit Parchment Contextual Sheet (wider 2-col stamp layout — zero truncation!) */}
      {showDrawer && (
        <div className="w-60 parchment-surface folio-rule-r shadow-parchment p-3 overflow-y-auto parchment-scroll text-xs space-y-3">
          {activeTool === 'stamp' && (
            <>
              <div className="font-bold text-ink-900 uppercase tracking-wider text-[11px] border-b border-ink-700/30 pb-1">
                Tolkien Ink Stamps
              </div>
              <div className="grid grid-cols-4 gap-1">
                {STAMP_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setStampCat(c.id)}
                    className={`py-1 px-1 rounded-[2px] border text-[10px] font-semibold ${
                      stampCat === c.id
                        ? 'bg-ink-900 text-parchment-50 border-ink-900'
                        : 'folio-ribbon-btn'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {TOLKIEN_STAMPS.filter((s) => s.category === stampCat).map((stamp) => {
                  const selected = toolOptions.stampKey === stamp.id;
                  return (
                    <button
                      key={stamp.id}
                      type="button"
                      onClick={() => updateToolOptions({ stampKey: stamp.id })}
                      title={stamp.name}
                      className={`p-1.5 rounded-[2px] flex flex-col items-center gap-1 transition ${
                        selected
                          ? 'folio-card ring-2 ring-pigment-carmine bg-parchment-50/90'
                          : 'folio-card hover:bg-parchment-50/80'
                      }`}
                    >
                      <img
                        src={stampToDataUrl(stamp)}
                        alt={stamp.name}
                        className="w-11 h-11 object-contain mix-blend-multiply"
                      />
                      <span className="text-[10px] leading-tight text-ink-900 text-center font-medium">
                        {stamp.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {customStamps.length > 0 && (
                <div className="pt-2 border-t border-ink-700/25">
                  <div className="font-bold text-ink-800 text-[10px] uppercase mb-1.5">
                    Custom Imported Drawings
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {customStamps.map((cs) => {
                      const key = `custom:${cs.id}`;
                      const url = assetUrls[cs.assetHash];
                      return (
                        <button
                          key={cs.id}
                          type="button"
                          onClick={() => updateToolOptions({ stampKey: key })}
                          title={cs.name}
                          className={`p-1.5 rounded-[2px] folio-card flex flex-col items-center gap-1 ${
                            toolOptions.stampKey === key ? 'ring-2 ring-pigment-carmine' : ''
                          }`}
                        >
                          {url && (
                            <img
                              src={url}
                              alt={cs.name}
                              className="w-11 h-11 object-contain mix-blend-multiply"
                            />
                          )}
                          <span className="text-[10px] leading-tight text-center">{cs.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-ink-700/25">
                <FolioSlider
                  label="Stamp Scale"
                  valueText={`${toolOptions.stampScale.toFixed(1)}×`}
                  min={0.3}
                  max={3.5}
                  step={0.1}
                  value={toolOptions.stampScale}
                  onChange={(v) => updateToolOptions({ stampScale: v })}
                />
              </div>
              <p className="text-[10px] italic text-ink-700">
                Click anywhere on the parchment to stamp with ink fusion.
              </p>
            </>
          )}

          {(activeTool === 'river' ||
            activeTool === 'road' ||
            activeTool === 'ink' ||
            activeTool === 'cover_brush') && (
            <>
              <div className="font-bold text-ink-900 uppercase tracking-wider text-[11px] border-b border-ink-700/30 pb-1">
                {activeTool === 'cover_brush' ? 'Parchment Cover Brush' : `${activeTool} Quill`}
              </div>
              <FolioSlider
                label="Stroke Width"
                valueText={`${toolOptions.strokeWidth}px`}
                min={1}
                max={40}
                step={1}
                value={toolOptions.strokeWidth}
                onChange={(v) => updateToolOptions({ strokeWidth: v })}
              />
              <p className="text-[10px] italic text-ink-700">
                {activeTool === 'cover_brush'
                  ? 'Paints sunlit parchment over imported sketch marks.'
                  : 'Click and drag across the parchment to draw.'}
              </p>
            </>
          )}

          {activeTool === 'label' && (
            <>
              <div className="font-bold text-ink-900 uppercase tracking-wider text-[11px] border-b border-ink-700/30 pb-1">
                Map Label Tier
              </div>
              {(['continent', 'region', 'landmark'] as LabelTier[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => updateToolOptions({ labelTier: tier })}
                  className={`w-full text-left px-2.5 py-1.5 rounded-[2px] capitalize font-semibold ${
                    toolOptions.labelTier === tier
                      ? 'bg-ink-900 text-parchment-50'
                      : 'folio-ribbon-btn'
                  }`}
                >
                  {tier} Label
                </button>
              ))}
              <p className="text-[10px] italic text-ink-700">Click the map to letter text.</p>
            </>
          )}

          {activeTool === 'terrain' && (
            <>
              <div className="font-bold text-ink-900 uppercase tracking-wider text-[11px] border-b border-ink-700/30 pb-1">
                Terrain Wash (8 Types)
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {TERRAIN_LIST.map((t) => {
                  const meta = TERRAIN_META[t];
                  const active = toolOptions.terrainType === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => updateToolOptions({ terrainType: t })}
                      className={`px-2 py-1.5 rounded-[2px] flex items-center gap-1.5 text-[11px] font-medium ${
                        active ? 'bg-ink-900 text-parchment-50' : 'folio-ribbon-btn'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-sm border border-ink-900/40 shrink-0"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span>{t}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] italic text-ink-700">
                Click corners; double-click or press Enter to seal wash.
              </p>
            </>
          )}

          {activeTool === 'influence' && (
            <>
              <div className="font-bold text-ink-900 uppercase tracking-wider text-[11px] border-b border-ink-700/30 pb-1">
                Influence Watercolor
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(['kingdom', 'religion', 'language'] as InfluenceEntityKind[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() =>
                      updateToolOptions({ influenceEntityKind: k, influenceEntityId: null })
                    }
                    className={`py-1 rounded-[2px] text-[10px] capitalize font-semibold ${
                      toolOptions.influenceEntityKind === k
                        ? 'bg-ink-900 text-parchment-50'
                        : 'folio-ribbon-btn'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => updateToolOptions({ influenceControl: 'core' })}
                  className={`py-1 px-2 rounded-[2px] text-[10px] font-semibold ${
                    toolOptions.influenceControl === 'core'
                      ? 'bg-ink-900 text-parchment-50'
                      : 'folio-ribbon-btn'
                  }`}
                >
                  Core Wash
                </button>
                <button
                  type="button"
                  onClick={() => updateToolOptions({ influenceControl: 'contested' })}
                  className={`py-1 px-2 rounded-[2px] text-[10px] font-semibold ${
                    toolOptions.influenceControl === 'contested'
                      ? 'bg-ink-900 text-parchment-50'
                      : 'folio-ribbon-btn'
                  }`}
                >
                  45° Hatched
                </button>
              </div>
              {influenceEntities.length === 0 ? (
                <p className="text-[11px] italic text-ink-700 folio-card p-2">
                  Add a {toolOptions.influenceEntityKind} in the Realm Codex first.
                </p>
              ) : (
                <div className="space-y-1">
                  {influenceEntities.map((ent) => (
                    <button
                      key={ent.id}
                      type="button"
                      onClick={() => updateToolOptions({ influenceEntityId: ent.id })}
                      className={`w-full px-2 py-1.5 rounded-[2px] flex items-center gap-2 ${
                        toolOptions.influenceEntityId === ent.id
                          ? 'bg-ink-900 text-parchment-50'
                          : 'folio-ribbon-btn'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-ink-900/40 shrink-0"
                        style={{ backgroundColor: ent.color }}
                      />
                      <span className="truncate">{ent.name}</span>
                    </button>
                  ))}
                </div>
              )}
              <p className="text-[10px] italic text-ink-700">
                Click corners; double-click or press Enter to seal border.
              </p>
            </>
          )}

          {activeTool === 'danger' && (
            <>
              <div className="font-bold text-ink-900 uppercase tracking-wider text-[11px] border-b border-ink-700/30 pb-1">
                Future Danger Zone
              </div>
              <input
                type="text"
                value={toolOptions.dangerName}
                onChange={(e) => updateToolOptions({ dangerName: e.target.value })}
                placeholder="Hazard name (e.g. Ashen Vent)"
                className="folio-input w-full px-2 py-1 rounded-[2px] text-xs"
              />
              <div className="grid grid-cols-2 gap-1">
                {DANGER_LIST.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => updateToolOptions({ dangerCategory: cat })}
                    className={`px-2 py-1 rounded-[2px] text-[10px] flex items-center gap-1 font-medium ${
                      toolOptions.dangerCategory === cat
                        ? 'bg-ink-900 text-parchment-50'
                        : 'folio-ribbon-btn'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-ink-900/40"
                      style={{ backgroundColor: DANGER_META[cat].border }}
                    />
                    {cat}
                  </button>
                ))}
              </div>
              <p className="text-[10px] italic text-ink-700">
                Hand-stippled ink dots over soft wash. Double-click to close.
              </p>
            </>
          )}

          {activeTool === 'hero' && (
            <>
              <div className="font-bold text-ink-900 uppercase tracking-wider text-[11px] border-b border-ink-700/30 pb-1">
                Place Hero Medallion
              </div>
              {heroes.length === 0 ? (
                <p className="text-[11px] italic text-ink-700 folio-card p-2">
                  Add a Hero in the Realm Codex first.
                </p>
              ) : (
                <div className="space-y-1">
                  {heroes.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => updateToolOptions({ heroIdToPlace: h.id })}
                      className={`w-full text-left px-2 py-1.5 rounded-[2px] ${
                        toolOptions.heroIdToPlace === h.id
                          ? 'bg-ink-900 text-parchment-50'
                          : 'folio-ribbon-btn'
                      }`}
                    >
                      {h.name} ({h.currentAge}y)
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTool === 'diplomacy' && (
            <>
              <div className="font-bold text-ink-900 uppercase tracking-wider text-[11px] border-b border-ink-700/30 pb-1">
                Diplomacy / Trade Route
              </div>
              {routes.length === 0 ? (
                <p className="text-[11px] italic text-ink-700 folio-card p-2">
                  Add a Diplomacy or Trade Route in the Realm Codex first.
                </p>
              ) : (
                <div className="space-y-1">
                  {routes.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => updateToolOptions({ diplomacyIdToDraw: r.id })}
                      className={`w-full text-left px-2 py-1.5 rounded-[2px] ${
                        toolOptions.diplomacyIdToDraw === r.id
                          ? 'bg-ink-900 text-parchment-50'
                          : 'folio-ribbon-btn'
                      }`}
                    >
                      {r.kind}: {r.status || 'Active'}
                    </button>
                  ))}
                </div>
              )}
              <p className="text-[10px] italic text-ink-700">
                Click waypoints; double-click or press Enter to save line.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
};
