import React, { useState, useEffect, useRef } from 'react';
import {
  analyzeComplex,
  ComplexAnalysis,
  solveComplexEquation,
  ComplexEquationResult,
  computeNthRoots,
} from '../engine/complexEngine';
import { evaluateExpression } from '../engine/mathCore';
import { MathView } from './MathView';
import { CopyLatexButton } from './CopyLatexButton';
import { StepItem, HistoryItem } from '../types/math';
import {
  Compass,
  FileText,
  ArrowRight,
  RotateCcw,
  Info,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

interface ComplexTabProps {
  onAddHistory: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => void;
  onOpenSteps: (title: string, expression: string, result: string, steps: StepItem[], topic?: string) => void;
}

export const ComplexTab: React.FC<ComplexTabProps> = ({
  onAddHistory,
  onOpenSteps,
}) => {
  const [viewMode, setViewMode] = useState<'equations' | 'explorer'>('equations');

  // Explorer state
  const [realPart, setRealPart] = useState<number>(3);
  const [imagPart, setImagPart] = useState<number>(4);
  const [analysis, setAnalysis] = useState<ComplexAnalysis>(analyzeComplex(3, 4));
  const [rootN, setRootN] = useState<number>(3);
  const [rootsData, setRootsData] = useState<any>(computeNthRoots(3, 4, 3));

  // Complex Equations state
  const [equationInput, setEquationInput] = useState<string>('z^3 = -8');
  const [equationResult, setEquationResult] = useState<ComplexEquationResult>(solveComplexEquation('z^3 = -8'));
  const [selectedRootIdx, setSelectedRootIdx] = useState<number | null>(0);

  // Arithmetic quick test
  const [complexExpr, setComplexExpr] = useState('(2 + 3i) * (1 - 2i)');
  const [evalResult, setEvalResult] = useState<string>('8 - i');

  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const a = analyzeComplex(realPart, imagPart);
    setAnalysis(a);
    const r = computeNthRoots(realPart, imagPart, rootN);
    setRootsData(r);
  }, [realPart, imagPart, rootN]);

  // Handle Equation Solve
  const handleSolveEquation = (eqStr?: string) => {
    const target = (eqStr !== undefined ? eqStr : equationInput).trim();
    if (!target) return;
    const res = solveComplexEquation(target);
    setEquationResult(res);
    setSelectedRootIdx(0);

    onAddHistory({
      expression: target,
      result: res.roots.map(r => `${r.label} = ${r.cartesian}`).join('; '),
      latex: res.roots.map(r => `${r.label} = ${r.cartesianLatex}`).join(',\\; '),
      category: 'complex',
      steps: res.steps,
    });
  };

  // Evaluate arithmetic expression
  const handleEvalExpr = () => {
    if (!complexExpr.trim()) return;
    const res = evaluateExpression(complexExpr, 'RAD');
    setEvalResult(res.text);

    if (res.value && typeof res.value === 'object' && 're' in res.value) {
      setRealPart(Math.round(res.value.re * 1e4) / 1e4);
      setImagPart(Math.round(res.value.im * 1e4) / 1e4);
    }

    onAddHistory({
      expression: complexExpr,
      result: res.text,
      latex: res.latex,
      category: 'complex',
    });
  };

  // Canvas Drawing for both Explorer and Complex Equations
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // Dark sleek background
    ctx.fillStyle = '#080c14';
    ctx.fillRect(0, 0, width, height);

    const originX = width / 2;
    const originY = height / 2;

    if (viewMode === 'equations') {
      // Draw Complex Equation Roots with Polygon & Projections
      const roots = equationResult.roots;
      const maxDist = Math.max(equationResult.radius, 1.5, ...roots.map(r => Math.max(Math.abs(r.re), Math.abs(r.im)))) * 1.35;
      const scale = (Math.min(width, height) / 2 - 40) / maxDist;

      const toScreenX = (x: number) => originX + x * scale;
      const toScreenY = (y: number) => originY - y * scale;

      // Coordinate Grid Circles
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#172033';
      const gridStep = Math.max(1, Math.round(maxDist / 4));
      for (let r = gridStep; r <= maxDist; r += gridStep) {
        ctx.beginPath();
        ctx.arc(originX, originY, r * scale, 0, Math.PI * 2);
        ctx.stroke();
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
      ctx.textAlign = 'right';
      ctx.fillText('Re (Real)', width - 12, originY - 8);
      ctx.textAlign = 'left';
      ctx.fillText('Im (Imag)', originX + 8, 16);

      // Modulus Circle for Roots of Unity or Root Radius
      if (equationResult.radius > 0) {
        ctx.save();
        ctx.lineWidth = 1.2;
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(99, 102, 241, 0.45)';
        ctx.beginPath();
        ctx.arc(originX, originY, equationResult.radius * scale, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(129, 140, 248, 0.7)';
        ctx.font = '10px monospace';
        ctx.fillText(`R = ${equationResult.radius.toFixed(3)}`, originX + equationResult.radius * scale + 4, originY - 6);
        ctx.restore();
      }

      // Draw Polygon connecting roots (Symmetry of n-th roots)
      if (roots.length >= 2) {
        ctx.save();
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.6)';
        ctx.fillStyle = 'rgba(16, 185, 129, 0.06)';
        ctx.beginPath();

        // Sort roots cyclically
        const sorted = [...roots].sort((a, b) => a.argumentRad - b.argumentRad);
        sorted.forEach((rt, idx) => {
          const sx = toScreenX(rt.re);
          const sy = toScreenY(rt.im);
          if (idx === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        ctx.restore();
      }

      // Draw each root with ray, projections, and glowing marker
      roots.forEach((rt, i) => {
        const rx = toScreenX(rt.re);
        const ry = toScreenY(rt.im);
        const isSelected = selectedRootIdx === i;

        // Projections to real and imag axes
        ctx.save();
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = isSelected ? 'rgba(244, 63, 94, 0.7)' : 'rgba(148, 163, 184, 0.25)';

        // Drop to Re axis
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx, originY);
        ctx.stroke();

        // Drop to Im axis
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(originX, ry);
        ctx.stroke();
        ctx.restore();

        // Vector ray from origin to root
        ctx.save();
        ctx.lineWidth = isSelected ? 2.5 : 1.5;
        ctx.strokeStyle = isSelected ? '#ec4899' : 'rgba(56, 189, 248, 0.7)';
        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.lineTo(rx, ry);
        ctx.stroke();
        ctx.restore();

        // Node Circle
        ctx.save();
        ctx.beginPath();
        ctx.arc(rx, ry, isSelected ? 7 : 5, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? '#ec4899' : '#10b981';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Label
        ctx.fillStyle = isSelected ? '#fda4af' : '#e2e8f0';
        ctx.font = isSelected ? 'bold 12px "Fira Code", monospace' : '11px "Fira Code", monospace';
        ctx.fillText(`${rt.label} (${rt.re}, ${rt.im})`, rx + 8, ry - 6);
        ctx.restore();
      });
    } else {
      // Explorer view: Single z, conjugate z̄, phase arc, modulus
      const maxCoord = Math.max(Math.abs(realPart), Math.abs(imagPart), analysis.magnitude, 2) * 1.4;
      const scale = (Math.min(width, height) / 2 - 35) / maxCoord;

      const toScreenX = (x: number) => originX + x * scale;
      const toScreenY = (y: number) => originY - y * scale;

      // Modulus circles
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#172033';
      for (let r = 1; r <= Math.ceil(maxCoord); r++) {
        ctx.beginPath();
        ctx.arc(originX, originY, r * scale, 0, Math.PI * 2);
        ctx.stroke();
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

      // Modulus Circle for z
      ctx.save();
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.4)';
      ctx.beginPath();
      ctx.arc(originX, originY, analysis.magnitude * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Phase angle arc
      ctx.save();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(originX, originY, Math.min(35, analysis.magnitude * scale * 0.5), 0, -analysis.argumentRad, analysis.argumentRad < 0);
      ctx.stroke();
      ctx.restore();

      // Vector to z
      const zX = toScreenX(realPart);
      const zY = toScreenY(imagPart);

      ctx.save();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#6366f1';
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(zX, zY);
      ctx.stroke();

      // Point at z
      ctx.beginPath();
      ctx.arc(zX, zY, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#6366f1';
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(`z (${realPart}, ${imagPart})`, zX + 8, zY - 8);
      ctx.restore();

      // Complex Conjugate z̄
      const conjX = toScreenX(realPart);
      const conjY = toScreenY(-imagPart);
      ctx.save();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(236, 72, 153, 0.6)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(conjX, conjY);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(conjX, conjY, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#ec4899';
      ctx.fill();
      ctx.fillText(`z̄ (${realPart}, ${-imagPart})`, conjX + 8, conjY + 12);
      ctx.restore();
    }
  }, [viewMode, realPart, imagPart, analysis, equationResult, selectedRootIdx]);

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
      {/* Top Header & Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <Compass className="h-5 w-5 text-indigo-400" />
            <span>Complex Equations & Argand Root Studio</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Solve complex equations, visualize n-th roots of unity regular polygons, and inspect Cartesian/Polar forms.
          </p>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center rounded-xl bg-slate-900 p-1 border border-slate-800 text-xs">
          <button
            onClick={() => setViewMode('equations')}
            className={`rounded-lg px-3 py-1.5 font-semibold transition ${
              viewMode === 'equations'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Complex Equations & Roots
          </button>
          <button
            onClick={() => setViewMode('explorer')}
            className={`rounded-lg px-3 py-1.5 font-semibold transition ${
              viewMode === 'explorer'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Argand Plane Explorer
          </button>
        </div>
      </div>

      {/* VIEW MODE 1: COMPLEX EQUATION SOLVER & ROOT VISUALIZATION */}
      {viewMode === 'equations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Equation Inputs & Root Data */}
          <div className="lg:col-span-6 space-y-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Complex Equation in Variable z
                </label>
                <span className="text-[11px] font-mono text-indigo-400">
                  zⁿ = w &nbsp;|&nbsp; Az² + Bz + C = 0
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  id="complex-eq-input"
                  type="text"
                  value={equationInput}
                  onChange={e => setEquationInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSolveEquation()}
                  placeholder="e.g. z^3 = -8, z^4 = 16i, z^2 + 4z + 13 = 0"
                  className="flex-1 rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-sm text-slate-100 focus:border-indigo-500 focus:outline-hidden"
                />
                <button
                  id="solve-complex-eq-btn"
                  onClick={() => handleSolveEquation()}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition flex items-center gap-1.5 shadow-md shadow-indigo-600/30"
                >
                  <span>Solve</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* Presets */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-500">Presets & Common Roots of Unity:</div>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {[
                    { label: 'z³ = -8', eq: 'z^3 = -8' },
                    { label: 'z⁴ = -16', eq: 'z^4 = -16' },
                    { label: 'z⁶ = 1', eq: 'z^6 = 1' },
                    { label: 'z⁴ = 16i', eq: 'z^4 = 16i' },
                    { label: 'z⁵ = 32', eq: 'z^5 = 32' },
                    { label: 'z² + 4z + 13 = 0', eq: 'z^2 + 4z + 13 = 0' },
                    { label: 'z² - 2z + 2 = 0', eq: 'z^2 - 2z + 2 = 0' },
                  ].map(p => (
                    <button
                      key={p.eq}
                      onClick={() => {
                        setEquationInput(p.eq);
                        handleSolveEquation(p.eq);
                      }}
                      className="rounded-md bg-slate-800 px-2.5 py-1 text-slate-300 hover:bg-slate-700 transition font-mono text-[11px]"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Roots Table & Card */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    Equation Roots ({equationResult.roots.length})
                  </span>
                  <span className="rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] px-2 py-0.5 font-mono">
                    Degree {equationResult.degree}
                  </span>
                  <CopyLatexButton
                    latex={equationResult.roots.map(r => `${r.label} = ${r.cartesianLatex}`).join(', \\; ')}
                    fallbackText={equationResult.roots.map(r => `${r.label} = ${r.cartesian}`).join('; ')}
                    size="xs"
                    variant="pill"
                  />
                </div>

                <button
                  onClick={() =>
                    onOpenSteps(
                      `Roots of ${equationResult.equation}`,
                      equationResult.equationLatex,
                      equationResult.roots.map(r => `${r.label} = ${r.cartesian}`).join('; '),
                      equationResult.steps,
                      'Complex Equations'
                    )
                  }
                  className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Step-by-Step Derivation</span>
                </button>
              </div>

              {/* Roots List */}
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {equationResult.roots.map((rt, idx) => {
                  const isSelected = selectedRootIdx === idx;
                  return (
                    <div
                      key={idx}
                      onClick={() => setSelectedRootIdx(idx)}
                      className={`cursor-pointer rounded-xl border p-3 transition flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-950/30'
                          : 'border-slate-800/80 bg-slate-950/60 hover:bg-slate-950'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="h-6 w-6 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 flex items-center justify-center text-xs font-bold font-mono">
                          {idx}
                        </span>
                        <div>
                          <div className="font-mono text-sm font-bold text-slate-100 flex items-center gap-1.5">
                            <span className="text-indigo-400">{rt.label} =</span>
                            <MathView math={rt.cartesianLatex} />
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                            |z| = {rt.magnitude} &bull; θ = {rt.argumentDeg}° ({rt.argumentRad} rad)
                          </div>
                        </div>
                      </div>

                      <div className="text-xs font-mono text-pink-400 bg-slate-900/80 px-2.5 py-1 rounded-md border border-slate-800 self-start sm:self-auto">
                        <MathView math={rt.eulerLatex} />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Selected Root Details */}
              {selectedRootIdx !== null && equationResult.roots[selectedRootIdx] && (
                <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/20 p-3.5 space-y-1.5 text-xs">
                  <div className="font-bold text-indigo-300 flex items-center gap-1.5">
                    <Info className="h-3.5 w-3.5" />
                    <span>Inspecting Root: {equationResult.roots[selectedRootIdx].label}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-slate-300 font-mono text-[11px] pt-1">
                    <div>Real: <span className="text-emerald-400">{equationResult.roots[selectedRootIdx].re}</span></div>
                    <div>Imaginary: <span className="text-cyan-400">{equationResult.roots[selectedRootIdx].im}i</span></div>
                    <div>Modulus: <span className="text-slate-100">{equationResult.roots[selectedRootIdx].magnitude}</span></div>
                    <div>Argument: <span className="text-amber-400">{equationResult.roots[selectedRootIdx].argumentDeg}°</span></div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Graphical Argand Plane Canvas */}
          <div className="lg:col-span-6 flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Argand Plane Root Diagram
                </div>
                <div className="text-[11px] text-slate-400">
                  Symmetric polygon and modulus circle
                </div>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" /> Roots
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-indigo-500" /> Circle
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-pink-500" /> Selected
                </span>
              </div>
            </div>

            <div className="flex-1 flex items-center justify-center p-2">
              <canvas
                ref={canvasRef}
                width={500}
                height={500}
                className="rounded-xl border border-slate-800 max-w-full h-auto aspect-square"
              />
            </div>
          </div>
        </div>
      )}

      {/* VIEW MODE 2: ARGAND PLANE EXPLORER (Single z, Conjugate, Arithmetic) */}
      {viewMode === 'explorer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-5">
            {/* Real and Imaginary sliders */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Define Complex Number: z = a + bi
              </span>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Real Part (a)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={realPart}
                    onChange={e => setRealPart(parseFloat(e.target.value) || 0)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 font-mono text-base text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Imaginary Part (b)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={imagPart}
                    onChange={e => setImagPart(parseFloat(e.target.value) || 0)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 font-mono text-base text-slate-100"
                  />
                </div>
              </div>

              {/* Quick Presets */}
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="text-slate-500 py-1">Presets:</span>
                <button
                  onClick={() => {
                    setRealPart(3);
                    setImagPart(4);
                  }}
                  className="rounded-md bg-slate-800 px-2 py-1 text-slate-300 hover:bg-slate-700"
                >
                  3 + 4i
                </button>
                <button
                  onClick={() => {
                    setRealPart(1);
                    setImagPart(1);
                  }}
                  className="rounded-md bg-slate-800 px-2 py-1 text-slate-300 hover:bg-slate-700"
                >
                  1 + 1i
                </button>
                <button
                  onClick={() => {
                    setRealPart(0);
                    setImagPart(1);
                  }}
                  className="rounded-md bg-slate-800 px-2 py-1 text-slate-300 hover:bg-slate-700"
                >
                  i (0 + 1i)
                </button>
                <button
                  onClick={() => {
                    setRealPart(-1);
                    setImagPart(1);
                  }}
                  className="rounded-md bg-slate-800 px-2 py-1 text-slate-300 hover:bg-slate-700"
                >
                  -1 + 1i
                </button>
                <button
                  onClick={() => {
                    setRealPart(1);
                    setImagPart(-Math.sqrt(3));
                  }}
                  className="rounded-md bg-slate-800 px-2 py-1 text-slate-300 hover:bg-slate-700"
                >
                  1 - √3i
                </button>
              </div>
            </div>

            {/* Computed Forms Card */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-5 space-y-3 font-mono text-xs">
              <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-2 gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-200">Properties & Formats</span>
                  <CopyLatexButton
                    latex={`z = ${analysis.cartesian}, \\; |z| = ${analysis.magnitude}, \\; \\theta = ${analysis.argumentRad} \\text{ rad}`}
                    fallbackText={analysis.cartesian}
                    size="xs"
                    variant="pill"
                  />
                </div>
                <button
                  onClick={() =>
                    onOpenSteps(
                      `Analysis of Complex Number z = ${analysis.cartesian}`,
                      `z = ${analysis.cartesian}`,
                      `|z| = ${analysis.magnitude}, \\theta = ${analysis.argumentRad} \\text{ rad}`,
                      analysis.steps,
                      'Complex Numbers'
                    )
                  }
                  className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Derivations</span>
                </button>
              </div>

              <div className="flex justify-between py-1">
                <span className="text-slate-500">Cartesian:</span>
                <span className="text-indigo-400 font-bold">{analysis.cartesian}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Modulus |z|:</span>
                <span className="text-emerald-400 font-bold">{analysis.magnitude}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Argument θ:</span>
                <span className="text-cyan-400 font-bold">
                  {analysis.argumentRad} rad ({analysis.argumentDeg}°)
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Euler Form:</span>
                <span className="text-pink-400 font-bold">{analysis.euler}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Conjugate z̄:</span>
                <span className="text-slate-300">{analysis.conjugate}</span>
              </div>
            </div>

            {/* Arithmetic Evaluator */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Complex Expression Evaluator
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={complexExpr}
                  onChange={e => setComplexExpr(e.target.value)}
                  placeholder="e.g. (2+3i)*(1-2i)"
                  className="flex-1 rounded-xl border border-slate-800 bg-slate-950 p-2.5 font-mono text-sm text-slate-100 focus:border-indigo-500 focus:outline-hidden"
                />
                <button
                  onClick={handleEvalExpr}
                  className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition"
                >
                  Eval
                </button>
              </div>
              {evalResult && (
                <div className="flex items-center justify-between text-xs text-emerald-400 font-mono bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                  <span>Result: {evalResult}</span>
                  <CopyLatexButton
                    latex={evalResult}
                    size="xs"
                    variant="compact"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Canvas */}
          <div className="lg:col-span-6 flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Argand Plane Visualization
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-indigo-500" /> z
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-pink-500" /> z̄
                </span>
              </div>
            </div>

            <div className="flex-1 flex items-center justify-center p-2">
              <canvas
                ref={canvasRef}
                width={500}
                height={500}
                className="rounded-xl border border-slate-800 max-w-full h-auto aspect-square"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
