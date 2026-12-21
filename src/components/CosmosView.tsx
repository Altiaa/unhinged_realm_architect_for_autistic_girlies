import React, { useState } from 'react';
import { Check, Compass, Edit3, Plus } from 'lucide-react';
import { getChildMaps, getWorldMaps } from '../core/atlasHierarchy';
import { resolveWorldAtTurn } from '../core/turnEngine';
import { useAtlasStore } from '../store/useAtlasStore';
import { FolioCornerFlourishes, FolioFleuronDivider } from './FolioPrimitives';

const GLOBE_TINTS = ['#CBB384', '#A6B7B5', '#B9A5B2', '#B7B892', '#C9A882', '#9DB0BF'];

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
    if (w) setNewName('');
  };

  return (
    <div className="relative w-full h-full overflow-y-auto parchment-scroll flex flex-col items-center justify-center p-6 parchment-surface">
      {/* 16th-Century Engraved Celestial Parchment Astrolabe */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="indigoWash" cx="50%" cy="50%" r="48%">
            <stop offset="0%" stopColor="#264059" stopOpacity="0.14" />
            <stop offset="55%" stopColor="#264059" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#264059" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Pale Prussian-indigo watercolor sky wash */}
        <circle cx="600" cy="360" r="360" fill="url(#indigoWash)" />
        {/* Concentric engraved astrolabe rings */}
        <circle cx="600" cy="360" r="300" fill="none" stroke="#5A4330" strokeOpacity="0.32" strokeWidth="1.2" />
        <circle cx="600" cy="360" r="286" fill="none" stroke="#A67C1E" strokeOpacity="0.28" strokeWidth="0.9" strokeDasharray="3 5" />
        <circle cx="600" cy="360" r="220" fill="none" stroke="#5A4330" strokeOpacity="0.28" strokeWidth="1" />
        <circle cx="600" cy="360" r="145" fill="none" stroke="#5A4330" strokeOpacity="0.2" strokeWidth="1" strokeDasharray="6 4" />
        {/* Meridian crosshairs & rhumb lines */}
        <line x1="180" y1="360" x2="1020" y2="360" stroke="#5A4330" strokeOpacity="0.22" strokeWidth="0.9" />
        <line x1="600" y1="40" x2="600" y2="680" stroke="#5A4330" strokeOpacity="0.22" strokeWidth="0.9" />
        <line x1="360" y1="120" x2="840" y2="600" stroke="#5A4330" strokeOpacity="0.1" strokeWidth="0.8" />
        <line x1="840" y1="120" x2="360" y2="600" stroke="#5A4330" strokeOpacity="0.1" strokeWidth="0.8" />
        {/* Tiny hand-inked constellation dots */}
        {Array.from({ length: 34 }).map((_, i) => {
          const sx = ((i * 211) % 1080) + 60;
          const sy = ((i * 157) % 620) + 50;
          return (
            <circle
              key={i}
              cx={sx}
              cy={sy}
              r={i % 6 === 0 ? 2.2 : 1.1}
              fill="#5A4330"
              fillOpacity={0.22 + ((i * 13) % 25) / 100}
            />
          );
        })}
      </svg>

      <div className="relative z-10 w-full max-w-4xl flex flex-col items-center gap-6">
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-ink-700 text-[11px] uppercase tracking-[0.26em]">
            <Compass className="w-4 h-4 text-brass-600" />
            <span>Celestial Astrolabe</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-ink-900 tracking-wide">
            Cosmos of {chronicle.title}
          </h2>
          <FolioFleuronDivider className="max-w-sm mx-auto" />
          <p className="text-xs sm:text-sm italic text-ink-700">
            Select an inked world globe to descend into its maps, or chart a new world (blank defaults to &ldquo;Unknown&rdquo;).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 w-full">
          {worlds.map((world, idx) => {
            const children = getChildMaps(resolved.state.atlas, world.id);
            const isEditing = editingId === world.id;
            const tint = GLOBE_TINTS[idx % GLOBE_TINTS.length];
            return (
              <div
                key={world.id}
                className="relative parchment-surface folio-frame rounded-[3px] p-4 shadow-parchment flex flex-col items-center gap-3 hover:shadow-decree transition"
              >
                <FolioCornerFlourishes />
                <button
                  type="button"
                  onClick={() => setActiveMapId(world.id)}
                  title={`Open ${world.name}`}
                  className="hover:scale-105 transition"
                >
                  <svg viewBox="0 0 100 100" className="w-24 h-24">
                    <circle cx="50" cy="50" r="46" fill="none" stroke="#A67C1E" strokeWidth="1" strokeDasharray="3 3" />
                    <circle cx="50" cy="50" r="40" fill={tint} stroke="#3D2C1E" strokeWidth="2" />
                    <ellipse cx="50" cy="50" rx="20" ry="40" fill="none" stroke="#5A4330" strokeWidth="0.9" strokeOpacity="0.65" />
                    <path d="M10 50 H90 M15 34 H85 M15 66 H85" stroke="#5A4330" strokeWidth="0.9" strokeOpacity="0.6" />
                    <path d="M26 38 Q40 28 50 40 T66 56 Q52 68 38 60 Z" fill="#6B7A57" fillOpacity="0.45" stroke="#3D2C1E" strokeWidth="1" />
                    <circle cx="50" cy="50" r="40" fill="none" stroke="#FAF3E3" strokeWidth="1" strokeOpacity="0.6" />
                  </svg>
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
                        className="folio-input px-2 py-1 text-sm rounded-[2px] w-36"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          renameMap(world.id, editValue);
                          setEditingId(null);
                        }}
                        className="p-1 rounded-[2px] bg-daisy-green text-parchment-50"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setActiveMapId(world.id)}
                        className="text-lg font-bold text-ink-900 hover:underline"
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
                          className="p-1 text-ink-600 hover:text-ink-900"
                          title="Rename world"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                  <div className="text-[11px] italic text-ink-700 mt-0.5">
                    World {idx + 1} • {children.length} linked {children.length === 1 ? 'region' : 'regions'} • {world.stamps.length} stamps
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveMapId(world.id)}
                  className="folio-ribbon-btn w-full py-1.5 rounded-[2px] text-xs font-bold tracking-wide"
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
            className="flex flex-wrap items-center justify-center gap-2.5 parchment-surface folio-card rounded-[3px] px-4 py-3 shadow-parchment"
          >
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder='New world name (blank = "Unknown")'
              className="folio-input px-3 py-1.5 rounded-[2px] text-xs w-72 sm:w-80"
            />
            <button
              type="submit"
              className="brass-btn inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[2px] text-xs font-bold"
            >
              <Plus className="w-4 h-4" />
              Chart New World
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
