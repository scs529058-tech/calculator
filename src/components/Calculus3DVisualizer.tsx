import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as math from 'mathjs';
import { cleanMultivariableExpr } from '../engine/multivariableCalculus';
import { useTheme } from '../context/ThemeContext';
import {
  Box,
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
  RotateCw,
  Compass,
  Sparkles,
} from 'lucide-react';

export type Colormap3D = 'viridis' | 'inferno' | 'coolwarm' | 'cyberpunk' | 'oceanic';

interface Calculus3DVisualizerProps {
  expression: string;
  probePoint: { x: number; y: number };
  onSelectPoint?: (pt: { x: number; y: number }) => void;
  showTangentPlane?: boolean;
  vectorMode?: boolean;
  field3D?: { p: string; q: string; r: string };
  onExpressionChange?: (expr: string) => void;
}

// Famous mathematical surfaces
export const SURFACE_PRESETS = [
  { label: 'Saddle (Hyperbolic Paraboloid)', expr: 'x^2 - y^2' },
  { label: 'Elliptic Paraboloid', expr: '0.5*(x^2 + y^2)' },
  { label: 'Monkey Saddle', expr: 'x^3 - 3*x*y^2' },
  { label: 'Ripple (Sinc)', expr: '2*sin(sqrt(x^2 + y^2 + 0.01)) / (sqrt(x^2 + y^2 + 0.01))' },
  { label: 'Gaussian Peak', expr: '3*exp(-0.8*(x^2 + y^2))' },
  { label: 'Egg Carton Wave', expr: 'sin(x) * cos(y)' },
  { label: 'Sombrero', expr: '2*cos(sqrt(x^2 + y^2))' },
  { label: 'Inverted Bowl', expr: '3 - 0.4*(x^2 + y^2)' },
];

function getColor3D(norm: number, colormap: Colormap3D): [number, number, number] {
  const t = Math.max(0, Math.min(1, norm));

  switch (colormap) {
    case 'viridis': {
      if (t < 0.25) {
        const u = t / 0.25;
        return [Math.floor(68 + u * -19), Math.floor(1 + u * 103), Math.floor(84 + u * 58)];
      } else if (t < 0.5) {
        const u = (t - 0.25) / 0.25;
        return [Math.floor(49 + u * -16), Math.floor(104 + u * 41), Math.floor(142 + u * -2)];
      } else if (t < 0.75) {
        const u = (t - 0.5) / 0.25;
        return [Math.floor(33 + u * 50), Math.floor(145 + u * 52), Math.floor(140 + u * -36)];
      } else {
        const u = (t - 0.75) / 0.25;
        return [Math.floor(83 + u * 170), Math.floor(197 + u * 34), Math.floor(104 + u * -67)];
      }
    }
    case 'inferno': {
      if (t < 0.33) {
        const u = t / 0.33;
        return [Math.floor(15 + u * 115), Math.floor(10 + u * 20), Math.floor(40 + u * 95)];
      } else if (t < 0.66) {
        const u = (t - 0.33) / 0.33;
        return [Math.floor(130 + u * 110), Math.floor(30 + u * 90), Math.floor(135 - u * 110)];
      } else {
        const u = (t - 0.66) / 0.34;
        return [Math.floor(240 + u * 15), Math.floor(120 + u * 130), Math.floor(25 + u * 140)];
      }
    }
    case 'coolwarm': {
      if (t < 0.5) {
        const u = t / 0.5;
        return [Math.floor(30 + u * 180), Math.floor(80 + u * 140), Math.floor(190 + u * 45)];
      } else {
        const u = (t - 0.5) / 0.5;
        return [Math.floor(210 + u * 35), Math.floor(220 - u * 160), Math.floor(235 - u * 185)];
      }
    }
    case 'cyberpunk': {
      if (t < 0.5) {
        const u = t / 0.5;
        return [Math.floor(10 + u * 20), Math.floor(30 + u * 190), Math.floor(80 + u * 175)];
      } else {
        const u = (t - 0.5) / 0.5;
        return [Math.floor(30 + u * 220), Math.floor(220 - u * 180), Math.floor(255 - u * 100)];
      }
    }
    case 'oceanic': {
      if (t < 0.5) {
        const u = t / 0.5;
        return [Math.floor(10 + u * 20), Math.floor(40 + u * 120), Math.floor(90 + u * 100)];
      } else {
        const u = (t - 0.5) / 0.5;
        return [Math.floor(30 + u * 100), Math.floor(160 + u * 70), Math.floor(190 - u * 30)];
      }
    }
  }
}

export const Calculus3DVisualizer: React.FC<Calculus3DVisualizerProps> = ({
  expression,
  probePoint,
  onSelectPoint,
  showTangentPlane = true,
  vectorMode = false,
  field3D,
  onExpressionChange,
}) => {
  const { isLight } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // 3D Camera Angles & Parameters
  const [rotX, setRotX] = useState<number>(30); // elevation degrees
  const [rotZ, setRotZ] = useState<number>(45); // azimuth degrees
  const [zoom, setZoom] = useState<number>(1.05);
  const [zScale, setZScale] = useState<number>(1.0); // vertical exaggeration
  const [isOrbiting, setIsOrbiting] = useState<boolean>(false);
  const [lastMouse, setLastMouse] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Display toggles
  const [renderMode, setRenderMode] = useState<'shaded' | 'shaded_wire' | 'wireframe'>('shaded_wire');
  const [showContours, setShowContours] = useState<boolean>(true);
  const [colormap, setColormap] = useState<Colormap3D>('viridis');
  const [isAutoSpin, setIsAutoSpin] = useState<boolean>(false);
  const [gridRes, setGridRes] = useState<number>(28); // 28x28 surface mesh grid

  // 3D Rendering Engine
  const draw3D = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // Coordinate domain
    const range = 3.5;
    const step = (2 * range) / gridRes;

    let compiled: any = null;
    let fxVal = 0;
    let fyVal = 0;
    let z0 = 0;

    // Vector field compiled nodes
    let compP: any = null;
    let compQ: any = null;
    let compR: any = null;

    try {
      if (!vectorMode) {
        const clean = cleanMultivariableExpr(expression);
        const node = math.parse(clean);
        compiled = node.compile();

        const df_dx = math.simplify(math.derivative(node, 'x'));
        const df_dy = math.simplify(math.derivative(node, 'y'));

        z0 = Number(compiled.evaluate({ x: probePoint.x, y: probePoint.y, e: Math.E, pi: Math.PI })) || 0;
        fxVal = Number(df_dx.evaluate({ x: probePoint.x, y: probePoint.y, e: Math.E, pi: Math.PI })) || 0;
        fyVal = Number(df_dy.evaluate({ x: probePoint.x, y: probePoint.y, e: Math.E, pi: Math.PI })) || 0;
      } else if (field3D) {
        compP = math.parse(cleanMultivariableExpr(field3D.p)).compile();
        compQ = math.parse(cleanMultivariableExpr(field3D.q)).compile();
        compR = math.parse(cleanMultivariableExpr(field3D.r)).compile();
      }
    } catch {
      // ignore parse issues
    }

    // 3D Camera Angles in radians
    const radX = (rotX * Math.PI) / 180;
    const radZ = (rotZ * Math.PI) / 180;
    const cosX = Math.cos(radX), sinX = Math.sin(radX);
    const cosZ = Math.cos(radZ), sinZ = Math.sin(radZ);

    const scale = Math.min(width, height) * 0.16 * zoom;
    const cx = width / 2;
    const cy = height / 2 + 10;

    // 3D to 2D projection function: World (x, y, z) -> Screen (sx, sy, depth)
    const project = (x: number, y: number, z: number) => {
      const scaledZ = z * zScale;
      // Rotate around Z axis (azimuth)
      const x1 = x * cosZ - y * sinZ;
      const y1 = x * sinZ + y * cosZ;
      const z1 = scaledZ;

      // Rotate around X axis (elevation/pitch)
      const y2 = y1 * cosX - z1 * sinX;
      const z2 = y1 * sinX + z1 * cosX;
      const x2 = x1;

      // Isometric / weak perspective projection
      const sx = cx + x2 * scale;
      const sy = cy - z2 * scale;
      return { sx, sy, depth: y2 };
    };

    // Directional light vector for Lambertian shading
    const light = { x: 0.5, y: 0.7, z: 1.0 };
    const lMag = Math.hypot(light.x, light.y, light.z);
    const lx = light.x / lMag, ly = light.y / lMag, lz = light.z / lMag;

    // =========================================================================
    // 1. DRAW 3D COORDINATE AXES
    // =========================================================================
    const axisLen = range * 1.25;
    const origin = project(0, 0, 0);
    const xAxis = project(axisLen, 0, 0);
    const yAxis = project(0, axisLen, 0);
    const zAxis = project(0, 0, axisLen);

    ctx.save();
    // X axis (Red/Coral)
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(origin.sx, origin.sy);
    ctx.lineTo(xAxis.sx, xAxis.sy);
    ctx.stroke();

    // Y axis (Emerald)
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(origin.sx, origin.sy);
    ctx.lineTo(yAxis.sx, yAxis.sy);
    ctx.stroke();

    // Z axis (Sky blue)
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(origin.sx, origin.sy);
    ctx.lineTo(zAxis.sx, zAxis.sy);
    ctx.stroke();

    // Axis Labels
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = '#f43f5e';
    ctx.fillText('X', xAxis.sx + 4, xAxis.sy);
    ctx.fillStyle = '#10b981';
    ctx.fillText('Y', yAxis.sx + 4, yAxis.sy);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('Z', zAxis.sx + 4, zAxis.sy - 4);
    ctx.restore();

    // Ground plane subtle grid lines
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let g = -3; g <= 3; g++) {
      if (g === 0) continue;
      const gX1 = project(g, -3, 0);
      const gX2 = project(g, 3, 0);
      ctx.beginPath();
      ctx.moveTo(gX1.sx, gX1.sy);
      ctx.lineTo(gX2.sx, gX2.sy);
      ctx.stroke();

      const gY1 = project(-3, g, 0);
      const gY2 = project(3, g, 0);
      ctx.beginPath();
      ctx.moveTo(gY1.sx, gY1.sy);
      ctx.lineTo(gY2.sx, gY2.sy);
      ctx.stroke();
    }
    ctx.restore();

    // =========================================================================
    // 2. 3D VECTOR FIELD MODE
    // =========================================================================
    if (vectorMode && compP && compQ && compR) {
      const vRes = 5;
      const vStep = (2 * range) / (vRes - 1);
      const arrows: Array<{
        sx: number;
        sy: number;
        endSx: number;
        endSy: number;
        depth: number;
        mag: number;
      }> = [];

      for (let i = 0; i < vRes; i++) {
        const vxCoord = -range + i * vStep;
        for (let j = 0; j < vRes; j++) {
          const vyCoord = -range + j * vStep;
          for (let k = 0; k < vRes; k++) {
            const vzCoord = -range + k * vStep;

            try {
              const u = Number(compP.evaluate({ x: vxCoord, y: vyCoord, z: vzCoord }));
              const v = Number(compQ.evaluate({ x: vxCoord, y: vyCoord, z: vzCoord }));
              const w = Number(compR.evaluate({ x: vxCoord, y: vyCoord, z: vzCoord }));

              if (isFinite(u) && isFinite(v) && isFinite(w)) {
                const mag = Math.hypot(u, v, w);
                if (mag > 1e-4) {
                  const arrowLen = Math.min(Math.max(mag * 0.4, 0.5), 1.2);
                  const nu = (u / mag) * arrowLen;
                  const nv = (v / mag) * arrowLen;
                  const nw = (w / mag) * arrowLen;

                  const pStart = project(vxCoord, vyCoord, vzCoord);
                  const pEnd = project(vxCoord + nu, vyCoord + nv, vzCoord + nw);

                  arrows.push({
                    sx: pStart.sx,
                    sy: pStart.sy,
                    endSx: pEnd.sx,
                    endSy: pEnd.sy,
                    depth: pStart.depth,
                    mag,
                  });
                }
              }
            } catch {
              // skip
            }
          }
        }
      }

      // Painter's algorithm depth sorting
      arrows.sort((a, b) => a.depth - b.depth);

      arrows.forEach(arr => {
        const normMag = Math.min(arr.mag / 4, 1);
        const [r, g, b] = getColor3D(normMag, 'cyberpunk');

        ctx.save();
        ctx.strokeStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.lineWidth = 1.6;

        ctx.beginPath();
        ctx.moveTo(arr.sx, arr.sy);
        ctx.lineTo(arr.endSx, arr.endSy);
        ctx.stroke();

        // 2D projected arrow head
        const angle = Math.atan2(arr.endSy - arr.sy, arr.endSx - arr.sx);
        const hLen = 4;
        ctx.beginPath();
        ctx.moveTo(arr.endSx, arr.endSy);
        ctx.lineTo(
          arr.endSx - hLen * Math.cos(angle - Math.PI / 6),
          arr.endSy - hLen * Math.sin(angle - Math.PI / 6)
        );
        ctx.lineTo(
          arr.endSx - hLen * Math.cos(angle + Math.PI / 6),
          arr.endSy - hLen * Math.sin(angle + Math.PI / 6)
        );
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });

      return;
    }

    // =========================================================================
    // 3. 3D SURFACE MESH EVALUATION & LIGHTING
    // =========================================================================
    const vertices: { x: number; y: number; z: number; sx: number; sy: number; depth: number }[][] = [];
    let minZ = Infinity;
    let maxZ = -Infinity;

    for (let i = 0; i <= gridRes; i++) {
      vertices[i] = [];
      const x = -range + i * step;
      for (let j = 0; j <= gridRes; j++) {
        const y = -range + j * step;
        let z = 0;
        if (compiled) {
          try {
            const val = Number(compiled.evaluate({ x, y, e: Math.E, pi: Math.PI }));
            z = isFinite(val) ? Math.max(Math.min(val, 7), -7) : 0;
          } catch {
            z = 0;
          }
        }
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;

        const proj = project(x, y, z);
        vertices[i][j] = { x, y, z, ...proj };
      }
    }

    const zSpan = Math.max(maxZ - minZ, 1e-3);

    // Build Polygons for Depth Sorting
    interface Poly {
      pts: { sx: number; sy: number; depth: number; x: number; y: number; z: number }[];
      avgZ: number;
      depth: number;
      normal: { nx: number; ny: number; nz: number };
      type: 'surface' | 'plane';
    }

    const polygons: Poly[] = [];

    for (let i = 0; i < gridRes; i++) {
      for (let j = 0; j < gridRes; j++) {
        const p00 = vertices[i][j];
        const p10 = vertices[i + 1][j];
        const p11 = vertices[i + 1][j + 1];
        const p01 = vertices[i][j + 1];

        const avgDepth = (p00.depth + p10.depth + p11.depth + p01.depth) / 4;
        const avgZ = (p00.z + p10.z + p11.z + p01.z) / 4;

        // Compute 3D Face Normal vector via cross product
        const v1x = p10.x - p00.x;
        const v1y = p10.y - p00.y;
        const v1z = (p10.z - p00.z) * zScale;

        const v2x = p01.x - p00.x;
        const v2y = p01.y - p00.y;
        const v2z = (p01.z - p00.z) * zScale;

        const cnx = v1y * v2z - v1z * v2y;
        const cny = v1z * v2x - v1x * v2z;
        const cnz = v1x * v2y - v1y * v2x;
        const cnLen = Math.hypot(cnx, cny, cnz) || 1;

        polygons.push({
          pts: [p00, p10, p11, p01],
          avgZ,
          depth: avgDepth,
          normal: { nx: cnx / cnLen, ny: cny / cnLen, nz: cnz / cnLen },
          type: 'surface',
        });
      }
    }

    // Tangent Plane Polygon
    if (showTangentPlane && compiled) {
      const planeRadius = 1.5;
      const pCorners = [
        { x: probePoint.x - planeRadius, y: probePoint.y - planeRadius },
        { x: probePoint.x + planeRadius, y: probePoint.y - planeRadius },
        { x: probePoint.x + planeRadius, y: probePoint.y + planeRadius },
        { x: probePoint.x - planeRadius, y: probePoint.y + planeRadius },
      ];

      const planePts = pCorners.map(c => {
        // Linearized tangent equation: z = z0 + fx*(x - x0) + fy*(y - y0)
        const pz = z0 + fxVal * (c.x - probePoint.x) + fyVal * (c.y - probePoint.y);
        const clampedZ = Math.max(Math.min(pz, 8), -8);
        return { x: c.x, y: c.y, z: clampedZ, ...project(c.x, c.y, clampedZ) };
      });

      const planeAvgDepth = planePts.reduce((acc, p) => acc + p.depth, 0) / 4;

      polygons.push({
        pts: planePts,
        avgZ: z0,
        depth: planeAvgDepth,
        normal: { nx: -fxVal, ny: -fyVal, nz: 1 },
        type: 'plane',
      });
    }

    // Sort polygons back-to-front (Painter's Algorithm)
    polygons.sort((a, b) => a.depth - b.depth);

    // =========================================================================
    // 4. RENDER SHADED POLYGONS WITH LAMBERTIAN LIGHTING
    // =========================================================================
    for (const poly of polygons) {
      ctx.beginPath();
      ctx.moveTo(poly.pts[0].sx, poly.pts[0].sy);
      for (let k = 1; k < poly.pts.length; k++) {
        ctx.lineTo(poly.pts[k].sx, poly.pts[k].sy);
      }
      ctx.closePath();

      if (poly.type === 'plane') {
        // Tangent plane: glowing amber with grid
        ctx.fillStyle = 'rgba(245, 158, 11, 0.42)';
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      } else {
        // Surface Polygon Shading
        if (renderMode !== 'wireframe') {
          const normZ = Math.max(0, Math.min(1, (poly.avgZ - minZ) / zSpan));
          const [baseR, baseG, baseB] = getColor3D(normZ, colormap);

          // Lambertian diffuse illumination: dot product (normal · light)
          const dot = poly.normal.nx * lx + poly.normal.ny * ly + poly.normal.nz * lz;
          const diffuse = Math.max(0.28, Math.min(1.0, 0.4 + 0.6 * Math.abs(dot)));

          const finalR = Math.floor(baseR * diffuse);
          const finalG = Math.floor(baseG * diffuse);
          const finalB = Math.floor(baseB * diffuse);

          ctx.fillStyle = `rgb(${finalR}, ${finalG}, ${finalB})`;
          ctx.fill();
        }

        // Wireframe edges / mesh lines
        if (renderMode === 'shaded_wire' || renderMode === 'wireframe') {
          ctx.strokeStyle = renderMode === 'wireframe' ? '#6366f1' : 'rgba(255, 255, 255, 0.16)';
          ctx.lineWidth = renderMode === 'wireframe' ? 1.0 : 0.6;
          ctx.stroke();
        }

        // 3D Level Curves (Contours) on the surface
        if (showContours && renderMode !== 'wireframe') {
          const numBands = 8;
          const bandWidth = zSpan / numBands;
          const relZ = poly.avgZ - minZ;
          const distToBand = Math.abs((relZ % bandWidth) - bandWidth * 0.5);

          if (distToBand < bandWidth * 0.08) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }
      }
    }

    // =========================================================================
    // 5. PROBE POINT, NORMAL VECTOR & GROUND PLUMB LINE
    // =========================================================================
    if (compiled) {
      const probeProj = project(probePoint.x, probePoint.y, z0);
      const groundProj = project(probePoint.x, probePoint.y, 0);

      ctx.save();
      // Dropdown dashed plumb line to XY plane
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(probeProj.sx, probeProj.sy);
      ctx.lineTo(groundProj.sx, groundProj.sy);
      ctx.stroke();

      // Shadow marker on ground plane
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(groundProj.sx, groundProj.sy, 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fill();

      // Probe Point on Surface (Glowing gold)
      ctx.beginPath();
      ctx.arc(probeProj.sx, probeProj.sy, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Surface Normal Vector n = <-fx, -fy, 1>
      const nMag = Math.hypot(fxVal, fyVal, 1);
      const nx = -fxVal / nMag;
      const ny = -fyVal / nMag;
      const nz = 1 / nMag;
      const arrowLen = 1.4;

      const normTip = project(
        probePoint.x + nx * arrowLen,
        probePoint.y + ny * arrowLen,
        z0 + nz * arrowLen
      );

      ctx.strokeStyle = '#fbbf24';
      ctx.fillStyle = '#fbbf24';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(probeProj.sx, probeProj.sy);
      ctx.lineTo(normTip.sx, normTip.sy);
      ctx.stroke();

      // 3D arrowhead
      const nAngle = Math.atan2(normTip.sy - probeProj.sy, normTip.sx - probeProj.sx);
      ctx.beginPath();
      ctx.moveTo(normTip.sx, normTip.sy);
      ctx.lineTo(
        normTip.sx - 8 * Math.cos(nAngle - Math.PI / 6),
        normTip.sy - 8 * Math.sin(nAngle - Math.PI / 6)
      );
      ctx.lineTo(
        normTip.sx - 8 * Math.cos(nAngle + Math.PI / 6),
        normTip.sy - 8 * Math.sin(nAngle + Math.PI / 6)
      );
      ctx.closePath();
      ctx.fill();

      ctx.font = 'bold 11px monospace';
      ctx.fillText('n', normTip.sx + 6, normTip.sy - 2);
      ctx.restore();
    }
  }, [
    rotX,
    rotZ,
    zoom,
    zScale,
    gridRes,
    expression,
    probePoint,
    showTangentPlane,
    renderMode,
    showContours,
    colormap,
    vectorMode,
    field3D,
  ]);

  // Request Animation Frame loop for Turntable Auto-Spin
  useEffect(() => {
    let active = true;
    const loop = () => {
      if (isAutoSpin) {
        setRotZ(prev => (prev + 0.6) % 360);
      }
      draw3D();
      if (active && isAutoSpin) {
        animFrameRef.current = requestAnimationFrame(loop);
      }
    };

    if (isAutoSpin) {
      animFrameRef.current = requestAnimationFrame(loop);
    } else {
      draw3D();
    }

    return () => {
      active = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [draw3D, isAutoSpin]);

  // Handle Canvas Resize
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
          draw3D();
        }
      }
    });

    ro.observe(container);
    return () => ro.disconnect();
  }, [draw3D]);

  // Orbit Mouse Handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsOrbiting(true);
    setLastMouse({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isOrbiting) return;
    const dx = e.clientX - lastMouse.x;
    const dy = e.clientY - lastMouse.y;

    setRotZ(prev => (prev + dx * 0.6) % 360);
    setRotX(prev => Math.max(-85, Math.min(85, prev - dy * 0.6)));
    setLastMouse({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => {
    setIsOrbiting(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      setZoom(prev => Math.min(prev * 1.1, 3.2));
    } else {
      setZoom(prev => Math.max(prev * 0.9, 0.4));
    }
  };

  // Preset view angles
  const setCameraView = (view: 'iso' | 'top' | 'front' | 'side') => {
    setIsAutoSpin(false);
    switch (view) {
      case 'iso':
        setRotX(30);
        setRotZ(45);
        break;
      case 'top':
        setRotX(89);
        setRotZ(0);
        break;
      case 'front':
        setRotX(0);
        setRotZ(90);
        break;
      case 'side':
        setRotX(0);
        setRotZ(0);
        break;
    }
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
          <Box className={`h-4 w-4 ${isLight ? 'text-blue-600' : 'text-cyan-400'}`} />
          <span className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-slate-800' : 'text-slate-100'}`}>
            {vectorMode ? '3D Vector Field Orbit: F(x, y, z)' : '3D Surface & Tangent Plane: z = f(x, y)'}
          </span>
        </div>

        {/* Quick Surface Presets (if callback provided) */}
        {!vectorMode && onExpressionChange && (
          <div className="flex items-center gap-1.5">
            <span className={`text-[11px] font-medium hidden sm:inline ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Preset:</span>
            <select
              onChange={e => {
                if (e.target.value) onExpressionChange(e.target.value);
              }}
              className={`rounded-lg border px-2 py-1 text-[11px] font-semibold focus:outline-hidden cursor-pointer ${
                isLight ? 'border-slate-200 bg-slate-50 text-blue-700' : 'border-slate-800 bg-slate-900 text-cyan-300'
              }`}
            >
              <option value="">Choose Surface Shape...</option>
              {SURFACE_PRESETS.map((p, idx) => (
                <option key={idx} value={p.expr} className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900 text-slate-200'}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Control Buttons & Setting Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Render Mode Toggle */}
          {!vectorMode && (
            <div className={`flex rounded-lg border p-0.5 ${
              isLight ? 'border-slate-200 bg-slate-100' : 'border-slate-800 bg-slate-900'
            }`}>
              <button
                onClick={() => setRenderMode('shaded')}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                  renderMode === 'shaded'
                    ? isLight ? 'bg-blue-600 text-white shadow-xs' : 'bg-indigo-600 text-white'
                    : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'
                }`}
              >
                Shaded
              </button>
              <button
                onClick={() => setRenderMode('shaded_wire')}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                  renderMode === 'shaded_wire'
                    ? isLight ? 'bg-blue-600 text-white shadow-xs' : 'bg-indigo-600 text-white'
                    : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'
                }`}
              >
                Mesh
              </button>
              <button
                onClick={() => setRenderMode('wireframe')}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                  renderMode === 'wireframe'
                    ? isLight ? 'bg-blue-600 text-white shadow-xs' : 'bg-indigo-600 text-white'
                    : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'
                }`}
              >
                Wire
              </button>
            </div>
          )}

          {/* 3D Contours Toggle */}
          {!vectorMode && (
            <button
              onClick={() => setShowContours(!showContours)}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                showContours
                  ? isLight ? 'bg-blue-600 text-white shadow-xs' : 'bg-cyan-600 text-white shadow-xs'
                  : isLight ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200' : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
              title="Toggle 3D Surface Contour Rings"
            >
              <Layers className="h-3 w-3" />
              <span>3D Contours</span>
            </button>
          )}

          {/* Turntable Auto-Spin */}
          <button
            onClick={() => setIsAutoSpin(!isAutoSpin)}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
              isAutoSpin
                ? 'bg-emerald-600 text-white shadow-xs animate-pulse'
                : isLight ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200' : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
            title="Auto-Spin Turntable"
          >
            <RotateCw className={`h-3 w-3 ${isAutoSpin ? 'animate-spin' : ''}`} />
            <span>{isAutoSpin ? 'Spinning' : 'Auto-Spin'}</span>
          </button>

          {/* Colormap Selector */}
          {!vectorMode && (
            <div className={`flex items-center rounded-lg border px-1 py-0.5 ${
              isLight ? 'border-slate-200 bg-slate-100' : 'border-slate-800 bg-slate-900'
            }`}>
              <Palette className={`h-3 w-3 mr-1 ${isLight ? 'text-blue-600' : 'text-slate-400'}`} />
              <select
                value={colormap}
                onChange={e => setColormap(e.target.value as Colormap3D)}
                className={`bg-transparent text-[11px] font-semibold focus:outline-hidden cursor-pointer ${
                  isLight ? 'text-slate-700' : 'text-slate-300'
                }`}
              >
                <option value="viridis" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900'}>Viridis</option>
                <option value="inferno" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900'}>Inferno</option>
                <option value="coolwarm" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900'}>Cool-Warm</option>
                <option value="cyberpunk" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900'}>Cyberpunk</option>
                <option value="oceanic" className={isLight ? 'bg-white text-slate-800' : 'bg-slate-900'}>Oceanic</option>
              </select>
            </div>
          )}
        </div>

        {/* Camera Views & Zoom */}
        <div className="flex items-center gap-1.5">
          {/* Quick Perspective Presets */}
          <div className={`flex rounded-lg border p-0.5 text-[10px] font-bold ${
            isLight ? 'border-slate-200 bg-slate-100' : 'border-slate-800 bg-slate-900'
          }`}>
            <button
              onClick={() => setCameraView('iso')}
              className={`px-1.5 py-0.5 transition ${isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'}`}
              title="Isometric 3D"
            >
              ISO
            </button>
            <button
              onClick={() => setCameraView('top')}
              className={`px-1.5 py-0.5 transition ${isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'}`}
              title="Top View (Contour map view)"
            >
              TOP
            </button>
            <button
              onClick={() => setCameraView('front')}
              className={`px-1.5 py-0.5 transition ${isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'}`}
              title="Front Profile"
            >
              FRT
            </button>
          </div>

          <div className={`flex items-center rounded-lg border p-0.5 ${
            isLight ? 'border-slate-200 bg-slate-100' : 'border-slate-800 bg-slate-900'
          }`}>
            <button
              onClick={() => setZoom(prev => Math.min(prev * 1.15, 3.2))}
              className={`p-1 transition ${isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'}`}
              title="Zoom In"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setZoom(prev => Math.max(prev * 0.85, 0.4))}
              className={`p-1 transition ${isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'}`}
              title="Zoom Out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => {
                setRotX(30);
                setRotZ(45);
                setZoom(1.05);
                setZScale(1.0);
              }}
              className={`p-1 transition ${isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'}`}
              title="Reset View"
            >
              <RefreshCw className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Main 3D Canvas Stage */}
      <div
        ref={containerRef}
        className={`relative h-80 sm:h-96 w-full rounded-xl border overflow-hidden cursor-grab active:cursor-grabbing shadow-inner select-none ${
          isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-800 bg-slate-950'
        }`}
      >
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          className="h-full w-full block"
        />

        {/* Orbit Angles HUD */}
        <div className="absolute top-2 left-2 pointer-events-none rounded-xl border border-slate-800/80 bg-slate-950/85 px-3 py-1.5 text-[11px] font-mono text-slate-300 shadow-lg backdrop-blur-md space-x-2">
          <span>Pitch: {rotX.toFixed(0)}°</span>
          <span>Yaw: {rotZ.toFixed(0)}°</span>
          <span className="text-cyan-400">Zoom: {zoom.toFixed(1)}x</span>
        </div>

        {/* Interactive Sliders overlay on bottom left */}
        <div className="absolute bottom-2 left-2 pointer-events-auto rounded-xl border border-slate-800/80 bg-slate-950/85 px-3 py-1.5 text-[11px] text-slate-300 shadow-lg backdrop-blur-md flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-slate-400 font-mono">Z-Scale:</span>
            <input
              type="range"
              min="0.3"
              max="2.2"
              step="0.1"
              value={zScale}
              onChange={e => setZScale(parseFloat(e.target.value))}
              className="w-16 accent-cyan-500 h-1 cursor-pointer"
            />
            <span className="text-[10px] font-mono text-cyan-400">{zScale.toFixed(1)}x</span>
          </div>

          <div className="flex items-center gap-1.5 border-l border-slate-800 pl-3">
            <span className="text-[10px] text-slate-400 font-mono">Mesh:</span>
            <select
              value={gridRes}
              onChange={e => setGridRes(parseInt(e.target.value))}
              className="bg-transparent text-[10px] font-mono text-cyan-400 focus:outline-hidden cursor-pointer"
            >
              <option value="18" className="bg-slate-900">Coarse</option>
              <option value="28" className="bg-slate-900">Smooth</option>
              <option value="38" className="bg-slate-900">Fine</option>
            </select>
          </div>
        </div>

        {/* Right Hint */}
        <div className="absolute bottom-2 right-2 pointer-events-none rounded-md bg-slate-950/75 px-2.5 py-1 text-[10px] text-slate-400 backdrop-blur-xs">
          Click & drag to rotate • Scroll to zoom
        </div>
      </div>
    </div>
  );
};
