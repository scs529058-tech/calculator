import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import * as math from 'mathjs';
import { GraphFunction, Point2D, FunctionAnalysis } from '../types/math';
import { GeometryShape, IntersectionDetail } from '../types/geometry';
import { analyzeFunction, findIntersections, cleanExpression } from '../engine/functionAnalyzer';
import {
  getStandardLineCoeffs,
  getGeometryEquationString,
  getAxisIntersections,
  getGeometryPairIntersections,
  getFunctionAndGeometryIntersections,
} from '../engine/geometryEngine';
import {
  computeSquareViewport,
  calculateGridResolution,
  formatTickLabel,
  formatCoordinate3Dec,
  formatPointCoordinate,
  formatPoint2D,
  getViewingDecimals,
  isAsymptoteOrJump,
  hexToRgba,
  MIN_SPAN,
  MAX_SPAN,
} from '../engine/graphGrid';
import { integrateDefinite } from '../engine/casEngine';
import { GeometryControls } from './GeometryControls';
import { IntersectionsPanel } from './IntersectionsPanel';
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Layers,
  ChevronDown,
  ChevronUp,
  Compass,
  Target,
  BarChart3,
  Crosshair,
  Sparkles,
  Smartphone,
  SlidersHorizontal,
  LineChart,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { THEME_CONFIGS } from '../types/theme';

const PRESET_COLORS = [
  '#6366f1', // Indigo
  '#06b6d4', // Cyan
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#8b5cf6', // Violet
];

interface GraphTabProps {
  initialShapes?: GeometryShape[];
  initialFunction?: string;
  onShapesChange?: (shapes: GeometryShape[]) => void;
}

export const GraphTab: React.FC<GraphTabProps> = ({
  initialShapes,
  initialFunction,
  onShapesChange,
}) => {
  const { theme, isLight } = useTheme();

  // Functions state
  const [functions, setFunctions] = useState<GraphFunction[]>([
    {
      id: '1',
      name: 'f',
      expression: 'x^2 - 4',
      color: '#6366f1',
      visible: true,
      isValid: true,
    },
    {
      id: '2',
      name: 'g',
      expression: '2x',
      color: '#06b6d4',
      visible: true,
      isValid: true,
    },
  ]);

  // Geometric shapes state (Straight lines, circles, conics)
  const [shapes, setShapes] = useState<GeometryShape[]>(
    initialShapes && initialShapes.length > 0
      ? initialShapes
      : [
          // Default: Circle and Tangent Line demonstration
          {
            id: 'geom-circle-1',
            name: 'C₁',
            type: 'circle',
            color: '#ec4899',
            visible: true,
            h: 0,
            k: 0,
            r: 5,
          },
          {
            id: 'geom-line-1',
            name: 'L₁',
            type: 'line',
            color: '#f59e0b',
            visible: true,
            lineMode: 'standard',
            lineA: 3,
            lineB: 4,
            lineC: 25,
            h: 0,
            k: 0,
          },
        ]
  );

  // Sync initialShapes when changed by parent
  useEffect(() => {
    if (initialShapes && initialShapes.length > 0) {
      setShapes(initialShapes);
    }
  }, [initialShapes]);

  // Sync initialFunction when sent from AI Assistant
  useEffect(() => {
    if (initialFunction) {
      const cleanExpr = initialFunction.replace(/^y\s*=\s*/i, '').trim();
      if (!cleanExpr) return;
      setFunctions(prev => {
        const existingIdx = prev.findIndex(f => f.expression.trim() === cleanExpr);
        if (existingIdx !== -1) {
          const updated = [...prev];
          updated[existingIdx] = { ...updated[existingIdx], visible: true };
          return updated;
        }
        return [
          {
            id: `fn-${Date.now()}`,
            name: `f${prev.length + 1}`,
            expression: cleanExpr,
            color: '#6366f1',
            visible: true,
            isValid: true,
          },
          ...prev,
        ];
      });
      setSidebarTab('functions');
    }
  }, [initialFunction]);

  // Sync back to parent if prop provided
  useEffect(() => {
    if (onShapesChange) {
      onShapesChange(shapes);
    }
  }, [shapes, onShapesChange]);

  // Sidebar navigation tab
  const [sidebarTab, setSidebarTab] = useState<'functions' | 'geometry' | 'intersections' | 'analysis'>('geometry');

  // Mobile view mode toggle (full canvas vs full controls)
  const [mobileView, setMobileView] = useState<'canvas' | 'controls'>('canvas');

  // Viewport center and math X-span (Isotropic Square Grid Engine)
  const [viewCenter, setViewCenter] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [xSpan, setXSpan] = useState(18); // Default span of 18 (e.g. [-9, 9])
  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number }>({ width: 800, height: 600 });

  // Compute square viewport: 1 unit in X === 1 unit in Y in screen pixels!
  const viewport = useMemo(() => {
    return computeSquareViewport(
      viewCenter.x,
      viewCenter.y,
      xSpan,
      canvasSize.width,
      canvasSize.height
    );
  }, [viewCenter, xSpan, canvasSize]);

  const { xMin, xMax, yMin, yMax, pixelsPerUnit } = viewport;

  // Grid resolution (1:1 square grid step + 3 decimal places limit)
  const gridRes = useMemo(() => {
    return calculateGridResolution(viewport.xSpan, canvasSize.width);
  }, [viewport.xSpan, canvasSize.width]);

  // Decimal precision mode: 'auto' follows zoom grid resolution, or explicit manual 1 | 2 | 3
  const [decimalPrecisionMode, setDecimalPrecisionMode] = useState<'auto' | 1 | 2 | 3>('auto');

  // Active decimal places for viewing points:
  // - When viewing till single decimal (grid decimals <= 1) -> points rounded off till 1st decimal
  // - When viewing till 2nd decimal (grid decimals === 2) -> points rounded off till 2nd decimal
  // - When viewing till 3rd decimal (grid decimals >= 3) -> points rounded off till 3rd decimal
  const activeDecimals = useMemo(() => {
    if (decimalPrecisionMode !== 'auto') return decimalPrecisionMode;
    const gridDecs = gridRes?.decimals ?? 0;
    return getViewingDecimals(gridDecs);
  }, [decimalPrecisionMode, gridRes?.decimals]);

  // Quick zoom preset to jump directly to single decimal view (0.1) or 2nd decimal view (0.01)
  const zoomToDecimalView = (targetDecs: 1 | 2 | 3) => {
    setDecimalPrecisionMode(targetDecs);
    if (targetDecs === 1) {
      setXSpan(3.5); // Grid step ~0.2 or 0.5 (1 decimal viewing)
    } else if (targetDecs === 2) {
      setXSpan(0.35); // Grid step ~0.02 or 0.05 (2 decimal viewing)
    } else {
      setXSpan(0.035); // Grid step ~0.002 or 0.005 (3 decimal viewing)
    }
  };

  // Mouse hover coordinate and intersection snapping
  const [hoverCoord, setHoverCoord] = useState<{ x: number; y: number } | null>(null);
  const [hoveredIntersection, setHoveredIntersection] = useState<IntersectionDetail | null>(null);
  const [pinnedPoint, setPinnedPoint] = useState<{ x: number; y: number; label?: string } | null>(null);
  const [showAllIntersections, setShowAllIntersections] = useState(true);

  // Detected key points
  const [detectedPoints, setDetectedPoints] = useState<Point2D[]>([]);
  const [allIntersections, setAllIntersections] = useState<IntersectionDetail[]>([]);
  const [selectedFnId, setSelectedFnId] = useState<string>('1');
  const [activeAnalysis, setActiveAnalysis] = useState<FunctionAnalysis | null>(null);

  // Area under curve shading config
  const [enableShading, setEnableShading] = useState(false);
  const [shadeLimitA, setShadeLimitA] = useState(-2);
  const [shadeLimitB, setShadeLimitB] = useState(2);
  const [shadeBetweenCurves, setShadeBetweenCurves] = useState(false);
  const [shadeFn2Id, setShadeFn2Id] = useState<string>('2');
  const [integralValue, setIntegralValue] = useState<number | null>(null);

  const [showAnalysisPanel, setShowAnalysisPanel] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Drag state
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const viewStartRef = useRef<{ centerX: number; centerY: number }>({
    centerX: 0,
    centerY: 0,
  });

  // Coordinate transforms (Isotropic: uniform scale for X and Y)
  const toScreenX = useCallback(
    (x: number, width: number) => ((x - xMin) / (xMax - xMin)) * width,
    [xMin, xMax]
  );
  const toScreenY = useCallback(
    (y: number, height: number) => height - ((y - yMin) / (yMax - yMin)) * height,
    [yMin, yMax]
  );
  const toMathX = useCallback(
    (sx: number, width: number) => xMin + (sx / width) * (xMax - xMin),
    [xMin, xMax]
  );
  const toMathY = useCallback(
    (sy: number, height: number) => yMax - (sy / height) * (yMax - yMin),
    [yMin, yMax]
  );

  // Memoize compiled functions so compiledFn is ALWAYS defined for both rendering and analysis
  const compiledFunctions = useMemo(() => {
    return functions.map(fn => {
      try {
        const cleanExpr = cleanExpression(fn.expression);
        const node = math.parse(cleanExpr);
        const compiled = node.compile();

        return {
          ...fn,
          isValid: true,
          compiledFn: (x: number) => {
            try {
              const res = compiled.evaluate({ x, e: Math.E, pi: Math.PI });
              if (typeof res === 'number' && isFinite(res)) {
                return res;
              }
              if (res && typeof res === 'object' && 're' in res && typeof res.re === 'number') {
                if (('im' in res && Math.abs(res.im) < 1e-9) || !('im' in res)) {
                  return isFinite(res.re) ? res.re : NaN;
                }
              }
              return NaN;
            } catch {
              return NaN;
            }
          },
        };
      } catch {
        return { ...fn, isValid: false, compiledFn: undefined };
      }
    });
  }, [functions]);

  // 1. Compute Complete Intersections (Axes + Geometries + Functions)
  useEffect(() => {
    const visibleFns = compiledFunctions.filter(f => f.visible && f.isValid);
    const visibleShapes = shapes.filter(s => s.visible);

    const keyPointsList: Point2D[] = [];
    const intersDetailsList: IntersectionDetail[] = [];

    // A. Intersections on Axes for Geometries (Straight lines, circles, conics)
    visibleShapes.forEach(shape => {
      const axisInters = getAxisIntersections(shape);
      axisInters.forEach(detail => {
        intersDetailsList.push(detail);
        keyPointsList.push(detail.point);
      });
    });

    // B. Intersections on Axes for Functions (roots & y-intercepts)
    visibleFns.forEach(fn => {
      try {
        const analysis = analyzeFunction(fn.expression, xMin, xMax);
        analysis.roots.forEach(root => {
          const detail: IntersectionDetail = {
            point: {
              x: root,
              y: 0,
              label: `Root of ${fn.name}(x): (${root}, 0)`,
              type: 'root',
            },
            entityA: `${fn.name}(x) = ${fn.expression}`,
            entityB: 'X-Axis (y = 0)',
            type: 'axis-x',
            formattedCoord: `(${root.toFixed(3)}, 0.000)`,
            equationA: fn.expression,
            equationB: 'y = 0',
          };
          intersDetailsList.push(detail);
          keyPointsList.push(detail.point);
        });

        if (analysis.yIntercept !== null) {
          const detail: IntersectionDetail = {
            point: {
              x: 0,
              y: analysis.yIntercept,
              label: `Y-intercept of ${fn.name}(x): (0, ${analysis.yIntercept})`,
              type: 'y-intercept',
            },
            entityA: `${fn.name}(x) = ${fn.expression}`,
            entityB: 'Y-Axis (x = 0)',
            type: 'axis-y',
            formattedCoord: `(0.000, ${analysis.yIntercept.toFixed(3)})`,
            equationA: fn.expression,
            equationB: 'x = 0',
          };
          intersDetailsList.push(detail);
          keyPointsList.push(detail.point);
        }

        // Extrema
        analysis.localExtrema.forEach(ext => {
          keyPointsList.push({
            x: ext.x,
            y: ext.y,
            label: `Extrema of ${fn.name}(x): (${ext.x}, ${ext.y})`,
            type: 'extrema',
          });
        });

        if (fn.id === selectedFnId) {
          setActiveAnalysis(analysis);
        }
      } catch {
        // ignore
      }
    });

    // C. Intersections between Geometries (Line & Circle, Circle & Circle, Line & Line, etc.)
    for (let i = 0; i < visibleShapes.length; i++) {
      for (let j = i + 1; j < visibleShapes.length; j++) {
        const pairInters = getGeometryPairIntersections(visibleShapes[i], visibleShapes[j]);
        pairInters.forEach(detail => {
          intersDetailsList.push(detail);
          keyPointsList.push(detail.point);
        });
      }
    }

    // D. Intersections between Functions and Geometries
    visibleFns.forEach(fn => {
      visibleShapes.forEach(shape => {
        const fnGeomInters = getFunctionAndGeometryIntersections(fn, shape, xMin, xMax);
        fnGeomInters.forEach(detail => {
          intersDetailsList.push(detail);
          keyPointsList.push(detail.point);
        });
      });
    });

    // E. Intersections between Functions
    for (let i = 0; i < visibleFns.length; i++) {
      for (let j = i + 1; j < visibleFns.length; j++) {
        try {
          const fnInters = findIntersections(
            visibleFns[i].expression,
            visibleFns[j].expression,
            xMin,
            xMax
          );
          fnInters.forEach(pt => {
            const detail: IntersectionDetail = {
              point: pt,
              entityA: `${visibleFns[i].name}(x)`,
              entityB: `${visibleFns[j].name}(x)`,
              type: 'function-function',
              formattedCoord: `(${pt.x.toFixed(3)}, ${pt.y.toFixed(3)})`,
              equationA: visibleFns[i].expression,
              equationB: visibleFns[j].expression,
            };
            intersDetailsList.push(detail);
            keyPointsList.push(pt);
          });
        } catch {
          // ignore
        }
      }
    }

    setDetectedPoints(keyPointsList);
    setAllIntersections(intersDetailsList);

    // Compute integral if shading enabled
    const targetFn = compiledFunctions.find(f => f.id === selectedFnId);
    if (enableShading && targetFn?.isValid) {
      if (shadeBetweenCurves) {
        const fn2 = compiledFunctions.find(f => f.id === shadeFn2Id);
        if (fn2?.isValid) {
          const diffExpr = `abs((${targetFn.expression}) - (${fn2.expression}))`;
          const intRes = integrateDefinite(diffExpr, shadeLimitA, shadeLimitB);
          setIntegralValue(intRes.result);
        }
      } else {
        const intRes = integrateDefinite(targetFn.expression, shadeLimitA, shadeLimitB);
        setIntegralValue(intRes.result);
      }
    } else {
      setIntegralValue(null);
    }
  }, [
    compiledFunctions,
    shapes,
    xMin,
    xMax,
    selectedFnId,
    enableShading,
    shadeLimitA,
    shadeLimitB,
    shadeBetweenCurves,
    shadeFn2Id,
  ]);

  // Main Canvas Rendering Loop
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvasSize.width;
    const height = canvasSize.height;
    if (!width || !height || width <= 0 || height <= 0) return;

    const dpr = window.devicePixelRatio || 1;

    // Ensure backing store dimensions match DPR
    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const graphColors = theme?.graph || THEME_CONFIGS['deep-space'].graph;

    try {
      // Background
      ctx.fillStyle = graphColors.bg || '#090d16';
      ctx.fillRect(0, 0, width, height);

      // Grid parameters from resolution engine (Strict 1:1 Square Grid)
      const { step = 1, subStep = 0.5, decimals = 0 } = gridRes || {};
      if (!step || !subStep || subStep <= 0 || !isFinite(step) || !isFinite(subStep)) return;
      if (!pixelsPerUnit || pixelsPerUnit <= 0 || !isFinite(pixelsPerUnit)) return;

      // 1. Minor Square Grid lines
      ctx.lineWidth = 0.65;
      ctx.strokeStyle = graphColors.gridMinor || '#141d2e';

      const minSubX = Math.floor(xMin / subStep) * subStep;
      const maxSubX = xMax + subStep;
      let lineCount = 0;
      for (let x = minSubX; x <= maxSubX && lineCount < 400; x += subStep, lineCount++) {
        const sx = toScreenX(x, width);
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, height);
        ctx.stroke();
      }

      const minSubY = Math.floor(yMin / subStep) * subStep;
      const maxSubY = yMax + subStep;
      lineCount = 0;
      for (let y = minSubY; y <= maxSubY && lineCount < 400; y += subStep, lineCount++) {
        const sy = toScreenY(y, height);
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(width, sy);
        ctx.stroke();
      }

      // 2. Major Square Grid lines (Square cells: step in X === step in Y)
      ctx.lineWidth = 1;
      ctx.strokeStyle = graphColors.gridMajor || '#1e293b';

      const firstXIndex = Math.ceil(xMin / step);
      const lastXIndex = Math.floor(xMax / step);
      lineCount = 0;
      for (let i = firstXIndex; i <= lastXIndex && lineCount < 300; i++, lineCount++) {
        const x = Math.round(i * step * 1e6) / 1e6;
        const sx = toScreenX(x, width);
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, height);
        ctx.stroke();
      }

      const firstYIndex = Math.ceil(yMin / step);
      const lastYIndex = Math.floor(yMax / step);
      lineCount = 0;
      for (let i = firstYIndex; i <= lastYIndex && lineCount < 300; i++, lineCount++) {
        const y = Math.round(i * step * 1e6) / 1e6;
        const sy = toScreenY(y, height);
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(width, sy);
        ctx.stroke();
      }

      // 3. Coordinate Axes
      const originX = toScreenX(0, width);
      const originY = toScreenY(0, height);

      ctx.lineWidth = 1.75;
      ctx.strokeStyle = graphColors.axis || '#64748b';

      // X-axis
      if (originY >= 0 && originY <= height) {
        ctx.beginPath();
        ctx.moveTo(0, originY);
        ctx.lineTo(width, originY);
        ctx.stroke();

        // Right arrow
        ctx.fillStyle = graphColors.axis || '#64748b';
        ctx.beginPath();
        ctx.moveTo(width - 2, originY);
        ctx.lineTo(width - 8, originY - 3.5);
        ctx.lineTo(width - 8, originY + 3.5);
        ctx.closePath();
        ctx.fill();
      }

      // Y-axis
      if (originX >= 0 && originX <= width) {
        ctx.beginPath();
        ctx.moveTo(originX, height);
        ctx.lineTo(originX, 0);
        ctx.stroke();

        // Top arrow
        ctx.fillStyle = graphColors.axis || '#64748b';
        ctx.beginPath();
        ctx.moveTo(originX, 2);
        ctx.lineTo(originX - 3.5, 8);
        ctx.lineTo(originX + 3.5, 8);
        ctx.closePath();
        ctx.fill();
      }

      // 4. Tick Labels & Numbers on Axes (Jitter-free formatting)
      ctx.fillStyle = graphColors.text || '#94a3b8';
      ctx.font = '10px "Fira Code", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      // X-axis numbers
      for (let i = firstXIndex; i <= lastXIndex; i++) {
        const x = Math.round(i * step * 1e6) / 1e6;
        if (Math.abs(x) < 1e-9) continue;
        const sx = toScreenX(x, width);
        const sy = Math.min(Math.max(originY + 6, 12), height - 18);

        // Tick mark on axis
        if (originY >= 0 && originY <= height) {
          ctx.beginPath();
          ctx.moveTo(sx, originY - 3);
          ctx.lineTo(sx, originY + 3);
          ctx.stroke();
        }

        ctx.fillText(formatTickLabel(x, decimals), sx, sy);
      }

      // Y-axis numbers
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let i = firstYIndex; i <= lastYIndex; i++) {
        const y = Math.round(i * step * 1e6) / 1e6;
        if (Math.abs(y) < 1e-9) continue;
        const sy = toScreenY(y, height);
        const sx = Math.min(Math.max(originX - 6, 28), width - 6);

        // Tick mark on axis
        if (originX >= 0 && originX <= width) {
          ctx.beginPath();
          ctx.moveTo(originX - 3, sy);
          ctx.lineTo(originX + 3, sy);
          ctx.stroke();
        }

        ctx.fillText(formatTickLabel(y, decimals), sx, sy);
      }

      // Origin "0"
      if (originX >= 10 && originX <= width - 10 && originY >= 10 && originY <= height - 10) {
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText('0', originX - 5, originY + 5);
      }

    // Area under curve shading
    if (enableShading) {
      const targetFn = compiledFunctions.find(f => f.id === selectedFnId);
      if (targetFn?.isValid && targetFn.compiledFn) {
        ctx.save();
        ctx.fillStyle = 'rgba(99, 102, 241, 0.25)';
        ctx.beginPath();

        const sA = Math.max(shadeLimitA, xMin);
        const sB = Math.min(shadeLimitB, xMax);
        const startX = toScreenX(sA, width);
        const endX = toScreenX(sB, width);

        if (shadeBetweenCurves) {
          const fn2 = compiledFunctions.find(f => f.id === shadeFn2Id);
          if (fn2?.isValid && fn2.compiledFn) {
            for (let px = startX; px <= endX; px += 2) {
              const mx = toMathX(px, width);
              const my = targetFn.compiledFn(mx);
              const py = toScreenY(my, height);
              if (px === startX) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            for (let px = endX; px >= startX; px -= 2) {
              const mx = toMathX(px, width);
              const my = fn2.compiledFn(mx);
              const py = toScreenY(my, height);
              ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
          }
        } else {
          ctx.moveTo(startX, originY);
          for (let px = startX; px <= endX; px += 2) {
            const mx = toMathX(px, width);
            const my = targetFn.compiledFn(mx);
            const py = toScreenY(my, height);
            ctx.lineTo(px, py);
          }
          ctx.lineTo(endX, originY);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 5. Render Functions y = f(x) with Asymptote Detection & High-Definition Smooth Curves
    compiledFunctions.forEach(fn => {
      if (!fn.visible || !fn.isValid || !fn.compiledFn) return;

      ctx.save();
      ctx.strokeStyle = fn.color;
      ctx.lineWidth = fn.id === selectedFnId ? 2.8 : 2.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (fn.id === selectedFnId) {
        ctx.shadowColor = fn.color;
        ctx.shadowBlur = 6;
      }
      ctx.beginPath();

      let isDrawing = false;
      let prevMy = NaN;
      let prevPy = NaN;
      const stepPx = 1; // High fidelity 1px sampling across viewport

      let labelPlaced = false;
      let labelPoint: { px: number; py: number } | null = null;
      const idealLabelPx = Math.floor(width * 0.72);

      for (let px = 0; px <= width; px += stepPx) {
        const mx = toMathX(px, width);
        const my = fn.compiledFn(mx);

        if (isFinite(my)) {
          const py = toScreenY(my, height);

          // Asymptote & pole detection (prevents false vertical spikes on tan, 1/x, etc.)
          if (isAsymptoteOrJump(my, prevMy, py, prevPy, height, yMax - yMin)) {
            ctx.stroke();
            ctx.beginPath();
            isDrawing = false;
          }

          if (py < -height || py > height * 2) {
            isDrawing = false;
          } else {
            if (!isDrawing) {
              ctx.moveTo(px, py);
              isDrawing = true;
            } else {
              ctx.lineTo(px, py);
            }

            // Identify a clean non-crowded location to anchor an on-curve label badge
            if (!labelPlaced && Math.abs(px - idealLabelPx) < 5 && py > 40 && py < height - 40) {
              labelPoint = { px, py };
              labelPlaced = true;
            }
          }
          prevMy = my;
          prevPy = py;
        } else {
          ctx.stroke();
          ctx.beginPath();
          isDrawing = false;
          prevMy = NaN;
          prevPy = NaN;
        }
      }

      ctx.stroke();
      ctx.restore();

      // Render on-curve function badge
      if (labelPoint) {
        ctx.save();
        const tagText = `${fn.name}(x) = ${fn.expression}`;
        ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
        const tagW = ctx.measureText(tagText).width;
        const tx = Math.min(Math.max(labelPoint.px + 8, 12), width - tagW - 20);
        const ty = Math.min(Math.max(labelPoint.py - 8, 24), height - 20);

        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = fn.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(tx, ty - 13, tagW + 10, 17, 4);
        } else {
          ctx.rect(tx, ty - 13, tagW + 10, 17);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = fn.color;
        ctx.fillText(tagText, tx + 5, ty);
        ctx.restore();
      }
    });

    // 6. Render Geometrical Shapes with High-Precision Conic & Linear Renderers
    shapes.forEach(shape => {
      if (!shape.visible) return;

      ctx.save();
      ctx.strokeStyle = shape.color;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      switch (shape.type) {
        case 'line': {
          const { A, B, C } = getStandardLineCoeffs(shape);
          ctx.beginPath();
          if (Math.abs(B) < 1e-7) {
            // Vertical line x = C/A
            const x = C / A;
            const sx = toScreenX(x, width);
            ctx.moveTo(sx, 0);
            ctx.lineTo(sx, height);
          } else {
            // y = (C - Ax)/B across visible viewport
            const y1 = (C - A * xMin) / B;
            const y2 = (C - A * xMax) / B;
            ctx.moveTo(toScreenX(xMin, width), toScreenY(y1, height));
            ctx.lineTo(toScreenX(xMax, width), toScreenY(y2, height));
          }
          ctx.stroke();
          break;
        }

        case 'circle': {
          const { h, k, r = 5 } = shape;
          const sx = toScreenX(h, width);
          const sy = toScreenY(k, height);
          const rPx = r * pixelsPerUnit;

          // Translucent interior fill
          ctx.fillStyle = hexToRgba(shape.color, 0.05);
          ctx.beginPath();
          ctx.arc(sx, sy, rPx, 0, Math.PI * 2);
          ctx.fill();

          // Smooth mathematical circle boundary
          ctx.beginPath();
          ctx.arc(sx, sy, rPx, 0, Math.PI * 2);
          ctx.stroke();

          // Center point marker
          ctx.beginPath();
          ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = shape.color;
          ctx.fill();

          // Radius guideline with label
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = hexToRgba(shape.color, 0.5);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + rPx, sy);
          ctx.stroke();

          ctx.fillStyle = shape.color;
          ctx.font = '10px "Fira Code", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(`r=${r}`, sx + rPx / 2, sy - 3);
          ctx.restore();
          break;
        }

        case 'ellipse': {
          const { h, k, a = 5, b = 3 } = shape;
          const sx = toScreenX(h, width);
          const sy = toScreenY(k, height);
          const aPx = a * pixelsPerUnit;
          const bPx = b * pixelsPerUnit;

          ctx.fillStyle = hexToRgba(shape.color, 0.05);
          ctx.beginPath();
          ctx.ellipse(sx, sy, aPx, bPx, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.beginPath();
          ctx.ellipse(sx, sy, aPx, bPx, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Center point marker
          ctx.beginPath();
          ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = shape.color;
          ctx.fill();

          // Semi-axes guidelines
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = hexToRgba(shape.color, 0.4);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx - aPx, sy);
          ctx.lineTo(sx + aPx, sy);
          ctx.moveTo(sx, sy - bPx);
          ctx.lineTo(sx, sy + bPx);
          ctx.stroke();
          ctx.restore();
          break;
        }

        case 'parabola': {
          const { h, k, a = 1, orientation = 'horizontal' } = shape;
          const coeff = 4 * a;
          if (Math.abs(coeff) > 1e-7) {
            const steps = 320;
            ctx.beginPath();

            if (orientation === 'horizontal') {
              // (y - k)^2 = 4a(x - h) => x = h + (y - k)^2 / 4a
              const dy = (yMax - yMin + 2) / steps;
              const startY = yMin - 1;
              let started = false;
              for (let i = 0; i <= steps; i++) {
                const cy = startY + i * dy;
                const cx = h + Math.pow(cy - k, 2) / coeff;
                const sx = toScreenX(cx, width);
                const sy = toScreenY(cy, height);
                if (sx >= -100 && sx <= width + 100 && sy >= -100 && sy <= height + 100) {
                  if (!started) {
                    ctx.moveTo(sx, sy);
                    started = true;
                  } else {
                    ctx.lineTo(sx, sy);
                  }
                } else {
                  started = false;
                }
              }
            } else {
              // (x - h)^2 = 4a(y - k) => y = k + (x - h)^2 / 4a
              const dx = (xMax - xMin + 2) / steps;
              const startX = xMin - 1;
              let started = false;
              for (let i = 0; i <= steps; i++) {
                const cx = startX + i * dx;
                const cy = k + Math.pow(cx - h, 2) / coeff;
                const sx = toScreenX(cx, width);
                const sy = toScreenY(cy, height);
                if (sx >= -100 && sx <= width + 100 && sy >= -100 && sy <= height + 100) {
                  if (!started) {
                    ctx.moveTo(sx, sy);
                    started = true;
                  } else {
                    ctx.lineTo(sx, sy);
                  }
                } else {
                  started = false;
                }
              }
            }
            ctx.stroke();

            // Vertex marker
            const vx = toScreenX(h, width);
            const vy = toScreenY(k, height);
            if (vx >= 0 && vx <= width && vy >= 0 && vy <= height) {
              ctx.beginPath();
              ctx.arc(vx, vy, 3.5, 0, Math.PI * 2);
              ctx.fillStyle = shape.color;
              ctx.fill();
            }
          }
          break;
        }

        case 'hyperbola': {
          const { h, k, a = 4, b = 3, orientation = 'horizontal' } = shape;
          if (a > 0 && b > 0) {
            const spanNorm = Math.max(2.5, (xMax - xMin) / a);
            const tMax = Math.min(3.5, Math.asinh(spanNorm));
            const steps = 180;
            const dt = (2 * tMax) / steps;

            if (orientation === 'horizontal') {
              // Right branch: x = h + a*cosh(t), y = k + b*sinh(t)
              ctx.beginPath();
              for (let i = 0; i <= steps; i++) {
                const t = -tMax + i * dt;
                const cx = h + a * Math.cosh(t);
                const cy = k + b * Math.sinh(t);
                const sx = toScreenX(cx, width);
                const sy = toScreenY(cy, height);
                if (i === 0) ctx.moveTo(sx, sy);
                else ctx.lineTo(sx, sy);
              }
              ctx.stroke();

              // Left branch: x = h - a*cosh(t), y = k + b*sinh(t)
              ctx.beginPath();
              for (let i = 0; i <= steps; i++) {
                const t = -tMax + i * dt;
                const cx = h - a * Math.cosh(t);
                const cy = k + b * Math.sinh(t);
                const sx = toScreenX(cx, width);
                const sy = toScreenY(cy, height);
                if (i === 0) ctx.moveTo(sx, sy);
                else ctx.lineTo(sx, sy);
              }
              ctx.stroke();

              // Asymptotes: y - k = ± (b/a)(x - h)
              ctx.save();
              ctx.setLineDash([4, 4]);
              ctx.strokeStyle = hexToRgba(shape.color, 0.35);
              ctx.lineWidth = 1;
              const yA1 = k + (b / a) * (xMin - h);
              const yA2 = k + (b / a) * (xMax - h);
              ctx.beginPath();
              ctx.moveTo(toScreenX(xMin, width), toScreenY(yA1, height));
              ctx.lineTo(toScreenX(xMax, width), toScreenY(yA2, height));
              ctx.stroke();

              const yB1 = k - (b / a) * (xMin - h);
              const yB2 = k - (b / a) * (xMax - h);
              ctx.beginPath();
              ctx.moveTo(toScreenX(xMin, width), toScreenY(yB1, height));
              ctx.lineTo(toScreenX(xMax, width), toScreenY(yB2, height));
              ctx.stroke();
              ctx.restore();
            } else {
              // Vertical hyperbola: (y-k)^2/b^2 - (x-h)^2/a^2 = 1
              // Top branch
              ctx.beginPath();
              for (let i = 0; i <= steps; i++) {
                const t = -tMax + i * dt;
                const cx = h + a * Math.sinh(t);
                const cy = k + b * Math.cosh(t);
                const sx = toScreenX(cx, width);
                const sy = toScreenY(cy, height);
                if (i === 0) ctx.moveTo(sx, sy);
                else ctx.lineTo(sx, sy);
              }
              ctx.stroke();

              // Bottom branch
              ctx.beginPath();
              for (let i = 0; i <= steps; i++) {
                const t = -tMax + i * dt;
                const cx = h + a * Math.sinh(t);
                const cy = k - b * Math.cosh(t);
                const sx = toScreenX(cx, width);
                const sy = toScreenY(cy, height);
                if (i === 0) ctx.moveTo(sx, sy);
                else ctx.lineTo(sx, sy);
              }
              ctx.stroke();
            }

            // Center marker
            const cx = toScreenX(h, width);
            const cy = toScreenY(k, height);
            if (cx >= 0 && cx <= width && cy >= 0 && cy <= height) {
              ctx.beginPath();
              ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
              ctx.fillStyle = shape.color;
              ctx.fill();
            }
          }
          break;
        }
      }

      ctx.restore();
    });

    // 7. Draw Detected Intersection Points and Axis Intercepts
    if (showAllIntersections) {
      allIntersections.forEach(inter => {
        const sx = toScreenX(inter.point.x, width);
        const sy = toScreenY(inter.point.y, height);
        if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) return;

        const isAxis = inter.type === 'axis-x' || inter.type === 'axis-y';
        const isHovered =
          hoveredIntersection &&
          Math.hypot(
            hoveredIntersection.point.x - inter.point.x,
            hoveredIntersection.point.y - inter.point.y
          ) < 0.01;
        const color =
          inter.type === 'axis-x' ? '#10b981' : inter.type === 'axis-y' ? '#06b6d4' : '#f59e0b';
        const haloColor =
          inter.type === 'axis-x'
            ? 'rgba(16, 185, 129, 0.22)'
            : inter.type === 'axis-y'
            ? 'rgba(6, 182, 212, 0.22)'
            : 'rgba(245, 158, 11, 0.28)';

        ctx.save();

        // Outer halo
        ctx.beginPath();
        ctx.arc(sx, sy, isHovered ? 12 : isAxis ? 6.5 : 8, 0, Math.PI * 2);
        ctx.fillStyle = haloColor;
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Inner solid core dot
        ctx.beginPath();
        ctx.arc(sx, sy, isAxis ? 3.5 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        ctx.restore();
      });
    }

    // 8. Interactive Cursor Snap & Target Highlight on Hover
    if (hoverCoord) {
      const sx = toScreenX(hoverCoord.x, width);
      const sy = toScreenY(hoverCoord.y, height);

      ctx.save();

      // If snapped to an intersection point, draw glowing pulsing target rings and on-canvas label!
      if (hoveredIntersection) {
        const isAxis =
          hoveredIntersection.type === 'axis-x' || hoveredIntersection.type === 'axis-y';

        // Projection dashed guidelines to axes
        const originX = toScreenX(0, width);
        const originY = toScreenY(0, height);
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = isAxis ? 'rgba(6, 182, 212, 0.5)' : 'rgba(245, 158, 11, 0.6)';
        ctx.lineWidth = 1.2;
        if (originY >= 0 && originY <= height) {
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx, originY);
          ctx.stroke();
        }
        if (originX >= 0 && originX <= width) {
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(originX, sy);
          ctx.stroke();
        }
        ctx.restore();

        // Outer pulsing ring
        ctx.beginPath();
        ctx.arc(sx, sy, 13, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
        ctx.fill();
        ctx.strokeStyle = isAxis ? '#06b6d4' : '#f59e0b';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Inner glowing core
        ctx.beginPath();
        ctx.arc(sx, sy, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = isAxis ? '#0891b2' : '#d97706';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Floating on-canvas tooltip badge
        const titleText = isAxis
          ? `${hoveredIntersection.entityA} (${
              hoveredIntersection.type === 'axis-x' ? 'X-Root' : 'Y-Intercept'
            })`
          : `${hoveredIntersection.entityA} ∩ ${hoveredIntersection.entityB}`;
        const coordText = formatPoint2D(
          hoveredIntersection.point.x,
          hoveredIntersection.point.y,
          activeDecimals
        );

        ctx.font = 'bold 11px monospace';
        const titleWidth = ctx.measureText(titleText).width;
        ctx.font = '10px monospace';
        const coordWidth = ctx.measureText(coordText).width;
        const boxWidth = Math.max(titleWidth, coordWidth) + 16;
        const boxHeight = 36;
        const boxX = Math.min(Math.max(sx - boxWidth / 2, 8), width - boxWidth - 8);
        const boxY = sy > 50 ? sy - boxHeight - 12 : sy + 16;

        // Rounded badge container
        ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
        ctx.strokeStyle = isAxis ? '#06b6d4' : '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(boxX, boxY, boxWidth, boxHeight, 6);
        } else {
          ctx.rect(boxX, boxY, boxWidth, boxHeight);
        }
        ctx.fill();
        ctx.stroke();

        // Badge texts
        ctx.fillStyle = isAxis ? '#38bdf8' : '#fbbf24';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(titleText, boxX + 8, boxY + 6);

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(coordText, boxX + 8, boxY + 19);
      } else {
        // Standard crosshair
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);

        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, height);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(width, sy);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(sx, sy, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }

      ctx.restore();
    }

    // 9. Pinned point marker
    if (pinnedPoint) {
      const sx = toScreenX(pinnedPoint.x, width);
      const sy = toScreenY(pinnedPoint.y, height);
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#ec4899';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    } catch (err) {
      console.error('Graph draw error:', err);
    }
  }, [
    canvasSize,
    gridRes,
    activeDecimals,
    compiledFunctions,
    shapes,
    xMin,
    xMax,
    yMin,
    yMax,
    pixelsPerUnit,
    allIntersections,
    showAllIntersections,
    hoverCoord,
    hoveredIntersection,
    pinnedPoint,
    selectedFnId,
    enableShading,
    shadeLimitA,
    shadeLimitB,
    shadeBetweenCurves,
    shadeFn2Id,
    toScreenX,
    toScreenY,
    toMathX,
    theme,
  ]);

  // ResizeObserver for canvas
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const resizeObserver = new ResizeObserver(entries => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          const w = Math.floor(width);
          const h = Math.floor(height);
          setCanvasSize({ width: w, height: h });
          const dpr = window.devicePixelRatio || 1;
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }
      }
    });

    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    draw();
  }, [draw]);

  // Mouse pan/drag and Hover intersection snapping
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    viewStartRef.current = { centerX: viewCenter.x, centerY: viewCenter.y };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    if (isDraggingRef.current) {
      const dxPx = e.clientX - dragStartRef.current.x;
      const dyPx = e.clientY - dragStartRef.current.y;

      const dxMath = dxPx / pixelsPerUnit;
      const dyMath = dyPx / pixelsPerUnit;

      setViewCenter({
        x: viewStartRef.current.centerX - dxMath,
        y: viewStartRef.current.centerY + dyMath,
      });
      return;
    }

    // Hover Snapping: find if mouse is within snap radius of any intersection on axes or other geometries
    const SNAP_RADIUS_PX = 18;
    let closestDetail: IntersectionDetail | null = null;
    let minDistancePx = Infinity;

    for (const inter of allIntersections) {
      const ptSx = toScreenX(inter.point.x, rect.width);
      const ptSy = toScreenY(inter.point.y, rect.height);
      const dist = Math.hypot(sx - ptSx, sy - ptSy);
      if (dist < SNAP_RADIUS_PX && dist < minDistancePx) {
        minDistancePx = dist;
        closestDetail = inter;
      }
    }

    if (closestDetail) {
      // Snap precisely to the intersection point!
      setHoverCoord({ x: closestDetail.point.x, y: closestDetail.point.y });
      setHoveredIntersection(closestDetail);
    } else {
      // Normal free tracking with standardized active decimal rounding
      const factor = Math.pow(10, activeDecimals);
      const mx = Math.round(toMathX(sx, rect.width) * factor) / factor;
      const my = Math.round(toMathY(sy, rect.height) * factor) / factor;
      setHoverCoord({ x: mx, y: my });
      setHoveredIntersection(null);
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isDraggingRef.current) {
      const dist = Math.hypot(
        e.clientX - dragStartRef.current.x,
        e.clientY - dragStartRef.current.y
      );
      if (dist < 4 && hoverCoord) {
        // Was a click! Pin the point
        setPinnedPoint({
          ...hoverCoord,
          label: hoveredIntersection
            ? `${hoveredIntersection.entityA} ∩ ${hoveredIntersection.entityB}`
            : undefined,
        });
      }
    }
    isDraggingRef.current = false;
  };

  // Touch refs for mobile pan and pinch-zoom
  const touchStartDistRef = useRef<number | null>(null);
  const touchStartSpanRef = useRef<number>(xSpan);
  const touchStartTimeRef = useRef<number>(0);
  const touchMovedRef = useRef<boolean>(false);

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 1) {
      const t = e.touches[0];
      isDraggingRef.current = true;
      dragStartRef.current = { x: t.clientX, y: t.clientY };
      viewStartRef.current = { centerX: viewCenter.x, centerY: viewCenter.y };
      touchStartTimeRef.current = Date.now();
      touchMovedRef.current = false;
    } else if (e.touches.length === 2) {
      // Two fingers: Pinch-to-zoom
      isDraggingRef.current = false;
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      touchStartDistRef.current = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      touchStartSpanRef.current = xSpan;
      touchMovedRef.current = true;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    if (e.touches.length === 1 && isDraggingRef.current) {
      const t = e.touches[0];
      const dxPx = t.clientX - dragStartRef.current.x;
      const dyPx = t.clientY - dragStartRef.current.y;
      if (Math.hypot(dxPx, dyPx) > 5) {
        touchMovedRef.current = true;
      }

      const dxMath = dxPx / pixelsPerUnit;
      const dyMath = dyPx / pixelsPerUnit;

      setViewCenter({
        x: viewStartRef.current.centerX - dxMath,
        y: viewStartRef.current.centerY + dyMath,
      });

      // Update touch coordinates readout
      const sx = t.clientX - rect.left;
      const sy = t.clientY - rect.top;
      const factor = Math.pow(10, activeDecimals);
      const mx = Math.round(toMathX(sx, rect.width) * factor) / factor;
      const my = Math.round(toMathY(sy, rect.height) * factor) / factor;
      setHoverCoord({ x: mx, y: my });
    } else if (e.touches.length === 2 && touchStartDistRef.current && touchStartDistRef.current > 0) {
      // Pinch zoom calculation
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const curDist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      const ratio = curDist / touchStartDistRef.current;
      if (ratio > 0) {
        const targetSpan = Math.max(MIN_SPAN, Math.min(MAX_SPAN, touchStartSpanRef.current / ratio));
        setXSpan(targetSpan);
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 0) {
      const elapsed = Date.now() - touchStartTimeRef.current;
      if (!touchMovedRef.current && elapsed < 350 && e.changedTouches.length > 0) {
        // Quick tap: Pin coordinate or select intersection
        const canvas = canvasRef.current;
        if (canvas) {
          const rect = canvas.getBoundingClientRect();
          const t = e.changedTouches[0];
          const sx = t.clientX - rect.left;
          const sy = t.clientY - rect.top;

          let closestDetail: IntersectionDetail | null = null;
          let minDistancePx = 32; // finger touch target radius

          for (const inter of allIntersections) {
            const ptSx = toScreenX(inter.point.x, rect.width);
            const ptSy = toScreenY(inter.point.y, rect.height);
            const dist = Math.hypot(sx - ptSx, sy - ptSy);
            if (dist < minDistancePx) {
              minDistancePx = dist;
              closestDetail = inter;
            }
          }

          if (closestDetail) {
            setPinnedPoint({
              ...closestDetail.point,
              label: `${closestDetail.entityA} ∩ ${closestDetail.entityB}`,
            });
            setHoverCoord(closestDetail.point);
            setHoveredIntersection(closestDetail);
          } else {
            const factor = Math.pow(10, activeDecimals);
            const mx = Math.round(toMathX(sx, rect.width) * factor) / factor;
            const my = Math.round(toMathY(sy, rect.height) * factor) / factor;
            setPinnedPoint({ x: mx, y: my });
            setHoverCoord({ x: mx, y: my });
            setHoveredIntersection(null);
          }
        }
      }
      isDraggingRef.current = false;
      touchStartDistRef.current = null;
    }
  };

  // Zoom anchored either to mouse position or to center, with 3 decimal places limit
  const zoomAt = useCallback(
    (factor: number, mouseSx?: number, mouseSy?: number) => {
      const width = canvasSize.width;
      const height = canvasSize.height;

      const newSpan = Math.max(MIN_SPAN, Math.min(MAX_SPAN, xSpan * factor));
      if (Math.abs(newSpan - xSpan) < 1e-8) return;

      if (mouseSx !== undefined && mouseSy !== undefined && width > 0 && height > 0) {
        const targetMathX = toMathX(mouseSx, width);
        const targetMathY = toMathY(mouseSy, height);
        const fracX = mouseSx / width;
        const fracY = (height - mouseSy) / height;

        const newCenterX = targetMathX - (fracX - 0.5) * newSpan;
        const aspect = height / width;
        const newYSpan = newSpan * aspect;
        const newCenterY = targetMathY - (fracY - 0.5) * newYSpan;

        setViewCenter({ x: newCenterX, y: newCenterY });
        setXSpan(newSpan);
      } else {
        setXSpan(newSpan);
      }
    },
    [canvasSize, xSpan, toMathX, toMathY]
  );

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseSx = e.clientX - rect.left;
    const mouseSy = e.clientY - rect.top;

    const zoomFactor = e.deltaY > 0 ? 1.15 : 0.87;
    zoomAt(zoomFactor, mouseSx, mouseSy);
  };

  const resetView = () => {
    setViewCenter({ x: 0, y: 0 });
    setXSpan(18);
    setPinnedPoint(null);
  };

  // Shape management handlers
  const handleAddShape = (newShape: GeometryShape) => {
    setShapes(prev => [...prev, newShape]);
  };

  const handleUpdateShape = (id: string, updates: Partial<GeometryShape>) => {
    setShapes(prev => prev.map(s => (s.id === id ? { ...s, ...updates } : s)));
  };

  const handleRemoveShape = (id: string) => {
    setShapes(prev => prev.filter(s => s.id !== id));
  };

  // Function handlers
  const handleAddFunction = () => {
    const names = ['f', 'g', 'h', 'p', 'q', 'r'];
    const usedNames = functions.map(f => f.name);
    const availableName = names.find(n => !usedNames.includes(n)) || `f_${functions.length + 1}`;
    const nextColor = PRESET_COLORS[functions.length % PRESET_COLORS.length];

    setFunctions(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        name: availableName,
        expression: 'cos(x)',
        color: nextColor,
        visible: true,
        isValid: true,
      },
    ]);
  };

  const handleRemoveFunction = (id: string) => {
    if (functions.length <= 1) return;
    setFunctions(prev => prev.filter(f => f.id !== id));
  };

  const handleToggleVisible = (id: string) => {
    setFunctions(prev =>
      prev.map(f => (f.id === id ? { ...f, visible: !f.visible } : f))
    );
  };

  const handleExpressionChange = (id: string, expression: string) => {
    setFunctions(prev =>
      prev.map(f => (f.id === id ? { ...f, expression } : f))
    );
  };

  return (
    <div className={`flex h-[calc(100vh-80px)] sm:h-[calc(100vh-100px)] w-full flex-col overflow-hidden ${
      isLight ? 'bg-slate-50' : 'bg-slate-950'
    }`}>
      {/* Mobile Top Segmented View Switcher (lg:hidden) */}
      <div className={`flex lg:hidden items-center justify-between border-b px-3 py-2 z-20 shrink-0 ${
        isLight ? 'border-slate-200 bg-white/95' : 'border-slate-800 bg-slate-900/90'
      }`}>
        <div className={`flex w-full rounded-xl border p-1 text-xs ${
          isLight ? 'border-slate-200 bg-slate-100' : 'border-slate-800 bg-slate-950'
        }`}>
          <button
            onClick={() => setMobileView('canvas')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition touch-manipulation min-h-[38px] ${
              mobileView === 'canvas'
                ? isLight ? 'bg-white text-blue-700 shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LineChart className="h-4 w-4" />
            <span>Interactive Graph</span>
          </button>
          <button
            onClick={() => setMobileView('controls')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition touch-manipulation min-h-[38px] ${
              mobileView === 'controls'
                ? isLight ? 'bg-white text-blue-700 shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Controls ({shapes.length + functions.length})</span>
          </button>
        </div>
      </div>

      <div className="flex flex-1 w-full flex-col lg:flex-row overflow-hidden">
        {/* Left Control Sidebar */}
        <div className={`w-full lg:w-96 shrink-0 flex-col border-b lg:border-b-0 lg:border-r overflow-y-auto p-3 sm:p-4 space-y-4 ${
          isLight ? 'border-slate-200 bg-white text-slate-800' : 'border-slate-800 bg-slate-900/70 text-slate-100'
        } ${mobileView === 'canvas' ? 'hidden lg:flex' : 'flex flex-1'}`}>
        {/* Navigation Switcher Tabs */}
        <div className={`flex rounded-xl border p-1 text-xs ${
          isLight ? 'border-slate-200 bg-slate-100' : 'border-slate-800 bg-slate-950'
        }`}>
          <button
            onClick={() => setSidebarTab('geometry')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-medium transition ${
              sidebarTab === 'geometry'
                ? 'bg-amber-600 text-white shadow-xs'
                : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Geometry</span>
          </button>
          <button
            onClick={() => setSidebarTab('intersections')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-medium transition ${
              sidebarTab === 'intersections'
                ? 'bg-emerald-600 text-white shadow-xs'
                : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Target className="h-3.5 w-3.5" />
            <span>Intersects ({allIntersections.length})</span>
          </button>
          <button
            onClick={() => setSidebarTab('functions')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-medium transition ${
              sidebarTab === 'functions'
                ? isLight ? 'bg-blue-600 text-white shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>f(x)</span>
          </button>
        </div>

        {/* Tab 1: Geometric Shapes (Lines, Circles, Conics) */}
        {sidebarTab === 'geometry' && (
          <GeometryControls
            shapes={shapes}
            onAddShape={handleAddShape}
            onUpdateShape={handleUpdateShape}
            onRemoveShape={handleRemoveShape}
          />
        )}

        {/* Tab 2: Detected Intersections Panel */}
        {sidebarTab === 'intersections' && (
          <IntersectionsPanel
            intersections={allIntersections}
            hoveredIntersection={hoveredIntersection}
            onSelectIntersection={item => {
              // Center view or pin point
              setPinnedPoint({
                x: item.point.x,
                y: item.point.y,
                label: `${item.entityA} ∩ ${item.entityB}`,
              });
            }}
            showAllIntersections={showAllIntersections}
            onToggleShowAll={() => setShowAllIntersections(!showAllIntersections)}
            activeDecimals={activeDecimals}
          />
        )}

        {/* Tab 3: Functions y = f(x) */}
        {sidebarTab === 'functions' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-indigo-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Functions ({functions.length})
                </span>
              </div>
              <button
                id="add-function-btn"
                onClick={handleAddFunction}
                className="flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-500 transition shadow-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add f(x)</span>
              </button>
            </div>

            {/* Function Cards */}
            <div className="space-y-2.5">
              {functions.map(fn => {
                const isSelected = fn.id === selectedFnId;
                return (
                  <div
                    key={fn.id}
                    onClick={() => setSelectedFnId(fn.id)}
                    className={`rounded-xl border p-3 transition ${
                      isSelected
                        ? 'border-indigo-500/80 bg-slate-900/90 shadow-md'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: fn.color }}
                        />
                        <span className="font-mono text-xs font-bold text-slate-200">
                          {fn.name}(x)
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            handleToggleVisible(fn.id);
                          }}
                          className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                        >
                          {fn.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            handleRemoveFunction(fn.id);
                          }}
                          className="rounded-md p-1 text-slate-400 hover:bg-red-500/20 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="relative">
                      <input
                        type="text"
                        value={fn.expression}
                        onChange={e => handleExpressionChange(fn.id, e.target.value)}
                        className={`w-full rounded-lg border bg-slate-950 px-3 py-1.5 font-mono text-xs text-slate-100 placeholder-slate-500 outline-hidden transition ${
                          fn.isValid
                            ? 'border-slate-800 focus:border-indigo-500'
                            : 'border-red-500/60 text-red-300'
                        }`}
                        placeholder="e.g. sin(x), x^2 - 4"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Shading / Definite Integral */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">Area Under Curve</span>
                <input
                  type="checkbox"
                  checked={enableShading}
                  onChange={e => setEnableShading(e.target.checked)}
                  className="rounded-sm accent-indigo-600"
                />
              </div>

              {enableShading && (
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="text-slate-500 block mb-1">Lower Limit (a):</label>
                      <input
                        type="number"
                        value={shadeLimitA}
                        onChange={e => setShadeLimitA(parseFloat(e.target.value) || 0)}
                        className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-slate-500 block mb-1">Upper Limit (b):</label>
                      <input
                        type="number"
                        value={shadeLimitB}
                        onChange={e => setShadeLimitB(parseFloat(e.target.value) || 0)}
                        className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono"
                      />
                    </div>
                  </div>

                  {integralValue !== null && (
                    <div className="mt-2 rounded-lg bg-indigo-950/40 border border-indigo-500/20 p-2 text-indigo-200 font-mono text-xs">
                      Area ≈ {integralValue}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Function Analysis Dropdown */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-3">
          <div
            onClick={() => setShowAnalysisPanel(!showAnalysisPanel)}
            className="flex cursor-pointer items-center justify-between"
          >
            <span className="text-xs font-semibold text-slate-300">
              Active Function Analysis ({functions.find(f => f.id === selectedFnId)?.name})
            </span>
            {showAnalysisPanel ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
          </div>

          {showAnalysisPanel && activeAnalysis && (
            <div className="space-y-2 text-xs border-t border-slate-800 pt-2 text-slate-300 font-mono">
              <div>
                <span className="text-slate-500">Domain: </span>
                <span className="text-slate-200">{activeAnalysis.domain}</span>
              </div>
              <div>
                <span className="text-slate-500">Roots: </span>
                <span className="text-emerald-400">
                  {activeAnalysis.roots.length > 0
                    ? activeAnalysis.roots
                        .map(r => formatPointCoordinate(r, activeDecimals))
                        .join(', ')
                    : 'None in range'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Y-intercept: </span>
                <span className="text-cyan-400">
                  {activeAnalysis.yIntercept !== null
                    ? `(0, ${formatPointCoordinate(activeAnalysis.yIntercept, activeDecimals)})`
                    : 'None'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">f'(x): </span>
                <span className="text-indigo-400">{activeAnalysis.firstDerivative}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className={`relative flex flex-1 flex-col overflow-hidden ${
        mobileView === 'controls' ? 'hidden lg:flex' : 'flex'
      }`}>
        {/* Top Graph HUD toolbar with Zoom, View Presets, and Decimal Precision */}
        <div className={`absolute left-2 sm:left-4 top-2 sm:top-4 z-10 flex flex-wrap items-center gap-1.5 sm:gap-2 rounded-xl border px-2.5 sm:px-3 py-1.5 backdrop-blur-md shadow-lg max-w-[calc(100%-150px)] sm:max-w-none ${
          isLight ? 'border-slate-200/90 bg-white/95 text-slate-700 shadow-slate-200/60' : 'border-slate-800/80 bg-slate-900/90 text-slate-300'
        }`}>
          <button
            onClick={() => zoomAt(0.8)}
            className={`rounded-md p-1 active:scale-95 transition touch-manipulation min-h-[28px] min-w-[28px] flex items-center justify-center ${
              isLight ? 'text-slate-700 hover:bg-slate-100 hover:text-slate-900' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            onClick={() => zoomAt(1.25)}
            className={`rounded-md p-1 active:scale-95 transition touch-manipulation min-h-[28px] min-w-[28px] flex items-center justify-center ${
              isLight ? 'text-slate-700 hover:bg-slate-100 hover:text-slate-900' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <div className={`h-4 w-px ${isLight ? 'bg-slate-200' : 'bg-slate-700'}`} />
          <button
            onClick={resetView}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs active:scale-95 transition touch-manipulation min-h-[28px] ${
              isLight ? 'text-slate-700 hover:bg-slate-100 hover:text-slate-900' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title="Reset View"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          {/* Quick Decimal View Presets */}
          <div className={`h-4 w-px hidden sm:block ${isLight ? 'bg-slate-200' : 'bg-slate-700'}`} />
          <div className="hidden sm:flex items-center gap-1">
            <button
              onClick={() => zoomToDecimalView(1)}
              className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition active:scale-95 touch-manipulation min-h-[28px] ${
                activeDecimals === 1
                  ? isLight
                    ? 'bg-blue-100 text-blue-700 border border-blue-300'
                    : 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40'
                  : isLight
                  ? 'hover:bg-slate-100 text-slate-600'
                  : 'hover:bg-slate-800 text-slate-400'
              }`}
              title="View graph till single decimal (0.1 points rounding)"
            >
              0.1 View
            </button>
            <button
              onClick={() => zoomToDecimalView(2)}
              className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition active:scale-95 touch-manipulation min-h-[28px] ${
                activeDecimals === 2
                  ? isLight
                    ? 'bg-blue-100 text-blue-700 border border-blue-300'
                    : 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40'
                  : isLight
                  ? 'hover:bg-slate-100 text-slate-600'
                  : 'hover:bg-slate-800 text-slate-400'
              }`}
              title="View graph till 2nd decimal (0.01 points rounding)"
            >
              0.01 View
            </button>
          </div>

          {/* Precision Selector Pills */}
          <div className={`h-4 w-px hidden md:block ${isLight ? 'bg-slate-200' : 'bg-slate-700'}`} />
          <div className={`hidden md:flex items-center rounded-lg border p-0.5 text-[11px] font-mono ${
            isLight ? 'border-slate-200 bg-slate-100' : 'border-slate-800 bg-slate-950/80'
          }`}>
            <button
              onClick={() => setDecimalPrecisionMode('auto')}
              className={`rounded px-1.5 py-0.5 transition ${
                decimalPrecisionMode === 'auto'
                  ? isLight ? 'bg-white text-blue-700 shadow-2xs font-bold' : 'bg-indigo-600 text-white font-bold'
                  : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Automatically match decimal precision to current zoom resolution"
            >
              Auto ({activeDecimals}d)
            </button>
            <button
              onClick={() => setDecimalPrecisionMode(1)}
              className={`rounded px-1.5 py-0.5 transition ${
                decimalPrecisionMode === 1
                  ? isLight ? 'bg-white text-blue-700 shadow-2xs font-bold' : 'bg-indigo-600 text-white font-bold'
                  : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Round off points till 1st decimal (0.1)"
            >
              0.1
            </button>
            <button
              onClick={() => setDecimalPrecisionMode(2)}
              className={`rounded px-1.5 py-0.5 transition ${
                decimalPrecisionMode === 2
                  ? isLight ? 'bg-white text-blue-700 shadow-2xs font-bold' : 'bg-indigo-600 text-white font-bold'
                  : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Round off points till 2nd decimal (0.01)"
            >
              0.01
            </button>
            <button
              onClick={() => setDecimalPrecisionMode(3)}
              className={`rounded px-1.5 py-0.5 transition ${
                decimalPrecisionMode === 3
                  ? isLight ? 'bg-white text-blue-700 shadow-2xs font-bold' : 'bg-indigo-600 text-white font-bold'
                  : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Round off points till 3rd decimal (0.001)"
            >
              0.001
            </button>
          </div>

          {/* Quick mobile toggle to jump to shapes/functions */}
          <button
            onClick={() => setMobileView('controls')}
            className={`lg:hidden flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium active:scale-95 transition touch-manipulation min-h-[28px] ${
              isLight ? 'bg-blue-600 text-white hover:bg-blue-500' : 'bg-indigo-600/90 text-white hover:bg-indigo-500'
            }`}
            title="Edit Shapes and Functions"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Edit</span>
          </button>
        </div>

        {/* Live Coordinate & Intersection Snap Display (Top Right) */}
        <div className={`absolute right-2 sm:right-4 top-2 sm:top-4 z-10 max-w-[220px] sm:max-w-sm rounded-xl border px-2.5 sm:px-3.5 py-1.5 sm:py-2 font-mono text-[11px] sm:text-xs backdrop-blur-md shadow-lg pointer-events-none ${
          isLight ? 'border-slate-200/90 bg-white/95 text-slate-800 shadow-slate-200/60' : 'border-slate-800/80 bg-slate-900/90 text-slate-300'
        }`}>
          {hoveredIntersection ? (
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping" />
                  <span className="font-bold text-amber-300 text-[10px] sm:text-[11px] uppercase tracking-wider truncate">
                    {hoveredIntersection.type === 'axis-x'
                      ? 'X-Axis Intersect'
                      : hoveredIntersection.type === 'axis-y'
                      ? 'Y-Axis Intersect'
                      : 'Intersection'}
                  </span>
                </div>
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-sans ${
                  isLight ? 'bg-amber-100 text-amber-700' : 'bg-amber-500/20 text-amber-300'
                }`}>
                  {activeDecimals === 1 ? '1 dec (0.1)' : activeDecimals === 2 ? '2 dec (0.01)' : `${activeDecimals} dec`}
                </span>
              </div>
              <div className="font-semibold text-slate-100 text-[11px] sm:text-xs truncate">
                {hoveredIntersection.entityA} ∩ {hoveredIntersection.entityB}
              </div>
              <div className="flex items-center justify-between text-[11px] sm:text-xs pt-0.5 border-t border-slate-800">
                <span className="text-slate-400">Pt:</span>
                <span className="font-bold text-emerald-400 font-mono">
                  {formatPoint2D(hoveredIntersection.point.x, hoveredIntersection.point.y, activeDecimals)}
                </span>
              </div>
            </div>
          ) : hoverCoord ? (
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 sm:gap-3">
                  <span>
                    x = <span className="text-cyan-400 font-bold">{formatPointCoordinate(hoverCoord.x, activeDecimals)}</span>
                  </span>
                  <span>
                    y = <span className="text-emerald-400 font-bold">{formatPointCoordinate(hoverCoord.y, activeDecimals)}</span>
                  </span>
                </div>
                <span className={`text-[10px] px-1.5 py-0.2 rounded font-sans ${
                  isLight ? 'bg-slate-100 text-slate-500' : 'bg-slate-800/80 text-slate-400'
                }`}>
                  {activeDecimals === 1 ? '0.1' : activeDecimals === 2 ? '0.01' : '0.001'}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 italic text-[10px] sm:text-xs">Touch or drag to explore</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-sans ${
                isLight ? 'bg-slate-100 text-slate-500' : 'bg-slate-800/80 text-slate-400'
              }`}>
                {activeDecimals === 1 ? '0.1' : activeDecimals === 2 ? '0.01' : '0.001'} precision
              </span>
            </div>
          )}
        </div>

        {/* Pinned coordinate banner */}
        {pinnedPoint && (
          <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 z-10 max-w-[calc(100%-24px)] flex items-center justify-between gap-2 rounded-xl border border-pink-500/40 bg-slate-900/95 px-3 py-1.5 font-mono text-xs text-pink-300 backdrop-blur-md shadow-lg">
            <span className="truncate">
              Pinned: {formatPoint2D(pinnedPoint.x, pinnedPoint.y, activeDecimals)}
              {pinnedPoint.label && ` — ${pinnedPoint.label}`}
            </span>
            <button
              onClick={() => setPinnedPoint(null)}
              className="text-slate-400 hover:text-white p-1 touch-manipulation shrink-0"
              title="Close"
            >
              ✕
            </button>
          </div>
        )}

        {/* Canvas container */}
        <div ref={containerRef} className="relative h-full w-full cursor-crosshair">
          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={() => {
              isDraggingRef.current = false;
              setHoverCoord(null);
              setHoveredIntersection(null);
            }}
            onWheel={handleWheel}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={() => {
              isDraggingRef.current = false;
              touchStartDistRef.current = null;
            }}
            className="h-full w-full block touch-none select-none"
          />
        </div>
      </div>
    </div>
    </div>
  );
};
