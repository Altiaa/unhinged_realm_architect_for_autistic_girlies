import type { Point2D } from './types';

export interface CameraTransform {
  x: number;
  y: number;
  zoom: number;
  rotationDeg: number;
  tiltDeg: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export const PERSPECTIVE_PX = 1100;
export const MIN_TILT_DEG = 0;
export const MAX_TILT_DEG = 45;
export const DESK_TILT_DEG = 15;

export function normalizeRotationDeg(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  let r = deg % 360;
  if (r > 180) r -= 360;
  if (r <= -180) r += 360;
  return Math.round(r * 100) / 100;
}

export function clampTiltDeg(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  return Math.max(MIN_TILT_DEG, Math.min(MAX_TILT_DEG, Math.round(deg * 100) / 100));
}

/**
 * Projects a world-space point into local container-space screen coordinates,
 * matching CSS `perspective(PERSPECTIVE_PX) rotateX(${tiltDeg}deg)` around center.
 */
export function worldToScreen(
  worldPt: Point2D,
  camera: CameraTransform,
  viewport: ViewportSize,
): Point2D {
  const rotRad = (camera.rotationDeg * Math.PI) / 180;
  const tiltRad = (clampTiltDeg(camera.tiltDeg) * Math.PI) / 180;
  const cosR = Math.cos(rotRad);
  const sinR = Math.sin(rotRad);
  const cosT = Math.cos(tiltRad);
  const sinT = Math.sin(tiltRad);

  const sx = (worldPt.x - camera.x) * camera.zoom;
  const sy = (worldPt.y - camera.y) * camera.zoom;

  const rx = sx * cosR - sy * sinR;
  const ry = sx * sinR + sy * cosR;

  const z = ry * sinT;
  const denom = Math.max(PERSPECTIVE_PX * 0.05, PERSPECTIVE_PX - z);
  const pScale = PERSPECTIVE_PX / denom;

  return {
    x: viewport.width / 2 + rx * pScale,
    y: viewport.height / 2 + ry * cosT * pScale,
  };
}

/**
 * Exact analytic inverse of `worldToScreen`, guarding against extreme horizon angles.
 */
export function screenToWorld(
  screenPt: Point2D,
  camera: CameraTransform,
  viewport: ViewportSize,
): Point2D {
  const rotRad = (camera.rotationDeg * Math.PI) / 180;
  const tiltRad = (clampTiltDeg(camera.tiltDeg) * Math.PI) / 180;
  const cosR = Math.cos(-rotRad);
  const sinR = Math.sin(-rotRad);
  const cosT = Math.cos(tiltRad);
  const sinT = Math.sin(tiltRad);

  const dx = screenPt.x - viewport.width / 2;
  const dy = screenPt.y - viewport.height / 2;

  const denom = Math.max(PERSPECTIVE_PX * 0.05, PERSPECTIVE_PX * cosT + dy * sinT);
  const ry = (dy * PERSPECTIVE_PX) / denom;
  const rx = (dx * (PERSPECTIVE_PX - ry * sinT)) / PERSPECTIVE_PX;

  const sx = rx * cosR - ry * sinR;
  const sy = rx * sinR + ry * cosR;

  const safeZoom = camera.zoom > 0 ? camera.zoom : 1;
  return {
    x: sx / safeZoom + camera.x,
    y: sy / safeZoom + camera.y,
  };
}
