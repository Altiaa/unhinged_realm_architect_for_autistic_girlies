import { create } from 'zustand';
import {
  addChildMapWithPortal,
  addWorldToAtlas,
  linkPortalBetweenMaps,
  makeId,
} from '../core/atlasHierarchy';
import {
  DESK_TILT_DEG,
  clampTiltDeg,
  normalizeRotationDeg,
} from '../core/cameraTransform';
import {
  exportChronicleBundle,
  inspectAndImportChronicle,
  type ImportInspectionResult,
} from '../core/chronicleCodec';
import { createDistanceGrid } from '../core/distanceGrid';
import {
  createNewChronicle,
  deepClone,
  resolveWorldAtTurn,
  sealCurrentTurn,
} from '../core/turnEngine';
import {
  applyTurnAction,
  diffRuleSettings,
  evaluateTurnAction,
} from '../core/turnRules';
import type {
  ActiveTool,
  AssetRecord,
  AtlasState,
  BlendMode,
  CalendarPerspective,
  Chronicle,
  ChronicleEra,
  ChronicleSummary,
  CodexEntry,
  DangerCategory,
  DangerZone,
  DiplomacyRoute,
  DistanceGrid,
  Hero,
  InfluenceControl,
  InfluenceEntityKind,
  InfluencePolygon,
  Kingdom,
  LabelTier,
  Language,
  LayerOpacity,
  LayerVisibility,
  MapLabel,
  MapNode,
  MapPath,
  MapStamp,
  PlacedImage,
  PlayMode,
  PlayerProfile,
  PoiPin,
  Point2D,
  Religion,
  TerrainPolygon,
  TerrainType,
  TurnAction,
  TurnRuleSettings,
} from '../core/types';
import { getActivePlatformAdapter } from '../platform/adapter';
import {
  cloneChronicleAsCopy,
  deleteChronicle as dbDeleteChronicle,
  getAssetBytes,
  getAssetDataUrl,
  getLastChronicleId,
  listChronicleSummaries,
  loadChronicle,
  putAssetBytes,
  saveChronicle,
  storeUploadedImageAsset,
} from '../storage/chronicleDb';

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  rotationDeg: number;
  tiltDeg: number;
}

export interface ToolOptions {
  stampKey: string;
  stampScale: number;
  terrainType: TerrainType;
  influenceEntityKind: InfluenceEntityKind;
  influenceEntityId: string | null;
  influenceControl: InfluenceControl;
  dangerCategory: DangerCategory;
  dangerName: string;
  labelTier: LabelTier;
  strokeWidth: number;
  heroIdToPlace: string | null;
  diplomacyIdToDraw: string | null;
}

export interface ToastNotice {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

export interface ModalState {
  sealOpen: boolean;
  importOpen: boolean;
  setupOpen: boolean;
  profileOpen: boolean;
  settingsOpen: boolean;
  campaignsOpen: boolean;
  secondDrawingFile: File | null;
  pendingImport: ImportInspectionResult | null;
}

export interface AtlasStoreState {
  hydrated: boolean;
  chronicleSummaries: ChronicleSummary[];
  chronicle: Chronicle | null;
  assetUrls: Record<string, string>;
  activeMapId: string | null;
  viewMode: 'map' | 'cosmos';
  camera: CameraState;
  activeTool: ActiveTool;
  toolOptions: ToolOptions;
  layerVisibility: LayerVisibility;
  layerOpacity: LayerOpacity;
  calendarPerspective: CalendarPerspective;
  viewingTurnNumber: number | null;
  focusedPinId: string | null;
  rulerPoints: Point2D[];
  sidePanelOpen: boolean;
  sidePanelTab: 'filters' | 'world';
  chronicleBarExpanded: boolean;
  undoStack: AtlasState[];
  redoStack: AtlasState[];
  toast: ToastNotice | null;
  modals: ModalState;

  // Boot & Campaigns
  hydrate: () => Promise<void>;
  createChronicle: (opts: {
    title: string;
    playMode: PlayMode;
    ruleSettings: TurnRuleSettings;
    firstPlayerName: string;
    firstPlayerColor: string;
    firstPlayerIsDaisy: boolean;
    initialWorldName: string;
    baseMapFile?: File | null;
  }) => Promise<void>;
  switchChronicle: (id: string) => Promise<void>;
  removeChronicle: (id: string) => Promise<void>;

  // UI & Navigation
  setViewMode: (mode: 'map' | 'cosmos') => void;
  setActiveMapId: (mapId: string) => void;
  ascendMapLevel: () => void;
  setCamera: (next: Partial<CameraState>) => void;
  setViewAngle: (next: { rotationDeg?: number; tiltDeg?: number }) => void;
  snapViewFlat: () => void;
  setDeskAnglePreset: () => void;
  panToWorldPoint: (mapId: string, x: number, y: number, zoom?: number) => void;
  setActiveTool: (tool: ActiveTool) => void;
  updateToolOptions: (partial: Partial<ToolOptions>) => void;
  toggleLayerVisibility: (key: keyof LayerVisibility) => void;
  setLayerOpacity: (key: keyof LayerOpacity, value: number) => void;
  setCalendarPerspective: (perspective: CalendarPerspective) => void;
  setViewingTurn: (turnNumber: number | null) => void;
  setFocusedPin: (pinId: string | null) => void;
  setRulerPoints: (pts: Point2D[]) => void;
  setSidePanelOpen: (open: boolean) => void;
  setSidePanelTab: (tab: 'filters' | 'world') => void;
  setChronicleBarExpanded: (expanded: boolean) => void;
  setModal: (partial: Partial<ModalState>) => void;
  showToast: (message: string, tone?: ToastNotice['tone']) => void;
  clearToast: () => void;

  // Atlas & Cartography Mutations (unrestricted per turn)
  canMutate: () => boolean;
  renameMap: (mapId: string, name: string) => void;
  createNewWorld: (name: string) => MapNode | null;
  createChildMapPortalAt: (x: number, y: number, name: string) => MapNode | null;
  linkExistingMapPortal: (targetMapId: string, x: number, y: string | number, label?: string) => void;
  importBaseMapForActiveMap: (file: File, blendMode?: BlendMode) => Promise<void>;
  importSecondDrawingAsStamp: (file: File, name: string, knockoutWhite: boolean) => Promise<void>;
  importSecondDrawingOntoMap: (file: File, knockoutWhite: boolean, blendMode: BlendMode) => Promise<void>;
  addStamp: (stamp: Omit<MapStamp, 'id' | 'createdTurn'>) => void;
  moveStamp: (stampId: string, x: number, y: number) => void;
  addPath: (path: Omit<MapPath, 'id' | 'createdTurn'>) => void;
  addLabel: (label: Omit<MapLabel, 'id' | 'createdTurn'>) => void;
  addTerrain: (terrain: Omit<TerrainPolygon, 'id' | 'createdTurn'>) => void;
  addInfluence: (inf: Omit<InfluencePolygon, 'id' | 'createdTurn'>) => void;
  addDangerZone: (dz: Omit<DangerZone, 'id' | 'createdTurn'>) => boolean;
  updatePlacedImage: (imageId: string, partial: Partial<PlacedImage>) => void;
  removeElementAt: (worldX: number, worldY: number, tolerancePx?: number) => boolean;
  addGridToActiveMap: (name?: string, shape?: 'square' | 'hex', cellSizePx?: number) => void;
  updateGrid: (gridId: string, partial: Partial<DistanceGrid>) => void;
  removeGrid: (gridId: string) => void;
  addPoiPin: (title: string, x: number, y: number, notes?: string) => PoiPin | null;
  undoAtlas: () => void;
  redoAtlas: () => void;

  // Worldbuilding Entities (turn-metered)
  checkTurnAction: (action: TurnAction) => ReturnType<typeof evaluateTurnAction> | null;
  upsertKingdom: (data: Omit<Kingdom, 'id' | 'createdTurn'> & { id?: string; isStructuralUpdate?: boolean }) => boolean;
  upsertReligion: (data: Omit<Religion, 'id' | 'createdTurn'> & { id?: string; isStructuralUpdate?: boolean }) => boolean;
  upsertLanguage: (data: Omit<Language, 'id' | 'createdTurn'> & { id?: string }) => boolean;
  upsertHero: (data: Omit<Hero, 'id' | 'createdTurn'> & { id?: string }) => boolean;
  uploadHeroPortrait: (file: File) => Promise<string | null>;
  placeHeroOnMap: (heroId: string, mapId: string, x: number, y: number) => void;
  upsertDiplomacy: (data: Omit<DiplomacyRoute, 'id' | 'createdTurn'> & { id?: string }) => boolean;
  setDiplomacyPolyline: (routeId: string, mapId: string, points: Point2D[]) => void;
  upsertEra: (data: Omit<ChronicleEra, 'id' | 'createdTurn'> & { id?: string }) => boolean;
  upsertCodex: (data: Omit<CodexEntry, 'id' | 'linkedTurn'> & { id?: string }) => boolean;

  // Chronicle Draft, Rules, Players & Cadenas Flow
  setDraftLogText: (text: string) => void;
  toggleDraftPinLink: (pinId: string) => void;
  updateRuleSettings: (next: TurnRuleSettings) => void;
  updateActivePlayer: (partial: Partial<PlayerProfile>) => void;
  addOrSwitchPlayer: (player: Omit<PlayerProfile, 'id' | 'joinedTurn'>) => void;
  sealAndExportCurrentTurn: (opts?: { skipLocalDownload?: boolean }) => Promise<{ filename: string; unlockCode: string; bytes: Uint8Array; turnNumber: number; chronicleId: string; chronicleTitle: string } | null>;
  unlockHotSeatNextTurn: () => void;
  inspectChronicleFile: (bytes: Uint8Array) => Promise<void>;
  applyPendingImport: (mode: 'accept' | 'copy' | 'replace') => Promise<void>;
  exportCurrentSnapshotBackup: () => Promise<void>;
}

const DEFAULT_LAYER_VISIBILITY: LayerVisibility = {
  baseMaps: true,
  stamps: true,
  paths: true,
  labels: true,
  kingdoms: true,
  religions: true,
  languages: true,
  terrain: true,
  dangerZones: true,
  grids: true,
  diplomacy: true,
  heroes: true,
  pins: true,
  portals: true,
};

const DEFAULT_LAYER_OPACITY: LayerOpacity = {
  baseMaps: 0.92,
  kingdoms: 0.42,
  religions: 0.36,
  languages: 0.36,
  terrain: 0.62,
  dangerZones: 0.85,
};

const DEFAULT_TOOL_OPTIONS: ToolOptions = {
  stampKey: 'mountain_range',
  stampScale: 1.0,
  terrainType: 'Forest',
  influenceEntityKind: 'kingdom',
  influenceEntityId: null,
  influenceControl: 'core',
  dangerCategory: 'Volcano',
  dangerName: 'Future Hazard',
  labelTier: 'region',
  strokeWidth: 4,
  heroIdToPlace: null,
  diplomacyIdToDraw: null,
};

const DEFAULT_MODALS: ModalState = {
  sealOpen: false,
  importOpen: false,
  setupOpen: false,
  profileOpen: false,
  settingsOpen: false,
  campaignsOpen: false,
  secondDrawingFile: null,
  pendingImport: null,
};

async function hydrateAssetUrls(
  chronicle: Chronicle,
  existing: Record<string, string>,
): Promise<Record<string, string>> {
  const next: Record<string, string> = { ...existing };
  for (const hash of Object.keys(chronicle.assets)) {
    if (next[hash]) continue;
    const url = await getAssetDataUrl(hash);
    if (url) next[hash] = url;
  }
  return next;
}

function persist(chronicle: Chronicle, refreshSummaries?: (list: ChronicleSummary[]) => void): void {
  void saveChronicle(chronicle).then(async () => {
    if (refreshSummaries) {
      refreshSummaries(await listChronicleSummaries());
    }
  });
}

export const useAtlasStore = create<AtlasStoreState>((set, get) => ({
  hydrated: false,
  chronicleSummaries: [],
  chronicle: null,
  assetUrls: {},
  activeMapId: null,
  viewMode: 'map',
  camera: { x: 0, y: 0, zoom: 1, rotationDeg: 0, tiltDeg: 0 },
  activeTool: 'select',
  toolOptions: { ...DEFAULT_TOOL_OPTIONS },
  layerVisibility: { ...DEFAULT_LAYER_VISIBILITY },
  layerOpacity: { ...DEFAULT_LAYER_OPACITY },
  calendarPerspective: { kind: 'base', entityId: null },
  viewingTurnNumber: null,
  focusedPinId: null,
  rulerPoints: [],
  sidePanelOpen: typeof window !== 'undefined' ? window.innerWidth >= 900 : true,
  sidePanelTab: 'filters',
  chronicleBarExpanded: true,
  undoStack: [],
  redoStack: [],
  toast: null,
  modals: { ...DEFAULT_MODALS },

  async hydrate() {
    const summaries = await listChronicleSummaries();
    const lastId = await getLastChronicleId();
    const chosenId = lastId && summaries.some((s) => s.id === lastId)
      ? lastId
      : summaries[0]?.id ?? null;

    if (chosenId) {
      const loaded = await loadChronicle(chosenId);
      if (loaded) {
        const assetUrls = await hydrateAssetUrls(loaded, {});
        set({
          hydrated: true,
          chronicleSummaries: summaries,
          chronicle: loaded,
          assetUrls,
          activeMapId: loaded.atlas.activeDefaultMapId || loaded.atlas.rootWorldIds[0] || null,
          modals: { ...DEFAULT_MODALS },
        });
        return;
      }
    }

    // Create a welcoming initial blank parchment chronicle & open setup modal gently
    set({
      hydrated: true,
      chronicleSummaries: summaries,
      modals: { ...DEFAULT_MODALS, setupOpen: true },
    });
  },

  async createChronicle(opts) {
    const c = createNewChronicle({
      title: opts.title,
      playMode: opts.playMode,
      ruleSettings: opts.ruleSettings,
      firstPlayerName: opts.firstPlayerName,
      firstPlayerColor: opts.firstPlayerColor,
      firstPlayerIsDaisy: opts.firstPlayerIsDaisy,
      initialWorldName: opts.initialWorldName || 'Unknown',
    });

    const assetUrls: Record<string, string> = {};
    const worldId = c.atlas.rootWorldIds[0];

    if (opts.baseMapFile) {
      const { record, objectUrl } = await storeUploadedImageAsset(opts.baseMapFile, 'base_map', false);
      c.assets[record.hash] = record;
      assetUrls[record.hash] = objectUrl;
      const w = record.width ?? 1200;
      const h = record.height ?? 800;
      c.atlas.maps[worldId].baseImageAssetHash = record.hash;
      c.atlas.maps[worldId].placedImages.push({
        id: makeId('img'),
        assetHash: record.hash,
        name: record.name,
        x: 0,
        y: 0,
        width: w,
        height: h,
        rotation: 0,
        opacity: 0.92,
        blendMode: 'multiply',
        isBaseMap: true,
        createdTurn: 1,
      });
    }

    await saveChronicle(c);
    const summaries = await listChronicleSummaries();
    set({
      chronicle: c,
      chronicleSummaries: summaries,
      assetUrls: { ...get().assetUrls, ...assetUrls },
      activeMapId: worldId,
      viewMode: 'map',
      camera: { x: 0, y: 0, zoom: 1, rotationDeg: 0, tiltDeg: 0 },
      viewingTurnNumber: null,
      undoStack: [],
      redoStack: [],
      modals: { ...DEFAULT_MODALS },
      toast: { id: makeId('t'), message: `Created "${c.title}" — Turn 1 (Year 0)`, tone: 'success' },
    });
  },

  async switchChronicle(id) {
    const loaded = await loadChronicle(id);
    if (!loaded) return;
    const assetUrls = await hydrateAssetUrls(loaded, get().assetUrls);
    set({
      chronicle: loaded,
      assetUrls,
      activeMapId: loaded.atlas.activeDefaultMapId || loaded.atlas.rootWorldIds[0] || null,
      viewMode: 'map',
      camera: { x: 0, y: 0, zoom: 1, rotationDeg: 0, tiltDeg: 0 },
      viewingTurnNumber: null,
      undoStack: [],
      redoStack: [],
      modals: { ...DEFAULT_MODALS },
      toast: { id: makeId('t'), message: `Opened "${loaded.title}"`, tone: 'info' },
    });
  },

  async removeChronicle(id) {
    await dbDeleteChronicle(id);
    const summaries = await listChronicleSummaries();
    const current = get().chronicle;
    if (current?.id === id) {
      if (summaries[0]) {
        await get().switchChronicle(summaries[0].id);
        set({ chronicleSummaries: summaries });
      } else {
        set({
          chronicle: null,
          chronicleSummaries: [],
          activeMapId: null,
          modals: { ...DEFAULT_MODALS, setupOpen: true },
        });
      }
    } else {
      set({ chronicleSummaries: summaries });
    }
  },

  setViewMode: (viewMode) => set({ viewMode }),

  setActiveMapId: (mapId) => {
    const c = get().chronicle;
    if (!c) return;
    const state = resolveWorldAtTurn(c, get().viewingTurnNumber).state;
    if (!state.atlas.maps[mapId]) return;
    set({ activeMapId: mapId, viewMode: 'map', camera: { x: 0, y: 0, zoom: 1, rotationDeg: 0, tiltDeg: 0 }, rulerPoints: [] });
  },

  ascendMapLevel: () => {
    const { chronicle, activeMapId, viewingTurnNumber } = get();
    if (!chronicle || !activeMapId) return;
    const state = resolveWorldAtTurn(chronicle, viewingTurnNumber).state;
    const map = state.atlas.maps[activeMapId];
    if (!map) return;
    if (map.parentMapId && state.atlas.maps[map.parentMapId]) {
      set({ activeMapId: map.parentMapId, viewMode: 'map', camera: { x: 0, y: 0, zoom: 1, rotationDeg: 0, tiltDeg: 0 }, rulerPoints: [] });
    } else {
      set({ viewMode: 'cosmos' });
    }
  },

  setCamera: (partial) => set((s) => ({ camera: { ...s.camera, ...partial } })),

  setViewAngle: ({ rotationDeg, tiltDeg }) =>
    set((s) => ({
      camera: {
        ...s.camera,
        rotationDeg:
          rotationDeg !== undefined ? normalizeRotationDeg(rotationDeg) : s.camera.rotationDeg,
        tiltDeg: tiltDeg !== undefined ? clampTiltDeg(tiltDeg) : s.camera.tiltDeg,
      },
    })),

  snapViewFlat: () =>
    set((s) => ({
      camera: { ...s.camera, rotationDeg: 0, tiltDeg: 0 },
    })),

  setDeskAnglePreset: () =>
    set((s) => ({
      camera: {
        ...s.camera,
        tiltDeg: s.camera.tiltDeg > 0 ? 0 : DESK_TILT_DEG,
      },
    })),

  panToWorldPoint: (mapId, x, y, zoom) => {
    set((s) => ({
      activeMapId: mapId,
      viewMode: 'map',
      camera: {
        ...s.camera,
        x,
        y,
        zoom: zoom ?? Math.max(1.2, s.camera.zoom),
      },
    }));
  },

  setActiveTool: (activeTool) => set({ activeTool }),
  updateToolOptions: (partial) => set((s) => ({ toolOptions: { ...s.toolOptions, ...partial } })),
  toggleLayerVisibility: (key) =>
    set((s) => ({ layerVisibility: { ...s.layerVisibility, [key]: !s.layerVisibility[key] } })),
  setLayerOpacity: (key, value) =>
    set((s) => ({ layerOpacity: { ...s.layerOpacity, [key]: Math.max(0.05, Math.min(1, value)) } })),
  setCalendarPerspective: (calendarPerspective) => set({ calendarPerspective }),
  setViewingTurn: (viewingTurnNumber) => set({ viewingTurnNumber, rulerPoints: [] }),
  setFocusedPin: (focusedPinId) => set({ focusedPinId }),
  setRulerPoints: (rulerPoints) => set({ rulerPoints }),
  setSidePanelOpen: (sidePanelOpen) => set({ sidePanelOpen }),
  setSidePanelTab: (sidePanelTab) => set({ sidePanelTab }),
  setChronicleBarExpanded: (chronicleBarExpanded) => set({ chronicleBarExpanded }),
  setModal: (partial) => set((s) => ({ modals: { ...s.modals, ...partial } })),
  showToast: (message, tone = 'info') => set({ toast: { id: makeId('t'), message, tone } }),
  clearToast: () => set({ toast: null }),

  canMutate: () => {
    const { chronicle, viewingTurnNumber } = get();
    if (!chronicle) return false;
    if (viewingTurnNumber !== null) {
      get().showToast('Viewing historical era (Read-Only). Return to present to edit.', 'warning');
      return false;
    }
    if (chronicle.lockState !== 'unlocked') {
      get().showToast(
        chronicle.lockState === 'awaiting_import'
          ? "Turn is sealed — import your friend's .chronicle file to unlock edits."
          : 'Pass the device and unlock the next Hot-Seat turn first.',
        'warning',
      );
      return false;
    }
    return true;
  },

  renameMap: (mapId, name) => {
    if (!get().canMutate()) return;
    const c = get().chronicle!;
    const map = c.atlas.maps[mapId];
    if (!map) return;
    const next: Chronicle = {
      ...c,
      atlas: {
        ...c.atlas,
        maps: {
          ...c.atlas.maps,
          [mapId]: { ...map, name: name.trim() || 'Unknown' },
        },
      },
    };
    set({ chronicle: next });
    persist(next, (chronicleSummaries) => set({ chronicleSummaries }));
  },

  createNewWorld: (name) => {
    if (!get().canMutate()) return null;
    const c = get().chronicle!;
    const { atlas, world } = addWorldToAtlas(c.atlas, name || 'Unknown', c.currentTurnNumber);
    const next: Chronicle = { ...c, atlas };
    set({ chronicle: next, undoStack: [...get().undoStack.slice(-24), deepClone(c.atlas)], redoStack: [] });
    persist(next, (chronicleSummaries) => set({ chronicleSummaries }));
    return world;
  },

  createChildMapPortalAt: (x, y, name) => {
    if (!get().canMutate()) return null;
    const { chronicle, activeMapId } = get();
    if (!chronicle || !activeMapId) return null;
    const { atlas, child } = addChildMapWithPortal(
      chronicle.atlas,
      activeMapId,
      x,
      y,
      name || 'Unknown',
      chronicle.currentTurnNumber,
    );
    const next: Chronicle = { ...chronicle, atlas };
    set({
      chronicle: next,
      undoStack: [...get().undoStack.slice(-24), deepClone(chronicle.atlas)],
      redoStack: [],
      toast: { id: makeId('t'), message: `Portal created to "${child.name}" (${child.level})`, tone: 'success' },
    });
    persist(next);
    return child;
  },

  linkExistingMapPortal: (targetMapId, x, y, label) => {
    if (!get().canMutate()) return;
    const { chronicle, activeMapId } = get();
    if (!chronicle || !activeMapId) return;
    const { atlas } = linkPortalBetweenMaps(
      chronicle.atlas,
      activeMapId,
      targetMapId,
      x,
      Number(y),
      label,
    );
    const next: Chronicle = { ...chronicle, atlas };
    set({
      chronicle: next,
      undoStack: [...get().undoStack.slice(-24), deepClone(chronicle.atlas)],
      redoStack: [],
      toast: { id: makeId('t'), message: 'Linked portal added.', tone: 'success' },
    });
    persist(next);
  },

  async importBaseMapForActiveMap(file, blendMode = 'multiply') {
    if (!get().canMutate()) return;
    const { chronicle, activeMapId } = get();
    if (!chronicle || !activeMapId) return;
    const map = chronicle.atlas.maps[activeMapId];
    if (!map) return;

    const { record, objectUrl } = await storeUploadedImageAsset(file, 'base_map', false);
    const w = record.width ?? 1200;
    const h = record.height ?? 800;
    const nextImg: PlacedImage = {
      id: makeId('img'),
      assetHash: record.hash,
      name: record.name,
      x: 0,
      y: 0,
      width: w,
      height: h,
      rotation: 0,
      opacity: 0.92,
      blendMode,
      isBaseMap: true,
      createdTurn: chronicle.currentTurnNumber,
    };
    const next: Chronicle = {
      ...chronicle,
      assets: { ...chronicle.assets, [record.hash]: record },
      atlas: {
        ...chronicle.atlas,
        maps: {
          ...chronicle.atlas.maps,
          [activeMapId]: {
            ...map,
            baseImageAssetHash: record.hash,
            placedImages: [
              ...map.placedImages.filter((i) => !i.isBaseMap),
              nextImg,
            ],
          },
        },
      },
    };
    set((s) => ({
      chronicle: next,
      assetUrls: { ...s.assetUrls, [record.hash]: objectUrl },
      camera: { ...get().camera, x: 0, y: 0, zoom: Math.min(1, Math.max(0.35, 900 / Math.max(w, h))) },
      toast: { id: makeId('t'), message: `Imported base map "${record.name}"`, tone: 'success' },
    }));
    persist(next);
  },

  async importSecondDrawingAsStamp(file, name, knockoutWhite) {
    if (!get().canMutate()) return;
    const c = get().chronicle!;
    const { record, objectUrl } = await storeUploadedImageAsset(file, 'custom_stamp', knockoutWhite);
    const stampId = makeId('cst');
    const next: Chronicle = {
      ...c,
      assets: { ...c.assets, [record.hash]: record },
      entities: {
        ...c.entities,
        customStamps: {
          ...c.entities.customStamps,
          [stampId]: {
            id: stampId,
            name: name.trim() || record.name,
            assetHash: record.hash,
            knockoutWhite,
            blendMode: knockoutWhite ? 'normal' : 'multiply',
            createdTurn: c.currentTurnNumber,
          },
        },
      },
    };
    set((s) => ({
      chronicle: next,
      assetUrls: { ...s.assetUrls, [record.hash]: objectUrl },
      activeTool: 'stamp',
      toolOptions: { ...s.toolOptions, stampKey: `custom:${stampId}` },
      modals: { ...s.modals, secondDrawingFile: null },
      toast: { id: makeId('t'), message: `Saved "${name || record.name}" as reusable custom stamp!`, tone: 'success' },
    }));
    persist(next);
  },

  async importSecondDrawingOntoMap(file, knockoutWhite, blendMode) {
    if (!get().canMutate()) return;
    const { chronicle, activeMapId, camera } = get();
    if (!chronicle || !activeMapId) return;
    const map = chronicle.atlas.maps[activeMapId];
    if (!map) return;

    const { record, objectUrl } = await storeUploadedImageAsset(file, 'placed_drawing', knockoutWhite);
    const rawW = record.width ?? 400;
    const rawH = record.height ?? 300;
    const scale = Math.min(1, 420 / Math.max(rawW, rawH));

    const placed: PlacedImage = {
      id: makeId('img'),
      assetHash: record.hash,
      name: record.name,
      x: camera.x,
      y: camera.y,
      width: Math.round(rawW * scale),
      height: Math.round(rawH * scale),
      rotation: 0,
      opacity: 0.95,
      blendMode,
      createdTurn: chronicle.currentTurnNumber,
    };

    const next: Chronicle = {
      ...chronicle,
      assets: { ...chronicle.assets, [record.hash]: record },
      atlas: {
        ...chronicle.atlas,
        maps: {
          ...chronicle.atlas.maps,
          [activeMapId]: {
            ...map,
            placedImages: [...map.placedImages, placed],
          },
        },
      },
    };
    set((s) => ({
      chronicle: next,
      assetUrls: { ...s.assetUrls, [record.hash]: objectUrl },
      modals: { ...s.modals, secondDrawingFile: null },
      toast: { id: makeId('t'), message: `Placed "${record.name}" directly on map.`, tone: 'success' },
    }));
    persist(next);
  },

  addStamp: (stampData) => {
    if (!get().canMutate()) return;
    const { chronicle, activeMapId } = get();
    if (!chronicle || !activeMapId) return;
    const map = chronicle.atlas.maps[activeMapId];
    if (!map) return;
    const stamp: MapStamp = {
      ...stampData,
      id: makeId('st'),
      createdTurn: chronicle.currentTurnNumber,
    };
    const next: Chronicle = {
      ...chronicle,
      atlas: {
        ...chronicle.atlas,
        maps: {
          ...chronicle.atlas.maps,
          [activeMapId]: { ...map, stamps: [...map.stamps, stamp] },
        },
      },
    };
    set({ chronicle: next, undoStack: [...get().undoStack.slice(-24), deepClone(chronicle.atlas)], redoStack: [] });
    persist(next);
  },

  moveStamp: (stampId, x, y) => {
    if (!get().canMutate()) return;
    const { chronicle, activeMapId } = get();
    if (!chronicle || !activeMapId) return;
    const map = chronicle.atlas.maps[activeMapId];
    if (!map) return;
    const next: Chronicle = {
      ...chronicle,
      atlas: {
        ...chronicle.atlas,
        maps: {
          ...chronicle.atlas.maps,
          [activeMapId]: {
            ...map,
            stamps: map.stamps.map((st) => (st.id === stampId ? { ...st, x, y } : st)),
          },
        },
      },
    };
    set({ chronicle: next });
    persist(next);
  },

  addPath: (pathData) => {
    if (!get().canMutate()) return;
    const { chronicle, activeMapId } = get();
    if (!chronicle || !activeMapId || pathData.points.length < 2) return;
    const map = chronicle.atlas.maps[activeMapId];
    if (!map) return;
    const path: MapPath = {
      ...pathData,
      id: makeId('pth'),
      createdTurn: chronicle.currentTurnNumber,
    };
    const next: Chronicle = {
      ...chronicle,
      atlas: {
        ...chronicle.atlas,
        maps: {
          ...chronicle.atlas.maps,
          [activeMapId]: { ...map, paths: [...map.paths, path] },
        },
      },
    };
    set({ chronicle: next, undoStack: [...get().undoStack.slice(-24), deepClone(chronicle.atlas)], redoStack: [] });
    persist(next);
  },

  addLabel: (labelData) => {
    if (!get().canMutate()) return;
    const { chronicle, activeMapId } = get();
    if (!chronicle || !activeMapId || !labelData.text.trim()) return;
    const map = chronicle.atlas.maps[activeMapId];
    if (!map) return;
    const label: MapLabel = {
      ...labelData,
      text: labelData.text.trim(),
      id: makeId('lbl'),
      createdTurn: chronicle.currentTurnNumber,
    };
    const next: Chronicle = {
      ...chronicle,
      atlas: {
        ...chronicle.atlas,
        maps: {
          ...chronicle.atlas.maps,
          [activeMapId]: { ...map, labels: [...map.labels, label] },
        },
      },
    };
    set({ chronicle: next, undoStack: [...get().undoStack.slice(-24), deepClone(chronicle.atlas)], redoStack: [] });
    persist(next);
  },

  addTerrain: (terrainData) => {
    if (!get().canMutate()) return;
    const { chronicle, activeMapId } = get();
    if (!chronicle || !activeMapId || terrainData.points.length < 3) return;
    const map = chronicle.atlas.maps[activeMapId];
    if (!map) return;
    const poly: TerrainPolygon = {
      ...terrainData,
      id: makeId('ter'),
      createdTurn: chronicle.currentTurnNumber,
    };
    const next: Chronicle = {
      ...chronicle,
      atlas: {
        ...chronicle.atlas,
        maps: {
          ...chronicle.atlas.maps,
          [activeMapId]: { ...map, terrains: [...map.terrains, poly] },
        },
      },
    };
    set({ chronicle: next, undoStack: [...get().undoStack.slice(-24), deepClone(chronicle.atlas)], redoStack: [] });
    persist(next);
  },

  addInfluence: (infData) => {
    if (!get().canMutate()) return;
    const { chronicle, activeMapId } = get();
    if (!chronicle || !activeMapId || infData.points.length < 3) return;
    const map = chronicle.atlas.maps[activeMapId];
    if (!map) return;
    const inf: InfluencePolygon = {
      ...infData,
      id: makeId('inf'),
      createdTurn: chronicle.currentTurnNumber,
    };
    const next: Chronicle = {
      ...chronicle,
      atlas: {
        ...chronicle.atlas,
        maps: {
          ...chronicle.atlas.maps,
          [activeMapId]: { ...map, influences: [...map.influences, inf] },
        },
      },
    };
    set({ chronicle: next, undoStack: [...get().undoStack.slice(-24), deepClone(chronicle.atlas)], redoStack: [] });
    persist(next);
  },

  addDangerZone: (dzData) => {
    if (!get().canMutate()) return false;
    const { chronicle, activeMapId } = get();
    if (!chronicle || !activeMapId || dzData.points.length < 3) return false;
    const map = chronicle.atlas.maps[activeMapId];
    if (!map) return false;

    const evalRes = evaluateTurnAction(chronicle.activeDraft.ledger, chronicle.ruleSettings, {
      type: 'create',
      category: 'dangerZone',
    });
    if (!evalRes.allowed) {
      get().showToast(evalRes.reason ?? 'Danger Zone blocked by turn rules.', 'warning');
      return false;
    }

    const dz: DangerZone = {
      ...dzData,
      id: makeId('dng'),
      createdTurn: chronicle.currentTurnNumber,
    };
    const nextLedger = applyTurnAction(chronicle.activeDraft.ledger, chronicle.ruleSettings, {
      type: 'create',
      category: 'dangerZone',
    });

    const next: Chronicle = {
      ...chronicle,
      atlas: {
        ...chronicle.atlas,
        maps: {
          ...chronicle.atlas.maps,
          [activeMapId]: { ...map, dangerZones: [...map.dangerZones, dz] },
        },
      },
      activeDraft: { ...chronicle.activeDraft, ledger: nextLedger },
    };
    set({
      chronicle: next,
      undoStack: [...get().undoStack.slice(-24), deepClone(chronicle.atlas)],
      redoStack: [],
      toast: evalRes.isAdvisoryWarning
        ? { id: makeId('t'), message: evalRes.reason ?? 'Advisory warning', tone: 'warning' }
        : { id: makeId('t'), message: `Added Danger Zone "${dz.name}"`, tone: 'success' },
    });
    persist(next);
    return true;
  },

  updatePlacedImage: (imageId, partial) => {
    if (!get().canMutate()) return;
    const { chronicle, activeMapId } = get();
    if (!chronicle || !activeMapId) return;
    const map = chronicle.atlas.maps[activeMapId];
    if (!map) return;
    const next: Chronicle = {
      ...chronicle,
      atlas: {
        ...chronicle.atlas,
        maps: {
          ...chronicle.atlas.maps,
          [activeMapId]: {
            ...map,
            placedImages: map.placedImages.map((img) =>
              img.id === imageId ? { ...img, ...partial } : img,
            ),
          },
        },
      },
    };
    set({ chronicle: next });
    persist(next);
  },

  removeElementAt: (worldX, worldY, tolerancePx = 28) => {
    if (!get().canMutate()) return false;
    const { chronicle, activeMapId, camera } = get();
    if (!chronicle || !activeMapId) return false;
    const map = chronicle.atlas.maps[activeMapId];
    if (!map) return false;
    const tol = tolerancePx / Math.max(0.2, camera.zoom);

    const hitPoint = (x: number, y: number, extra = 0) =>
      Math.hypot(x - worldX, y - worldY) <= tol + extra;

    const hitPolyline = (pts: Point2D[]) =>
      pts.some((p) => hitPoint(p.x, p.y, 6));

    // Check labels, stamps, paths, portals, then pins
    const labelIdx = [...map.labels].reverse().findIndex((l) => hitPoint(l.x, l.y, 18));
    if (labelIdx >= 0) {
      const target = map.labels[map.labels.length - 1 - labelIdx];
      const next: Chronicle = {
        ...chronicle,
        atlas: {
          ...chronicle.atlas,
          maps: {
            ...chronicle.atlas.maps,
            [activeMapId]: { ...map, labels: map.labels.filter((l) => l.id !== target.id) },
          },
        },
      };
      set({ chronicle: next, undoStack: [...get().undoStack.slice(-24), deepClone(chronicle.atlas)], redoStack: [] });
      persist(next);
      return true;
    }

    const stampIdx = [...map.stamps].reverse().findIndex((st) => hitPoint(st.x, st.y, 18 * st.scale));
    if (stampIdx >= 0) {
      const target = map.stamps[map.stamps.length - 1 - stampIdx];
      const next: Chronicle = {
        ...chronicle,
        atlas: {
          ...chronicle.atlas,
          maps: {
            ...chronicle.atlas.maps,
            [activeMapId]: { ...map, stamps: map.stamps.filter((st) => st.id !== target.id) },
          },
        },
      };
      set({ chronicle: next, undoStack: [...get().undoStack.slice(-24), deepClone(chronicle.atlas)], redoStack: [] });
      persist(next);
      return true;
    }

    const pathIdx = [...map.paths].reverse().findIndex((p) => hitPolyline(p.points));
    if (pathIdx >= 0) {
      const target = map.paths[map.paths.length - 1 - pathIdx];
      const next: Chronicle = {
        ...chronicle,
        atlas: {
          ...chronicle.atlas,
          maps: {
            ...chronicle.atlas.maps,
            [activeMapId]: { ...map, paths: map.paths.filter((p) => p.id !== target.id) },
          },
        },
      };
      set({ chronicle: next, undoStack: [...get().undoStack.slice(-24), deepClone(chronicle.atlas)], redoStack: [] });
      persist(next);
      return true;
    }

    const infIdx = [...map.influences].reverse().findIndex((p) => hitPolyline(p.points));
    if (infIdx >= 0) {
      const target = map.influences[map.influences.length - 1 - infIdx];
      const next: Chronicle = {
        ...chronicle,
        atlas: {
          ...chronicle.atlas,
          maps: {
            ...chronicle.atlas.maps,
            [activeMapId]: { ...map, influences: map.influences.filter((p) => p.id !== target.id) },
          },
        },
      };
      set({ chronicle: next, undoStack: [...get().undoStack.slice(-24), deepClone(chronicle.atlas)], redoStack: [] });
      persist(next);
      return true;
    }

    const dzIdx = [...map.dangerZones].reverse().findIndex((p) => hitPolyline(p.points));
    if (dzIdx >= 0) {
      const target = map.dangerZones[map.dangerZones.length - 1 - dzIdx];
      const next: Chronicle = {
        ...chronicle,
        atlas: {
          ...chronicle.atlas,
          maps: {
            ...chronicle.atlas.maps,
            [activeMapId]: { ...map, dangerZones: map.dangerZones.filter((p) => p.id !== target.id) },
          },
        },
      };
      set({ chronicle: next, undoStack: [...get().undoStack.slice(-24), deepClone(chronicle.atlas)], redoStack: [] });
      persist(next);
      return true;
    }

    const terIdx = [...map.terrains].reverse().findIndex((p) => hitPolyline(p.points));
    if (terIdx >= 0) {
      const target = map.terrains[map.terrains.length - 1 - terIdx];
      const next: Chronicle = {
        ...chronicle,
        atlas: {
          ...chronicle.atlas,
          maps: {
            ...chronicle.atlas.maps,
            [activeMapId]: { ...map, terrains: map.terrains.filter((p) => p.id !== target.id) },
          },
        },
      };
      set({ chronicle: next, undoStack: [...get().undoStack.slice(-24), deepClone(chronicle.atlas)], redoStack: [] });
      persist(next);
      return true;
    }

    return false;
  },

  addGridToActiveMap: (name, shape = 'square', cellSizePx = 80) => {
    if (!get().canMutate()) return;
    const { chronicle, activeMapId } = get();
    if (!chronicle || !activeMapId) return;
    const map = chronicle.atlas.maps[activeMapId];
    if (!map) return;
    const grid = createDistanceGrid(name || `Grid ${map.grids.length + 1}`, shape, cellSizePx);
    const next: Chronicle = {
      ...chronicle,
      atlas: {
        ...chronicle.atlas,
        maps: {
          ...chronicle.atlas.maps,
          [activeMapId]: { ...map, grids: [...map.grids, grid] },
        },
      },
    };
    set({ chronicle: next, toast: { id: makeId('t'), message: `Added unitless grid "${grid.name}"`, tone: 'success' } });
    persist(next);
  },

  updateGrid: (gridId, partial) => {
    if (!get().canMutate()) return;
    const { chronicle, activeMapId } = get();
    if (!chronicle || !activeMapId) return;
    const map = chronicle.atlas.maps[activeMapId];
    if (!map) return;
    const next: Chronicle = {
      ...chronicle,
      atlas: {
        ...chronicle.atlas,
        maps: {
          ...chronicle.atlas.maps,
          [activeMapId]: {
            ...map,
            grids: map.grids.map((g) => (g.id === gridId ? { ...g, ...partial } : g)),
          },
        },
      },
    };
    set({ chronicle: next });
    persist(next);
  },

  removeGrid: (gridId) => {
    if (!get().canMutate()) return;
    const { chronicle, activeMapId } = get();
    if (!chronicle || !activeMapId) return;
    const map = chronicle.atlas.maps[activeMapId];
    if (!map) return;
    const next: Chronicle = {
      ...chronicle,
      atlas: {
        ...chronicle.atlas,
        maps: {
          ...chronicle.atlas.maps,
          [activeMapId]: {
            ...map,
            grids: map.grids.filter((g) => g.id !== gridId),
          },
        },
      },
    };
    set({ chronicle: next });
    persist(next);
  },

  addPoiPin: (title, x, y, notes = '') => {
    if (!get().canMutate()) return null;
    const { chronicle, activeMapId } = get();
    if (!chronicle || !activeMapId) return null;
    const activePlayer =
      chronicle.players.find((p) => p.id === chronicle.activePlayerId) ?? chronicle.players[0];
    const pin: PoiPin = {
      id: makeId('pin'),
      mapId: activeMapId,
      title: title.trim() || 'Point of Interest',
      x,
      y,
      color: activePlayer?.color ?? '#8F2424',
      notes,
      createdTurn: chronicle.currentTurnNumber,
      createdByPlayerId: activePlayer?.id ?? 'unknown',
    };
    const next: Chronicle = {
      ...chronicle,
      entities: {
        ...chronicle.entities,
        pins: { ...chronicle.entities.pins, [pin.id]: pin },
      },
      activeDraft: {
        ...chronicle.activeDraft,
        linkedPinIds: Array.from(new Set([...chronicle.activeDraft.linkedPinIds, pin.id])),
      },
    };
    set({
      chronicle: next,
      focusedPinId: pin.id,
      toast: { id: makeId('t'), message: `Pinned "${pin.title}" & linked to current turn log`, tone: 'success' },
    });
    persist(next);
    return pin;
  },

  undoAtlas: () => {
    if (!get().canMutate()) return;
    const { chronicle, undoStack, redoStack } = get();
    if (!chronicle || undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    const next: Chronicle = { ...chronicle, atlas: prev };
    set({
      chronicle: next,
      undoStack: undoStack.slice(0, -1),
      redoStack: [...redoStack.slice(-24), deepClone(chronicle.atlas)],
    });
    persist(next);
  },

  redoAtlas: () => {
    if (!get().canMutate()) return;
    const { chronicle, undoStack, redoStack } = get();
    if (!chronicle || redoStack.length === 0) return;
    const restored = redoStack[redoStack.length - 1];
    const next: Chronicle = { ...chronicle, atlas: restored };
    set({
      chronicle: next,
      undoStack: [...undoStack.slice(-24), deepClone(chronicle.atlas)],
      redoStack: redoStack.slice(0, -1),
    });
    persist(next);
  },

  checkTurnAction: (action) => {
    const c = get().chronicle;
    if (!c) return null;
    return evaluateTurnAction(c.activeDraft.ledger, c.ruleSettings, action);
  },

  upsertKingdom: (data) => {
    if (!get().canMutate()) return false;
    const c = get().chronicle!;
    const isNew = !data.id || !c.entities.kingdoms[data.id];
    const id = data.id && c.entities.kingdoms[data.id] ? data.id : makeId('k');

    let nextLedger = c.activeDraft.ledger;
    if (isNew || data.isStructuralUpdate) {
      const action: TurnAction = isNew
        ? { type: 'create', category: 'kingdom' }
        : { type: 'update_structure', entityKind: 'kingdom', entityId: id };
      const evalRes = evaluateTurnAction(c.activeDraft.ledger, c.ruleSettings, action);
      if (!evalRes.allowed) {
        get().showToast(evalRes.reason ?? 'Blocked by turn rules.', 'warning');
        return false;
      }
      nextLedger = applyTurnAction(c.activeDraft.ledger, c.ruleSettings, action);
      if (evalRes.isAdvisoryWarning && evalRes.reason) {
        get().showToast(evalRes.reason, 'warning');
      }
    }

    const record: Kingdom = {
      id,
      name: data.name.trim() || 'Unnamed Kingdom',
      color: data.color,
      leader: data.leader,
      leaderSupportLevel: data.leaderSupportLevel,
      leaderSupportNotes: data.leaderSupportNotes,
      laws: data.laws,
      calendar: data.calendar,
      notes: data.notes,
      createdTurn: isNew ? c.currentTurnNumber : c.entities.kingdoms[id].createdTurn,
    };
    const next: Chronicle = {
      ...c,
      entities: {
        ...c.entities,
        kingdoms: { ...c.entities.kingdoms, [id]: record },
      },
      activeDraft: { ...c.activeDraft, ledger: nextLedger },
    };
    set({ chronicle: next });
    persist(next);
    return true;
  },

  upsertReligion: (data) => {
    if (!get().canMutate()) return false;
    const c = get().chronicle!;
    const isNew = !data.id || !c.entities.religions[data.id];
    const id = data.id && c.entities.religions[data.id] ? data.id : makeId('r');

    let nextLedger = c.activeDraft.ledger;
    if (isNew || data.isStructuralUpdate) {
      const action: TurnAction = isNew
        ? { type: 'create', category: 'religion' }
        : { type: 'update_structure', entityKind: 'religion', entityId: id };
      const evalRes = evaluateTurnAction(c.activeDraft.ledger, c.ruleSettings, action);
      if (!evalRes.allowed) {
        get().showToast(evalRes.reason ?? 'Blocked by turn rules.', 'warning');
        return false;
      }
      nextLedger = applyTurnAction(c.activeDraft.ledger, c.ruleSettings, action);
      if (evalRes.isAdvisoryWarning && evalRes.reason) {
        get().showToast(evalRes.reason, 'warning');
      }
    }

    const record: Religion = {
      id,
      name: data.name.trim() || 'Unnamed Faith',
      color: data.color,
      leader: data.leader,
      followerSupportLevel: data.followerSupportLevel,
      followerSupportNotes: data.followerSupportNotes,
      tenets: data.tenets,
      calendar: data.calendar,
      notes: data.notes,
      createdTurn: isNew ? c.currentTurnNumber : c.entities.religions[id].createdTurn,
    };
    const next: Chronicle = {
      ...c,
      entities: {
        ...c.entities,
        religions: { ...c.entities.religions, [id]: record },
      },
      activeDraft: { ...c.activeDraft, ledger: nextLedger },
    };
    set({ chronicle: next });
    persist(next);
    return true;
  },

  upsertLanguage: (data) => {
    if (!get().canMutate()) return false;
    const c = get().chronicle!;
    const isNew = !data.id || !c.entities.languages[data.id];
    const id = data.id && c.entities.languages[data.id] ? data.id : makeId('lang');
    let nextLedger = c.activeDraft.ledger;
    if (isNew) {
      const action: TurnAction = { type: 'create', category: 'language' };
      const evalRes = evaluateTurnAction(c.activeDraft.ledger, c.ruleSettings, action);
      if (!evalRes.allowed) {
        get().showToast(evalRes.reason ?? 'Blocked by turn rules.', 'warning');
        return false;
      }
      nextLedger = applyTurnAction(c.activeDraft.ledger, c.ruleSettings, action);
      if (evalRes.isAdvisoryWarning && evalRes.reason) get().showToast(evalRes.reason, 'warning');
    }
    const record: Language = {
      ...data,
      id,
      name: data.name.trim() || 'Unnamed Tongue',
      createdTurn: isNew ? c.currentTurnNumber : c.entities.languages[id].createdTurn,
    };
    const next: Chronicle = {
      ...c,
      entities: { ...c.entities, languages: { ...c.entities.languages, [id]: record } },
      activeDraft: { ...c.activeDraft, ledger: nextLedger },
    };
    set({ chronicle: next });
    persist(next);
    return true;
  },

  upsertHero: (data) => {
    if (!get().canMutate()) return false;
    const c = get().chronicle!;
    const isNew = !data.id || !c.entities.heroes[data.id];
    const id = data.id && c.entities.heroes[data.id] ? data.id : makeId('hero');
    let nextLedger = c.activeDraft.ledger;
    if (isNew) {
      const action: TurnAction = { type: 'create', category: 'hero' };
      const evalRes = evaluateTurnAction(c.activeDraft.ledger, c.ruleSettings, action);
      if (!evalRes.allowed) {
        get().showToast(evalRes.reason ?? 'Blocked by turn rules.', 'warning');
        return false;
      }
      nextLedger = applyTurnAction(c.activeDraft.ledger, c.ruleSettings, action);
      if (evalRes.isAdvisoryWarning && evalRes.reason) get().showToast(evalRes.reason, 'warning');
    }
    const record: Hero = {
      ...data,
      id,
      name: data.name.trim() || 'Unnamed Hero',
      createdTurn: isNew ? c.currentTurnNumber : c.entities.heroes[id].createdTurn,
    };
    const next: Chronicle = {
      ...c,
      entities: { ...c.entities, heroes: { ...c.entities.heroes, [id]: record } },
      activeDraft: { ...c.activeDraft, ledger: nextLedger },
    };
    set({ chronicle: next });
    persist(next);
    return true;
  },

  async uploadHeroPortrait(file) {
    const c = get().chronicle;
    if (!c) return null;
    const { record, objectUrl } = await storeUploadedImageAsset(file, 'hero_portrait', false);
    const next: Chronicle = {
      ...c,
      assets: { ...c.assets, [record.hash]: record },
    };
    set((s) => ({
      chronicle: next,
      assetUrls: { ...s.assetUrls, [record.hash]: objectUrl },
    }));
    persist(next);
    return `asset:${record.hash}`;
  },

  placeHeroOnMap: (heroId, mapId, x, y) => {
    if (!get().canMutate()) return;
    const c = get().chronicle!;
    const hero = c.entities.heroes[heroId];
    if (!hero) return;
    const next: Chronicle = {
      ...c,
      entities: {
        ...c.entities,
        heroes: {
          ...c.entities.heroes,
          [heroId]: { ...hero, mapPlacement: { mapId, x, y } },
        },
      },
    };
    set({ chronicle: next, toast: { id: makeId('t'), message: `Placed hero "${hero.name}" on map.`, tone: 'success' } });
    persist(next);
  },

  upsertDiplomacy: (data) => {
    if (!get().canMutate()) return false;
    const c = get().chronicle!;
    const isNew = !data.id || !c.entities.diplomacy[data.id];
    const id = data.id && c.entities.diplomacy[data.id] ? data.id : makeId('dip');
    let nextLedger = c.activeDraft.ledger;
    if (isNew) {
      const action: TurnAction = { type: 'create', category: 'diplomacy' };
      const evalRes = evaluateTurnAction(c.activeDraft.ledger, c.ruleSettings, action);
      if (!evalRes.allowed) {
        get().showToast(evalRes.reason ?? 'Blocked by turn rules.', 'warning');
        return false;
      }
      nextLedger = applyTurnAction(c.activeDraft.ledger, c.ruleSettings, action);
      if (evalRes.isAdvisoryWarning && evalRes.reason) get().showToast(evalRes.reason, 'warning');
    }
    const record: DiplomacyRoute = {
      ...data,
      id,
      createdTurn: isNew ? c.currentTurnNumber : c.entities.diplomacy[id].createdTurn,
    };
    const next: Chronicle = {
      ...c,
      entities: { ...c.entities, diplomacy: { ...c.entities.diplomacy, [id]: record } },
      activeDraft: { ...c.activeDraft, ledger: nextLedger },
    };
    set({ chronicle: next });
    persist(next);
    return true;
  },

  setDiplomacyPolyline: (routeId, mapId, points) => {
    if (!get().canMutate()) return;
    const c = get().chronicle!;
    const route = c.entities.diplomacy[routeId];
    if (!route) return;
    const next: Chronicle = {
      ...c,
      entities: {
        ...c.entities,
        diplomacy: { ...c.entities.diplomacy, [routeId]: { ...route, mapId, points } },
      },
    };
    set({ chronicle: next, toast: { id: makeId('t'), message: `Updated route line for ${route.kind}.`, tone: 'success' } });
    persist(next);
  },

  upsertEra: (data) => {
    if (!get().canMutate()) return false;
    const c = get().chronicle!;
    const isNew = !data.id || !c.entities.eras[data.id];
    const id = data.id && c.entities.eras[data.id] ? data.id : makeId('era');
    let nextLedger = c.activeDraft.ledger;
    if (isNew) {
      const action: TurnAction = { type: 'create', category: 'era' };
      const evalRes = evaluateTurnAction(c.activeDraft.ledger, c.ruleSettings, action);
      if (!evalRes.allowed) {
        get().showToast(evalRes.reason ?? 'Blocked by turn rules.', 'warning');
        return false;
      }
      nextLedger = applyTurnAction(c.activeDraft.ledger, c.ruleSettings, action);
      if (evalRes.isAdvisoryWarning && evalRes.reason) get().showToast(evalRes.reason, 'warning');
    }
    const record: ChronicleEra = {
      ...data,
      id,
      createdTurn: isNew ? c.currentTurnNumber : c.entities.eras[id].createdTurn,
    };
    const next: Chronicle = {
      ...c,
      entities: { ...c.entities, eras: { ...c.entities.eras, [id]: record } },
      activeDraft: { ...c.activeDraft, ledger: nextLedger },
    };
    set({ chronicle: next });
    persist(next);
    return true;
  },

  upsertCodex: (data) => {
    if (!get().canMutate()) return false;
    const c = get().chronicle!;
    const isNew = !data.id || !c.entities.codex[data.id];
    const id = data.id && c.entities.codex[data.id] ? data.id : makeId('cdx');
    let nextLedger = c.activeDraft.ledger;
    if (isNew) {
      const action: TurnAction = { type: 'create', category: 'codex' };
      const evalRes = evaluateTurnAction(c.activeDraft.ledger, c.ruleSettings, action);
      if (!evalRes.allowed) {
        get().showToast(evalRes.reason ?? 'Blocked by turn rules.', 'warning');
        return false;
      }
      nextLedger = applyTurnAction(c.activeDraft.ledger, c.ruleSettings, action);
      if (evalRes.isAdvisoryWarning && evalRes.reason) get().showToast(evalRes.reason, 'warning');
    }
    const record: CodexEntry = {
      ...data,
      id,
      linkedTurn: isNew ? c.currentTurnNumber : c.entities.codex[id].linkedTurn,
    };
    const next: Chronicle = {
      ...c,
      entities: { ...c.entities, codex: { ...c.entities.codex, [id]: record } },
      activeDraft: { ...c.activeDraft, ledger: nextLedger },
    };
    set({ chronicle: next });
    persist(next);
    return true;
  },

  setDraftLogText: (logText) => {
    const c = get().chronicle;
    if (!c || c.lockState !== 'unlocked') return;
    const next: Chronicle = {
      ...c,
      activeDraft: { ...c.activeDraft, logText },
    };
    set({ chronicle: next });
    persist(next);
  },

  toggleDraftPinLink: (pinId) => {
    const c = get().chronicle;
    if (!c || c.lockState !== 'unlocked') return;
    const exists = c.activeDraft.linkedPinIds.includes(pinId);
    const linkedPinIds = exists
      ? c.activeDraft.linkedPinIds.filter((id) => id !== pinId)
      : [...c.activeDraft.linkedPinIds, pinId];
    const next: Chronicle = {
      ...c,
      activeDraft: { ...c.activeDraft, linkedPinIds },
    };
    set({ chronicle: next });
    persist(next);
  },

  updateRuleSettings: (nextSettings) => {
    const c = get().chronicle;
    if (!c || c.lockState !== 'unlocked') return;
    const activePlayer = c.players.find((p) => p.id === c.activePlayerId) ?? c.players[0];
    const notices = diffRuleSettings(
      c.ruleSettings,
      nextSettings,
      activePlayer?.name ?? 'Player',
      c.currentTurnNumber,
    );
    const next: Chronicle = {
      ...c,
      ruleSettings: deepClone(nextSettings),
      activeDraft: {
        ...c.activeDraft,
        ruleChangesThisTurn: [...c.activeDraft.ruleChangesThisTurn, ...notices],
      },
    };
    set({
      chronicle: next,
      toast: notices.length
        ? { id: makeId('t'), message: 'Rule change recorded — next player will see a warning banner!', tone: 'warning' }
        : { id: makeId('t'), message: 'Rule settings saved.', tone: 'info' },
    });
    persist(next);
  },

  updateActivePlayer: (partial) => {
    const c = get().chronicle;
    if (!c) return;
    const nextPlayers = c.players.map((p) =>
      p.id === c.activePlayerId ? { ...p, ...partial } : p,
    );
    const next: Chronicle = { ...c, players: nextPlayers };
    set({ chronicle: next });
    persist(next);
  },

  addOrSwitchPlayer: (playerData) => {
    const c = get().chronicle;
    if (!c) return;
    const existing = c.players.find(
      (p) => p.name.toLowerCase() === playerData.name.trim().toLowerCase(),
    );
    if (existing) {
      const next: Chronicle = {
        ...c,
        activePlayerId: existing.id,
        players: c.players.map((p) =>
          p.id === existing.id ? { ...p, ...playerData, id: existing.id } : p,
        ),
      };
      set({ chronicle: next, toast: { id: makeId('t'), message: `Switched to ${existing.name}`, tone: 'info' } });
      persist(next);
      return;
    }
    const newPlayer: PlayerProfile = {
      ...playerData,
      id: makeId('player'),
      name: playerData.name.trim() || 'Friend',
      joinedTurn: c.currentTurnNumber,
    };
    const next: Chronicle = {
      ...c,
      players: [...c.players, newPlayer],
      activePlayerId: newPlayer.id,
    };
    set({ chronicle: next, toast: { id: makeId('t'), message: `Joined as ${newPlayer.name}!`, tone: 'success' } });
    persist(next);
  },

  async sealAndExportCurrentTurn(opts) {
    const c = get().chronicle;
    if (!c) return null;
    try {
      const { chronicle: sealed } = sealCurrentTurn(c, {
        authorId: c.activePlayerId,
        logText: c.activeDraft.logText,
        linkedPinIds: c.activeDraft.linkedPinIds,
      });

      const { bytes, manifest, filename } = await exportChronicleBundle(sealed, {
        getAssetBytes,
      });

      sealed.lastExportUnlockCode = manifest.unlockCode;
      await saveChronicle(sealed);
      const summaries = await listChronicleSummaries();

      if (c.playMode === 'cadenas' && !opts?.skipLocalDownload) {
        await getActivePlatformAdapter().exportChronicleFile(bytes, filename);
      }

      set({
        chronicle: sealed,
        chronicleSummaries: summaries,
        viewingTurnNumber: null,
        undoStack: [],
        redoStack: [],
        modals: { ...get().modals, sealOpen: false },
        toast: {
          id: makeId('t'),
          message:
            c.playMode === 'cadenas'
              ? `Turn ${manifest.latestTurn} sealed & exported (${filename})!`
              : `Turn ${manifest.latestTurn} sealed — pass device to the next player!`,
          tone: 'success',
        },
      });

      return {
        filename,
        unlockCode: manifest.unlockCode,
        bytes,
        turnNumber: manifest.latestTurn,
        chronicleId: sealed.id,
        chronicleTitle: sealed.title,
      };
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : 'Failed to seal turn.', 'error');
      return null;
    }
  },

  unlockHotSeatNextTurn: () => {
    const c = get().chronicle;
    if (!c || c.lockState !== 'hot_seat_handoff') return;
    const next: Chronicle = { ...c, lockState: 'unlocked' };
    set({
      chronicle: next,
      toast: { id: makeId('t'), message: `Turn ${next.currentTurnNumber} unlocked!`, tone: 'success' },
    });
    persist(next);
  },

  async inspectChronicleFile(bytes) {
    const result = await inspectAndImportChronicle(bytes, get().chronicle);
    set((s) => ({
      modals: { ...s.modals, importOpen: true, pendingImport: result },
    }));
  },

  async applyPendingImport(mode) {
    const pending = get().modals.pendingImport;
    if (!pending || !pending.chronicle) return;

    // Persist all imported assets first
    for (const [hash, bytes] of Object.entries(pending.assets)) {
      const meta = pending.chronicle.assets[hash] as AssetRecord | undefined;
      await putAssetBytes(hash, meta?.mimeType || 'image/png', bytes);
    }

    let target = pending.chronicle;
    if (mode === 'copy') {
      target = await cloneChronicleAsCopy(target, '(Imported Copy)');
    } else {
      await saveChronicle(target);
    }

    const assetUrls = await hydrateAssetUrls(target, get().assetUrls);
    const summaries = await listChronicleSummaries();

    set({
      chronicle: target,
      chronicleSummaries: summaries,
      assetUrls,
      activeMapId: target.atlas.activeDefaultMapId || target.atlas.rootWorldIds[0] || null,
      viewMode: 'map',
      viewingTurnNumber: null,
      undoStack: [],
      redoStack: [],
      modals: { ...DEFAULT_MODALS },
      toast: {
        id: makeId('t'),
        message: `Seal broken! Turn ${target.currentTurnNumber} is unlocked and ready.`,
        tone: 'success',
      },
    });
  },

  async exportCurrentSnapshotBackup() {
    const c = get().chronicle;
    if (!c) return;
    const { bytes, filename } = await exportChronicleBundle(c, { getAssetBytes });
    await getActivePlatformAdapter().exportChronicleFile(bytes, `backup-${filename}`);
    get().showToast(`Backup exported as backup-${filename}`, 'success');
  },
}));
