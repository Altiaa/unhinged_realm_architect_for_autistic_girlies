import React, { useCallback, useEffect, useRef, useState } from 'react';
import { resolveHeroPortraitUrl } from '../assets/heroPortraits';
import { TOLKIEN_STAMPS, stampToDataUrl } from '../assets/tolkienStamps';
import {
  PERSPECTIVE_PX,
  normalizeRotationDeg,
  screenToWorld as projectScreenToWorld,
} from '../core/cameraTransform';
import { PARCHMENT_BG } from '../core/colors';
import { measurePolylineInGrids } from '../core/distanceGrid';
import { resolveWorldAtTurn } from '../core/turnEngine';
import type { MapNode, Point2D, TerrainType } from '../core/types';
import { useAtlasStore } from '../store/useAtlasStore';
import {
  buildOrganicPolygon,
  buildOrganicPolyline,
  traceSmoothClosedPath,
} from './organicInk';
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
  const compassRef = useRef<SVGSVGElement | null>(null);

  const chronicle = useAtlasStore((s) => s.chronicle);
  const activeMapId = useAtlasStore((s) => s.activeMapId);
  const assetUrls = useAtlasStore((s) => s.assetUrls);
  const camera = useAtlasStore((s) => s.camera);
  const setCamera = useAtlasStore((s) => s.setCamera);
  const setViewAngle = useAtlasStore((s) => s.setViewAngle);
  const snapViewFlat = useAtlasStore((s) => s.snapViewFlat);
  const setDeskAnglePreset = useAtlasStore((s) => s.setDeskAnglePreset);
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
    mode: 'pan' | 'rotate' | 'stroke' | 'move_stamp' | 'pinch' | null;
    startScreenX: number;
    startScreenY: number;
    startCamX: number;
    startCamY: number;
    startRotDeg?: number;
    startPointerAngle?: number;
    stampId?: string;
    pinchStartDist?: number;
    pinchStartZoom?: number;
    pinchStartAngle?: number;
  }>({ mode: null, startScreenX: 0, startScreenY: 0, startCamX: 0, startCamY: 0 });

  const pointersRef = useRef(new Map<number, { x: number; y: number }>());

  const resolved = chronicle ? resolveWorldAtTurn(chronicle, viewingTurnNumber) : null;
  const activeMap: MapNode | null =
    resolved && activeMapId ? resolved.state.atlas.maps[activeMapId] ?? null : null;

  const bumpRender = useCallback(() => setRenderTick((t) => t + 1), []);

  const getViewport = useCallback(() => {
    const el = containerRef.current;
    return {
      width: el?.clientWidth || 1,
      height: el?.clientHeight || 1,
    };
  }, []);

  const screenToWorld = useCallback(
    (clientX: number, clientY: number): Point2D => {
      const container = containerRef.current;
      if (!container) return { x: 0, y: 0 };
      const rect = container.getBoundingClientRect();
      return projectScreenToWorld(
        { x: clientX - rect.left, y: clientY - rect.top },
        camera,
        { width: rect.width, height: rect.height },
      );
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

  // Main Seamless Watercolor & Iron-Gall Canvas Draw Loop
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

    const rotRad = (camera.rotationDeg * Math.PI) / 180;
    const invZ = 1 / camera.zoom;

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Endless Seamless Sunlit Tolkien Parchment Base
    const tile = getParchmentTileCanvas();
    const parchmentPattern = ctx.createPattern(tile, 'repeat');
    if (parchmentPattern) {
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate(rotRad);
      ctx.scale(camera.zoom, camera.zoom);
      ctx.translate(-camera.x, -camera.y);
      ctx.fillStyle = parchmentPattern;
      const diag = Math.hypot(width, height) / camera.zoom + 180;
      ctx.fillRect(camera.x - diag, camera.y - diag, diag * 2, diag * 2);
      ctx.restore();
    } else {
      ctx.fillStyle = PARCHMENT_BG;
      ctx.fillRect(0, 0, width, height);
    }

    // Enter World Space (supports infinite zoom, pan & 360° compass rotation)
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(rotRad);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // 2. Base Maps & Imported Friend Sketches (Multiply melts sketches seamlessly into parchment!)
    if (layerVisibility.baseMaps) {
      for (const imgRec of activeMap.placedImages) {
        const src = assetUrls[imgRec.assetHash];
        if (!src) continue;
        const htmlImg = getCachedImage(src, bumpRender);
        if (!htmlImg) continue;
        ctx.save();
        ctx.globalAlpha = imgRec.opacity * layerOpacity.baseMaps;
        ctx.globalCompositeOperation = imgRec.blendMode === 'normal' ? 'source-over' : 'multiply';
        ctx.translate(imgRec.x, imgRec.y);
        ctx.rotate(imgRec.rotation);
        ctx.drawImage(htmlImg, -imgRec.width / 2, -imgRec.height / 2, imgRec.width, imgRec.height);
        ctx.restore();
      }
    }

    // 3. Organic Hand-Inked Terrain Polygons (8 Types, Multiply Watercolor)
    if (layerVisibility.terrain) {
      for (const ter of activeMap.terrains) {
        if (ter.points.length < 3) continue;
        const wobbled = buildOrganicPolygon(ter.points, ter.id, 3.5, 26);
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        traceSmoothClosedPath(ctx, wobbled);
        const pat = getTerrainPattern(ctx, ter.terrain, layerOpacity.terrain);
        ctx.fillStyle = pat ?? TERRAIN_META[ter.terrain].tint;
        ctx.fill();
        ctx.strokeStyle = TERRAIN_META[ter.terrain].color;
        ctx.globalAlpha = layerOpacity.terrain * 0.58;
        ctx.lineWidth = Math.max(0.9, 1.3 * invZ);
        ctx.setLineDash([5 * invZ, 4 * invZ]);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4. Influence Overlays (Kingdoms, Religions, Languages — Multiply Wash + Watercolor Halo + Hand-Hatched 45° Stripes)
    const entities = resolved.state.entities;
    const drawInfluenceLayer = (
      kind: 'kingdom' | 'religion' | 'language',
      visible: boolean,
      opacity: number,
    ) => {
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

        const wobbled = buildOrganicPolygon(inf.points, inf.id, 4.0, 22);
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        traceSmoothClosedPath(ctx, wobbled);

        if (inf.control === 'contested') {
          const pat = getContestedStripePattern(ctx, entity.color, opacity, idx % 2 === 1);
          ctx.fillStyle = pat ?? entity.color;
          ctx.fill();
          ctx.strokeStyle = entity.color;
          ctx.globalAlpha = Math.min(0.95, opacity + 0.35);
          ctx.lineWidth = Math.max(1.2, 2.0 * invZ);
          ctx.setLineDash([7 * invZ, 4 * invZ]);
          ctx.stroke();
        } else {
          // Soft translucent watercolor body
          ctx.globalAlpha = opacity * 0.42;
          ctx.fillStyle = entity.color;
          ctx.fill();
          // Subtle darkened watercolor edge-bleed halo
          ctx.globalAlpha = opacity * 0.32;
          ctx.strokeStyle = entity.color;
          ctx.lineWidth = Math.max(4, 10 * invZ);
          ctx.stroke();
          // Fine hand-inked border
          ctx.globalAlpha = Math.min(0.95, opacity + 0.42);
          ctx.lineWidth = Math.max(1.1, 1.9 * invZ);
          ctx.stroke();
        }
        ctx.restore();
      });
    };

    drawInfluenceLayer('kingdom', layerVisibility.kingdoms, layerOpacity.kingdoms);
    drawInfluenceLayer('religion', layerVisibility.religions, layerOpacity.religions);
    drawInfluenceLayer('language', layerVisibility.languages, layerOpacity.languages);

    // 5. Potential / Future Danger Zones (Multiply Wash + Irregular Hand-Stippled Dots)
    if (layerVisibility.dangerZones) {
      for (const dz of activeMap.dangerZones) {
        if (dz.points.length < 3) continue;
        const meta = DANGER_META[dz.category];
        const wobbled = buildOrganicPolygon(dz.points, dz.id, 3.8, 24);
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        traceSmoothClosedPath(ctx, wobbled);
        const pat = getDangerStipplePattern(ctx, dz.category, layerOpacity.dangerZones);
        ctx.fillStyle = pat ?? meta.tint;
        ctx.fill();
        ctx.strokeStyle = meta.border;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = Math.max(0.9, 1.5 * invZ);
        ctx.setLineDash([2.5 * invZ, 4 * invZ]);
        ctx.stroke();
        ctx.restore();

        const cx = dz.points.reduce((a, p) => a + p.x, 0) / dz.points.length;
        const cy = dz.points.reduce((a, p) => a + p.y, 0) / dz.points.length;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-rotRad);
        ctx.font = `italic ${Math.max(11, 13 * invZ)}px "Palatino Linotype", Georgia, serif`;
        ctx.fillStyle = meta.dot;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3 * invZ;
        ctx.strokeStyle = 'rgba(244, 234, 210, 0.85)';
        ctx.strokeText(`⚠ ${dz.name}`, 0, 0);
        ctx.fillText(`⚠ ${dz.name}`, 0, 0);
        ctx.restore();
      }
    }

    // 6. Paths (Rivers, Roads, Coastlines, Freehand Ink, Parchment Cover)
    if (layerVisibility.paths) {
      for (const path of activeMap.paths) {
        if (path.points.length < 2) continue;
        const pts = path.isParchmentCover
          ? path.points
          : buildOrganicPolyline(path.points, path.id, 1.4);
        ctx.save();
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = path.opacity;
        if (path.isParchmentCover) {
          ctx.strokeStyle = PARCHMENT_BG;
          ctx.lineWidth = path.width;
        } else if (path.kind === 'river') {
          ctx.globalCompositeOperation = 'multiply';
          ctx.strokeStyle = '#336B70';
          ctx.lineWidth = path.width;
        } else if (path.kind === 'road') {
          ctx.globalCompositeOperation = 'multiply';
          ctx.strokeStyle = '#6B503A';
          ctx.lineWidth = Math.max(1.3, path.width * 0.62);
          ctx.setLineDash([path.width * 2, path.width * 1.4]);
        } else {
          ctx.globalCompositeOperation = 'multiply';
          ctx.strokeStyle = path.color || '#2B1E14';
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
        const pts = buildOrganicPolyline(route.points, route.id, 1.8);
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        const isWar = route.kind === 'War';
        const isTrade = route.kind === 'Trade Route';
        ctx.strokeStyle = isWar ? '#7C2529' : isTrade ? '#9C5E1F' : '#264059';
        ctx.lineWidth = Math.max(1.4, 2.3 * invZ);
        ctx.setLineDash(isTrade ? [5 * invZ, 5 * invZ] : [10 * invZ, 5 * invZ]);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 8. Engraved Multi-Grid Distance Overlays (Fine Sepia or Kingdom-Color-Coded Hairlines)
    if (layerVisibility.grids && activeMap.grids.length > 0) {
      const diag = Math.hypot(width, height) / (2 * camera.zoom) + 120;
      const left = camera.x - diag;
      const right = camera.x + diag;
      const top = camera.y - diag;
      const bottom = camera.y + diag;

      for (const grid of activeMap.grids) {
        if (!grid.visible) continue;
        const kingdom = grid.kingdomId ? entities.kingdoms[grid.kingdomId] : null;
        const color = kingdom?.color ?? '#5A4330';
        const step = Math.max(12, grid.cellSizePx);
        if (step * camera.zoom < 10) continue;

        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.strokeStyle = color;
        ctx.globalAlpha = Math.min(0.45, grid.opacity * 0.65);
        ctx.lineWidth = Math.max(0.55, 0.85 * invZ);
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

    // 9. Tolkien Vector Ink Stamps & Imported Custom Drawings (Multiply Ink Fusion)
    if (layerVisibility.stamps) {
      for (const st of activeMap.stamps) {
        let src = '';
        let blend: GlobalCompositeOperation = 'multiply';
        if (st.stampKey.startsWith('custom:')) {
          const cid = st.stampKey.slice('custom:'.length);
          const def = entities.customStamps[cid];
          if (def) {
            src = assetUrls[def.assetHash] || '';
            blend = def.blendMode === 'normal' ? 'source-over' : 'multiply';
          }
        } else {
          src = STAMP_MAP.get(st.stampKey) || '';
        }
        const img = getCachedImage(src, bumpRender);
        if (!img) continue;
        const size = 68 * st.scale;
        ctx.save();
        ctx.globalCompositeOperation = blend;
        ctx.globalAlpha = st.opacity;
        ctx.translate(st.x, st.y);
        ctx.rotate(st.rotation);
        ctx.drawImage(img, -size / 2, -size / 2, size, size);
        ctx.restore();
      }
    }

    // 10. Labels (3 Tolkien Serif Tiers with Soft Parchment Halo)
    if (layerVisibility.labels) {
      for (const lbl of activeMap.labels) {
        const fontSize = lbl.tier === 'continent' ? 32 : lbl.tier === 'region' ? 21 : 14.5;
        ctx.save();
        ctx.translate(lbl.x, lbl.y);
        ctx.rotate(lbl.rotation);
        ctx.font = `${
          lbl.tier === 'continent' ? 'bold ' : lbl.tier === 'region' ? 'italic ' : ''
        }${fontSize}px "Book Antiqua", "Palatino Linotype", Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = 'rgba(244, 234, 210, 0.88)';
        ctx.strokeText(lbl.text, 0, 0);
        ctx.fillStyle = lbl.color || '#2B1E14';
        ctx.fillText(lbl.text, 0, 0);
        ctx.restore();
      }
    }

    // 11. WoW-Style Map Portals (Engraved Antique Medallion Arch)
    if (layerVisibility.portals) {
      for (const portal of activeMap.portals) {
        const target = resolved.state.atlas.maps[portal.targetMapId];
        const r = 14 * invZ;
        ctx.save();
        ctx.translate(portal.x, portal.y);
        ctx.rotate(-rotRad);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = '#F4EAD2';
        ctx.fill();
        ctx.lineWidth = 2.2 * invZ;
        ctx.strokeStyle = '#5A4330';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
        ctx.lineWidth = 1 * invZ;
        ctx.strokeStyle = '#A67C1E';
        ctx.stroke();

        ctx.font = `bold ${10.5 * invZ}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#2B1E14';
        ctx.fillText('◎', 0, 0);

        ctx.lineWidth = 3 * invZ;
        ctx.strokeStyle = 'rgba(244, 234, 210, 0.9)';
        const lbl = portal.label || target?.name || 'Unknown';
        ctx.strokeText(lbl, 0, r + 11 * invZ);
        ctx.fillText(lbl, 0, r + 11 * invZ);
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
        ctx.translate(x, y);
        ctx.rotate(-rotRad);
        if (img) {
          ctx.drawImage(img, -r, -r, r * 2, r * 2);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fillStyle = '#C69935';
          ctx.fill();
        }
        ctx.font = `bold ${10 * invZ}px "Palatino Linotype", Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3 * invZ;
        ctx.strokeStyle = 'rgba(244, 234, 210, 0.94)';
        ctx.strokeText(`${hero.name} (${hero.currentAge}y)`, 0, r + 10 * invZ);
        ctx.fillStyle = hero.status === 'Fallen' ? '#7C2529' : '#2B1E14';
        ctx.fillText(`${hero.name} (${hero.currentAge}y)`, 0, r + 10 * invZ);
        ctx.restore();
      }
    }

    // 13. Pressed Wax-Seal POI Pins
    if (layerVisibility.pins) {
      for (const pin of Object.values(entities.pins)) {
        if (pin.mapId !== activeMap.id) continue;
        const isFocused = focusedPinId === pin.id;
        const r = (isFocused ? 11 : 8.5) * invZ;
        ctx.save();
        ctx.translate(pin.x, pin.y);
        ctx.rotate(-rotRad);

        // Soft cast shadow on parchment
        ctx.beginPath();
        ctx.ellipse(2 * invZ, 2 * invZ, r * 0.9, r * 0.55, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(43, 30, 20, 0.22)';
        ctx.fill();

        // Wax seal disc
        ctx.beginPath();
        ctx.arc(0, -r * 0.35, r, 0, Math.PI * 2);
        ctx.fillStyle = pin.color || '#7C2529';
        ctx.fill();
        ctx.lineWidth = (isFocused ? 2.5 : 1.4) * invZ;
        ctx.strokeStyle = isFocused ? '#E0BE6B' : '#2B1E14';
        ctx.stroke();

        // Inner stamped ring
        ctx.beginPath();
        ctx.arc(0, -r * 0.35, r * 0.62, 0, Math.PI * 2);
        ctx.lineWidth = 1 * invZ;
        ctx.strokeStyle = 'rgba(244, 234, 210, 0.72)';
        ctx.stroke();

        ctx.font = `italic bold ${10.5 * invZ}px "Palatino Linotype", Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3 * invZ;
        ctx.strokeStyle = 'rgba(244, 234, 210, 0.92)';
        ctx.strokeText(pin.title, 0, -r * 1.8);
        ctx.fillStyle = '#2B1E14';
        ctx.fillText(pin.title, 0, -r * 1.8);
        ctx.restore();
      }
    }

    // 14. In-Progress Polygon / Stroke / Ruler Previews
    if (draftStroke.length > 1) {
      ctx.save();
      ctx.beginPath();
      draftStroke.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.strokeStyle =
        activeTool === 'cover_brush' ? PARCHMENT_BG : activeTool === 'river' ? '#336B70' : '#2B1E14';
      ctx.lineWidth = toolOptions.strokeWidth;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    if (draftPoly.length > 0) {
      ctx.save();
      ctx.beginPath();
      draftPoly.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.strokeStyle = '#7C2529';
      ctx.lineWidth = 2 * invZ;
      ctx.setLineDash([5 * invZ, 4 * invZ]);
      ctx.stroke();
      draftPoly.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4 * invZ, 0, Math.PI * 2);
        ctx.fillStyle = '#C69935';
        ctx.fill();
        ctx.strokeStyle = '#2B1E14';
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
      ctx.strokeStyle = '#2B1E14';
      ctx.lineWidth = 2 * invZ;
      ctx.stroke();
      rulerPoints.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5 * invZ, 0, Math.PI * 2);
        ctx.fillStyle = '#C69935';
        ctx.fill();
        ctx.strokeStyle = '#2B1E14';
        ctx.lineWidth = 1.2 * invZ;
        ctx.stroke();
      });
      ctx.restore();
    }

    ctx.restore(); // exit world space

    // Subtle sunlit inner folio vignette around the map margins
    const vig = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.34,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72,
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(110, 82, 48, 0.14)');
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

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => bumpRender());
    ro.observe(el);
    return () => ro.disconnect();
  }, [bumpRender]);

  // Mouse wheel zoom toward exact cursor position even while rotated & tilted
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const localPt = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const vp = { width: rect.width, height: rect.height };
    const before = projectScreenToWorld(localPt, camera, vp);
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, camera.zoom * factor));
    const afterCam = { ...camera, zoom: nextZoom };
    const after = projectScreenToWorld(localPt, afterCam, vp);
    setCamera({
      zoom: nextZoom,
      x: camera.x + (before.x - after.x),
      y: camera.y + (before.y - after.y),
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Multi-touch pinch-zoom + two-finger twist rotation
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const angle = (Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180) / Math.PI;
      dragRef.current = {
        mode: 'pinch',
        startScreenX: (pts[0].x + pts[1].x) / 2,
        startScreenY: (pts[0].y + pts[1].y) / 2,
        startCamX: camera.x,
        startCamY: camera.y,
        pinchStartDist: dist,
        pinchStartZoom: camera.zoom,
        pinchStartAngle: angle,
        startRotDeg: camera.rotationDeg,
      };
      return;
    }

    // Alt + Drag smoothly rotates the map viewing angle
    if (e.altKey) {
      const container = containerRef.current;
      const rect = container?.getBoundingClientRect();
      const cx = rect ? rect.left + rect.width / 2 : e.clientX;
      const cy = rect ? rect.top + rect.height / 2 : e.clientY;
      dragRef.current = {
        mode: 'rotate',
        startScreenX: e.clientX,
        startScreenY: e.clientY,
        startCamX: camera.x,
        startCamY: camera.y,
        startRotDeg: camera.rotationDeg,
        startPointerAngle: (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI,
      };
      return;
    }

    const wp = screenToWorld(e.clientX, e.clientY);

    if (e.button === 1 || activeTool === 'select') {
      if (activeMap && resolved) {
        const hitPortal = activeMap.portals.find(
          (p) => Math.hypot(p.x - wp.x, p.y - wp.y) <= 20 / camera.zoom,
        );
        if (hitPortal) {
          setActiveMapId(hitPortal.targetMapId);
          return;
        }
        const hitPin = Object.values(resolved.state.entities.pins).find(
          (p) => Math.hypot(p.x - wp.x, p.y - wp.y) <= 22 / camera.zoom,
        );
        if (hitPin) {
          setFocusedPin(hitPin.id);
          setChronicleBarExpanded(true);
          return;
        }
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
        rotation: (-camera.rotationDeg * Math.PI) / 180,
        opacity: 0.94,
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
          rotation: (-camera.rotationDeg * Math.PI) / 180,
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
      const angle = (Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180) / Math.PI;
      const baseZoom = dragRef.current.pinchStartZoom ?? camera.zoom;
      const nextZoom = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, baseZoom * (dist / Math.max(1, dragRef.current.pinchStartDist ?? 1))),
      );
      const deltaAngle = angle - (dragRef.current.pinchStartAngle ?? angle);
      setCamera({
        zoom: nextZoom,
        rotationDeg: normalizeRotationDeg((dragRef.current.startRotDeg ?? 0) + deltaAngle),
      });
      return;
    }

    if (dragRef.current.mode === 'rotate') {
      const rect = containerRef.current?.getBoundingClientRect();
      const cx = rect ? rect.left + rect.width / 2 : 0;
      const cy = rect ? rect.top + rect.height / 2 : 0;
      const ang = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
      setViewAngle({
        rotationDeg: (dragRef.current.startRotDeg ?? 0) + (ang - (dragRef.current.startPointerAngle ?? ang)),
      });
      return;
    }

    if (dragRef.current.mode === 'pan') {
      const vp = getViewport();
      const rect = containerRef.current?.getBoundingClientRect();
      const startWp = projectScreenToWorld(
        {
          x: dragRef.current.startScreenX - (rect?.left ?? 0),
          y: dragRef.current.startScreenY - (rect?.top ?? 0),
        },
        { ...camera, x: dragRef.current.startCamX, y: dragRef.current.startCamY },
        vp,
      );
      const currWp = projectScreenToWorld(
        { x: e.clientX - (rect?.left ?? 0), y: e.clientY - (rect?.top ?? 0) },
        { ...camera, x: dragRef.current.startCamX, y: dragRef.current.startCamY },
        vp,
      );
      setCamera({
        x: dragRef.current.startCamX + (startWp.x - currWp.x),
        y: dragRef.current.startCamY + (startWp.y - currWp.y),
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
        opacity: activeTool === 'river' ? 0.88 : 0.96,
        isParchmentCover: activeTool === 'cover_brush',
      });
      setDraftStroke([]);
    }
    dragRef.current.mode = null;
  };

  const handleDoubleClick = () => {
    if (draftPoly.length >= 2) commitDraftPolygon();
  };

  // Interactive Compass Rose drag-to-rotate handler
  const handleCompassPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.stopPropagation();
    const svg = compassRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startAngle = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
    const startRot = camera.rotationDeg;

    const onMove = (me: PointerEvent) => {
      const ang = (Math.atan2(me.clientY - cy, me.clientX - cx) * 180) / Math.PI;
      setViewAngle({ rotationDeg: startRot + (ang - startAngle) });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const rulerMeasurements =
    activeMap && resolved && rulerPoints.length >= 2
      ? measurePolylineInGrids(rulerPoints, activeMap.grids, resolved.state.entities.kingdoms)
      : [];

  const isTilted = camera.tiltDeg > 0.1;

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden touch-none ${
        isTilted ? 'bg-[#E5D3AC]' : 'bg-parchment-100'
      }`}
    >
      {/* 2.5D Tabletop Perspective Wrapper */}
      <div
        className="w-full h-full origin-center transition-transform duration-150 ease-out"
        style={{
          transform: isTilted
            ? `perspective(${PERSPECTIVE_PX}px) rotateX(${camera.tiltDeg}deg)`
            : 'none',
          boxShadow: isTilted ? '0 24px 60px rgba(43, 30, 20, 0.28)' : 'none',
        }}
      >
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
      </div>

      {/* Polygon drafting ribbon */}
      {draftPoly.length > 0 && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 parchment-surface folio-frame rounded-[2px] shadow-decree flex items-center gap-2 px-3 py-1.5 text-xs">
          <span className="font-semibold text-ink-900">{draftPoly.length} points sketched</span>
          <button
            type="button"
            onClick={commitDraftPolygon}
            className="brass-btn px-2.5 py-0.5 rounded-[2px] font-bold"
          >
            Finish Shape
          </button>
          <button
            type="button"
            onClick={() => setDraftPoly([])}
            className="folio-ribbon-btn px-2 py-0.5 rounded-[2px]"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Multi-Grid Distance Ruler Readout */}
      {activeTool === 'ruler' && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 parchment-surface folio-frame rounded-[2px] px-3.5 py-2.5 text-xs shadow-decree flex flex-col gap-1 min-w-[215px]">
          <div className="flex items-center justify-between gap-4 font-bold text-ink-900">
            <span>Brass Dividers Ruler</span>
            <button
              type="button"
              onClick={() => setRulerPoints([])}
              className="text-[10px] underline text-ink-700"
            >
              Clear
            </button>
          </div>
          {rulerPoints.length < 2 ? (
            <span className="text-ink-700 italic">Click two or more points to measure.</span>
          ) : rulerMeasurements.length === 0 ? (
            <span className="text-ink-700 italic">
              No visible grids yet. Add a grid in Layers &amp; Grids!
            </span>
          ) : (
            rulerMeasurements.map((m) => (
              <div key={m.gridId} className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-ink-800">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-ink-900/40"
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
          className="fixed z-40 pointer-events-none parchment-surface folio-card rounded-[2px] px-2.5 py-1.5 text-[11px] shadow-parchment space-y-0.5"
          style={{ left: hoverInfo.screenX + 14, top: hoverInfo.screenY + 14 }}
        >
          {hoverInfo.terrain && (
            <div className="font-bold text-ink-900">Terrain: {hoverInfo.terrain}</div>
          )}
          {hoverInfo.influence && <div className="text-ink-800">{hoverInfo.influence}</div>}
          {hoverInfo.danger && (
            <div className="text-pigment-carmine font-semibold">⚠ {hoverInfo.danger}</div>
          )}
        </div>
      )}

      {/* Etched Interactive Compass Rose & Viewing-Angle Dial (etched onto parchment corner) */}
      <div className="absolute bottom-3 right-3 parchment-surface/90 folio-card rounded-[3px] p-2.5 flex items-center gap-2.5 shadow-parchment text-ink-900">
        <svg
          ref={compassRef}
          viewBox="0 0 80 80"
          onPointerDown={handleCompassPointerDown}
          className="w-16 h-16 shrink-0 cursor-grab active:cursor-grabbing select-none"
        >
          <title>Drag compass ring to rotate map (or Alt + drag anywhere)</title>
          <circle cx="40" cy="40" r="35" fill="none" stroke="#5A4330" strokeWidth="1" strokeDasharray="2 2" />
          <circle cx="40" cy="40" r="29" fill="none" stroke="#5A4330" strokeWidth="1.2" />
          <g transform={`rotate(${camera.rotationDeg} 40 40)`}>
            <polygon points="40,9 44,36 71,40 44,44 40,71 36,44 9,40 36,36" fill="#5A4330" fillOpacity="0.88" />
            <polygon points="40,16 42.5,37.5 64,40 42.5,42.5 40,64 37.5,42.5 16,40 37.5,37.5" fill="#F4EAD2" />
            <polygon points="40,9 44,36 40,40" fill="#7C2529" />
            <circle cx="40" cy="40" r="3.2" fill="#C69935" stroke="#2B1E14" strokeWidth="1" />
            <text x="40" y="7" textAnchor="middle" fontSize="6.5" fontWeight="bold" fill="#7C2529" fontFamily="serif">
              N
            </text>
          </g>
        </svg>

        <div className="flex flex-col gap-1.5 min-w-[132px] text-[10px]">
          <div className="flex items-center justify-between text-ink-800">
            <span>Rot: <strong>{Math.round(camera.rotationDeg)}°</strong></span>
            <span>Tilt: <strong>{Math.round(camera.tiltDeg)}°</strong></span>
          </div>

          <input
            aria-label="Tabletop Tilt Angle"
            type="range"
            min={0}
            max={45}
            step={1}
            value={camera.tiltDeg}
            onChange={(e) => setViewAngle({ tiltDeg: Number(e.target.value) })}
            className="folio-range w-full h-3"
          />

          <div className="flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={setDeskAnglePreset}
              className={`folio-ribbon-btn px-1.5 py-0.5 rounded-[2px] font-semibold ${
                isTilted ? 'ring-1 ring-pigment-carmine' : ''
              }`}
              title="Toggle 15° tabletop desk reading angle"
            >
              Desk 15°
            </button>
            <button
              type="button"
              onClick={snapViewFlat}
              className="folio-ribbon-btn px-1.5 py-0.5 rounded-[2px] font-semibold"
              title="Reset rotation & tilt to flat 0°/0°"
            >
              Snap Flat
            </button>
          </div>

          <div className="flex items-center justify-between pt-0.5 border-t border-ink-700/25">
            <button
              type="button"
              onClick={() => setCamera({ zoom: Math.max(MIN_ZOOM, camera.zoom / 1.35) })}
              className="px-1.5 font-bold hover:text-pigment-carmine"
              title="Zoom out"
            >
              −
            </button>
            <span className="font-semibold text-ink-900">
              {Math.round(camera.zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setCamera({ zoom: Math.min(MAX_ZOOM, camera.zoom * 1.35) })}
              className="px-1.5 font-bold hover:text-pigment-carmine"
              title="Zoom in"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => setCamera({ x: 0, y: 0, zoom: 1, rotationDeg: 0, tiltDeg: 0 })}
              className="underline text-ink-700 hover:text-ink-900"
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
