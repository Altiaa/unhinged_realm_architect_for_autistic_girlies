import { makeId } from './atlasHierarchy';
import type { DistanceGrid, GridShape, Kingdom, Point2D } from './types';

export interface GridMeasurement {
  gridId: string;
  gridName: string;
  kingdomId: string | null;
  kingdomName: string | null;
  color: string;
  cells: number;
  distanceValue: number;
  unitLabel: string | null;
  formatted: string;
}

export function createDistanceGrid(
  name: string = 'Unnamed Grid',
  shape: GridShape = 'square',
  cellSizePx: number = 80,
): DistanceGrid {
  return {
    id: makeId('grid'),
    name: name.trim() || 'Unnamed Grid',
    shape,
    cellSizePx: Math.max(12, Math.round(cellSizePx)),
    originX: 0,
    originY: 0,
    unitLabel: null,
    scalePerCell: 1,
    kingdomId: null,
    visible: true,
    opacity: 0.48,
  };
}

export function polylineLengthPx(points: Point2D[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return total;
}

export function measurePolylineInGrids(
  points: Point2D[],
  grids: DistanceGrid[],
  kingdoms: Record<string, Kingdom>,
): GridMeasurement[] {
  const px = polylineLengthPx(points);
  return grids
    .filter((g) => g.visible)
    .map((grid) => {
      const safeCell = grid.cellSizePx > 0 ? grid.cellSizePx : 80;
      const cells = Math.round((px / safeCell) * 100) / 100;
      const safeScale =
        Number.isFinite(grid.scalePerCell) && grid.scalePerCell > 0 ? grid.scalePerCell : 1;
      const distanceValue = Math.round(cells * safeScale * 100) / 100;
      const kingdom = grid.kingdomId ? kingdoms[grid.kingdomId] ?? null : null;
      const unitLabel = grid.unitLabel?.trim() || null;
      const formatted = unitLabel ? `${distanceValue} ${unitLabel}` : `${cells} cells`;
      return {
        gridId: grid.id,
        gridName: grid.name,
        kingdomId: kingdom?.id ?? null,
        kingdomName: kingdom?.name ?? null,
        color: kingdom?.color ?? '#4A3728',
        cells,
        distanceValue,
        unitLabel,
        formatted,
      };
    });
}
