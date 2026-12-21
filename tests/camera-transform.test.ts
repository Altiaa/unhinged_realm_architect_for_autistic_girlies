import { describe, expect, it } from 'vitest';
import {
  clampTiltDeg,
  normalizeRotationDeg,
  screenToWorld,
  worldToScreen,
  type CameraTransform,
} from '../src/core/cameraTransform';
import { buildOrganicPolygon, buildOrganicPolyline } from '../src/canvas/organicInk';

describe('2.5D Tabletop Viewing Angle Projection Math', () => {
  const viewport = { width: 1200, height: 800 };
  const samplePoints = [
    { x: 0, y: 0 },
    { x: 180, y: -120 },
    { x: -240, y: 150 },
    { x: 45, y: 260 },
  ];

  const cameras: CameraTransform[] = [
    { x: 0, y: 0, zoom: 1, rotationDeg: 0, tiltDeg: 0 },
    { x: 30, y: -50, zoom: 1.5, rotationDeg: -15, tiltDeg: 0 },
    { x: 0, y: 0, zoom: 1, rotationDeg: 0, tiltDeg: 15 },
    { x: -40, y: 20, zoom: 0.5, rotationDeg: 90, tiltDeg: 35 },
    { x: 120, y: -80, zoom: 2.5, rotationDeg: 165, tiltDeg: 45 },
  ];

  it('round-trips worldToScreen -> screenToWorld accurately across rotation, tilt & zoom', () => {
    for (const cam of cameras) {
      for (const pt of samplePoints) {
        const scr = worldToScreen(pt, cam, viewport);
        const back = screenToWorld(scr, cam, viewport);
        expect(Number.isFinite(back.x)).toBe(true);
        expect(Number.isFinite(back.y)).toBe(true);
        expect(Math.abs(back.x - pt.x)).toBeLessThan(0.01);
        expect(Math.abs(back.y - pt.y)).toBeLessThan(0.01);
      }
    }
  });

  it('clamps tilt to [0, 45] and normalizes rotation into (-180, 180]', () => {
    expect(clampTiltDeg(-10)).toBe(0);
    expect(clampTiltDeg(60)).toBe(45);
    expect(normalizeRotationDeg(370)).toBe(10);
    expect(normalizeRotationDeg(-190)).toBe(170);
  });
});

describe('Deterministic Organic Hand-Inked Quill Geometry', () => {
  it('produces identical subdivided polygons for the same seed with no NaNs', () => {
    const tri = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 50, y: 80 },
    ];
    const run1 = buildOrganicPolygon(tri, 'kingdom-iron-crown', 3, 20);
    const run2 = buildOrganicPolygon(tri, 'kingdom-iron-crown', 3, 20);
    expect(run1.length).toBeGreaterThan(tri.length);
    expect(run1).toEqual(run2);
    for (const p of run1) {
      expect(Number.isFinite(p.x)).toBe(true);
      expect(Number.isFinite(p.y)).toBe(true);
    }

    const otherSeed = buildOrganicPolygon(tri, 'kingdom-other', 3, 20);
    expect(otherSeed).not.toEqual(run1);
  });

  it('keeps polyline endpoints pinned while wobbling interior points', () => {
    const line = [
      { x: 0, y: 0 },
      { x: 50, y: 10 },
      { x: 100, y: 0 },
    ];
    const wobbled = buildOrganicPolyline(line, 'river-1', 2);
    expect(wobbled[0]).toEqual(line[0]);
    expect(wobbled[2]).toEqual(line[2]);
    expect(wobbled[1]).not.toEqual(line[1]);
  });
});
