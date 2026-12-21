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
  Route,
  Ruler,
  Shield,
  Stamp,
  Type,
  Undo2,
  Redo2,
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

const TOOLS: ReadonlyArray<{
  id: ActiveTool;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'select', label: 'Pan / Select', icon: MousePointer2 },
  { id: 'stamp', label: 'Tolkien Stamps', icon: Stamp },
  { id: 'river', label: 'River', icon: Waves },
  { id: 'road', label: 'Road', icon: Route },
  { id: 'ink', label: 'Freehand Ink', icon: PenTool },
  { id: 'cover_brush', label: 'Parchment Cover', icon: Paintbrush },
  { id: 'eraser', label: 'Eraser', icon: Eraser },
  { id: 'label', label: 'Map Label', icon: Type },
  { id: 'terrain', label: 'Terrain (8)', icon: Layers },
  { id: 'influence', label: 'Influence Stripes', icon: Shield },
  { id: 'danger', label: 'Danger Dots', icon: AlertTriangle },
  { id: 'ruler', label: 'Distance Ruler', icon: Ruler },
  { id: 'pin', label: 'POI Pin', icon: MapPin },
  { id: 'portal', label: 'Map Portal', icon: DoorOpen },
  { id: 'hero', label: 'Place Hero', icon: UserCircle2 },
  { id: 'diplomacy', label: 'Route Line', icon: Flag },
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

  return (
    <div className="relative flex h-full shrink-0 z-20">
      {/* Slim Vertical Icon Rail */}
      <aside className="w-12 sm:w-14 walnut-bar border-r flex flex-col items-center py-2 gap-1 overflow-y-auto parchment-scroll">
        <button
          type="button"
          onClick={() => setViewMode('cosmos')}
          className="w-9 h-9 rounded flex items-center justify-center text-brass-300 hover:bg-walnut-700 border border-brass-500/40 mb-1"
          title="Cosmos Multi-World Overview"
        >
          <Compass className="w-4 h-4" />
        </button>

        {TOOLS.map(({ id, label, icon: Icon }) => {
          const active = activeTool === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTool(id)}
              title={label}
              className={`w-9 h-9 rounded flex items-center justify-center transition ${
                active
                  ? 'bg-parchment-100 text-walnut-900 border border-brass-400 shadow-sm'
                  : 'text-parchment-200/85 hover:bg-walnut-700 hover:text-parchment-50'
              }`}
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}

        <div className="mt-auto pt-2 flex flex-col gap-1 border-t border-brass-500/30 w-9 items-center">
          <button
            type="button"
            onClick={undoAtlas}
            disabled={undoCount === 0}
            title="Undo cartography step"
            className="w-8 h-8 rounded flex items-center justify-center text-parchment-200 disabled:opacity-30 hover:bg-walnut-700"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={redoAtlas}
            disabled={redoCount === 0}
            title="Redo cartography step"
            className="w-8 h-8 rounded flex items-center justify-center text-parchment-200 disabled:opacity-30 hover:bg-walnut-700"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>

      {/* Contextual Floating Tool Drawer */}
      {activeTool !== 'select' && activeTool !== 'eraser' && activeTool !== 'ruler' && activeTool !== 'pin' && activeTool !== 'portal' && (
        <div className="w-56 parchment-surface border-r border-walnut-700 shadow-parchment p-2.5 overflow-y-auto parchment-scroll text-xs space-y-2.5">
          {activeTool === 'stamp' && (
            <>
              <div className="font-bold text-walnut-900 uppercase tracking-wider text-[11px]">
                Tolkien Ink Stamps
              </div>
              <div className="grid grid-cols-4 gap-1">
                {STAMP_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setStampCat(c.id)}
                    className={`py-1 px-1 rounded border text-[10px] font-semibold ${
                      stampCat === c.id
                        ? 'bg-walnut-800 text-parchment-100 border-brass-500'
                        : 'bg-parchment-50 text-walnut-700 border-walnut-600/40'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {TOLKIEN_STAMPS.filter((s) => s.category === stampCat).map((stamp) => {
                  const selected = toolOptions.stampKey === stamp.id;
                  return (
                    <button
                      key={stamp.id}
                      type="button"
                      onClick={() => updateToolOptions({ stampKey: stamp.id })}
                      title={stamp.name}
                      className={`p-1 rounded border flex flex-col items-center gap-0.5 ${
                        selected
                          ? 'bg-parchment-50 border-brass-600 ring-1 ring-brass-500'
                          : 'bg-parchment-100/70 border-walnut-600/30 hover:bg-parchment-50'
                      }`}
                    >
                      <img src={stampToDataUrl(stamp)} alt={stamp.name} className="w-9 h-9 object-contain" />
                      <span className="text-[9px] leading-tight text-walnut-800 truncate w-full text-center">
                        {stamp.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {customStamps.length > 0 && (
                <div className="pt-2 border-t border-walnut-600/30">
                  <div className="font-bold text-walnut-800 text-[10px] uppercase mb-1">
                    Custom Imported Drawings
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {customStamps.map((cs) => {
                      const key = `custom:${cs.id}`;
                      const url = assetUrls[cs.assetHash];
                      return (
                        <button
                          key={cs.id}
                          type="button"
                          onClick={() => updateToolOptions({ stampKey: key })}
                          title={cs.name}
                          className={`p-1 rounded border flex flex-col items-center gap-0.5 ${
                            toolOptions.stampKey === key
                              ? 'bg-parchment-50 border-brass-600 ring-1 ring-brass-500'
                              : 'bg-parchment-100 border-walnut-600/30'
                          }`}
                        >
                          {url && <img src={url} alt={cs.name} className="w-9 h-9 object-contain" />}
                          <span className="text-[9px] truncate w-full text-center">{cs.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <label className="block pt-1 border-t border-walnut-600/30">
                <span className="text-[11px] text-walnut-700">
                  Scale: {toolOptions.stampScale.toFixed(1)}×
                </span>
                <input
                  type="range"
                  min={0.3}
                  max={3.5}
                  step={0.1}
                  value={toolOptions.stampScale}
                  onChange={(e) => updateToolOptions({ stampScale: Number(e.target.value) })}
                  className="w-full accent-walnut-800"
                />
              </label>
              <p className="text-[10px] text-walnut-600">Tap/click anywhere on the parchment to stamp.</p>
            </>
          )}

          {(activeTool === 'river' || activeTool === 'road' || activeTool === 'ink' || activeTool === 'cover_brush') && (
            <>
              <div className="font-bold text-walnut-900 uppercase tracking-wider text-[11px]">
                {activeTool === 'cover_brush' ? 'Parchment Cover Brush' : `${activeTool} Brush`}
              </div>
              <label className="block">
                <span className="text-[11px] text-walnut-700">
                  Stroke Width: {toolOptions.strokeWidth}px
                </span>
                <input
                  type="range"
                  min={1}
                  max={40}
                  step={1}
                  value={toolOptions.strokeWidth}
                  onChange={(e) => updateToolOptions({ strokeWidth: Number(e.target.value) })}
                  className="w-full accent-walnut-800"
                />
              </label>
              <p className="text-[10px] text-walnut-600">
                {activeTool === 'cover_brush'
                  ? 'Paints warm parchment tone over imported map ink.'
                  : 'Click and drag across the map to draw.'}
              </p>
            </>
          )}

          {activeTool === 'label' && (
            <>
              <div className="font-bold text-walnut-900 uppercase tracking-wider text-[11px]">
                Map Label Tier
              </div>
              {(['continent', 'region', 'landmark'] as LabelTier[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => updateToolOptions({ labelTier: tier })}
                  className={`w-full text-left px-2.5 py-1.5 rounded border capitalize ${
                    toolOptions.labelTier === tier
                      ? 'bg-walnut-800 text-parchment-100 border-brass-500'
                      : 'bg-parchment-50 text-walnut-900 border-walnut-600/30'
                  }`}
                >
                  {tier} Label
                </button>
              ))}
              <p className="text-[10px] text-walnut-600">Click the map to place text.</p>
            </>
          )}

          {activeTool === 'terrain' && (
            <>
              <div className="font-bold text-walnut-900 uppercase tracking-wider text-[11px]">
                Terrain Type (8)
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
                      className={`px-2 py-1.5 rounded border flex items-center gap-1.5 text-[11px] ${
                        active
                          ? 'bg-walnut-800 text-parchment-100 border-brass-500'
                          : 'bg-parchment-50 text-walnut-900 border-walnut-600/30'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-sm border border-walnut-900/40 shrink-0"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span className="truncate">{t}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-walnut-600">
                Click corners on map; double-click or press Enter to close polygon.
              </p>
            </>
          )}

          {activeTool === 'influence' && (
            <>
              <div className="font-bold text-walnut-900 uppercase tracking-wider text-[11px]">
                Influence Zone
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(['kingdom', 'religion', 'language'] as InfluenceEntityKind[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() =>
                      updateToolOptions({ influenceEntityKind: k, influenceEntityId: null })
                    }
                    className={`py-1 rounded border text-[10px] capitalize font-semibold ${
                      toolOptions.influenceEntityKind === k
                        ? 'bg-walnut-800 text-parchment-100 border-brass-500'
                        : 'bg-parchment-50 text-walnut-800 border-walnut-600/30'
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
                  className={`py-1 px-2 rounded border text-[10px] font-semibold ${
                    toolOptions.influenceControl === 'core'
                      ? 'bg-walnut-800 text-parchment-100 border-brass-500'
                      : 'bg-parchment-50 border-walnut-600/30'
                  }`}
                >
                  Core Wash
                </button>
                <button
                  type="button"
                  onClick={() => updateToolOptions({ influenceControl: 'contested' })}
                  className={`py-1 px-2 rounded border text-[10px] font-semibold ${
                    toolOptions.influenceControl === 'contested'
                      ? 'bg-walnut-800 text-parchment-100 border-brass-500'
                      : 'bg-parchment-50 border-walnut-600/30'
                  }`}
                >
                  45° Stripes
                </button>
              </div>
              {influenceEntities.length === 0 ? (
                <p className="text-[11px] text-amber-900 bg-amber-100/70 border border-amber-700/30 rounded p-2">
                  Create a {toolOptions.influenceEntityKind} in the right Worldbuilding panel first.
                </p>
              ) : (
                <div className="space-y-1">
                  {influenceEntities.map((ent) => (
                    <button
                      key={ent.id}
                      type="button"
                      onClick={() => updateToolOptions({ influenceEntityId: ent.id })}
                      className={`w-full px-2 py-1.5 rounded border flex items-center gap-2 ${
                        toolOptions.influenceEntityId === ent.id
                          ? 'bg-walnut-800 text-parchment-100 border-brass-500'
                          : 'bg-parchment-50 text-walnut-900 border-walnut-600/30'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-walnut-900/40 shrink-0"
                        style={{ backgroundColor: ent.color }}
                      />
                      <span className="truncate">{ent.name}</span>
                    </button>
                  ))}
                </div>
              )}
              <p className="text-[10px] text-walnut-600">
                Click corners around region; double-click or press Enter to seal border.
              </p>
            </>
          )}

          {activeTool === 'danger' && (
            <>
              <div className="font-bold text-walnut-900 uppercase tracking-wider text-[11px]">
                Future Danger Zone
              </div>
              <input
                type="text"
                value={toolOptions.dangerName}
                onChange={(e) => updateToolOptions({ dangerName: e.target.value })}
                placeholder="Hazard name (e.g. Ashen Vent)"
                className="w-full px-2 py-1 rounded border border-walnut-600/50 bg-parchment-50 text-xs"
              />
              <div className="grid grid-cols-2 gap-1">
                {DANGER_LIST.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => updateToolOptions({ dangerCategory: cat })}
                    className={`px-2 py-1 rounded border text-[10px] flex items-center gap-1 ${
                      toolOptions.dangerCategory === cat
                        ? 'bg-walnut-800 text-parchment-100 border-brass-500'
                        : 'bg-parchment-50 text-walnut-900 border-walnut-600/30'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-walnut-900/40"
                      style={{ backgroundColor: DANGER_META[cat].border }}
                    />
                    {cat}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-walnut-600">
                Renders with light stippled dots. Double-click or press Enter to finish.
              </p>
            </>
          )}

          {activeTool === 'hero' && (
            <>
              <div className="font-bold text-walnut-900 uppercase tracking-wider text-[11px]">
                Place Hero Token
              </div>
              {heroes.length === 0 ? (
                <p className="text-[11px] text-amber-900 bg-amber-100/70 border border-amber-700/30 rounded p-2">
                  Create a Hero in the Worldbuilding panel first.
                </p>
              ) : (
                <div className="space-y-1">
                  {heroes.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => updateToolOptions({ heroIdToPlace: h.id })}
                      className={`w-full text-left px-2 py-1.5 rounded border ${
                        toolOptions.heroIdToPlace === h.id
                          ? 'bg-walnut-800 text-parchment-100 border-brass-500'
                          : 'bg-parchment-50 text-walnut-900 border-walnut-600/30'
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
              <div className="font-bold text-walnut-900 uppercase tracking-wider text-[11px]">
                Draw Diplomacy / Trade Line
              </div>
              {routes.length === 0 ? (
                <p className="text-[11px] text-amber-900 bg-amber-100/70 border border-amber-700/30 rounded p-2">
                  Create a Diplomacy or Trade Route entry in the Worldbuilding panel first.
                </p>
              ) : (
                <div className="space-y-1">
                  {routes.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => updateToolOptions({ diplomacyIdToDraw: r.id })}
                      className={`w-full text-left px-2 py-1.5 rounded border ${
                        toolOptions.diplomacyIdToDraw === r.id
                          ? 'bg-walnut-800 text-parchment-100 border-brass-500'
                          : 'bg-parchment-50 text-walnut-900 border-walnut-600/30'
                      }`}
                    >
                      {r.kind}: {r.status || 'Active'}
                    </button>
                  ))}
                </div>
              )}
              <p className="text-[10px] text-walnut-600">
                Click route waypoints; double-click or press Enter to save line.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
};
