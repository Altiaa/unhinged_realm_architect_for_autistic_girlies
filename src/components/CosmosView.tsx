import React, { useState } from 'react';
import { Globe, Plus, Compass, Edit3, Check } from 'lucide-react';
import { getChildMaps, getWorldMaps } from '../core/atlasHierarchy';
import { resolveWorldAtTurn } from '../core/turnEngine';
import { useAtlasStore } from '../store/useAtlasStore';

export const CosmosView: React.FC = () => {
  const chronicle = useAtlasStore((s) => s.chronicle);
  const viewingTurnNumber = useAtlasStore((s) => s.viewingTurnNumber);
  const setActiveMapId = useAtlasStore((s) => s.setActiveMapId);
  const createNewWorld = useAtlasStore((s) => s.createNewWorld);
  const renameMap = useAtlasStore((s) => s.renameMap);

  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  if (!chronicle) return null;
  const resolved = resolveWorldAtTurn(chronicle, viewingTurnNumber);
  const worlds = getWorldMaps(resolved.state.atlas);

  const handleCreateWorld = (e: React.FormEvent) => {
    e.preventDefault();
    const w = createNewWorld(newName.trim() || 'Unknown');
    if (w) {
      setNewName('');
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col items-center justify-center p-6 bg-[#1C1A24]">
      {/* Subtle celestial starfield SVG */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none opacity-60"
        viewBox="0 0 1200 700"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="cosmosGlow" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#3B314C" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#14131B" stopOpacity="0.95" />
          </radialGradient>
        </defs>
        <rect width="1200" height="700" fill="url(#cosmosGlow)" />
        <circle cx="600" cy="350" r="240" fill="none" stroke="#D4A838" strokeOpacity="0.18" strokeDasharray="4 6" />
        <circle cx="600" cy="350" r="360" fill="none" stroke="#D4A838" strokeOpacity="0.1" />
        <line x1="120" y1="350" x2="1080" y2="350" stroke="#D4A838" strokeOpacity="0.1" />
        <line x1="600" y1="60" x2="600" y2="640" stroke="#D4A838" strokeOpacity="0.1" />
        {Array.from({ length: 48 }).map((_, i) => {
          const sx = ((i * 197) % 1180) + 10;
          const sy = ((i * 313) % 680) + 10;
          return (
            <circle
              key={i}
              cx={sx}
              cy={sy}
              r={i % 5 === 0 ? 2 : 1}
              fill="#F3E7CC"
              fillOpacity={0.25 + ((i * 17) % 60) / 100}
            />
          );
        })}
      </svg>

      <div className="relative z-10 w-full max-w-4xl flex flex-col items-center gap-6">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 text-brass-300 text-xs uppercase tracking-[0.25em] mb-1">
            <Compass className="w-4 h-4" />
            <span>Celestial Atlas Overview</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-parchment-100 tracking-wide">
            Cosmos of {chronicle.title}
          </h2>
          <p className="text-sm text-parchment-300/80 mt-1">
            Select a world medallion to descend into its maps, or chart a new world (defaults to “Unknown”).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 w-full">
          {worlds.map((world, idx) => {
            const children = getChildMaps(resolved.state.atlas, world.id);
            const isEditing = editingId === world.id;
            return (
              <div
                key={world.id}
                className="group relative parchment-surface border-2 border-brass-500/80 rounded-xl p-4 shadow-parchment flex flex-col items-center gap-3 hover:border-brass-300 transition"
              >
                <button
                  type="button"
                  onClick={() => setActiveMapId(world.id)}
                  className="w-24 h-24 rounded-full border-2 border-walnut-700 bg-gradient-to-br from-[#D9C79B] via-[#C1A875] to-[#7D8C78] shadow-inner flex items-center justify-center hover:scale-105 transition"
                  title={`Open ${world.name}`}
                >
                  <Globe className="w-11 h-11 text-walnut-900 opacity-85" />
                </button>

                <div className="w-full text-center">
                  {isEditing ? (
                    <div className="flex items-center gap-1 justify-center">
                      <input
                        autoFocus
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            renameMap(world.id, editValue);
                            setEditingId(null);
                          }
                        }}
                        className="px-2 py-1 text-sm border border-walnut-600 rounded bg-parchment-50 text-walnut-900 w-36"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          renameMap(world.id, editValue);
                          setEditingId(null);
                        }}
                        className="p-1 rounded bg-daisy-green text-parchment-50"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setActiveMapId(world.id)}
                        className="text-lg font-bold text-walnut-900 hover:underline"
                      >
                        {world.name}
                      </button>
                      {!resolved.isHistorical && chronicle.lockState === 'unlocked' && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(world.id);
                            setEditValue(world.name);
                          }}
                          className="p-1 text-walnut-600 hover:text-walnut-900"
                          title="Rename world"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                  <div className="text-xs text-walnut-600 mt-0.5">
                    World {idx + 1} • {children.length} linked {children.length === 1 ? 'region' : 'regions'} • {world.stamps.length} stamps
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveMapId(world.id)}
                  className="brass-btn w-full py-1.5 rounded-md text-sm font-semibold"
                >
                  Enter World
                </button>
              </div>
            );
          })}
        </div>

        {!resolved.isHistorical && chronicle.lockState === 'unlocked' && (
          <form
            onSubmit={handleCreateWorld}
            className="flex flex-wrap items-center justify-center gap-2 bg-walnut-800/90 border border-brass-500/60 rounded-lg p-3"
          >
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder='New world name (blank = "Unknown")'
              className="px-3 py-1.5 rounded border border-walnut-600 bg-parchment-50 text-sm text-walnut-900 w-64"
            />
            <button
              type="submit"
              className="brass-btn inline-flex items-center gap-1.5 px-4 py-1.5 rounded text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Create World
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
