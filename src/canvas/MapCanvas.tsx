import React, { useCallback, useEffect, useRef, useState } from 'react';
import { resolveHeroPortraitUrl } from '../assets/heroPortraits';
import { TOLKIEN_STAMPS, stampToDataUrl } from '../assets/tolkienStamps';
import { PARCHMENT_BG } from '../core/colors';
import { measurePolylineInGrids } from '../core/distanceGrid';
import { resolveWorldAtTurn } from '../core/turnEngine';
import type { MapNode, Point2D, TerrainType } from '../core/types';
import { useAtlasStore } from '../store/useAtlasStore';
import {
  DANGER_META,
  TERRAIN_META,
  getContestedStripePattern,
  getDangerStipplePattern,
  getTerrainPattern,
} from './overlayPatterns';
import { getParchmentTileCanvas } from './parchmentTexture';

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 64;

function pointInPolygon(pt: Point2D, poly: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

const imageCache = new Map<string, HTMLImageElement>();

function getCachedImage(src: string, onLoad: () => void): HTMLImageElement | null {
  if (!src) return null;
  const existing = imageCache.get(src);
  if (existing) {
    return existing.complete && existing.naturalWidth > 0 ? existing : null;
  }
  const img = new Image();
  img.onload = () => onLoad();
  img.src = src;
  imageCache.set(src, img);
  return null;
}

const STAMP_MAP = new Map(TOLKIEN_STAMPS.map((s) => [s.id, stampToDataUrl(s)]));

export const MapCanvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const chronicle = useAtlasStore((s) => s.chronicle);
  const activeMapId = useAtlasStore((s) => s.activeMapId);
  const assetUrls = useAtlasStore((s) => s.assetUrls);
  const camera = useAtlasStore((s) => s.camera);
  const setCamera = useAtlasStore((s) => s.setCamera);
  const activeTool = useAtlasStore((s) => s.activeTool);
  const toolOptions = useAtlasStore((s) => s.toolOptions);
  const layerVisibility = useAtlasStore((s) => s.layerVisibility);
  const layerOpacity = useAtlasStore((s) => s.layerOpacity);
  const viewingTurnNumber = useAtlasStore((s) => s.viewingTurnNumber);
  const focusedPinId = useAtlasStore((s) => s.focusedPinId);
  const rulerPoints = useAtlasStore((s) => s.rulerPoints);
  const setRulerPoints = useAtlasStore((s) => s.setRulerPoints);

  const addStamp = useAtlasStore((s) => s.addStamp);
  const moveStamp = useAtlasStore((s) => s.moveStamp);
  const addPath = useAtlasStore((s) => s.addPath);
  const addLabel = useAtlasStore((s) => s.addLabel);
  const addTerrain = useAtlasStore((s) => s.addTerrain);
  const addInfluence = useAtlasStore((s) => s.addInfluence);
  const addDangerZone = useAtlasStore((s) => s.addDangerZone);
  const removeElementAt = useAtlasStore((s) => s.removeElementAt);
  const addPoiPin = useAtlasStore((s) => s.addPoiPin);
  const createChildMapPortalAt = useAtlasStore((s) => s.createChildMapPortalAt);
  const placeHeroOnMap = useAtlasStore((s) => s.placeHeroOnMap);
  const setDiplomacyPolyline = useAtlasStore((s) => s.setDiplomacyPolyline);
  const setActiveMapId = useAtlasStore((s) => s.setActiveMapId);
  const setFocusedPin = useAtlasStore((s) => s.setFocusedPin);
  const setChronicleBarExpanded = useAtlasStore((s) => s.setChronicleBarExpanded);
  const showToast = useAtlasStore((s) => s.showToast);

  const [renderTick, setRenderTick] = useState(0);
  const [draftPoly, setDraftPoly] = useState<Point2D[]>([]);
  const [draftStroke, setDraftStroke] = useState<Point2D[]>([]);
  const [hoverInfo, setHoverInfo] = useState<{
    screenX: number;
    screenY: number;
    terrain: TerrainType | null;
    danger: string | null;
    influence: string | null;
  } | null>(null);

  const dragRef = useRef<{
    mode: 'pan' | 'stroke' | 'move_stamp' | 'pinch' | null;
    startScreenX: number;
    startScreenY: number;
    startCamX: number;
    startCamY: number;
    stampId?: string;
    pinchStartDist?: number;
    pinchStartZoom?: number;
  }>({ mode: null, startScreenX: 0, startScreenY: 0, startCamX: 0, startCamY: 0 });

  const pointersRef = useRef(new Map<number, { x: number; y: number }>());

  const resolved = chronicle ? resolveWorldAtTurn(chronicle, viewingTurnNumber) : null;
  const activeMap: MapNode | null =
    resolved && activeMapId ? resolved.state.atlas.maps[activeMapId] ?? null : null;

  const bumpRender = useCallback(() => setRenderTick((t) => t + 1), []);

  const screenToWorld = useCallback(
    (clientX: number, clientY: number): Point2D => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const sx = clientX - rect.left - rect.width / 2;
      const sy = clientY - rect.top - rect.height / 2;
      return {
        x: sx / camera.zoom + camera.x,
        y: sy / camera.zoom + camera.y,
      };
    },
    [camera],
  );

  // Commit active polygon / polyline draft
  const commitDraftPolygon = useCallback(() => {
    if (activeTool === 'terrain' && draftPoly.length >= 3) {
      addTerrain({ terrain: toolOptions.terrainType, points: draftPoly });
      setDraftPoly([]);
    } else if (activeTool === 'influence' && draftPoly.length >= 3) {
      if (!toolOptions.influenceEntityId) {
        showToast(`Select a ${toolOptions.influenceEntityKind} in the tool drawer first.`, 'warning');
      } else {
        addInfluence({
          entityKind: toolOptions.influenceEntityKind,
          entityId: toolOptions.influenceEntityId,
          control: toolOptions.influenceControl,
          points: draftPoly,
        });
      }
      setDraftPoly([]);
    } else if (activeTool === 'danger' && draftPoly.length >= 3) {
      addDangerZone({
        name: toolOptions.dangerName.trim() || `${toolOptions.dangerCategory} Zone`,
        category: toolOptions.dangerCategory,
        points: draftPoly,
        notes: '',
      });
      setDraftPoly([]);
    } else if (activeTool === 'diplomacy' && draftPoly.length >= 2 && activeMapId) {
      if (!toolOptions.diplomacyIdToDraw) {
        showToast('Select a Diplomacy / Trade Route first.', 'warning');
      } else {
        setDiplomacyPolyline(toolOptions.diplomacyIdToDraw, activeMapId, draftPoly);
      }
      setDraftPoly([]);
    }
  }, [
    activeTool,
    draftPoly,
    toolOptions,
    addTerrain,
    addInfluence,
    addDangerZone,
    setDiplomacyPolyline,
    activeMapId,
    showToast,
  ]);

  useEffect(() => {
    setDraftPoly([]);
    setDraftStroke([]);
    if (activeTool !== 'ruler') setRulerPoints([]);
  }, [activeTool, setRulerPoints]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && draftPoly.length >= 2) {
        commitDraftPolygon();
      } else if (e.key === 'Escape') {
        setDraftPoly([]);
        setDraftStroke([]);
        setRulerPoints([]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [draftPoly, commitDraftPolygon, setRulerPoints]);

  // Main Canvas Draw Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || !resolved || !activeMap) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (width <= 0 || height <= 0) return;

    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Endless Seamless Parchment Background
    const tile = getParchmentTileCanvas();
    const parchmentPattern = ctx.createPattern(tile, 'repeat');
    if (parchmentPattern) {
      ctx.save();
      ctx.translate(width / 2 - camera.x * camera.zoom, height / 2 - camera.y * camera.zoom);
      ctx.scale(camera.zoom, camera.zoom);
      ctx.fillStyle = parchmentPattern;
      const halfW = width / (2 * camera.zoom) + 64;
      const halfH = height / (2 * camera.zoom) + 64;
      ctx.fillRect(camera.x - halfW, camera.y - halfH, halfW * 2, halfH * 2);
      ctx.restore();
    } else {
      ctx.fillStyle = PARCHMENT_BG;
      ctx.fillRect(0, 0, width, height);
    }

    // Enter World Space
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    const invZ = 1 / camera.zoom;

    // 2. Base Maps & Placed Second Drawings
    if (layerVisibility.baseMaps) {
      for (const imgRec of activeMap.placedImages) {
        const src = assetUrls[imgRec.assetHash];
        if (!src) continue;
        const htmlImg = getCachedImage(src, bumpRender);
        if (!htmlImg) continue;
        ctx.save();
        ctx.globalAlpha = imgRec.opacity * layerOpacity.baseMaps;
        ctx.globalCompositeOperation = imgRec.blendMode === 'multiply' ? 'multiply' : 'source-over';
        ctx.translate(imgRec.x, imgRec.y);
        ctx.rotate(imgRec.rotation);
        ctx.drawImage(htmlImg, -imgRec.width / 2, -imgRec.height / 2, imgRec.width, imgRec.height);
        ctx.restore();
      }
    }

    // 3. Terrain Polygons (8 Types)
    if (layerVisibility.terrain) {
      for (const ter of activeMap.terrains) {
        if (ter.points.length < 3) continue;
        ctx.save();
        ctx.beginPath();
        ter.points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();
        const pat = getTerrainPattern(ctx, ter.terrain, layerOpacity.terrain);
        ctx.fillStyle = pat ?? TERRAIN_META[ter.terrain].tint;
        ctx.fill();
        ctx.strokeStyle = TERRAIN_META[ter.terrain].color;
        ctx.globalAlpha = layerOpacity.terrain * 0.65;
        ctx.lineWidth = Math.max(1, 1.5 * invZ);
        ctx.setLineDash([4 * invZ, 4 * invZ]);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4. Influence Overlays (Kingdoms, Religions, Languages — Core & 45° Contested Stripes)
    const entities = resolved.state.entities;
    const drawInfluenceLayer = (kind: 'kingdom' | 'religion' | 'language', visible: boolean, opacity: number) => {
      if (!visible) return;
      const list = activeMap.influences.filter((i) => i.entityKind === kind);
      list.forEach((inf, idx) => {
        if (inf.points.length < 3) return;
        const entity =
          kind === 'kingdom'
            ? entities.kingdoms[inf.entityId]
            : kind === 'religion'
              ? entities.religions[inf.entityId]
              : entities.languages[inf.entityId];
        if (!entity) return;

        ctx.save();
        ctx.beginPath();
        inf.points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();

        if (inf.control === 'contested') {
          const pat = getContestedStripePattern(ctx, entity.color, opacity, idx % 2 === 1);
          ctx.fillStyle = pat ?? entity.color;
          ctx.fill();
          ctx.strokeStyle = entity.color;
          ctx.lineWidth = Math.max(1.2, 2.2 * invZ);
          ctx.setLineDash([7 * invZ, 4 * invZ]);
          ctx.stroke();
        } else {
          ctx.globalAlpha = opacity * 0.55;
          ctx.fillStyle = entity.color;
          ctx.fill();
          ctx.globalAlpha = Math.min(0.95, opacity + 0.35);
          ctx.strokeStyle = entity.color;
          ctx.lineWidth = Math.max(1.2, 2.2 * invZ);
          ctx.stroke();
        }
        ctx.restore();
      });
    };

    drawInfluenceLayer('kingdom', layerVisibility.kingdoms, layerOpacity.kingdoms);
    drawInfluenceLayer('religion', layerVisibility.religions, layerOpacity.religions);
    drawInfluenceLayer('language', layerVisibility.languages, layerOpacity.languages);

    // 5. Potential / Future Danger Zones (Light Tint + Stippled Dots)
    if (layerVisibility.dangerZones) {
      for (const dz of activeMap.dangerZones) {
        if (dz.points.length < 3) continue;
        const meta = DANGER_META[dz.category];
        ctx.save();
        ctx.beginPath();
        dz.points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();
        const pat = getDangerStipplePattern(ctx, dz.category, layerOpacity.dangerZones);
        ctx.fillStyle = pat ?? meta.tint;
        ctx.fill();
        ctx.strokeStyle = meta.border;
        ctx.lineWidth = Math.max(1, 1.8 * invZ);
        ctx.setLineDash([3 * invZ, 4 * invZ]);
        ctx.stroke();
        ctx.restore();

        // Hazard centroid label
        const cx = dz.points.reduce((a, p) => a + p.x, 0) / dz.points.length;
        const cy = dz.points.reduce((a, p) => a + p.y, 0) / dz.points.length;
        ctx.save();
        ctx.font = `italic ${Math.max(10, 12 * invZ)}px Georgia, serif`;
        ctx.fillStyle = meta.dot;
        ctx.textAlign = 'center';
        ctx.fillText(`⚠ ${dz.name}`, cx, cy);
        ctx.restore();
      }
    }

    // 6. Paths (Rivers, Roads, Coastlines, Freehand Ink, Parchment Cover)
    if (layerVisibility.paths) {
      for (const path of activeMap.paths) {
        if (path.points.length < 2) continue;
        ctx.save();
        ctx.beginPath();
        path.points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = path.opacity;
        if (path.isParchmentCover) {
          ctx.strokeStyle = PARCHMENT_BG;
          ctx.lineWidth = path.width;
        } else if (path.kind === 'river') {
          ctx.strokeStyle = '#3E7A80';
          ctx.lineWidth = path.width;
        } else if (path.kind === 'road') {
          ctx.strokeStyle = '#6B503A';
          ctx.lineWidth = Math.max(1.5, path.width * 0.65);
          ctx.setLineDash([path.width * 2, path.width * 1.4]);
        } else {
          ctx.strokeStyle = path.color || '#2E2118';
          ctx.lineWidth = path.width;
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    // 7. Diplomacy & Trade Route Lines
    if (layerVisibility.diplomacy) {
      for (const route of Object.values(entities.diplomacy)) {
        if (route.mapId !== activeMap.id || route.points.length < 2) continue;
        ctx.save();
        ctx.beginPath();
        route.points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        const isWar = route.kind === 'War';
        const isTrade = route.kind === 'Trade Route';
        ctx.strokeStyle = isWar ? '#8F2424' : isTrade ? '#B8860B' : '#1F4B7A';
        ctx.lineWidth = Math.max(1.5, 2.5 * invZ);
        ctx.setLineDash(isTrade ? [5 * invZ, 5 * invZ] : [10 * invZ, 5 * invZ]);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 8. Multi-Grid Distance Overlays (Square or Hex, Kingdom-Color-Coded)
    if (layerVisibility.grids && activeMap.grids.length > 0) {
      const left = camera.x - width / (2 * camera.zoom) - 100;
      const right = camera.x + width / (2 * camera.zoom) + 100;
      const top = camera.y - height / (2 * camera.zoom) - 100;
      const bottom = camera.y + height / (2 * camera.zoom) + 100;

      for (const grid of activeMap.grids) {
        if (!grid.visible) continue;
        const kingdom = grid.kingdomId ? entities.kingdoms[grid.kingdomId] : null;
        const color = kingdom?.color ?? '#4A3728';
        const step = Math.max(12, grid.cellSizePx);
        // Prevent dense grid lag when zoomed far out
        if (step * camera.zoom < 10) continue;

        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = grid.opacity;
        ctx.lineWidth = Math.max(0.6, invZ);
        ctx.beginPath();

        if (grid.shape === 'square') {
          const startX = Math.floor((left - grid.originX) / step) * step + grid.originX;
          const startY = Math.floor((top - grid.originY) / step) * step + grid.originY;
          for (let x = startX; x <= right; x += step) {
            ctx.moveTo(x, top);
            ctx.lineTo(x, bottom);
          }
          for (let y = startY; y <= bottom; y += step) {
            ctx.moveTo(left, y);
            ctx.lineTo(right, y);
          }
        } else {
          const r = step * 0.55;
          const hexH = Math.sqrt(3) * r;
          const colStep = r * 1.5;
          const startCol = Math.floor((left - grid.originX) / colStep) - 1;
          const endCol = Math.ceil((right - grid.originX) / colStep) + 1;
          const startRow = Math.floor((top - grid.originY) / hexH) - 1;
          const endRow = Math.ceil((bottom - grid.originY) / hexH) + 1;
          for (let c = startCol; c <= endCol; c++) {
            for (let row = startRow; row <= endRow; row++) {
              const cx = grid.originX + c * colStep;
              const cy = grid.originY + row * hexH + (c % 2 !== 0 ? hexH / 2 : 0);
              for (let k = 0; k < 6; k++) {
                const a = (Math.PI / 3) * k;
                const vx = cx + r * Math.cos(a);
                const vy = cy + r * Math.sin(a);
                if (k === 0) ctx.moveTo(vx, vy);
                else ctx.lineTo(vx, vy);
              }
              ctx.closePath();
            }
          }
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    // 9. Tolkien Vector Ink Stamps & Imported Custom Stamps
    if (layerVisibility.stamps) {
      for (const st of activeMap.stamps) {
        let src = '';
        if (st.stampKey.startsWith('custom:')) {
          const cid = st.stampKey.slice('custom:'.length);
          const def = entities.customStamps[cid];
          if (def) src = assetUrls[def.assetHash] || '';
        } else {
          src = STAMP_MAP.get(st.stampKey) || '';
        }
        const img = getCachedImage(src, bumpRender);
        if (!img) continue;
        const size = 68 * st.scale;
        ctx.save();
        ctx.globalAlpha = st.opacity;
        ctx.translate(st.x, st.y);
        ctx.rotate(st.rotation);
        ctx.drawImage(img, -size / 2, -size / 2, size, size);
        ctx.restore();
      }
    }

    // 10. Labels (3 Tolkien Serif Tiers with parchment halo)
    if (layerVisibility.labels) {
      for (const lbl of activeMap.labels) {
        const fontSize = lbl.tier === 'continent' ? 30 : lbl.tier === 'region' ? 20 : 14;
        ctx.save();
        ctx.translate(lbl.x, lbl.y);
        ctx.rotate(lbl.rotation);
        ctx.font = `${lbl.tier === 'continent' ? 'bold ' : lbl.tier === 'region' ? 'italic ' : ''}${fontSize}px "Palatino Linotype", Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(243, 231, 204, 0.9)';
        ctx.strokeText(lbl.text, 0, 0);
        ctx.fillStyle = lbl.color || '#2E2118';
        ctx.fillText(lbl.text, 0, 0);
        ctx.restore();
      }
    }

    // 11. WoW-Style Map Portals
    if (layerVisibility.portals) {
      for (const portal of activeMap.portals) {
        const target = resolved.state.atlas.maps[portal.targetMapId];
        const r = 15 * invZ;
        ctx.save();
        ctx.beginPath();
        ctx.arc(portal.x, portal.y, r, 0, Math.PI * 2);
        ctx.fillStyle = '#3C2B20';
        ctx.fill();
        ctx.lineWidth = 2.5 * invZ;
        ctx.strokeStyle = '#D4A838';
        ctx.stroke();

        ctx.font = `bold ${11 * invZ}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#F3E7CC';
        ctx.fillText('◎', portal.x, portal.y);

        ctx.lineWidth = 3 * invZ;
        ctx.strokeStyle = 'rgba(243,231,204,0.92)';
        const lbl = portal.label || target?.name || 'Unknown';
        ctx.strokeText(lbl, portal.x, portal.y + r + 11 * invZ);
        ctx.fillStyle = '#2E2118';
        ctx.fillText(lbl, portal.x, portal.y + r + 11 * invZ);
        ctx.restore();
      }
    }

    // 12. Hero Medallion Tokens
    if (layerVisibility.heroes) {
      for (const hero of Object.values(entities.heroes)) {
        if (!hero.mapPlacement || hero.mapPlacement.mapId !== activeMap.id) continue;
        const { x, y } = hero.mapPlacement;
        const url = resolveHeroPortraitUrl(hero.portraitRef, assetUrls);
        const img = getCachedImage(url, bumpRender);
        const r = 20 * invZ;
        ctx.save();
        if (img) {
          ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
        } else {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fillStyle = '#B8860B';
          ctx.fill();
        }
        ctx.font = `bold ${10 * invZ}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3 * invZ;
        ctx.strokeStyle = 'rgba(243,231,204,0.95)';
        ctx.strokeText(`${hero.name} (${hero.currentAge}y)`, x, y + r + 10 * invZ);
        ctx.fillStyle = hero.status === 'Fallen' ? '#6E2D2D' : '#2E2118';
        ctx.fillText(`${hero.name} (${hero.currentAge}y)`, x, y + r + 10 * invZ);
        ctx.restore();
      }
    }

    // 13. POI Pins
    if (layerVisibility.pins) {
      for (const pin of Object.values(entities.pins)) {
        if (pin.mapId !== activeMap.id) continue;
        const isFocused = focusedPinId === pin.id;
        const r = (isFocused ? 11 : 8) * invZ;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pin.x, pin.y);
        ctx.lineTo(pin.x - r * 0.6, pin.y - r * 1.4);
        ctx.arc(pin.x, pin.y - r * 1.7, r, Math.PI * 0.8, Math.PI * 2.2);
        ctx.closePath();
        ctx.fillStyle = pin.color || '#8F2424';
        ctx.fill();
        ctx.lineWidth = (isFocused ? 2.8 : 1.6) * invZ;
        ctx.strokeStyle = isFocused ? '#D4A838' : '#2E2118';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(pin.x, pin.y - r * 1.7, r * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = '#F3E7CC';
        ctx.fill();

        ctx.font = `bold ${10.5 * invZ}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3 * invZ;
        ctx.strokeStyle = 'rgba(243,231,204,0.92)';
        ctx.strokeText(pin.title, pin.x, pin.y - r * 3.1);
        ctx.fillStyle = '#2E2118';
        ctx.fillText(pin.title, pin.x, pin.y - r * 3.1);
        ctx.restore();
      }
    }

    // 14. In-Progress Polygon / Stroke / Ruler Previews
    if (draftStroke.length > 1) {
      ctx.save();
      ctx.beginPath();
      draftStroke.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.strokeStyle =
        activeTool === 'cover_brush' ? PARCHMENT_BG : activeTool === 'river' ? '#3E7A80' : '#2E2118';
      ctx.lineWidth = toolOptions.strokeWidth;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    if (draftPoly.length > 0) {
      ctx.save();
      ctx.beginPath();
      draftPoly.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.strokeStyle = '#8F2424';
      ctx.lineWidth = 2 * invZ;
      ctx.setLineDash([5 * invZ, 4 * invZ]);
      ctx.stroke();
      draftPoly.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4 * invZ, 0, Math.PI * 2);
        ctx.fillStyle = '#D4A838';
        ctx.fill();
        ctx.strokeStyle = '#2E2118';
        ctx.lineWidth = 1.2 * invZ;
        ctx.setLineDash([]);
        ctx.stroke();
      });
      ctx.restore();
    }

    if (rulerPoints.length > 0) {
      ctx.save();
      ctx.beginPath();
      rulerPoints.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.strokeStyle = '#2E2118';
      ctx.lineWidth = 2.5 * invZ;
      ctx.stroke();
      rulerPoints.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5 * invZ, 0, Math.PI * 2);
        ctx.fillStyle = '#D4A838';
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
    }

    ctx.restore(); // exit world space

    // Subtle aged parchment edge vignette
    const vig = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.35,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72,
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(74, 55, 40, 0.22)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    ctx.restore();
  }, [
    resolved,
    activeMap,
    camera,
    assetUrls,
    layerVisibility,
    layerOpacity,
    focusedPinId,
    draftPoly,
    draftStroke,
    rulerPoints,
    activeTool,
    toolOptions.strokeWidth,
    renderTick,
    bumpRender,
  ]);

  // ResizeObserver for crisp HiDPI sizing
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => bumpRender());
    ro.observe(el);
    return () => ro.disconnect();
  }, [bumpRender]);

  // Mouse wheel zoom toward cursor
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const before = screenToWorld(e.clientX, e.clientY);
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, camera.zoom * factor));
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left - rect.width / 2;
    const sy = e.clientY - rect.top - rect.height / 2;
    setCamera({
      zoom: nextZoom,
      x: before.x - sx / nextZoom,
      y: before.y - sy / nextZoom,
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Multi-touch pinch zoom on Android / trackpad
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      dragRef.current = {
        mode: 'pinch',
        startScreenX: (pts[0].x + pts[1].x) / 2,
        startScreenY: (pts[0].y + pts[1].y) / 2,
        startCamX: camera.x,
        startCamY: camera.y,
        pinchStartDist: dist,
        pinchStartZoom: camera.zoom,
      };
      return;
    }

    const wp = screenToWorld(e.clientX, e.clientY);

    // Middle mouse or Select tool pans (or drags stamp / opens portal / focuses pin)
    if (e.button === 1 || activeTool === 'select') {
      if (activeMap && resolved) {
        // Check portal click first
        const hitPortal = activeMap.portals.find(
          (p) => Math.hypot(p.x - wp.x, p.y - wp.y) <= 20 / camera.zoom,
        );
        if (hitPortal) {
          setActiveMapId(hitPortal.targetMapId);
          return;
        }
        // Check pin click
        const hitPin = Object.values(resolved.state.entities.pins).find(
          (p) =>
            p.mapId === activeMap.id &&
            Math.hypot(p.x - wp.x, p.y - 12 / camera.zoom - wp.y) <= 20 / camera.zoom,
        );
        if (hitPin) {
          setFocusedPin(hitPin.id);
          setChronicleBarExpanded(true);
          return;
        }
        // Drag stamp if unlocked
        if (!resolved.isHistorical && chronicle?.lockState === 'unlocked') {
          const hitStamp = [...activeMap.stamps]
            .reverse()
            .find((st) => Math.hypot(st.x - wp.x, st.y - wp.y) <= 28 * st.scale);
          if (hitStamp) {
            dragRef.current = {
              mode: 'move_stamp',
              startScreenX: e.clientX,
              startScreenY: e.clientY,
              startCamX: camera.x,
              startCamY: camera.y,
              stampId: hitStamp.id,
            };
            return;
          }
        }
      }
      dragRef.current = {
        mode: 'pan',
        startScreenX: e.clientX,
        startScreenY: e.clientY,
        startCamX: camera.x,
        startCamY: camera.y,
      };
      return;
    }

    if (activeTool === 'stamp') {
      addStamp({
        stampKey: toolOptions.stampKey,
        x: wp.x,
        y: wp.y,
        scale: toolOptions.stampScale,
        rotation: 0,
        opacity: 0.95,
      });
    } else if (
      activeTool === 'river' ||
      activeTool === 'road' ||
      activeTool === 'ink' ||
      activeTool === 'cover_brush'
    ) {
      dragRef.current = {
        mode: 'stroke',
        startScreenX: e.clientX,
        startScreenY: e.clientY,
        startCamX: camera.x,
        startCamY: camera.y,
      };
      setDraftStroke([wp]);
    } else if (activeTool === 'eraser') {
      removeElementAt(wp.x, wp.y);
    } else if (activeTool === 'label') {
      const text = window.prompt(`Enter ${toolOptions.labelTier} map label:`);
      if (text?.trim()) {
        addLabel({
          text: text.trim(),
          x: wp.x,
          y: wp.y,
          tier: toolOptions.labelTier,
          rotation: 0,
        });
      }
    } else if (activeTool === 'pin') {
      const title = window.prompt('Enter Point of Interest (POI) pin title:');
      if (title?.trim()) {
        addPoiPin(title.trim(), wp.x, wp.y);
      }
    } else if (activeTool === 'portal') {
      const name = window.prompt('Name for new linked sub-map (blank = "Unknown"):');
      if (name !== null) {
        createChildMapPortalAt(wp.x, wp.y, name.trim() || 'Unknown');
      }
    } else if (activeTool === 'hero') {
      if (!toolOptions.heroIdToPlace) {
        showToast('Select a Hero in the tool drawer first.', 'warning');
      } else if (activeMapId) {
        placeHeroOnMap(toolOptions.heroIdToPlace, activeMapId, wp.x, wp.y);
      }
    } else if (
      activeTool === 'terrain' ||
      activeTool === 'influence' ||
      activeTool === 'danger' ||
      activeTool === 'diplomacy'
    ) {
      setDraftPoly((prev) => [...prev, wp]);
    } else if (activeTool === 'ruler') {
      setRulerPoints([...rulerPoints, wp]);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (dragRef.current.mode === 'pinch' && pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const baseZoom = dragRef.current.pinchStartZoom ?? camera.zoom;
      const nextZoom = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, baseZoom * (dist / Math.max(1, dragRef.current.pinchStartDist ?? 1))),
      );
      setCamera({
        zoom: nextZoom,
        x: dragRef.current.startCamX - (midX - dragRef.current.startScreenX) / nextZoom,
        y: dragRef.current.startCamY - (midY - dragRef.current.startScreenY) / nextZoom,
      });
      return;
    }

    if (dragRef.current.mode === 'pan') {
      const dx = (e.clientX - dragRef.current.startScreenX) / camera.zoom;
      const dy = (e.clientY - dragRef.current.startScreenY) / camera.zoom;
      setCamera({
        x: dragRef.current.startCamX - dx,
        y: dragRef.current.startCamY - dy,
      });
      return;
    }

    if (dragRef.current.mode === 'move_stamp' && dragRef.current.stampId) {
      const wp = screenToWorld(e.clientX, e.clientY);
      moveStamp(dragRef.current.stampId, wp.x, wp.y);
      return;
    }

    if (dragRef.current.mode === 'stroke') {
      const wp = screenToWorld(e.clientX, e.clientY);
      setDraftStroke((prev) => {
        const last = prev[prev.length - 1];
        if (last && Math.hypot(last.x - wp.x, last.y - wp.y) < 2 / camera.zoom) return prev;
        return [...prev, wp];
      });
      return;
    }

    // Terrain / Danger / Influence hover tooltip
    if (activeMap && resolved) {
      const wp = screenToWorld(e.clientX, e.clientY);
      const ter = [...activeMap.terrains].reverse().find((t) => pointInPolygon(wp, t.points));
      const dz = [...activeMap.dangerZones].reverse().find((d) => pointInPolygon(wp, d.points));
      const inf = [...activeMap.influences].reverse().find((i) => pointInPolygon(wp, i.points));
      let infLabel: string | null = null;
      if (inf) {
        const eMap =
          inf.entityKind === 'kingdom'
            ? resolved.state.entities.kingdoms
            : inf.entityKind === 'religion'
              ? resolved.state.entities.religions
              : resolved.state.entities.languages;
        const entity = eMap[inf.entityId];
        if (entity) {
          infLabel = `${entity.name} (${inf.control === 'contested' ? 'Contested / Sphere' : 'Core'})`;
        }
      }
      if (ter || dz || infLabel) {
        setHoverInfo({
          screenX: e.clientX,
          screenY: e.clientY,
          terrain: ter?.terrain ?? null,
          danger: dz ? `${dz.name} (${dz.category})` : null,
          influence: infLabel,
        });
      } else {
        setHoverInfo(null);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (dragRef.current.mode === 'stroke' && draftStroke.length >= 2) {
      addPath({
        kind: activeTool === 'river' ? 'river' : activeTool === 'road' ? 'road' : 'ink',
        points: draftStroke,
        width: toolOptions.strokeWidth,
        opacity: activeTool === 'river' ? 0.85 : 0.95,
        isParchmentCover: activeTool === 'cover_brush',
      });
      setDraftStroke([]);
    }
    dragRef.current.mode = null;
  };

  const handleDoubleClick = () => {
    if (draftPoly.length >= 2) {
      commitDraftPolygon();
    }
  };

  const rulerMeasurements =
    activeMap && resolved && rulerPoints.length >= 2
      ? measurePolylineInGrids(rulerPoints, activeMap.grids, resolved.state.entities.kingdoms)
      : [];

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden touch-none">
      <canvas
        ref={canvasRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        className={`w-full h-full block ${
          activeTool === 'select' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
        }`}
      />

      {/* Polygon drafting bar */}
      {draftPoly.length > 0 && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1.5 rounded-full bg-walnut-800/95 text-parchment-100 border border-brass-400 text-xs shadow-parchment">
          <span>{draftPoly.length} points placed</span>
          <button
            type="button"
            onClick={commitDraftPolygon}
            className="brass-btn px-2.5 py-0.5 rounded-full font-semibold"
          >
            Finish Shape
          </button>
          <button
            type="button"
            onClick={() => setDraftPoly([])}
            className="px-2 py-0.5 rounded-full border border-parchment-300/50 hover:bg-walnut-700"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Multi-Grid Distance Ruler Readout */}
      {activeTool === 'ruler' && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 parchment-surface border border-brass-600 rounded-lg px-3 py-2 text-xs shadow-parchment flex flex-col gap-1 min-w-[200px]">
          <div className="flex items-center justify-between gap-4 font-bold text-walnut-900">
            <span>Distance Ruler</span>
            <button
              type="button"
              onClick={() => setRulerPoints([])}
              className="text-[10px] underline text-walnut-700"
            >
              Clear
            </button>
          </div>
          {rulerPoints.length < 2 ? (
            <span className="text-walnut-700">Click two or more points to measure.</span>
          ) : rulerMeasurements.length === 0 ? (
            <span className="text-walnut-700">
              No visible grids yet. Add a grid in the right Layers panel!
            </span>
          ) : (
            rulerMeasurements.map((m) => (
              <div key={m.gridId} className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-walnut-800">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-walnut-900/40"
                    style={{ backgroundColor: m.color }}
                  />
                  {m.gridName}
                  {m.kingdomName ? ` (${m.kingdomName})` : ''}
                </span>
                <span className="font-bold" style={{ color: m.color }}>
                  {m.formatted}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Hover Tooltip for Terrain / Danger / Influence */}
      {hoverInfo && (
        <div
          className="fixed z-40 pointer-events-none parchment-surface border border-walnut-700 rounded px-2.5 py-1.5 text-[11px] shadow-parchment space-y-0.5"
          style={{ left: hoverInfo.screenX + 14, top: hoverInfo.screenY + 14 }}
        >
          {hoverInfo.terrain && (
            <div className="font-bold text-walnut-900">Terrain: {hoverInfo.terrain}</div>
          )}
          {hoverInfo.influence && <div className="text-walnut-800">{hoverInfo.influence}</div>}
          {hoverInfo.danger && (
            <div className="text-[#8F2424] font-semibold">⚠ {hoverInfo.danger}</div>
          )}
        </div>
      )}

      {/* Zoom HUD */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded bg-walnut-800/85 text-parchment-100 text-[11px] border border-brass-500/50">
        <button
          type="button"
          onClick={() => setCamera({ zoom: Math.max(MIN_ZOOM, camera.zoom / 1.35) })}
          className="px-1.5 hover:text-brass-300 font-bold"
          title="Zoom out"
        >
          −
        </button>
        <span className="min-w-[48px] text-center font-mono">
          {Math.round(camera.zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setCamera({ zoom: Math.min(MAX_ZOOM, camera.zoom * 1.35) })}
          className="px-1.5 hover:text-brass-300 font-bold"
          title="Zoom in"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => setCamera({ x: 0, y: 0, zoom: 1 })}
          className="ml-1 pl-1.5 border-l border-parchment-200/30 hover:text-brass-300 text-[10px]"
        >
          Reset
        </button>
      </div>
    </div>
  );
};
