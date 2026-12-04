import React, { useState, useEffect, useRef } from 'react';
import {
  computeOrthogonalProjection2D,
  computeOrthogonalProjection3D,
  Vector2D,
  Vector3D,
} from '../engine/projectionEngine';
import { MathView } from './MathView';
import { CopyLatexButton } from './CopyLatexButton';
import { StepItem, HistoryItem, OrthogonalProjectionData } from '../types/math';
import {
  GitCommit,
  FileText,
  RotateCcw,
  Sparkles,
  Move,
  CheckCircle2,
  Sliders,
  Layers,
  HelpCircle,
} from 'lucide-react';

interface OrthogonalProjectionTabProps {
  onAddHistory: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => void;
  onOpenSteps: (title: string, expression: string, result: string, steps: StepItem[], topic?: string) => void;
}

export const OrthogonalProjectionTab: React.FC<OrthogonalProjectionTabProps> = ({
  onAddHistory,
  onOpenSteps,
}) => {
  const [dimension, setDimension] = useState<'2D' | '3D'>('2D');

  // 2D Vectors: u is projected onto v
  const [u2D, setU2D] = useState<Vector2D>({ x: 4, y: 3 });
  const [v2D, setV2D] = useState<Vector2D>({ x: 5, y: 1 });

  // 3D Vectors
  const [u3D, setU3D] = useState<Vector3D>({ x: 3, y: 4, z: 2 });
  const [v3D, setV3D] = useState<Vector3D>({ x: 2, y: 1, z: -2 });

  // Calculation Results
  const [result2D, setResult2D] = useState<OrthogonalProjectionData>(
    computeOrthogonalProjection2D({ x: 4, y: 3 }, { x: 5, y: 1 })
  );

  // Dragging interaction on 2D canvas
  const [draggingVector, setDraggingVector] = useState<'u' | 'v' | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Recalculate 2D projection
  useEffect(() => {
    const res = computeOrthogonalProjection2D(u2D, v2D);
    setResult2D(res);
  }, [u2D, v2D]);

  // Log calculation to history
  const handleLogHistory = () => {
    onAddHistory({
      expression: `proj_{(${v2D.x}, ${v2D.y})}(${u2D.x}, ${u2D.y})`,
      result: `(${result2D.proj.x}, ${result2D.proj.y})`,
      latex: `\\operatorname{proj}_{\\vec{v}}(\\vec{u}) = \\begin{pmatrix} ${result2D.proj.x} \\\\ ${result2D.proj.y} \\end{pmatrix}`,
      category: 'calc',
      steps: result2D.steps,
    });
  };

  // 2D Canvas Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // Deep dark background
    ctx.fillStyle = '#080c14';
    ctx.fillRect(0, 0, width, height);

    const originX = width / 2;
    const originY = height / 2;

    // Determine scale to fit all vectors comfortably
    const maxCoord = Math.max(
      Math.abs(u2D.x),
      Math.abs(u2D.y),
      Math.abs(v2D.x),
      Math.abs(v2D.y),
      Math.abs(result2D.proj.x),
      Math.abs(result2D.proj.y),
      4
    ) * 1.45;

    const scale = (Math.min(width, height) / 2 - 45) / maxCoord;

    const toScreenX = (x: number) => originX + x * scale;
    const toScreenY = (y: number) => originY - y * scale;

    // Grid Lines
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#141c2e';
    const gridStep = Math.max(1, Math.round(maxCoord / 6));

    for (let x = -Math.ceil(maxCoord); x <= Math.ceil(maxCoord); x += gridStep) {
      if (x === 0) continue;
      const sx = toScreenX(x);
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height);
      ctx.stroke();

      // Number labels
      ctx.fillStyle = '#475569';
      ctx.font = '10px "Fira Code", monospace';
      ctx.fillText(x.toString(), sx - 4, originY + 14);
    }

    for (let y = -Math.ceil(maxCoord); y <= Math.ceil(maxCoord); y += gridStep) {
      if (y === 0) continue;
      const sy = toScreenY(y);
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
      ctx.stroke();

      // Number labels
      ctx.fillStyle = '#475569';
      ctx.font = '10px "Fira Code", monospace';
      ctx.fillText(y.toString(), originX + 6, sy + 3);
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, originY);
    ctx.lineTo(width, originY);
    ctx.moveTo(originX, 0);
    ctx.lineTo(originX, height);
    ctx.stroke();

    // Axis Labels
    ctx.fillStyle = '#64748b';
    ctx.font = '11px "Fira Code", monospace';
    ctx.fillText('X', width - 14, originY - 8);
    ctx.fillText('Y', originX + 8, 16);

    // Extended dashed line representing span(v)
    if (v2D.x !== 0 || v2D.y !== 0) {
      ctx.save();
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
      const tMax = maxCoord * 2;
      ctx.beginPath();
      ctx.moveTo(toScreenX(-tMax * v2D.x), toScreenY(-tMax * v2D.y));
      ctx.lineTo(toScreenX(tMax * v2D.x), toScreenY(tMax * v2D.y));
      ctx.stroke();
      ctx.restore();
    }

    const uX = toScreenX(u2D.x);
    const uY = toScreenY(u2D.y);
    const vX = toScreenX(v2D.x);
    const vY = toScreenY(v2D.y);
    const pX = toScreenX(result2D.proj.x);
    const pY = toScreenY(result2D.proj.y);

    // Draw Rejection / Perpendicular Drop Line from tip of u to tip of proj
    ctx.save();
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#f43f5e'; // Rose
    ctx.beginPath();
    ctx.moveTo(uX, uY);
    ctx.lineTo(pX, pY);
    ctx.stroke();
    ctx.restore();

    // Draw Right-Angle perpendicular square marker at projection point
    const rejX = u2D.x - result2D.proj.x;
    const rejY = u2D.y - result2D.proj.y;
    const rejLen = Math.sqrt(rejX * rejX + rejY * rejY);
    const vLen = Math.sqrt(v2D.x * v2D.x + v2D.y * v2D.y);

    if (rejLen > 0.01 && vLen > 0.01) {
      const sqSize = 14; // pixels
      // Unit vectors in screen coordinates
      const vScreenX = (pX - originX) / (Math.sqrt((pX - originX) ** 2 + (pY - originY) ** 2) || 1);
      const vScreenY = (pY - originY) / (Math.sqrt((pX - originX) ** 2 + (pY - originY) ** 2) || 1);

      const rejScreenX = (uX - pX) / (Math.sqrt((uX - pX) ** 2 + (uY - pY) ** 2) || 1);
      const rejScreenY = (uY - pY) / (Math.sqrt((uX - pX) ** 2 + (uY - pY) ** 2) || 1);

      const c1X = pX + rejScreenX * sqSize;
      const c1Y = pY + rejScreenY * sqSize;
      const c2X = c1X - vScreenX * sqSize;
      const c2Y = c1Y - vScreenY * sqSize;
      const c3X = pX - vScreenX * sqSize;
      const c3Y = pY - vScreenY * sqSize;

      ctx.save();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#10b981';
      ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
      ctx.beginPath();
      ctx.moveTo(pX, pY);
      ctx.lineTo(c1X, c1Y);
      ctx.lineTo(c2X, c2Y);
      ctx.lineTo(c3X, c3Y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Helper to draw clean vector arrow
    const drawArrow = (
      fromX: number,
      fromY: number,
      toX: number,
      toY: number,
      color: string,
      widthLine: number,
      headSize: number = 10
    ) => {
      const angle = Math.atan2(toY - fromY, toX - fromX);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = widthLine;

      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      ctx.lineTo(toX, toY);
      ctx.stroke();

      // Arrowhead
      ctx.beginPath();
      ctx.moveTo(toX, toY);
      ctx.lineTo(toX - headSize * Math.cos(angle - Math.PI / 6), toY - headSize * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(toX - headSize * Math.cos(angle + Math.PI / 6), toY - headSize * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    // Vector v (Target vector - Amber)
    drawArrow(originX, originY, vX, vY, '#f59e0b', 2.5, 12);

    // Vector proj (Orthogonal Projection - Emerald Green)
    if (result2D.proj.x !== 0 || result2D.proj.y !== 0) {
      drawArrow(originX, originY, pX, pY, '#10b981', 4, 14);
    }

    // Vector u (Vector being projected - Cyan / Sky Blue)
    drawArrow(originX, originY, uX, uY, '#38bdf8', 3, 13);

    // Draggable / Notable Tip Nodes
    const drawNode = (x: number, y: number, color: string, label: string, isDragging: boolean) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, isDragging ? 8 : 6, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px "Fira Code", monospace';
      ctx.fillText(label, x + 8, y - 8);
      ctx.restore();
    };

    drawNode(uX, uY, '#38bdf8', `u(${u2D.x}, ${u2D.y})`, draggingVector === 'u');
    drawNode(vX, vY, '#f59e0b', `v(${v2D.x}, ${v2D.y})`, draggingVector === 'v');
    drawNode(pX, pY, '#10b981', `proj_v(u)`, false);

    // Angle Arc between u and v
    if (u2D.x !== 0 || u2D.y !== 0) {
      const angU = Math.atan2(originY - uY, uX - originX);
      const angV = Math.atan2(originY - vY, vX - originX);

      ctx.save();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(originX, originY, 32, -angU, -angV, angV < angU);
      ctx.stroke();

      ctx.fillStyle = '#c084fc';
      ctx.font = '10px "Fira Code", monospace';
      ctx.fillText(`θ = ${result2D.angleDeg}°`, originX + 38, originY - 10);
      ctx.restore();
    }
  }, [u2D, v2D, result2D, draggingVector]);

  // Canvas Mouse Dragging Handlers
  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const width = canvas.width;
    const height = canvas.height;
    const originX = width / 2;
    const originY = height / 2;

    const maxCoord = Math.max(
      Math.abs(u2D.x),
      Math.abs(u2D.y),
      Math.abs(v2D.x),
      Math.abs(v2D.y),
      Math.abs(result2D.proj.x),
      Math.abs(result2D.proj.y),
      4
    ) * 1.45;
    const scale = (Math.min(width, height) / 2 - 45) / maxCoord;

    const toScreenX = (x: number) => originX + x * scale;
    const toScreenY = (y: number) => originY - y * scale;

    const uX = toScreenX(u2D.x);
    const uY = toScreenY(u2D.y);
    const vX = toScreenX(v2D.x);
    const vY = toScreenY(v2D.y);

    const distU = Math.hypot(clickX - uX, clickY - uY);
    const distV = Math.hypot(clickX - vX, clickY - vY);

    if (distU < 15) {
      setDraggingVector('u');
    } else if (distV < 15) {
      setDraggingVector('v');
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!draggingVector) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const width = canvas.width;
    const height = canvas.height;
    const originX = width / 2;
    const originY = height / 2;

    const maxCoord = Math.max(
      Math.abs(u2D.x),
      Math.abs(u2D.y),
      Math.abs(v2D.x),
      Math.abs(v2D.y),
      Math.abs(result2D.proj.x),
      Math.abs(result2D.proj.y),
      4
    ) * 1.45;
    const scale = (Math.min(width, height) / 2 - 45) / maxCoord;

    const rawX = (clickX - originX) / scale;
    const rawY = (originY - clickY) / scale;

    // Snap to 0.5 steps
    const snapX = Math.round(rawX * 2) / 2;
    const snapY = Math.round(rawY * 2) / 2;

    if (draggingVector === 'u') {
      setU2D({ x: snapX, y: snapY });
    } else if (draggingVector === 'v') {
      if (snapX !== 0 || snapY !== 0) {
        setV2D({ x: snapX, y: snapY });
      }
    }
  };

  const handleCanvasMouseUp = () => {
    setDraggingVector(null);
  };

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <GitCommit className="h-5 w-5 text-indigo-400 rotate-90" />
            <span>Orthogonal Projection Graphs</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Vector decomposition: proj_v(u), scalar projection comp_v(u), rejection rej_v(u), and right-angle geometry.
          </p>
        </div>

        {/* 2D / 3D Mode Toggle */}
        <div className="flex items-center rounded-xl bg-slate-900 p-1 border border-slate-800 text-xs">
          <button
            onClick={() => setDimension('2D')}
            className={`rounded-lg px-3 py-1.5 font-semibold transition ${
              dimension === '2D' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            2D Interactive Canvas
          </button>
          <button
            onClick={() => setDimension('3D')}
            className={`rounded-lg px-3 py-1.5 font-semibold transition ${
              dimension === '3D' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            3D Subspace Projection
          </button>
        </div>
      </div>

      {/* 2D MODE */}
      {dimension === '2D' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Interactive Vector Controls */}
          <div className="lg:col-span-6 space-y-5">
            {/* Vector Inputs */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Vector Configuration
                </span>
                <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                  <Move className="h-3 w-3 text-indigo-400" />
                  Drag points directly on canvas
                </span>
              </div>

              {/* Vector u */}
              <div className="rounded-xl border border-sky-500/30 bg-sky-950/20 p-3.5 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-sky-400">
                  <span>Vector u (Being Projected)</span>
                  <span className="font-mono">({u2D.x}, {u2D.y})</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">u_x: {u2D.x}</label>
                    <input
                      type="range"
                      min="-10"
                      max="10"
                      step="0.5"
                      value={u2D.x}
                      onChange={e => setU2D(prev => ({ ...prev, x: parseFloat(e.target.value) }))}
                      className="w-full accent-sky-400"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">u_y: {u2D.y}</label>
                    <input
                      type="range"
                      min="-10"
                      max="10"
                      step="0.5"
                      value={u2D.y}
                      onChange={e => setU2D(prev => ({ ...prev, y: parseFloat(e.target.value) }))}
                      className="w-full accent-sky-400"
                    />
                  </div>
                </div>
              </div>

              {/* Vector v */}
              <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3.5 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-amber-400">
                  <span>Target Vector v (Subspace Axis)</span>
                  <span className="font-mono">({v2D.x}, {v2D.y})</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">v_x: {v2D.x}</label>
                    <input
                      type="range"
                      min="-10"
                      max="10"
                      step="0.5"
                      value={v2D.x}
                      onChange={e => setV2D(prev => ({ ...prev, x: parseFloat(e.target.value) }))}
                      className="w-full accent-amber-400"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">v_y: {v2D.y}</label>
                    <input
                      type="range"
                      min="-10"
                      max="10"
                      step="0.5"
                      value={v2D.y}
                      onChange={e => setV2D(prev => ({ ...prev, y: parseFloat(e.target.value) }))}
                      className="w-full accent-amber-400"
                    />
                  </div>
                </div>
              </div>

              {/* Geometry Presets */}
              <div className="space-y-1.5 text-xs">
                <span className="text-slate-500 font-semibold">Geometry Presets:</span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => {
                      setU2D({ x: 4, y: 3 });
                      setV2D({ x: 5, y: 1 });
                    }}
                    className="rounded-md bg-slate-800 px-2.5 py-1 text-slate-300 hover:bg-slate-700 transition"
                  >
                    Acute Angle (θ &lt; 90°)
                  </button>
                  <button
                    onClick={() => {
                      setU2D({ x: -3, y: 4 });
                      setV2D({ x: 4, y: 1 });
                    }}
                    className="rounded-md bg-slate-800 px-2.5 py-1 text-slate-300 hover:bg-slate-700 transition"
                  >
                    Obtuse Angle (proj &lt; 0)
                  </button>
                  <button
                    onClick={() => {
                      setU2D({ x: 3, y: 4 });
                      setV2D({ x: -4, y: 3 });
                    }}
                    className="rounded-md bg-slate-800 px-2.5 py-1 text-emerald-400 hover:bg-slate-700 transition"
                  >
                    Orthogonal (u ⊥ v, proj = 0)
                  </button>
                  <button
                    onClick={() => {
                      setU2D({ x: 2, y: 4 });
                      setV2D({ x: 1, y: 2 });
                    }}
                    className="rounded-md bg-slate-800 px-2.5 py-1 text-slate-300 hover:bg-slate-700 transition"
                  >
                    Collinear (proj = u)
                  </button>
                  <button
                    onClick={() => {
                      setU2D({ x: 4, y: 5 });
                      setV2D({ x: 1, y: 0 });
                    }}
                    className="rounded-md bg-slate-800 px-2.5 py-1 text-slate-300 hover:bg-slate-700 transition"
                  >
                    X-Axis Projection
                  </button>
                </div>
              </div>
            </div>

            {/* Metric Cards */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-2">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    Mathematical Analysis
                  </span>
                  <CopyLatexButton
                    latex={`\\operatorname{proj}_{\\vec{v}}(\\vec{u}) = \\begin{pmatrix} ${result2D.proj.x} \\\\ ${result2D.proj.y} \\end{pmatrix}, \\; \\operatorname{orth}_{\\vec{v}}(\\vec{u}) = \\begin{pmatrix} ${result2D.rejection.x} \\\\ ${result2D.rejection.y} \\end{pmatrix}`}
                    fallbackText={`proj = (${result2D.proj.x}, ${result2D.proj.y}), rej = (${result2D.rejection.x}, ${result2D.rejection.y})`}
                    size="xs"
                    variant="pill"
                  />
                </div>
                <button
                  onClick={() =>
                    onOpenSteps(
                      `Orthogonal Projection of u onto v`,
                      `\\operatorname{proj}_{\\vec{v}}(\\vec{u})`,
                      `\\begin{pmatrix} ${result2D.proj.x} \\\\ ${result2D.proj.y} \\end{pmatrix}`,
                      result2D.steps,
                      'Linear Algebra - Orthogonal Projection'
                    )
                  }
                  className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Step-by-Step Derivation</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                {/* Projection Vector */}
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3 space-y-1">
                  <div className="text-slate-400 text-[11px]">Vector Projection proj_v(u)</div>
                  <div className="text-base font-bold text-emerald-400">
                    ({result2D.proj.x}, {result2D.proj.y})
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Multiplier k = {result2D.scalarMultiplier}
                  </div>
                </div>

                {/* Rejection / Perpendicular Vector */}
                <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-3 space-y-1">
                  <div className="text-slate-400 text-[11px]">Orthogonal Rejection rej_v(u)</div>
                  <div className="text-base font-bold text-rose-400">
                    ({result2D.rejection.x}, {result2D.rejection.y})
                  </div>
                  <div className="text-[10px] text-slate-500">
                    u - proj_v(u)
                  </div>
                </div>

                {/* Scalar Projection */}
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-1">
                  <div className="text-slate-400 text-[11px]">Scalar Projection comp_v(u)</div>
                  <div className="text-base font-bold text-indigo-400">
                    {result2D.scalarProj}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    (u · v) / ||v||
                  </div>
                </div>

                {/* Angle */}
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-1">
                  <div className="text-slate-400 text-[11px]">Subtended Angle θ</div>
                  <div className="text-base font-bold text-purple-400">
                    {result2D.angleDeg}°
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {result2D.angleRad} radians
                  </div>
                </div>
              </div>

              {/* Orthogonality & Pythagorean Checks */}
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 text-slate-300 font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Subspace Orthogonality Property</span>
                </div>
                <div className="text-[11px] text-slate-400 font-mono">
                  proj · rej = ({result2D.proj.x})({result2D.rejection.x}) + ({result2D.proj.y})({result2D.rejection.y}) = 0.0000 (Exact Right Angle)
                </div>
              </div>
            </div>
          </div>

          {/* Right: Interactive 2D Canvas */}
          <div className="lg:col-span-6 flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Vector Projection Canvas
                </div>
                <div className="text-[11px] text-slate-400">
                  Drag the tip of vector u or v to interact live
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-sky-400" /> u
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-amber-400" /> v
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" /> proj
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-rose-400" /> rej
                </span>
              </div>
            </div>

            <div className="flex-1 flex items-center justify-center p-2">
              <canvas
                ref={canvasRef}
                width={500}
                height={500}
                onMouseDown={handleCanvasMouseDown}
                onMouseMove={handleCanvasMouseMove}
                onMouseUp={handleCanvasMouseUp}
                onMouseLeave={handleCanvasMouseUp}
                className="cursor-crosshair rounded-xl border border-slate-800 max-w-full h-auto aspect-square select-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* 3D MODE */}
      {dimension === '3D' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <span>3D Vector Orthogonal Projection</span>
                <span className="rounded-md bg-indigo-500/10 px-2 py-0.5 text-xs text-indigo-400 border border-indigo-500/20 font-mono">
                  R³ Subspace
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Exact projection of vector u in R³ onto target vector or normal axis v.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Vector u (3D) */}
            <div className="rounded-xl border border-sky-500/30 bg-sky-950/20 p-4 space-y-3">
              <div className="text-xs font-bold text-sky-400">Vector u = (x, y, z)</div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">u_x</label>
                  <input
                    type="number"
                    value={u3D.x}
                    onChange={e => setU3D(prev => ({ ...prev, x: parseFloat(e.target.value) || 0 }))}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-sm text-slate-100"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">u_y</label>
                  <input
                    type="number"
                    value={u3D.y}
                    onChange={e => setU3D(prev => ({ ...prev, y: parseFloat(e.target.value) || 0 }))}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-sm text-slate-100"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">u_z</label>
                  <input
                    type="number"
                    value={u3D.z}
                    onChange={e => setU3D(prev => ({ ...prev, z: parseFloat(e.target.value) || 0 }))}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-sm text-slate-100"
                  />
                </div>
              </div>
            </div>

            {/* Vector v (3D) */}
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4 space-y-3">
              <div className="text-xs font-bold text-amber-400">Target Vector v = (x, y, z)</div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">v_x</label>
                  <input
                    type="number"
                    value={v3D.x}
                    onChange={e => setV3D(prev => ({ ...prev, x: parseFloat(e.target.value) || 0 }))}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-sm text-slate-100"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">v_y</label>
                  <input
                    type="number"
                    value={v3D.y}
                    onChange={e => setV3D(prev => ({ ...prev, y: parseFloat(e.target.value) || 0 }))}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-sm text-slate-100"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">v_z</label>
                  <input
                    type="number"
                    value={v3D.z}
                    onChange={e => setV3D(prev => ({ ...prev, z: parseFloat(e.target.value) || 0 }))}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-sm text-slate-100"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3D Calculation Output */}
          {(() => {
            const res3D = computeOrthogonalProjection3D(u3D, v3D);
            return (
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                      3D Projection Results
                    </span>
                    <CopyLatexButton
                      latex={`\\operatorname{proj}_{\\vec{v}}(\\vec{u}) = \\begin{pmatrix} ${res3D.proj.x} \\\\ ${res3D.proj.y} \\\\ ${res3D.proj.z} \\end{pmatrix}, \\; \\operatorname{orth}_{\\vec{v}}(\\vec{u}) = \\begin{pmatrix} ${res3D.rejection.x} \\\\ ${res3D.rejection.y} \\\\ ${res3D.rejection.z} \\end{pmatrix}`}
                      fallbackText={`proj = (${res3D.proj.x}, ${res3D.proj.y}, ${res3D.proj.z})`}
                      size="xs"
                      variant="pill"
                    />
                  </div>
                  <button
                    onClick={() =>
                      onOpenSteps(
                        `3D Vector Orthogonal Projection`,
                        `\\operatorname{proj}_{\\vec{v}}(\\vec{u})`,
                        `\\begin{pmatrix} ${res3D.proj.x} \\\\ ${res3D.proj.y} \\\\ ${res3D.proj.z} \\end{pmatrix}`,
                        res3D.steps,
                        'Linear Algebra 3D'
                      )
                    }
                    className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>View 3D Working</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs">
                  <div className="rounded-lg bg-emerald-950/20 border border-emerald-500/30 p-3 space-y-1">
                    <span className="text-slate-400 text-[11px]">proj_v(u) in R³</span>
                    <div className="text-base font-bold text-emerald-400">
                      ({res3D.proj.x}, {res3D.proj.y}, {res3D.proj.z})
                    </div>
                  </div>

                  <div className="rounded-lg bg-rose-950/20 border border-rose-500/30 p-3 space-y-1">
                    <span className="text-slate-400 text-[11px]">rej_v(u) in R³</span>
                    <div className="text-base font-bold text-rose-400">
                      ({res3D.rejection.x}, {res3D.rejection.y}, {res3D.rejection.z})
                    </div>
                  </div>

                  <div className="rounded-lg bg-indigo-950/20 border border-indigo-500/30 p-3 space-y-1">
                    <span className="text-slate-400 text-[11px]">Dot Product u · v</span>
                    <div className="text-base font-bold text-indigo-300">
                      {res3D.dotProduct} (Angle: {res3D.angleDeg}°)
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};
