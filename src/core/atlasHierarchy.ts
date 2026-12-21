import type { AtlasState, MapLevel, MapNode, MapPortal, Point2D } from './types';

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function createMapNode(
  parentMapId: string | null,
  level: MapLevel,
  name: string = 'Unknown',
  createdTurn: number = 1,
  cosmosPosition: Point2D = { x: 0, y: 0 },
): MapNode {
  return {
    id: makeId('map'),
    name: name.trim() || 'Unknown',
    parentMapId,
    level,
    baseImageAssetHash: null,
    cosmosPosition,
    stamps: [],
    placedImages: [],
    paths: [],
    labels: [],
    terrains: [],
    influences: [],
    dangerZones: [],
    grids: [],
    portals: [],
    createdTurn,
  };
}

export function createInitialAtlas(initialWorldName: string = 'Unknown'): AtlasState {
  const world = createMapNode(null, 'world', initialWorldName, 1, { x: 0, y: 0 });
  return {
    maps: { [world.id]: world },
    rootWorldIds: [world.id],
    activeDefaultMapId: world.id,
  };
}

export function getMapBreadcrumbs(atlas: AtlasState, mapId: string): MapNode[] {
  const chain: MapNode[] = [];
  const visited = new Set<string>();
  let curr: MapNode | undefined = atlas.maps[mapId];
  while (curr && !visited.has(curr.id)) {
    visited.add(curr.id);
    chain.unshift(curr);
    curr = curr.parentMapId ? atlas.maps[curr.parentMapId] : undefined;
  }
  return chain;
}

export function getChildMaps(atlas: AtlasState, parentMapId: string): MapNode[] {
  return Object.values(atlas.maps).filter((m) => m.parentMapId === parentMapId);
}

export function getWorldMaps(atlas: AtlasState): MapNode[] {
  return atlas.rootWorldIds
    .map((id) => atlas.maps[id])
    .filter((m): m is MapNode => Boolean(m));
}

export function nextChildLevel(level: MapLevel): MapLevel {
  if (level === 'world') return 'continent';
  if (level === 'continent') return 'region';
  return 'local';
}

export function addWorldToAtlas(
  atlas: AtlasState,
  name: string = 'Unknown',
  createdTurn: number = 1,
): { atlas: AtlasState; world: MapNode } {
  const count = atlas.rootWorldIds.length;
  const angle = (count * 2.1) % (Math.PI * 2);
  const radius = count === 0 ? 0 : 180 + Math.floor(count / 3) * 110;
  const world = createMapNode(null, 'world', name, createdTurn, {
    x: Math.round(Math.cos(angle) * radius),
    y: Math.round(Math.sin(angle) * radius),
  });
  return {
    world,
    atlas: {
      ...atlas,
      maps: { ...atlas.maps, [world.id]: world },
      rootWorldIds: [...atlas.rootWorldIds, world.id],
    },
  };
}

export function addChildMapWithPortal(
  atlas: AtlasState,
  parentMapId: string,
  x: number,
  y: number,
  name: string = 'Unknown',
  createdTurn: number = 1,
): { atlas: AtlasState; child: MapNode; portal: MapPortal } {
  const parent = atlas.maps[parentMapId];
  if (!parent) {
    throw new Error(`Parent map "${parentMapId}" not found.`);
  }
  const child = createMapNode(parentMapId, nextChildLevel(parent.level), name, createdTurn);
  const portal: MapPortal = {
    id: makeId('portal'),
    sourceMapId: parentMapId,
    targetMapId: child.id,
    label: child.name,
    x,
    y,
  };
  return {
    child,
    portal,
    atlas: {
      ...atlas,
      maps: {
        ...atlas.maps,
        [child.id]: child,
        [parentMapId]: {
          ...parent,
          portals: [...parent.portals, portal],
        },
      },
    },
  };
}

export function linkPortalBetweenMaps(
  atlas: AtlasState,
  sourceMapId: string,
  targetMapId: string,
  x: number,
  y: number,
  label?: string,
): { atlas: AtlasState; portal: MapPortal } {
  const source = atlas.maps[sourceMapId];
  const target = atlas.maps[targetMapId];
  if (!source || !target) {
    throw new Error('Source or target map not found.');
  }
  const portal: MapPortal = {
    id: makeId('portal'),
    sourceMapId,
    targetMapId,
    label: label?.trim() || target.name,
    x,
    y,
  };
  return {
    portal,
    atlas: {
      ...atlas,
      maps: {
        ...atlas.maps,
        [sourceMapId]: {
          ...source,
          portals: [...source.portals, portal],
        },
      },
    },
  };
}
