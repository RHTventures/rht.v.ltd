import React, { useEffect, useMemo, useRef } from 'react';
import { parseColorToRgb } from './brandTheme';
import {
  buildFlowingMotes,
  computeLowLatencyLerp,
  computeRayCycleY,
  computeSpineX,
  computeVelocityEnergy,
} from './lightStreamMath';
import { usePrefersReducedMotion } from './useInView';

interface LightStreamProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  accentHex?: string;
  isLight?: boolean;
}

interface RibbonSheetSpec {
  offset: number;
  width: number;
  opacity: number;
  phase: number;
  tint: 'accent' | 'core' | 'mist';
}

interface OpticalStrandSpec {
  offset: number;
  width: number;
  opacity: number;
  phase: number;
  tint: 'mist' | 'accent' | 'core' | 'specular';
}

interface CurvedRaySpec {
  offset: number;
  phase: number;
  cyclePhase: number;
  speedPxPerSec: number;
  lengthPx: number;
  sheathWidth: number;
  coreWidth: number;
  opacity: number;
}

// 5 delicate translucent caustic light-ribbon sheets fanning across the wide Relay beam
const RIBBON_SHEETS: RibbonSheetSpec[] = [
  { offset: -2.05, width: 16, opacity: 0.036, phase: 0.68, tint: 'mist' },
  { offset: -1.08, width: 22, opacity: 0.056, phase: 0.28, tint: 'accent' },
  { offset: 0.0, width: 28, opacity: 0.082, phase: 0.0, tint: 'core' },
  { offset: 1.12, width: 22, opacity: 0.054, phase: -0.32, tint: 'accent' },
  { offset: 2.1, width: 16, opacity: 0.034, phase: -0.72, tint: 'mist' },
];

// 9 braided razor-sharp optical glass fibers fanned cleanly across the wide volumetric ribbon
const OPTICAL_STRANDS: OpticalStrandSpec[] = [
  { offset: -2.35, width: 0.9, opacity: 0.3, phase: 0.82, tint: 'mist' },
  { offset: -1.62, width: 1.15, opacity: 0.48, phase: 0.48, tint: 'accent' },
  { offset: -0.92, width: 1.5, opacity: 0.68, phase: 0.22, tint: 'accent' },
  { offset: -0.32, width: 1.9, opacity: 0.85, phase: 0.06, tint: 'core' },
  { offset: 0.0, width: 2.45, opacity: 0.94, phase: 0.0, tint: 'core' },
  { offset: 0.0, width: 1.1, opacity: 0.98, phase: 0.0, tint: 'specular' },
  { offset: 0.34, width: 1.8, opacity: 0.82, phase: -0.08, tint: 'core' },
  { offset: 1.02, width: 1.45, opacity: 0.64, phase: -0.26, tint: 'accent' },
  { offset: 1.88, width: 1.05, opacity: 0.38, phase: -0.62, tint: 'mist' },
];

// 8 continuous curved luminous light-ray surges flowing smoothly down the braided strands
const FLOWING_CURVED_RAYS: CurvedRaySpec[] = [
  { offset: 0.0, phase: 0.0, cyclePhase: 0.05, speedPxPerSec: 235, lengthPx: 360, sheathWidth: 26, coreWidth: 3.2, opacity: 0.96 },
  { offset: -1.62, phase: 0.48, cyclePhase: 0.19, speedPxPerSec: 185, lengthPx: 265, sheathWidth: 16, coreWidth: 2.1, opacity: 0.78 },
  { offset: 1.02, phase: -0.26, cyclePhase: 0.33, speedPxPerSec: 215, lengthPx: 295, sheathWidth: 18, coreWidth: 2.4, opacity: 0.84 },
  { offset: 0.0, phase: 0.0, cyclePhase: 0.48, speedPxPerSec: 255, lengthPx: 340, sheathWidth: 24, coreWidth: 3.0, opacity: 0.92 },
  { offset: -0.92, phase: 0.22, cyclePhase: 0.61, speedPxPerSec: 195, lengthPx: 255, sheathWidth: 17, coreWidth: 2.2, opacity: 0.8 },
  { offset: 1.88, phase: -0.62, cyclePhase: 0.74, speedPxPerSec: 165, lengthPx: 225, sheathWidth: 14, coreWidth: 1.8, opacity: 0.68 },
  { offset: -0.32, phase: 0.06, cyclePhase: 0.86, speedPxPerSec: 240, lengthPx: 305, sheathWidth: 22, coreWidth: 2.6, opacity: 0.88 },
  { offset: 0.34, phase: -0.08, cyclePhase: 0.27, speedPxPerSec: 205, lengthPx: 260, sheathWidth: 18, coreWidth: 2.2, opacity: 0.82 },
];

interface SpriteCache {
  plumeOrb: HTMLCanvasElement;
  bokeh: HTMLCanvasElement;
  star: HTMLCanvasElement;
  focalBloom: HTMLCanvasElement;
  tipGlow: HTMLCanvasElement;
}

function createSpriteCanvas(
  size: number,
  draw: (sctx: CanvasRenderingContext2D, half: number) => void
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const sctx = c.getContext('2d');
  if (sctx) {
    draw(sctx, size * 0.5);
  }
  return c;
}

/**
 * Full Relay Volumetric Flowing Light Stream:
 * Rendered on a viewport-locked HiDPI 2D <canvas> with pre-baked Gaussian volumetric glow
 * sprites and adaptive frame-budget pacing so every layer — smoothly feathered volumetric
 * ambient light plumes (zero hard edge banding), 5 undulating caustic ribbon sheets, 9 braided
 * optical glass fibers, 8 curved flowing comet rays, drifting 4-point diamond star glints,
 * and the scroll-tracked crystalline focal flare — runs at 60fps on GPUs while staying fast
 * and completely non-blocking on software renderers.
 */
export const LightStream: React.FC<LightStreamProps> = ({
  containerRef,
  accentHex = '#C6F432',
  isLight = false,
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const motes = useMemo(() => buildFlowingMotes(36), []);

  const palette = useMemo(() => {
    const rgb = parseColorToRgb(accentHex) || { r: 198, g: 244, b: 50 };
    const coreR = Math.min(255, Math.round(rgb.r * 0.34 + 255 * 0.66));
    const coreG = Math.min(255, Math.round(rgb.g * 0.34 + 255 * 0.66));
    const coreB = Math.min(255, Math.round(rgb.b * 0.34 + 255 * 0.66));
    const specR = Math.min(255, Math.round(rgb.r * 0.12 + 255 * 0.88));
    const specG = Math.min(255, Math.round(rgb.g * 0.12 + 255 * 0.88));
    const specB = Math.min(255, Math.round(rgb.b * 0.12 + 255 * 0.88));
    const mistR = Math.min(255, Math.round(rgb.r * 0.74 + 62));
    const mistG = Math.min(255, Math.round(rgb.g * 0.74 + 62));
    const mistB = Math.min(255, Math.round(rgb.b * 0.74 + 66));

    return {
      accentRgba: (a: number) => `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${a.toFixed(3)})`,
      coreRgba: (a: number) => `rgba(${coreR}, ${coreG}, ${coreB}, ${a.toFixed(3)})`,
      specularRgba: (a: number) => `rgba(${specR}, ${specG}, ${specB}, ${a.toFixed(3)})`,
      mistRgba: (a: number) => `rgba(${mistR}, ${mistG}, ${mistB}, ${a.toFixed(3)})`,
    };
  }, [accentHex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    // Pre-bake smooth Gaussian optical glow sprites ONCE per brand accent
    const sprites: SpriteCache = {
      plumeOrb: createSpriteCanvas(128, (sctx, h) => {
        const g = sctx.createRadialGradient(h, h, 0, h, h, h);
        g.addColorStop(0, palette.coreRgba(0.11));
        g.addColorStop(0.24, palette.accentRgba(0.085));
        g.addColorStop(0.52, palette.accentRgba(0.042));
        g.addColorStop(0.78, palette.accentRgba(0.014));
        g.addColorStop(1, palette.accentRgba(0));
        sctx.fillStyle = g;
        sctx.fillRect(0, 0, h * 2, h * 2);
      }),
      bokeh: createSpriteCanvas(40, (sctx, h) => {
        const g = sctx.createRadialGradient(h, h, 0, h, h, h);
        g.addColorStop(0, palette.specularRgba(0.95));
        g.addColorStop(0.22, palette.coreRgba(0.62));
        g.addColorStop(0.55, palette.accentRgba(0.22));
        g.addColorStop(1, palette.accentRgba(0));
        sctx.fillStyle = g;
        sctx.fillRect(0, 0, h * 2, h * 2);
      }),
      star: createSpriteCanvas(64, (sctx, h) => {
        const g = sctx.createRadialGradient(h, h, 0, h, h, h * 0.72);
        g.addColorStop(0, palette.specularRgba(1));
        g.addColorStop(0.2, palette.coreRgba(0.55));
        g.addColorStop(0.58, palette.accentRgba(0.18));
        g.addColorStop(1, palette.accentRgba(0));
        sctx.fillStyle = g;
        sctx.fillRect(0, 0, h * 2, h * 2);

        const hx = sctx.createLinearGradient(4, h, h * 2 - 4, h);
        hx.addColorStop(0, palette.specularRgba(0));
        hx.addColorStop(0.5, palette.specularRgba(0.95));
        hx.addColorStop(1, palette.specularRgba(0));
        sctx.strokeStyle = hx;
        sctx.lineWidth = 1.4;
        sctx.beginPath();
        sctx.moveTo(4, h);
        sctx.lineTo(h * 2 - 4, h);
        sctx.stroke();

        const hy = sctx.createLinearGradient(h, 4, h, h * 2 - 4);
        hy.addColorStop(0, palette.specularRgba(0));
        hy.addColorStop(0.5, palette.specularRgba(0.95));
        hy.addColorStop(1, palette.specularRgba(0));
        sctx.strokeStyle = hy;
        sctx.beginPath();
        sctx.moveTo(h, 4);
        sctx.lineTo(h, h * 2 - 4);
        sctx.stroke();
      }),
      tipGlow: createSpriteCanvas(64, (sctx, h) => {
        const g = sctx.createRadialGradient(h, h, 0, h, h, h);
        g.addColorStop(0, palette.specularRgba(0.9));
        g.addColorStop(0.32, palette.coreRgba(0.42));
        g.addColorStop(0.7, palette.accentRgba(0.12));
        g.addColorStop(1, palette.accentRgba(0));
        sctx.fillStyle = g;
        sctx.fillRect(0, 0, h * 2, h * 2);
      }),
      focalBloom: createSpriteCanvas(192, (sctx, h) => {
        const g = sctx.createRadialGradient(h, h, 0, h, h, h);
        g.addColorStop(0, palette.specularRgba(0.84));
        g.addColorStop(0.12, palette.coreRgba(0.44));
        g.addColorStop(0.38, palette.accentRgba(0.18));
        g.addColorStop(0.72, palette.accentRgba(0.045));
        g.addColorStop(1, palette.accentRgba(0));
        sctx.fillStyle = g;
        sctx.fillRect(0, 0, h * 2, h * 2);

        const fg = sctx.createLinearGradient(h * 0.32, h, h * 1.68, h);
        fg.addColorStop(0, palette.specularRgba(0));
        fg.addColorStop(0.5, palette.specularRgba(0.92));
        fg.addColorStop(1, palette.specularRgba(0));
        sctx.strokeStyle = fg;
        sctx.lineWidth = 1.5;
        sctx.beginPath();
        sctx.moveTo(h * 0.32, h);
        sctx.lineTo(h * 1.68, h);
        sctx.stroke();

        sctx.fillStyle = palette.specularRgba(0.98);
        sctx.beginPath();
        sctx.arc(h, h, 3.5, 0, Math.PI * 2);
        sctx.fill();
      }),
    };

    let viewportW = window.innerWidth || 1440;
    let viewportH = window.innerHeight || 900;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.25);

    const resizeCanvas = () => {
      viewportW = Math.max(320, window.innerWidth || 1440);
      viewportH = Math.max(320, window.innerHeight || 900);
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const pixelW = Math.round(viewportW * dpr);
      const pixelH = Math.round(viewportH * dpr);
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }
    };

    resizeCanvas();

    const getScrollY = () => window.scrollY || document.documentElement.scrollTop || 0;

    let smoothScrollY = getScrollY();
    let lastRawScrollY = smoothScrollY;
    let smoothVelocityEnergy = 0;
    let virtualTimeSec = 0;
    let lastTs = performance.now();
    let lastDrawTs = 0;
    let peakDrawMs = 4;
    let rafId = 0;
    let isDisposed = false;

    const strokeSmoothCurve = (pts: Array<{ x: number; y: number }>) => {
      if (pts.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const midX = (pts[i].x + pts[i + 1].x) * 0.5;
        const midY = (pts[i].y + pts[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    };

    const drawCurvedRayPulse = (
      headDocY: number,
      lengthPx: number,
      offset: number,
      phase: number,
      sheathWidth: number,
      coreWidth: number,
      alpha: number,
      scrollY: number,
      timeSec: number,
      velEnergy: number
    ) => {
      const tailDocY = headDocY - lengthPx;
      if (headDocY < scrollY - 110 || tailDocY > scrollY + viewportH + 110) {
        return;
      }

      const steps = 9;
      const pts: Array<{ x: number; y: number }> = new Array(steps + 1);
      for (let i = 0; i <= steps; i++) {
        const docY = tailDocY + (lengthPx * i) / steps;
        pts[i] = {
          x: computeSpineX({
            docY,
            width: viewportW,
            timeSec,
            strandOffset: offset,
            velocityBoost: velEnergy,
            phase,
          }),
          y: docY - scrollY,
        };
      }

      const startPt = pts[0];
      const endPt = pts[pts.length - 1];

      const sheathGrad = ctx.createLinearGradient(startPt.x, startPt.y, endPt.x, endPt.y);
      sheathGrad.addColorStop(0, palette.accentRgba(0));
      sheathGrad.addColorStop(0.45, palette.accentRgba(0.19 * alpha));
      sheathGrad.addColorStop(0.78, palette.coreRgba(0.36 * alpha));
      sheathGrad.addColorStop(0.94, palette.specularRgba(0.26 * alpha));
      sheathGrad.addColorStop(1, palette.accentRgba(0));

      ctx.strokeStyle = sheathGrad;
      ctx.lineWidth = sheathWidth;
      strokeSmoothCurve(pts);

      const coreGrad = ctx.createLinearGradient(startPt.x, startPt.y, endPt.x, endPt.y);
      coreGrad.addColorStop(0, palette.specularRgba(0));
      coreGrad.addColorStop(0.46, palette.coreRgba(0.62 * alpha));
      coreGrad.addColorStop(0.84, palette.specularRgba(0.98 * alpha));
      coreGrad.addColorStop(1, palette.specularRgba(0));

      ctx.strokeStyle = coreGrad;
      ctx.lineWidth = coreWidth;
      strokeSmoothCurve(pts);

      const tip = pts[steps - 1];
      const tipR = sheathWidth * 0.82;
      ctx.globalAlpha = Math.min(1, alpha * 0.85);
      ctx.drawImage(sprites.tipGlow, tip.x - tipR, tip.y - tipR, tipR * 2, tipR * 2);
      ctx.globalAlpha = 1;
    };

    const drawFrame = (timeSec: number, scrollY: number, velEnergy: number) => {
      const isCompact = viewportW < 768;
      const intensity = isLight ? 0.46 : isCompact ? 0.42 : 0.94;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, viewportW, viewportH);

      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const padY = 120;
      const stepY = isCompact ? 58 : 50;
      const sampleYs: number[] = [];
      for (let sy = -padY; sy <= viewportH + padY; sy += stepY) {
        sampleYs.push(sy);
      }

      const buildPoints = (offset: number, phase: number) =>
        sampleYs.map((sy) => ({
          x: computeSpineX({
            docY: scrollY + sy,
            width: viewportW,
            timeSec,
            strandOffset: offset,
            velocityBoost: velEnergy,
            phase,
          }),
          y: sy,
        }));

      const centerPts = buildPoints(0, 0);

      // ------------------------------------------------------------------
      // LAYER 1: Silky Gaussian Volumetric Atmospheric Plume (Zero Edge Banding!)
      // Stamped along the spine using pre-baked smooth radial Gaussian sprites (~0.2ms)
      // ------------------------------------------------------------------
      const plumeR = (isCompact ? 132 : 225) * (1 + velEnergy * 0.08);
      ctx.globalAlpha = Math.min(1, intensity * (1 + velEnergy * 0.2));
      for (let i = 0; i < centerPts.length; i += 2) {
        const pt = centerPts[i];
        ctx.drawImage(sprites.plumeOrb, pt.x - plumeR, pt.y - plumeR, plumeR * 2, plumeR * 2);
      }
      ctx.globalAlpha = 1;

      // ------------------------------------------------------------------
      // LAYER 2: 5 Delicate Translucent Caustic Silk Ribbon Sheets
      // ------------------------------------------------------------------
      for (let i = 0; i < RIBBON_SHEETS.length; i++) {
        const sheet = RIBBON_SHEETS[i];
        const pts = sheet.offset === 0 && sheet.phase === 0 ? centerPts : buildPoints(sheet.offset, sheet.phase);
        const pulse = 0.85 + 0.15 * Math.sin(timeSec * 0.95 + sheet.phase * 4.2);
        const alpha = sheet.opacity * intensity * pulse;
        ctx.strokeStyle =
          sheet.tint === 'core'
            ? palette.coreRgba(alpha)
            : sheet.tint === 'mist'
              ? palette.mistRgba(alpha)
              : palette.accentRgba(alpha);
        ctx.lineWidth = sheet.width * (isCompact ? 0.68 : 1);
        strokeSmoothCurve(pts);
      }

      // ------------------------------------------------------------------
      // LAYER 3: 9 Braided Razor-Sharp Luminous Optical Glass Fibers
      // ------------------------------------------------------------------
      for (let i = 0; i < OPTICAL_STRANDS.length; i++) {
        const strand = OPTICAL_STRANDS[i];
        const pts = strand.offset === 0 && strand.phase === 0 ? centerPts : buildPoints(strand.offset, strand.phase);
        const shimmer = 0.88 + 0.12 * Math.sin(timeSec * 1.45 + strand.phase * 5.0 + i);
        const alpha = strand.opacity * intensity * shimmer;
        ctx.strokeStyle =
          strand.tint === 'specular'
            ? palette.specularRgba(alpha)
            : strand.tint === 'core'
              ? palette.coreRgba(alpha)
              : strand.tint === 'mist'
                ? palette.mistRgba(alpha)
                : palette.accentRgba(alpha);
        ctx.lineWidth = strand.width * (isCompact ? 0.85 : 1);
        strokeSmoothCurve(pts);
      }

      // ------------------------------------------------------------------
      // LAYER 4: 8 Continuously Flowing Curved Light-Ray Comets
      // ------------------------------------------------------------------
      const rayCycleSpan = Math.max(1320, viewportH * 1.55);
      for (let i = 0; i < FLOWING_CURVED_RAYS.length; i++) {
        const ray = FLOWING_CURVED_RAYS[i];
        const headPositions = computeRayCycleY(
          scrollY,
          rayCycleSpan,
          ray.cyclePhase,
          timeSec,
          ray.speedPxPerSec
        );
        const dynLength = ray.lengthPx * (1 + velEnergy * 0.35);
        for (let p = 0; p < headPositions.length; p++) {
          drawCurvedRayPulse(
            headPositions[p],
            dynLength,
            ray.offset,
            ray.phase,
            ray.sheathWidth * (isCompact ? 0.68 : 1),
            ray.coreWidth * (isCompact ? 0.85 : 1),
            ray.opacity * intensity,
            scrollY,
            timeSec,
            velEnergy
          );
        }
      }

      // ------------------------------------------------------------------
      // LAYER 5: Drifting Luminous Motes & 4-Point Crystal Star Glints
      // ------------------------------------------------------------------
      const moteCycleSpan = Math.max(1450, viewportH * 1.7);
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const ys = computeRayCycleY(scrollY, moteCycleSpan, m.cyclePhase, timeSec, m.driftSpeed);
        const twinkle = 0.45 + 0.55 * Math.sin(timeSec * m.twinkleFreq + m.twinklePhase);
        const alpha = Math.min(1, m.opacity * twinkle * intensity);
        const sprite = m.isStar ? sprites.star : sprites.bokeh;
        const size = m.radius * (m.isStar ? 11.5 : 7.5);
        const half = size * 0.5;

        ctx.globalAlpha = alpha;
        for (let k = 0; k < ys.length; k++) {
          const docY = ys[k];
          const screenY = docY - scrollY;
          if (screenY < -36 || screenY > viewportH + 36) continue;

          const x = computeSpineX({
            docY,
            width: viewportW,
            timeSec,
            strandOffset: m.lateralOffset,
            velocityBoost: velEnergy,
            phase: m.twinklePhase * 0.15,
          });
          ctx.drawImage(sprite, x - half, screenY - half, size, size);
        }
      }
      ctx.globalAlpha = 1;

      // ------------------------------------------------------------------
      // LAYER 6: Scroll-Tracked Crystalline Focal Flare & Companion Pulse
      // ------------------------------------------------------------------
      const focusScreenY = viewportH * 0.44;
      const focusDocY = scrollY + focusScreenY;
      const focusX = computeSpineX({
        docY: focusDocY,
        width: viewportW,
        timeSec,
        strandOffset: 0,
        velocityBoost: velEnergy,
        phase: 0,
      });

      drawCurvedRayPulse(
        focusDocY + 180 * (1 + velEnergy * 0.32),
        360 * (1 + velEnergy * 0.32),
        0,
        0,
        (isCompact ? 22 : 30) * (1 + velEnergy * 0.28),
        3.1,
        0.9 * intensity,
        scrollY,
        timeSec,
        velEnergy
      );

      const bloomR = (isCompact ? 108 : 168) * (1 + velEnergy * 0.26);
      ctx.globalAlpha = intensity;
      ctx.drawImage(sprites.focalBloom, focusX - bloomR, focusScreenY - bloomR, bloomR * 2, bloomR * 2);

      const compScreenY = viewportH * 0.66;
      const compDocY = scrollY + compScreenY;
      const compX = computeSpineX({
        docY: compDocY,
        width: viewportW,
        timeSec,
        strandOffset: 1.02,
        velocityBoost: velEnergy,
        phase: -0.26,
      });
      const compR = isCompact ? 42 : 66;
      ctx.globalAlpha = 0.72 * intensity;
      ctx.drawImage(sprites.tipGlow, compX - compR, compScreenY - compR, compR * 2, compR * 2);
      ctx.globalAlpha = 1;
    };

    if (reducedMotion) {
      drawFrame(0, getScrollY(), 0);
      const onStaticUpdate = () => {
        resizeCanvas();
        drawFrame(0, getScrollY(), 0);
      };
      window.addEventListener('scroll', onStaticUpdate, { passive: true });
      window.addEventListener('resize', onStaticUpdate, { passive: true });
      return () => {
        window.removeEventListener('scroll', onStaticUpdate);
        window.removeEventListener('resize', onStaticUpdate);
      };
    }

    const tick = (now: number) => {
      if (isDisposed) return;

      const minInterval = peakDrawMs > 8 ? 55 : peakDrawMs > 4 ? 32 : 0;
      if (!document.hidden && now - lastDrawTs >= minInterval) {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;
        lastDrawTs = now;

        const rawScrollY = getScrollY();
        const instantVelocity = (rawScrollY - lastRawScrollY) / dt;
        lastRawScrollY = rawScrollY;

        const targetEnergy = computeVelocityEnergy(instantVelocity);
        const scrollLerp = computeLowLatencyLerp(dt, 28);
        const energyLerp = computeLowLatencyLerp(dt, targetEnergy > smoothVelocityEnergy ? 18 : 6);

        smoothScrollY += (rawScrollY - smoothScrollY) * scrollLerp;
        smoothVelocityEnergy += (targetEnergy - smoothVelocityEnergy) * energyLerp;

        virtualTimeSec += dt * (1 + smoothVelocityEnergy * 1.55);

        const t0 = performance.now();
        drawFrame(virtualTimeSec, smoothScrollY, smoothVelocityEnergy);
        const drawMs = performance.now() - t0;
        peakDrawMs = drawMs > peakDrawMs ? drawMs : peakDrawMs * 0.92 + drawMs * 0.08;
      } else if (document.hidden) {
        lastTs = now;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const onResize = () => {
      resizeCanvas();
      drawFrame(virtualTimeSec, smoothScrollY, smoothVelocityEnergy);
    };

    window.addEventListener('resize', onResize, { passive: true });
    const ro =
      typeof ResizeObserver !== 'undefined' && containerRef.current
        ? new ResizeObserver(() => resizeCanvas())
        : null;
    if (ro && containerRef.current) {
      ro.observe(containerRef.current);
    }

    drawFrame(virtualTimeSec, smoothScrollY, 0);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [containerRef, isLight, motes, palette, reducedMotion]);

  return (
    <div
      data-testid="lightstream-root"
      data-flow-mode={reducedMotion ? 'static' : 'volumetric-canvas'}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <canvas
        ref={canvasRef}
        data-testid="lightstream-canvas"
        className="block w-full h-full"
      />
    </div>
  );
};
