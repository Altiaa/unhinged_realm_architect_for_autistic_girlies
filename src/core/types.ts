export type MapLevel = 'world' | 'continent' | 'region' | 'local';

export type TerrainType =
  | 'Mountain'
  | 'Plains'
  | 'Swamp'
  | 'Desert'
  | 'Forest'
  | 'Jungle'
  | 'River'
  | 'Ocean';

export type InfluenceEntityKind = 'kingdom' | 'religion' | 'language';
export type InfluenceControl = 'core' | 'contested';

export type DangerCategory =
  | 'Volcano'
  | 'Flood'
  | 'Blight'
  | 'Monster'
  | 'Seismic'
  | 'Arcane'
  | 'Custom';

export type PathKind = 'river' | 'road' | 'coastline' | 'ink';
export type LabelTier = 'continent' | 'region' | 'landmark';
export type GridShape = 'square' | 'hex';
export type BlendMode = 'normal' | 'multiply';

export type LeaderSupportLevel = 'Devoted' | 'Stable' | 'Divided' | 'Fearful' | 'Rebellious';
export type HeroStatus = 'Alive' | 'Fallen' | 'Legendary' | 'Missing';
export type DiplomacyKind = 'Alliance' | 'War' | 'Truce' | 'Vassal' | 'Trade Route' | 'Rivalry';
export type CodexCategory = 'Place' | 'Artifact' | 'Creature' | 'Event' | 'Custom';

export type TurnRuleMode = 'advisory' | 'hard_block' | 'influence_points';
export type PlayMode = 'cadenas' | 'hot_seat';
export type LockState = 'unlocked' | 'awaiting_import' | 'hot_seat_handoff';

export type TurnCategory =
  | 'kingdom'
  | 'religion'
  | 'language'
  | 'hero'
  | 'diplomacy'
  | 'codex'
  | 'era'
  | 'dangerZone';

export interface Point2D {
  x: number;
  y: number;
}

export interface CalendarConfig {
  unitWord: string;
  unitsPerBaseYear: number;
  epochOffset: number;
}

export interface PlayerProfile {
  id: string;
  name: string;
  color: string;
  isDaisy: boolean;
  daisyUnlocked: boolean;
  joinedTurn: number;
}

export interface AssetRecord {
  hash: string;
  name: string;
  mimeType: string;
  ext: string;
  kind: 'base_map' | 'placed_drawing' | 'custom_stamp' | 'hero_portrait';
  knockoutWhite?: boolean;
  width?: number;
  height?: number;
  createdAt: string;
}

export interface CustomStampDef {
  id: string;
  name: string;
  assetHash: string;
  knockoutWhite: boolean;
  blendMode: BlendMode;
  createdTurn: number;
}

export interface MapStamp {
  id: string;
  stampKey: string; // built-in id or `custom:<customStampId>`
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
  createdTurn: number;
}

export interface PlacedImage {
  id: string;
  assetHash: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  blendMode: BlendMode;
  isBaseMap?: boolean;
  createdTurn: number;
}

export interface MapPath {
  id: string;
  kind: PathKind;
  points: Point2D[];
  width: number;
  color?: string;
  opacity: number;
  isParchmentCover?: boolean;
  createdTurn: number;
}

export interface MapLabel {
  id: string;
  text: string;
  x: number;
  y: number;
  tier: LabelTier;
  rotation: number;
  color?: string;
  createdTurn: number;
}

export interface TerrainPolygon {
  id: string;
  terrain: TerrainType;
  points: Point2D[];
  label?: string;
  createdTurn: number;
}

export interface InfluencePolygon {
  id: string;
  entityKind: InfluenceEntityKind;
  entityId: string;
  control: InfluenceControl;
  points: Point2D[];
  notes?: string;
  createdTurn: number;
}

export interface DangerZone {
  id: string;
  name: string;
  category: DangerCategory;
  points: Point2D[];
  notes: string;
  createdTurn: number;
}

export interface DistanceGrid {
  id: string;
  name: string;
  shape: GridShape;
  cellSizePx: number;
  originX: number;
  originY: number;
  unitLabel: string | null;
  scalePerCell: number;
  kingdomId: string | null;
  visible: boolean;
  opacity: number;
}

export interface PoiPin {
  id: string;
  mapId: string;
  title: string;
  x: number;
  y: number;
  color: string;
  notes: string;
  createdTurn: number;
  createdByPlayerId: string;
}

export interface MapPortal {
  id: string;
  sourceMapId: string;
  targetMapId: string;
  label: string;
  x: number;
  y: number;
}

export interface MapNode {
  id: string;
  name: string; // defaults to "Unknown"
  parentMapId: string | null;
  level: MapLevel;
  baseImageAssetHash: string | null;
  cosmosPosition: Point2D;
  stamps: MapStamp[];
  placedImages: PlacedImage[];
  paths: MapPath[];
  labels: MapLabel[];
  terrains: TerrainPolygon[];
  influences: InfluencePolygon[];
  dangerZones: DangerZone[];
  grids: DistanceGrid[];
  portals: MapPortal[];
  createdTurn: number;
}

export interface AtlasState {
  maps: Record<string, MapNode>;
  rootWorldIds: string[];
  activeDefaultMapId: string;
}

export interface LawEntry {
  id: string;
  text: string;
  turnEnacted: number;
}

export interface Kingdom {
  id: string;
  name: string;
  color: string;
  leader: string;
  leaderSupportLevel: LeaderSupportLevel;
  leaderSupportNotes: string;
  laws: LawEntry[];
  calendar: CalendarConfig;
  notes: string;
  createdTurn: number;
}

export interface Religion {
  id: string;
  name: string;
  color: string;
  leader: string;
  followerSupportLevel: LeaderSupportLevel;
  followerSupportNotes: string;
  tenets: LawEntry[];
  calendar: CalendarConfig;
  notes: string;
  createdTurn: number;
}

export interface Language {
  id: string;
  name: string;
  color: string;
  speakers: string;
  scriptAndDialects: string;
  calendar: CalendarConfig;
  notes: string;
  createdTurn: number;
}

export interface HeroDeed {
  id: string;
  turn: number;
  text: string;
}

export interface Hero {
  id: string;
  name: string;
  portraitRef: string; // `bank:<id>` or `asset:<sha256>`
  birthTurn: number;
  startingAge: number;
  currentAge: number;
  status: HeroStatus;
  kingdomId: string | null;
  religionId: string | null;
  languageId: string | null;
  mapPlacement: { mapId: string; x: number; y: number } | null;
  deeds: HeroDeed[];
  notes: string;
  createdTurn: number;
}

export interface DiplomacyRoute {
  id: string;
  kind: DiplomacyKind;
  fromEntityId: string;
  toEntityId: string;
  status: string;
  notes: string;
  mapId: string | null;
  points: Point2D[];
  createdTurn: number;
}

export interface ChronicleEra {
  id: string;
  name: string;
  startTurn: number;
  description: string;
  createdTurn: number;
}

export interface CodexEntry {
  id: string;
  title: string;
  category: CodexCategory;
  body: string;
  linkedMapId: string | null;
  linkedTurn: number;
}

export interface WorldEntities {
  kingdoms: Record<string, Kingdom>;
  religions: Record<string, Religion>;
  languages: Record<string, Language>;
  heroes: Record<string, Hero>;
  diplomacy: Record<string, DiplomacyRoute>;
  eras: Record<string, ChronicleEra>;
  codex: Record<string, CodexEntry>;
  pins: Record<string, PoiPin>;
  customStamps: Record<string, CustomStampDef>;
}

export interface InfluenceCosts {
  kingdom: number;
  religion: number;
  language: number;
  era: number;
  hero: number;
  diplomacy: number;
  dangerZone: number;
  lawOrLeaderUpdate: number;
  codex: number;
}

export interface TurnRuleSettings {
  mode: TurnRuleMode;
  influencePerTurn: number;
  influenceCosts: InfluenceCosts;
}

export interface RuleChangeNotice {
  id: string;
  turnNumber: number;
  authorName: string;
  field: string;
  summary: string;
  createdAt: string;
}

export interface TurnLedger {
  creations: Record<TurnCategory, number>;
  entityUpdates: Record<string, number>; // entityId -> updates this turn
  influenceSpent: number;
}

export type TurnAction =
  | { type: 'create'; category: TurnCategory }
  | { type: 'update_structure'; entityKind: 'kingdom' | 'religion'; entityId: string };

export interface ChronicleLog {
  id: string;
  turnNumber: number;
  baseYear: number;
  authorId: string;
  authorName: string;
  authorColor: string;
  text: string;
  linkedPinIds: string[];
  sealedAt: string;
  prevTurnHash: string;
  turnHash: string;
}

export interface WorldStateSnapshot {
  atlas: AtlasState;
  entities: WorldEntities;
}

export interface TurnSnapshot {
  turnNumber: number;
  baseYear: number;
  authorId: string;
  authorName: string;
  turnHash: string;
  prevTurnHash: string;
  sealedAt: string;
  state: WorldStateSnapshot;
}

export interface ActiveDraft {
  turnNumber: number;
  baseYear: number;
  logText: string;
  linkedPinIds: string[];
  ledger: TurnLedger;
  ruleChangesThisTurn: RuleChangeNotice[];
}

export interface Chronicle {
  id: string;
  title: string;
  playMode: PlayMode;
  lockState: LockState;
  ruleSettings: TurnRuleSettings;
  pendingRuleWarnings: RuleChangeNotice[];
  players: PlayerProfile[];
  activePlayerId: string;
  currentTurnNumber: number;
  currentBaseYear: number;
  atlas: AtlasState;
  entities: WorldEntities;
  assets: Record<string, AssetRecord>;
  activeDraft: ActiveDraft;
  logs: ChronicleLog[];
  snapshots: TurnSnapshot[];
  lastTurnHash: string;
  lastExportUnlockCode: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChronicleManifest {
  formatVersion: 1;
  appName: string;
  chronicleId: string;
  chronicleTitle: string;
  latestTurn: number;
  latestBaseYear: number;
  latestTurnHash: string;
  lastAuthorId: string;
  lastAuthorName: string;
  unlockCode: string;
  playMode: PlayMode;
  hasRuleWarnings: boolean;
  exportedAt: string;
  assetHashes: string[];
}

export interface LayerVisibility {
  baseMaps: boolean;
  stamps: boolean;
  paths: boolean;
  labels: boolean;
  kingdoms: boolean;
  religions: boolean;
  languages: boolean;
  terrain: boolean;
  dangerZones: boolean;
  grids: boolean;
  diplomacy: boolean;
  heroes: boolean;
  pins: boolean;
  portals: boolean;
}

export interface LayerOpacity {
  baseMaps: number;
  kingdoms: number;
  religions: number;
  languages: number;
  terrain: number;
  dangerZones: number;
}

export type ActiveTool =
  | 'select'
  | 'stamp'
  | 'river'
  | 'road'
  | 'coastline'
  | 'ink'
  | 'cover_brush'
  | 'eraser'
  | 'label'
  | 'terrain'
  | 'influence'
  | 'danger'
  | 'ruler'
  | 'pin'
  | 'portal'
  | 'hero'
  | 'diplomacy';

export interface CalendarPerspective {
  kind: 'base' | 'kingdom' | 'religion' | 'language';
  entityId: string | null;
}

export interface ChronicleSummary {
  id: string;
  title: string;
  currentTurnNumber: number;
  currentBaseYear: number;
  playMode: PlayMode;
  lockState: LockState;
  updatedAt: string;
}
