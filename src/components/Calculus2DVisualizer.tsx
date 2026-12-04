import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as math from 'mathjs';
import { cleanMultivariableExpr } from '../engine/multivariableCalculus';
import { useTheme } from '../context/ThemeContext';
import {
  Compass,
  RefreshCw,
  ZoomIn,
  ZoomOut,
  Layers,
  Eye,
  EyeOff,
  Play,
  Pause,
  Palette,
  Sliders,
  Activity,
  Target,
  Maximize2,
} from 'lucide-react';

export type ColormapName = 'viridis' | 'inferno' | 'coolwarm' | 'cyberpunk' | 'topographic';

interface Calculus2DVisualizerProps {
  expression: string;
  selectedPoint: { x: number; y: number };
  onSelectPoint: (pt: { x: number; y: number }) => void;
  vectorMode?: boolean;
  pExpression?: string;
  qExpression?: string;
  directionalVector?: { x: number; y: number };
}

// Color palette mapping functions
function getColor(norm: number, colormap: ColormapName): [number, number, number] {
  const t = Math.max(0, Math.min(1, norm));

  switch (colormap) {
    case 'viridis': {
      // Perceptually uniform: dark purple -> teal -> vibrant yellow
      if (t < 0.25) {
        const u = t / 0.25;
        return [Math.floor(68 + u * (49 - 68)), Math.floor(1 + u * (104 - 1)), Math.floor(84 + u * (142 - 84))];
      } else if (t < 0.5) {
        const u = (t - 0.25) / 0.25;
        return [Math.floor(49 + u * (33 - 49)), Math.floor(104 + u * (145 - 104)), Math.floor(142 + u * (140 - 142))];
      } else if (t < 0.75) {
        const u = (t - 0.5) / 0.25;
        return [Math.floor(33 + u * (83 - 33)), Math.floor(145 + u * (197 - 145)), Math.floor(140 + u * (104 - 140))];
      } else {
        const u = (t - 0.75) / 0.25;
        return [Math.floor(83 + u * (253 - 83)), Math.floor(197 + u * (231 - 197)), Math.floor(104 + u * (37 - 104))];
      }
    }
    case 'inferno': {
      // Thermal: Black/Indigo -> Red/Orange -> Yellow
      if (t < 0.33) {
        const u = t / 0.33;
        return [Math.floor(10 + u * 120), Math.floor(8 + u * 20), Math.floor(35 + u * 100)];
      } else if (t < 0.66) {
        const u = (t - 0.33) / 0.33;
        return [Math.floor(130 + u * 110), Math.floor(28 + u * 90), Math.floor(135 - u * 110)];
      } else {
        const u = (t - 0.66) / 0.34;
        return [Math.floor(240 + u * 15), Math.floor(118 + u * 132), Math.floor(25 + u * 135)];
      }
    }
    case 'coolwarm': {
      // Diverging: Deep Sapphire Blue -> Light Slate/White -> Crimson Red
      if (t < 0.5) {
        const u = t / 0.5;
        return [Math.floor(30 + u * 180), Math.floor(80 + u * 140), Math.floor(190 + u * 45)];
      } else {
        const u = (t - 0.5) / 0.5;
        return [Math.floor(210 + u * 35), Math.floor(220 - u * 160), Math.floor(235 - u * 185)];
      }
    }
    case 'cyberpunk': {
      // Midnight violet -> Electric Cyan -> Hot Fuchsia
      if (t < 0.5) {
        const u = t / 0.5;
        return [Math.floor(15 + u * 15), Math.floor(20 + u * 200), Math.floor(60 + u * 195)];
      } else {
        const u = (t - 0.5) / 0.5;
        return [Math.floor(30 + u * 215), Math.floor(220 - u * 180), Math.floor(255 - u * 100)];
      }
    }
    case 'topographic': {
      // Emerald -> Goldenrod -> Snow Peak
      if (t < 0.4) {
        const u = t / 0.4;
        return [Math.floor(16 + u * 30), Math.floor(80 + u * 80), Math.floor(40 + u * 30)];
      } else if (t < 0.75) {
        const u = (t - 0.4) / 0.35;
        return [Math.floor(46 + u * 170), Math.floor(160 - u * 30), Math.floor(70 - u * 30)];
      } else {
        const u = (t - 0.75) / 0.25;
        return [Math.floor(216 + u * 35), Math.floor(130 + u * 120), Math.floor(40 + u * 210)];
      }
    }
  }
}

interface Particle {
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

export const Calculus2DVisualizer: React.FC<Calculus2DVisualizerProps> = ({
  expression,
  selectedPoint,
  onSelectPoint,
  vectorMode = false,
  pExpression = '-y',
  qExpression = 'x',
  directionalVector = { x: 1, y: 0 },
}) => {
  const { isLight } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Settings
  const [range, setRange] = useState<number>(4); // Domain [-range, range]
  const [showGradients, setShowGradients] = useState<boolean>(true);
  const [showContours, setShowContours] = useState<boolean>(true);
  const [contourCount, setContourCount] = useState<number>(12);
  const [colormap, setColormap] = useState<ColormapName>('viridis');
  const [showCriticalPoints, setShowCriticalPoints] = useState<boolean>(true);
  const [animateParticles, setAnimateParticles] = useState<boolean>(false);

  // Hover & Drag state
  const [hoverCoord, setHoverCoord] = useState<{
    x: number;
    y: number;
    val: number;
    fx: number;
    fy: number;
    gradMag: number;
  } | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Critical points found on grid
  const [criticalPoints, setCriticalPoints] = useState<
    Array<{ x: number; y: number; val: number; type: 'min' | 'max' | 'saddle' }>
  >([]);

  // Particles for vector field animation
  const particlesRef = useRef<Particle[]>([]);

  // Initialize or reset particles
  useEffect(() => {
    if (vectorMode && animateParticles) {
      const count = 75;
      particlesRef.current = Array.from({ length: count }, () => ({
        x: (Math.random() * 2 - 1) * range,
        y: (Math.random() * 2 - 1) * range,
        age: Math.floor(Math.random() * 100),
        maxAge: 80 + Math.floor(Math.random() * 60),
      }));
    } else {
      particlesRef.current = [];
    }
  }, [vectorMode, animateParticles, range]);

  // Main Drawing Function
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const xMin = -range;
    const xMax = range;
    const yMin = -range;
    const yMax = range;

    const toScreenX = (x: number) => ((x - xMin) / (xMax - xMin)) * width;
    const toScreenY = (y: number) => height - ((y - yMin) / (yMax - yMin)) * height;
    const toMathX = (sx: number) => xMin + (sx / width) * (xMax - xMin);
    const toMathY = (sy: number) => yMax - (sy / height) * (yMax - yMin);

    // =========================================================================
    // 1. SCALAR FIELD HEATMAP & CONTOUR DATA
    // =========================================================================
    let compiled: any = null;
    let compP: any = null;
    let compQ: any = null;
    let compFx: any = null;
    let compFy: any = null;

    try {
      if (!vectorMode) {
        const clean = cleanMultivariableExpr(expression);
        const node = math.parse(clean);
        compiled = node.compile();

        try {
          const fxNode = math.derivative(node, 'x');
          const fyNode = math.derivative(node, 'y');
          compFx = fxNode.compile();
          compFy = fyNode.compile();
        } catch {
          // derivative error
        }
      } else {
        const nodeP = math.parse(cleanMultivariableExpr(pExpression));
        const nodeQ = math.parse(cleanMultivariableExpr(qExpression));
        compP = nodeP.compile();
        compQ = nodeQ.compile();
      }
    } catch {
      // parse issues
    }

    if (!vectorMode && compiled) {
      const gridW = 100;
      const gridH = 100;
      const vals: number[][] = [];
      let minVal = Infinity;
      let maxVal = -Infinity;

      for (let gy = 0; gy <= gridH; gy++) {
        vals[gy] = [];
        const my = toMathY((gy / gridH) * height);
        for (let gx = 0; gx <= gridW; gx++) {
          const mx = toMathX((gx / gridW) * width);
          try {
            const res = compiled.evaluate({ x: mx, y: my, e: Math.E, pi: Math.PI });
            const v = typeof res === 'number' && isFinite(res) ? res : 0;
            vals[gy][gx] = v;
            if (v < minVal) minVal = v;
            if (v > maxVal) maxVal = v;
          } catch {
            vals[gy][gx] = 0;
          }
        }
      }

      const valSpan = Math.max(maxVal - minVal, 1e-4);

      // Create high-res offscreen canvas for smooth bilinear rendering
      const offCanvas = document.createElement('canvas');
      offCanvas.width = gridW;
      offCanvas.height = gridH;
      const offCtx = offCanvas.getContext('2d');

      if (offCtx) {
        const imgData = offCtx.createImageData(gridW, gridH);
        const data = imgData.data;

        for (let gy = 0; gy < gridH; gy++) {
          for (let gx = 0; gx < gridW; gx++) {
            const v = vals[gy][gx];
            const norm = (v - minVal) / valSpan;
            const [r, g, b] = getColor(norm, colormap);

            const idx = (gy * gridW + gx) * 4;
            data[idx] = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
            data[idx + 3] = 230;
          }
        }
        offCtx.putImageData(imgData, 0, 0);

        // Draw interpolated smoothed image to main canvas
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(offCanvas, 0, 0, width, height);
        ctx.restore();
      }

      // =======================================================================
      // 2. CONTOUR LINES (MARCHING SQUARES LEVEL CURVES)
      // =======================================================================
      if (showContours && contourCount > 0) {
        ctx.save();
        ctx.lineWidth = 1.1;

        const levels: number[] = [];
        for (let k = 1; k <= contourCount; k++) {
          levels.push(minVal + (k / (contourCount + 1)) * valSpan);
        }

        levels.forEach((cLevel, levelIdx) => {
          const norm = (cLevel - minVal) / valSpan;
          const isZeroLevel = Math.abs(cLevel) < 0.05 * valSpan;

          if (isZeroLevel) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.0;
          } else {
            ctx.strokeStyle = norm > 0.5 ? 'rgba(255, 255, 255, 0.45)' : 'rgba(255, 255, 255, 0.3)';
            ctx.lineWidth = 1.1;
          }

          ctx.beginPath();
          let labeled = false;

          for (let gy = 0; gy < gridH; gy++) {
            for (let gx = 0; gx < gridW; gx++) {
              const v00 = vals[gy][gx];
              const v10 = vals[gy][gx + 1];
              const v11 = vals[gy + 1][gx + 1];
              const v01 = vals[gy + 1][gx];

              // Determine 4-bit square index
              let cellIndex = 0;
              if (v00 > cLevel) cellIndex |= 1;
              if (v10 > cLevel) cellIndex |= 2;
              if (v11 > cLevel) cellIndex |= 4;
              if (v01 > cLevel) cellIndex |= 8;

              if (cellIndex === 0 || cellIndex === 15) continue;

              const x0 = (gx / gridW) * width;
              const x1 = ((gx + 1) / gridW) * width;
              const y0 = (gy / gridH) * height;
              const y1 = ((gy + 1) / gridH) * height;

              // Edge interpolation helper
              const interpX = (va: number, vb: number) => {
                const frac = (cLevel - va) / (vb - va || 1e-6);
                return x0 + Math.max(0, Math.min(1, frac)) * (x1 - x0);
              };
              const interpY = (va: number, vb: number) => {
                const frac = (cLevel - va) / (vb - va || 1e-6);
                return y0 + Math.max(0, Math.min(1, frac)) * (y1 - y0);
              };

              const top = { x: interpX(v00, v10), y: y0 };
              const right = { x: x1, y: interpY(v10, v11) };
              const bottom = { x: interpX(v01, v11), y: y1 };
              const left = { x: x0, y: interpY(v00, v01) };

              switch (cellIndex) {
                case 1:
                case 14:
                  ctx.moveTo(left.x, left.y);
                  ctx.lineTo(top.x, top.y);
                  break;
                case 2:
                case 13:
                  ctx.moveTo(top.x, top.y);
                  ctx.lineTo(right.x, right.y);
                  break;
                case 3:
                case 12:
                  ctx.moveTo(left.x, left.y);
                  ctx.lineTo(right.x, right.y);
                  break;
                case 4:
                case 11:
                  ctx.moveTo(right.x, right.y);
                  ctx.lineTo(bottom.x, bottom.y);
                  break;
                case 5:
                  ctx.moveTo(left.x, left.y);
                  ctx.lineTo(top.x, top.y);
                  ctx.moveTo(right.x, right.y);
                  ctx.lineTo(bottom.x, bottom.y);
                  break;
                case 6:
                case 9:
                  ctx.moveTo(top.x, top.y);
                  ctx.lineTo(bottom.x, bottom.y);
                  break;
                case 7:
                case 8:
                  ctx.moveTo(left.x, left.y);
                  ctx.lineTo(bottom.x, bottom.y);
                  break;
                case 10:
                  ctx.moveTo(top.x, top.y);
                  ctx.lineTo(right.x, right.y);
                  ctx.moveTo(left.x, left.y);
                  ctx.lineTo(bottom.x, bottom.y);
                  break;
              }

              // Place text label along contour periodically
              if (!labeled && gx === Math.floor(gridW / 2) && gy > 5 && gy < gridH - 5) {
                ctx.save();
                ctx.font = '9px monospace';
                ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
                ctx.fillText(cLevel.toFixed(1), top.x + 3, top.y - 2);
                ctx.restore();
                labeled = true;
              }
            }
          }
          ctx.stroke();
        });
        ctx.restore();
      }

      // =======================================================================
      // 3. SCAN & MARK CRITICAL POINTS (Min, Max, Saddle)
      // =======================================================================
      if (showCriticalPoints && compFx && compFy) {
        const foundCrit: Array<{ x: number; y: number; val: number; type: 'min' | 'max' | 'saddle' }> = [];
        const scanRes = 20;
        const scanStep = (2 * range) / scanRes;

        for (let i = 0; i <= scanRes; i++) {
          const cx = -range + i * scanStep;
          for (let j = 0; j <= scanRes; j++) {
            const cy = -range + j * scanStep;
            try {
              const fx = Number(compFx.evaluate({ x: cx, y: cy, e: Math.E, pi: Math.PI }));
              const fy = Number(compFy.evaluate({ x: cx, y: cy, e: Math.E, pi: Math.PI }));
              const gMag = Math.hypot(fx, fy);

              if (gMag < 0.25) {
                // Approximate second derivatives by finite difference
                const h = 0.05;
                const fx_plus = Number(compFx.evaluate({ x: cx + h, y: cy }));
                const fx_minus = Number(compFx.evaluate({ x: cx - h, y: cy }));
                const fxx = (fx_plus - fx_minus) / (2 * h);

                const fy_plus = Number(compFy.evaluate({ x: cx, y: cy + h }));
                const fy_minus = Number(compFy.evaluate({ x: cx, y: cy - h }));
                const fyy = (fy_plus - fy_minus) / (2 * h);

                const fxy_plus = Number(compFx.evaluate({ x: cx, y: cy + h }));
                const fxy_minus = Number(compFx.evaluate({ x: cx, y: cy - h }));
                const fxy = (fxy_plus - fxy_minus) / (2 * h);

                const D = fxx * fyy - fxy * fxy;
                const cVal = Number(compiled.evaluate({ x: cx, y: cy }));

                let cType: 'min' | 'max' | 'saddle' = 'saddle';
                if (D > 0.05) {
                  cType = fxx > 0 ? 'min' : 'max';
                } else if (D < -0.05) {
                  cType = 'saddle';
                }

                // Check distance from existing found points to avoid clustering
                const alreadyFound = foundCrit.some(p => Math.hypot(p.x - cx, p.y - cy) < scanStep * 0.8);
                if (!alreadyFound && isFinite(cVal)) {
                  foundCrit.push({ x: cx, y: cy, val: cVal, type: cType });
                }
              }
            } catch {
              // skip
            }
          }
        }

        // Draw critical point markers
        foundCrit.forEach(cp => {
          const sx = toScreenX(cp.x);
          const sy = toScreenY(cp.y);

          ctx.save();
          if (cp.type === 'min') {
            ctx.strokeStyle = '#38bdf8';
            ctx.fillStyle = 'rgba(56, 189, 248, 0.3)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(sx, sy, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(sx, sy, 2, 0, Math.PI * 2);
            ctx.fill();
          } else if (cp.type === 'max') {
            ctx.strokeStyle = '#f43f5e';
            ctx.fillStyle = 'rgba(244, 63, 94, 0.3)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(sx, sy, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.arc(sx, sy, 2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Saddle point cross
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = 2.2;
            const r = 6;
            ctx.beginPath();
            ctx.moveTo(sx - r, sy - r);
            ctx.lineTo(sx + r, sy + r);
            ctx.moveTo(sx + r, sy - r);
            ctx.lineTo(sx - r, sy + r);
            ctx.stroke();
          }
          ctx.restore();
        });
      }
    } else {
      // Vector mode dark background
      ctx.fillStyle = '#060912';
      ctx.fillRect(0, 0, width, height);
    }

    // =========================================================================
    // 4. COORDINATE AXES & POLAR RINGS
    // =========================================================================
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;

    for (let i = Math.floor(xMin); i <= Math.ceil(xMax); i++) {
      if (i === 0) continue;
      const sx = toScreenX(i);
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height);
      ctx.stroke();
    }

    for (let j = Math.floor(yMin); j <= Math.ceil(yMax); j++) {
      if (j === 0) continue;
      const sy = toScreenY(j);
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
      ctx.stroke();
    }

    // Main Axes
    const originX = toScreenX(0);
    const originY = toScreenY(0);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.6;

    ctx.beginPath();
    ctx.moveTo(originX, 0);
    ctx.lineTo(originX, height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, originY);
    ctx.lineTo(width, originY);
    ctx.stroke();

    ctx.font = '10px monospace';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText('x', width - 14, originY - 6);
    ctx.fillText('y', originX + 6, 14);
    ctx.restore();

    // =========================================================================
    // 5. VECTOR FIELD / GRADIENT ARROWS WITH MAGNITUDE COLORING
    // =========================================================================
    if (vectorMode || showGradients) {
      const arrowDensity = 16;
      const arrowStep = (xMax - xMin) / arrowDensity;
      const maxArrowLenPx = 22;

      for (let i = 0; i < arrowDensity; i++) {
        const mx = xMin + (i + 0.5) * arrowStep;
        for (let j = 0; j < arrowDensity; j++) {
          const my = yMin + (j + 0.5) * arrowStep;

          try {
            let vx = 0;
            let vy = 0;

            if (vectorMode && compP && compQ) {
              vx = Number(compP.evaluate({ x: mx, y: my, e: Math.E, pi: Math.PI }));
              vy = Number(compQ.evaluate({ x: mx, y: my, e: Math.E, pi: Math.PI }));
            } else if (compFx && compFy) {
              vx = Number(compFx.evaluate({ x: mx, y: my, e: Math.E, pi: Math.PI }));
              vy = Number(compFy.evaluate({ x: mx, y: my, e: Math.E, pi: Math.PI }));
            }

            if (isFinite(vx) && isFinite(vy)) {
              const mag = Math.hypot(vx, vy);
              if (mag > 1e-4) {
                const sx = toScreenX(mx);
                const sy = toScreenY(my);

                const normVx = vx / mag;
                const normVy = vy / mag;
                const len = Math.min(Math.max(mag * 3.5, 7), maxArrowLenPx);

                const endX = sx + normVx * len;
                const endY = sy - normVy * len;

                // Color based on velocity/magnitude
                const speedNorm = Math.min(mag / 4, 1);
                const arrowColor = vectorMode
                  ? speedNorm > 0.6
                    ? '#38bdf8'
                    : '#0284c7'
                  : speedNorm > 0.6
                  ? '#f59e0b'
                  : 'rgba(255, 255, 255, 0.7)';

                ctx.save();
                ctx.strokeStyle = arrowColor;
                ctx.fillStyle = arrowColor;
                ctx.lineWidth = 1.4;

                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(endX, endY);
                ctx.stroke();

                // Arrow head
                const angle = Math.atan2(endY - sy, endX - sx);
                const headLen = 4.5;
                ctx.beginPath();
                ctx.moveTo(endX, endY);
                ctx.lineTo(
                  endX - headLen * Math.cos(angle - Math.PI / 6),
                  endY - headLen * Math.sin(angle - Math.PI / 6)
                );
                ctx.lineTo(
                  endX - headLen * Math.cos(angle + Math.PI / 6),
                  endY - headLen * Math.sin(angle + Math.PI / 6)
                );
                ctx.closePath();
                ctx.fill();
                ctx.restore();
              }
            }
          } catch {
            // skip
          }
        }
      }
    }

    // =========================================================================
    // 6. ANIMATED FLOW PARTICLES (VECTOR FIELD MODE)
    // =========================================================================
    if (vectorMode && animateParticles && compP && compQ) {
      ctx.save();
      ctx.fillStyle = '#38bdf8';
      particlesRef.current.forEach(p => {
        try {
          const vx = Number(compP.evaluate({ x: p.x, y: p.y }));
          const vy = Number(compQ.evaluate({ x: p.x, y: p.y }));
          const dt = 0.04;

          p.x += (isFinite(vx) ? vx : 0) * dt;
          p.y += (isFinite(vy) ? vy : 0) * dt;
          p.age += 1;

          if (p.age > p.maxAge || Math.abs(p.x) > range || Math.abs(p.y) > range) {
            p.x = (Math.random() * 2 - 1) * range;
            p.y = (Math.random() * 2 - 1) * range;
            p.age = 0;
          }

          const psx = toScreenX(p.x);
          const psy = toScreenY(p.y);
          const alpha = Math.sin((p.age / p.maxAge) * Math.PI);

          ctx.fillStyle = `rgba(56, 189, 248, ${alpha * 0.9})`;
          ctx.beginPath();
          ctx.arc(psx, psy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        } catch {
          // ignore
        }
      });
      ctx.restore();
    }

    // =========================================================================
    // 7. SELECTED PROBE POINT, GRADIENT VECTOR & DIRECTIONAL DERIVATIVE
    // =========================================================================
    const selSx = toScreenX(selectedPoint.x);
    const selSy = toScreenY(selectedPoint.y);

    if (selSx >= 0 && selSx <= width && selSy >= 0 && selSy <= height) {
      ctx.save();

      // Outer ripple rings
      ctx.beginPath();
      ctx.arc(selSx, selSy, 12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(selSx, selSy, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Gradient Vector ∇f at selected point
      if (!vectorMode && compFx && compFy) {
        try {
          const fxVal = Number(compFx.evaluate({ x: selectedPoint.x, y: selectedPoint.y }));
          const fyVal = Number(compFy.evaluate({ x: selectedPoint.x, y: selectedPoint.y }));
          const gMag = Math.hypot(fxVal, fyVal);

          if (gMag > 1e-4) {
            const gLen = Math.min(Math.max(gMag * 14, 25), 85);
            const gEndX = selSx + (fxVal / gMag) * gLen;
            const gEndY = selSy - (fyVal / gMag) * gLen;

            // Tangent line to level curve (orthogonal to gradient)
            const tanLen = 50;
            const tDirX = -fyVal / gMag;
            const tDirY = fxVal / gMag;

            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(selSx - tDirX * tanLen, selSy + tDirY * tanLen);
            ctx.lineTo(selSx + tDirX * tanLen, selSy - tDirY * tanLen);
            ctx.stroke();
            ctx.restore();

            // Gradient Vector
            ctx.strokeStyle = '#f59e0b';
            ctx.fillStyle = '#f59e0b';
            ctx.lineWidth = 3;

            ctx.beginPath();
            ctx.moveTo(selSx, selSy);
            ctx.lineTo(gEndX, gEndY);
            ctx.stroke();

            const gAngle = Math.atan2(gEndY - selSy, gEndX - selSx);
            ctx.beginPath();
            ctx.moveTo(gEndX, gEndY);
            ctx.lineTo(
              gEndX - 8 * Math.cos(gAngle - Math.PI / 6),
              gEndY - 8 * Math.sin(gAngle - Math.PI / 6)
            );
            ctx.lineTo(
              gEndX - 8 * Math.cos(gAngle + Math.PI / 6),
              gEndY - 8 * Math.sin(gAngle + Math.PI / 6)
            );
            ctx.closePath();
            ctx.fill();

            ctx.font = 'bold 12px monospace';
            ctx.fillStyle = '#f59e0b';
            ctx.fillText(`∇f (|∇f|=${gMag.toFixed(2)})`, gEndX + 6, gEndY);

            // Directional Vector u if available
            if (directionalVector) {
              const uMag = Math.hypot(directionalVector.x, directionalVector.y);
              if (uMag > 1e-4) {
                const uHatX = directionalVector.x / uMag;
                const uHatY = directionalVector.y / uMag;
                const uLen = 45;
                const uEndX = selSx + uHatX * uLen;
                const uEndY = selSy - uHatY * uLen;

                ctx.strokeStyle = '#06b6d4';
                ctx.fillStyle = '#06b6d4';
                ctx.lineWidth = 2;

                ctx.beginPath();
                ctx.moveTo(selSx, selSy);
                ctx.lineTo(uEndX, uEndY);
                ctx.stroke();

                const uAngle = Math.atan2(uEndY - selSy, uEndX - selSx);
                ctx.beginPath();
                ctx.moveTo(uEndX, uEndY);
                ctx.lineTo(
                  uEndX - 6 * Math.cos(uAngle - Math.PI / 6),
                  uEndY - 6 * Math.sin(uAngle - Math.PI / 6)
                );
                ctx.lineTo(
                  uEndX - 6 * Math.cos(uAngle + Math.PI / 6),
                  uEndY - 6 * Math.sin(uAngle + Math.PI / 6)
                );
                ctx.closePath();
                ctx.fill();

                const Duf = fxVal * uHatX + fyVal * uHatY;
                ctx.font = 'bold 11px monospace';
                ctx.fillStyle = '#06b6d4';
                ctx.fillText(`u (D_u f=${Duf.toFixed(2)})`, uEndX + 6, uEndY);
              }
            }
          }
        } catch {
          // ignore
        }
      }

      ctx.restore();
    }
  }, [
    range,
    expression,
    selectedPoint,
    showGradients,
    showContours,
    contourCount,
    colormap,
    showCriticalPoints,
    vectorMode,
    pExpression,
    qExpression,
    directionalVector,
    animateParticles,
  ]);

  // Request Animation Frame Loop for particle animation
  useEffect(() => {
    let active = true;
    const loop = () => {
      draw();
      if (active && vectorMode && animateParticles) {
        animFrameRef.current = requestAnimationFrame(loop);
      }
    };

    if (vectorMode && animateParticles) {
      animFrameRef.current = requestAnimationFrame(loop);
    } else {
      draw();
    }

    return () => {
      active = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [draw, vectorMode, animateParticles]);

  // Handle Canvas Resize Observer
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          canvas.width = Math.floor(width);
          canvas.height = Math.floor(height);
          draw();
        }
      }
    });

    ro.observe(container);
    return () => ro.disconnect();
  }, [draw]);

  // Mouse interaction
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    updatePointFromEvent(e);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    const mx = -range + (sx / rect.width) * (2 * range);
    const my = range - (sy / rect.height) * (2 * range);

    let val = 0;
    let fx = 0;
    let fy = 0;
    let gradMag = 0;

    try {
      if (!vectorMode) {
        const clean = cleanMultivariableExpr(expression);
        const node = math.parse(clean);
        val = Number(node.compile().evaluate({ x: mx, y: my }));

        const fxNode = math.derivative(node, 'x');
        const fyNode = math.derivative(node, 'y');
        fx = Number(fxNode.compile().evaluate({ x: mx, y: my }));
        fy = Number(fyNode.compile().evaluate({ x: mx, y: my }));
        gradMag = Math.hypot(fx, fy);
      } else {
        const nodeP = math.parse(cleanMultivariableExpr(pExpression));
        const nodeQ = math.parse(cleanMultivariableExpr(qExpression));
        fx = Number(nodeP.compile().evaluate({ x: mx, y: my }));
        fy = Number(nodeQ.compile().evaluate({ x: mx, y: my }));
        gradMag = Math.hypot(fx, fy);
      }
    } catch {
      // ignore
    }

    setHoverCoord({
      x: Math.round(mx * 100) / 100,
      y: Math.round(my * 100) / 100,
      val: Math.round(val * 1000) / 1000,
      fx: Math.round(fx * 100) / 100,
      fy: Math.round(fy * 100) / 100,
      gradMag: Math.round(gradMag * 100) / 100,
    });

    if (isDragging) {
      updatePointFromEvent(e);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const updatePointFromEvent = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const sy = Math.max(0, Math.min(e.clientY - rect.top, rect.height));

    const mx = Math.round((-range + (sx / rect.width) * (2 * range)) * 100) / 100;
    const my = Math.round((range - (sy / rect.height) * (2 * range)) * 100) / 100;
    onSelectPoint({ x: mx, y: my });
  };

  return (
    <div className={`flex flex-col rounded-2xl border p-4 space-y-3 transition-colors ${
      isLight ? 'border-slate-200 bg-white text-slate-800 shadow-xs' : 'border-slate-800 bg-slate-950 text-slate-100'
    }`}>
      {/* Header Toolbar */}
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${
        isLight ? 'border-slate-200' : 'border-slate-800/80'
      }`}>
        <div className="flex items-center gap-2">
          <Compass className={`h-4 w-4 ${isLight ? 'text-blue-600' : 'text-indigo-400'}`} />
          <span className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-slate-800' : 'text-slate-100'}`}>
            {vectorMode ? '2D Vector Field Dynamics' : '2D Multivariable Field & Level Curves'}
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {!vectorMode ? (
            <>
              {/* Contours Toggle */}
              <button
                onClick={() => setShowContours(!showContours)}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
                  showContours
                    ? isLight ? 'bg-blue-600 text-white shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                    : isLight ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200' : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
                title="Toggle Level Curves (Isolines)"
              >
                <Layers className="h-3 w-3" />
                <span>Contours ({contourCount})</span>
              </button>

              {/* Gradient Arrows Toggle */}
              <button
                onClick={() => setShowGradients(!showGradients)}
                className={`rounded-lg px-2 py-1 font-semibold transition ${
                  showGradients
                    ? isLight ? 'bg-blue-600 text-white shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                    : isLight ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200' : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
                title="Toggle ∇f Gradient Arrows"
              >
                ∇f Field
              </button>

              {/* Critical Points Toggle */}
              <button
                onClick={() => setShowCriticalPoints(!showCriticalPoints)}
                className={`flex items-center gap-1 rounded-lg px-2 py-1 font-semibold transition ${
                  showCriticalPoints
                    ? 'bg-amber-600 text-white shadow-xs'
                    : isLight ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200' : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
                title="Highlight Local Min, Max & Saddle Points"
              >
                <Target className="h-3 w-3" />
                <span>Extrema</span>
              </button>

              {/* Colormap Selector */}
              <div className={`flex items-center rounded-lg border px-1 py-0.5 ${
                isLight ? 'border-slate-200 bg-slate-100' : 'border-slate-800 bg-slate-900'
              }`}>
                <Palette className={`h-3 w-3 mr-1 ${isLight ? 'text-blue-600' : 'text-slate-400'}`} />
                <select
                  value={colormap}
                  onChange={e => setColormap(e.target.value as ColormapName)}
                  className={`bg-transparent text-[11px] font-semibold focus:outline-hidden cursor-pointer ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}
                >
                  <option value="viridis" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900'}>Viridis</option>
                  <option value="inferno" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900'}>Inferno</option>
                  <option value="coolwarm" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900'}>Cool-Warm</option>
                  <option value="cyberpunk" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900'}>Cyberpunk</option>
                  <option value="topographic" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900'}>Topographic</option>
                </select>
              </div>
            </>
          ) : (
            /* Vector Field Flow Animation */
            <button
              onClick={() => setAnimateParticles(!animateParticles)}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
                animateParticles
                  ? 'bg-cyan-600 text-white shadow-xs'
                  : isLight ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200' : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {animateParticles ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>Streamline Particles</span>
            </button>
          )}

          {/* Zoom & Reset View */}
          <div className={`flex items-center rounded-lg border p-0.5 ${
            isLight ? 'border-slate-200 bg-slate-100' : 'border-slate-800 bg-slate-900'
          }`}>
            <button
              onClick={() => setRange(prev => Math.max(prev * 0.75, 1))}
              className={`p-1 transition ${isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'}`}
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setRange(prev => Math.min(prev * 1.33, 20))}
              className={`p-1 transition ${isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'}`}
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setRange(4)}
              className={`p-1 transition ${isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'}`}
              title="Reset View"
            >
              <RefreshCw className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Interactive Canvas Stage */}
      <div
        ref={containerRef}
        className={`relative h-80 sm:h-96 w-full rounded-xl border overflow-hidden cursor-crosshair shadow-inner select-none ${
          isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-800 bg-slate-950'
        }`}
      >
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          className="h-full w-full block"
        />

        {/* Live Coordinate & Derivative HUD */}
        {hoverCoord && (
          <div className="absolute top-2 left-2 pointer-events-none rounded-xl border border-slate-800/90 bg-slate-950/90 px-3 py-1.5 text-xs font-mono text-slate-200 shadow-xl backdrop-blur-md space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Point:</span>
              <span className="font-bold">({hoverCoord.x.toFixed(2)}, {hoverCoord.y.toFixed(2)})</span>
              {!vectorMode && isFinite(hoverCoord.val) && (
                <span className="font-bold text-amber-400">f = {hoverCoord.val.toFixed(3)}</span>
              )}
            </div>

            <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-0.5 border-t border-slate-800/70">
              {vectorMode ? (
                <>
                  <span>P = {hoverCoord.fx.toFixed(2)}</span>
                  <span>Q = {hoverCoord.fy.toFixed(2)}</span>
                  <span className="text-cyan-400">|F| = {hoverCoord.gradMag.toFixed(2)}</span>
                </>
              ) : (
                <>
                  <span>f_x = {hoverCoord.fx.toFixed(2)}</span>
                  <span>f_y = {hoverCoord.fy.toFixed(2)}</span>
                  <span className="text-amber-400">|∇f| = {hoverCoord.gradMag.toFixed(2)}</span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Bottom Legend & Status Hints */}
        <div className="absolute bottom-2 left-2 pointer-events-none flex items-center gap-2">
          {!vectorMode && (
            <div className="rounded-lg bg-slate-950/80 border border-slate-800/80 px-2 py-1 text-[10px] font-mono text-slate-300 flex items-center gap-2 backdrop-blur-xs">
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-sky-400"></span>
                <span>Min</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-rose-500"></span>
                <span>Max</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-xs bg-purple-500"></span>
                <span>Saddle</span>
              </div>
            </div>
          )}
        </div>

        <div className="absolute bottom-2 right-2 pointer-events-none rounded-md bg-slate-950/80 border border-slate-800/80 px-2.5 py-1 text-[10px] text-slate-300 backdrop-blur-xs">
          Probe: ({selectedPoint.x}, {selectedPoint.y}) • Click & drag to inspect
        </div>
      </div>
    </div>
  );
};
