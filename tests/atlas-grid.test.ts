import { describe, expect, it } from 'vitest';
import {
  addChildMapWithPortal,
  addWorldToAtlas,
  createInitialAtlas,
  getChildMaps,
  getMapBreadcrumbs,
  getWorldMaps,
} from '../src/core/atlasHierarchy';
import { createDistanceGrid, measurePolylineInGrids } from '../src/core/distanceGrid';
import type { Kingdom } from '../src/core/types';

describe('WoW-Style Multi-World Atlas Hierarchy', () => {
  it('defaults new maps to "Unknown" and builds breadcrumbs across levels', () => {
    const atlas0 = createInitialAtlas();
    const worldA = getWorldMaps(atlas0)[0];
    expect(worldA.name).toBe('Unknown');
    expect(worldA.level).toBe('world');

    const { atlas: atlas1, child: continent } = addChildMapWithPortal(
      atlas0,
      worldA.id,
      100,
      -50,
      '',
    );
    expect(continent.name).toBe('Unknown');
    expect(continent.level).toBe('continent');

    const { atlas: atlas2, child: region } = addChildMapWithPortal(
      atlas1,
      continent.id,
      20,
      30,
      'Iron Wastes',
    );
    expect(region.level).toBe('region');

    const crumbs = getMapBreadcrumbs(atlas2, region.id);
    expect(crumbs.map((c) => c.name)).toEqual(['Unknown', 'Unknown', 'Iron Wastes']);
    expect(getChildMaps(atlas2, worldA.id)).toHaveLength(1);
    expect(atlas2.maps[worldA.id].portals).toHaveLength(1);

    const { atlas: atlas3 } = addWorldToAtlas(atlas2, 'Valdoria');
    expect(getWorldMaps(atlas3)).toHaveLength(2);
  });
});

describe('Multi-Grid Distance Calculation', () => {
  it('creates unitless grids by default and measures simultaneously across kingdom-colored grids', () => {
    const gNeutral = createDistanceGrid('Survey');
    expect(gNeutral.unitLabel).toBeNull();
    expect(gNeutral.kingdomId).toBeNull();

    const gIron = {
      ...createDistanceGrid('Iron Survey', 'square', 50),
      unitLabel: 'Leagues',
      scalePerCell: 2,
      kingdomId: 'k-iron',
    };

    const kingdoms: Record<string, Kingdom> = {
      'k-iron': {
        id: 'k-iron',
        name: 'Iron Crown',
        color: '#8F2424',
        leader: 'Varis',
        leaderSupportLevel: 'Devoted',
        leaderSupportNotes: 'Forged the charter',
        laws: [],
        calendar: { unitWord: 'Year', unitsPerBaseYear: 1, epochOffset: 0 },
        notes: '',
        createdTurn: 1,
      },
    };

    const results = measurePolylineInGrids(
      [
        { x: 0, y: 0 },
        { x: 200, y: 0 },
      ],
      [gNeutral, gIron],
      kingdoms,
    );

    expect(results).toHaveLength(2);
    expect(results[0].formatted).toBe('2.5 cells');
    expect(results[0].color).toBe('#4A3728');
    expect(results[1].formatted).toBe('8 Leagues');
    expect(results[1].color).toBe('#8F2424');
    expect(results[1].kingdomName).toBe('Iron Crown');
  });
});
