import React, { useState } from 'react';
import {
  differentiateExpr,
  integrateIndefinite,
  integrateDefinite,
  evaluateLimit,
} from '../engine/casEngine';
import {
  computePartialDerivatives2D,
  computeGradient2D,
  computeTangentPlane2D,
  classifyCriticalPoint2D,
  computeDoubleIntegral2D,
  computeVectorCalculus2D,
  computePartialDerivatives3D,
  computeVectorCalculus3D,
  computeTripleIntegral3D,
  MultivariableResult,
} from '../engine/multivariableCalculus';
import { StepItem, HistoryItem } from '../types/math';
import { MathView } from './MathView';
import { CopyLatexButton } from './CopyLatexButton';
import { Calculus2DVisualizer } from './Calculus2DVisualizer';
import { Calculus3DVisualizer } from './Calculus3DVisualizer';
import { ComputationProgress } from './ComputationProgress';
import { useTheme } from '../context/ThemeContext';
import {
  ArrowRight,
  Compass,
  Box,
  Layers,
  FileText,
  Activity,
  Maximize2,
  RefreshCw,
} from 'lucide-react';

interface CalculusTabProps {
  onAddHistory: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => void;
  onOpenSteps: (title: string, expression: string, result: string, steps: StepItem[], topic?: string) => void;
}

export const CalculusTab: React.FC<CalculusTabProps> = ({
  onAddHistory,
  onOpenSteps,
}) => {
  const { isLight } = useTheme();
  // Main Calculus Mode
  const [calculusDimension, setCalculusDimension] = useState<'1d' | '2d' | '3d'>('1d');

  // 1D Subtabs
  const [subTab1D, setSubTab1D] = useState<'derivative' | 'integral' | 'limit'>('derivative');

  // 1D State
  const [diffInput, setDiffInput] = useState('x^3 * sin(x)');
  const [diffOrder, setDiffOrder] = useState<number>(1);
  const [diffVariable, setDiffVariable] = useState('x');
  const [diffResult, setDiffResult] = useState<{ result: string; latex?: string; steps: StepItem[] } | null>(null);

  const [intInput, setIntInput] = useState('x^2 - 4');
  const [isDefinite, setIsDefinite] = useState(false);
  const [limitA, setLimitA] = useState('0');
  const [limitB, setLimitB] = useState('3');
  const [intResult, setIntResult] = useState<{ result: string; latex?: string; steps: StepItem[] } | null>(null);

  const [limitInput, setLimitInput] = useState('sin(x) / x');
  const [approachingVal, setApproachingVal] = useState('0');
  const [limitDirection, setLimitDirection] = useState<'both' | 'left' | 'right'>('both');
  const [limitResult, setLimitResult] = useState<{ result: string; latex?: string; steps: StepItem[] } | null>(null);

  // 2D State
  const [subTab2D, setSubTab2D] = useState<'gradient' | 'tangent' | 'hessian' | 'double_integral' | 'vector_field'>('gradient');
  const [func2DInput, setFunc2DInput] = useState('x^2 - y^2');
  const [point2D, setPoint2D] = useState<{ x: number; y: number }>({ x: 1, y: 1 });
  const [dir2D, setDir2D] = useState<{ x: number; y: number }>({ x: 1, y: 0 });
  const [bounds2DX, setBounds2DX] = useState<{ min: number; max: number }>({ min: 0, max: 2 });
  const [bounds2DY, setBounds2DY] = useState<{ min: number; max: number }>({ min: 0, max: 2 });
  const [vector2DP, setVector2DP] = useState('-y');
  const [vector2DQ, setVector2DQ] = useState('x');
  const [result2D, setResult2D] = useState<MultivariableResult | null>(null);

  // 3D State
  const [subTab3D, setSubTab3D] = useState<'surface' | 'partials' | 'vector3d' | 'triple_integral'>('surface');
  const [surface3DInput, setSurface3DInput] = useState('sin(x) * cos(y)');
  const [point3D, setPoint3D] = useState<{ x: number; y: number; z: number }>({ x: 1, y: 1, z: 0 });
  const [field3DP, setField3DP] = useState('2*x');
  const [field3DQ, setField3DQ] = useState('3*y');
  const [field3DR, setField3DR] = useState('-z');
  const [bounds3DX, setBounds3DX] = useState<{ min: number; max: number }>({ min: -1, max: 1 });
  const [bounds3DY, setBounds3DY] = useState<{ min: number; max: number }>({ min: -1, max: 1 });
  const [bounds3DZ, setBounds3DZ] = useState<{ min: number; max: number }>({ min: -1, max: 1 });
  const [result3D, setResult3D] = useState<MultivariableResult | null>(null);

  // Loading indicator for Calculus calculations
  const [isCalculating, setIsCalculating] = useState(false);
  const [calcMessage, setCalcMessage] = useState('Evaluating calculus operation...');

  // 1D Handlers
  const handleDifferentiate = () => {
    if (!diffInput.trim()) return;
    setIsCalculating(true);
    setCalcMessage(`Computing ${diffOrder === 1 ? 'first' : diffOrder === 2 ? 'second' : `${diffOrder}th`} derivative with respect to ${diffVariable}...`);
    setTimeout(() => {
      try {
        const res = differentiateExpr(diffInput, diffVariable, diffOrder);
        setDiffResult(res);
        onAddHistory({
          expression: `d^${diffOrder}/d${diffVariable}^${diffOrder} (${diffInput})`,
          result: res.result,
          latex: res.latex,
          category: 'calculus',
          steps: res.steps,
        });
      } finally {
        setIsCalculating(false);
      }
    }, 300);
  };

  const handleIntegrate = () => {
    if (!intInput.trim()) return;
    setIsCalculating(true);
    setCalcMessage(isDefinite ? 'Evaluating definite integral via fundamental theorem...' : 'Finding symbolic antiderivative & integration constant...');
    setTimeout(() => {
      try {
        if (isDefinite) {
          const a = parseFloat(limitA) || 0;
          const b = parseFloat(limitB) || 0;
          const res = integrateDefinite(intInput, a, b);
          setIntResult({
            result: res.text,
            latex: res.latex,
            steps: res.steps,
          });
          onAddHistory({
            expression: `∫[${a}, ${b}] (${intInput}) dx`,
            result: res.text,
            latex: res.latex,
            category: 'calculus',
            steps: res.steps,
          });
        } else {
          const res = integrateIndefinite(intInput);
          setIntResult(res);
          onAddHistory({
            expression: `∫ (${intInput}) dx`,
            result: res.result,
            latex: res.latex,
            category: 'calculus',
            steps: res.steps,
          });
        }
      } finally {
        setIsCalculating(false);
      }
    }, 300);
  };

  const handleLimit = () => {
    if (!limitInput.trim()) return;
    setIsCalculating(true);
    setCalcMessage(`Evaluating limit as ${diffVariable || 'x'} approaches ${approachingVal}...`);
    setTimeout(() => {
      try {
        const res = evaluateLimit(limitInput, approachingVal, limitDirection);
        setLimitResult(res);
        onAddHistory({
          expression: `lim(x -> ${approachingVal}) (${limitInput})`,
          result: res.result,
          latex: res.latex,
          category: 'calculus',
          steps: res.steps,
        });
      } finally {
        setIsCalculating(false);
      }
    }, 300);
  };

  // 2D Handlers
  const handleCompute2D = () => {
    setIsCalculating(true);
    setCalcMessage(`Computing multivariable 2D ${subTab2D} analysis...`);
    setTimeout(() => {
      try {
        let res: MultivariableResult;
        switch (subTab2D) {
          case 'gradient':
            res = computeGradient2D(func2DInput, point2D.x, point2D.y, dir2D.x, dir2D.y);
            break;
          case 'tangent':
            res = computeTangentPlane2D(func2DInput, point2D.x, point2D.y);
            break;
          case 'hessian':
            res = classifyCriticalPoint2D(func2DInput, point2D.x, point2D.y);
            break;
          case 'double_integral':
            res = computeDoubleIntegral2D(
              func2DInput,
              bounds2DX.min,
              bounds2DX.max,
              bounds2DY.min,
              bounds2DY.max
            );
            break;
          case 'vector_field':
            res = computeVectorCalculus2D(vector2DP, vector2DQ);
            break;
        }
        setResult2D(res);
        onAddHistory({
          expression: `2D Calculus [${subTab2D}]: ${func2DInput}`,
          result: res.result,
          latex: res.latex,
          category: 'calculus',
          steps: res.steps,
        });
      } finally {
        setIsCalculating(false);
      }
    }, 300);
  };

  // 3D Handlers
  const handleCompute3D = () => {
    setIsCalculating(true);
    setCalcMessage(`Computing 3D ${subTab3D} vector field & surface geometry...`);
    setTimeout(() => {
      try {
        let res: MultivariableResult;
        switch (subTab3D) {
          case 'surface':
            res = computeTangentPlane2D(surface3DInput, point3D.x, point3D.y);
            break;
          case 'partials':
            res = computePartialDerivatives3D(surface3DInput);
            break;
          case 'vector3d':
            res = computeVectorCalculus3D(field3DP, field3DQ, field3DR);
            break;
          case 'triple_integral':
            res = computeTripleIntegral3D(
              surface3DInput,
              bounds3DX.min,
              bounds3DX.max,
              bounds3DY.min,
              bounds3DY.max,
              bounds3DZ.min,
              bounds3DZ.max
            );
            break;
        }
        setResult3D(res);
        onAddHistory({
          expression: `3D Calculus [${subTab3D}]: ${surface3DInput}`,
          result: res.result,
          latex: res.latex,
          category: 'calculus',
          steps: res.steps,
        });
      } finally {
        setIsCalculating(false);
      }
    }, 300);
  };

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6 space-y-6">
      {/* Dimension Selector: 1D, 2D, 3D */}
      <div className={`flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border p-2 sm:p-3 transition-colors ${
        isLight ? 'border-slate-200 bg-white text-slate-800 shadow-xs' : 'border-slate-800 bg-slate-900/90 text-white'
      }`}>
        <div className="flex items-center gap-2">
          <div className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
            isLight ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
          }`}>
            <Layers className="h-4 w-4" />
          </div>
          <div>
            <span className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-slate-900' : 'text-white'}`}>Calculus Engine</span>
            <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Single-Variable, Multivariable & 3D Vector Calculus</p>
          </div>
        </div>

        <div className={`flex w-full sm:w-auto rounded-xl border p-1 ${
          isLight ? 'border-slate-200 bg-slate-100' : 'border-slate-800 bg-slate-950'
        }`}>
          <button
            id="tab-1d-calculus"
            onClick={() => setCalculusDimension('1d')}
            className={`flex-1 sm:flex-none rounded-lg px-4 py-1.5 text-xs font-bold transition ${
              calculusDimension === '1d'
                ? isLight ? 'bg-blue-600 text-white shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            1D Calculus
          </button>
          <button
            id="tab-2d-calculus"
            onClick={() => setCalculusDimension('2d')}
            className={`flex-1 sm:flex-none rounded-lg px-4 py-1.5 text-xs font-bold transition ${
              calculusDimension === '2d'
                ? isLight ? 'bg-blue-600 text-white shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            2D Multivariable
          </button>
          <button
            id="tab-3d-calculus"
            onClick={() => setCalculusDimension('3d')}
            className={`flex-1 sm:flex-none rounded-lg px-4 py-1.5 text-xs font-bold transition ${
              calculusDimension === '3d'
                ? isLight ? 'bg-blue-600 text-white shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            3D Calculus & Surfaces
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 1D CALCULUS SECTION */}
      {/* ===================================================================== */}
      {calculusDimension === '1d' && (
        <div className="space-y-6">
          <div className="flex rounded-xl border border-slate-800 bg-slate-900 p-1">
            <button
              onClick={() => setSubTab1D('derivative')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                subTab1D === 'derivative'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Differentiation (d/dx)
            </button>
            <button
              onClick={() => setSubTab1D('integral')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                subTab1D === 'integral'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Integration (∫ dx)
            </button>
            <button
              onClick={() => setSubTab1D('limit')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                subTab1D === 'limit'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Limits & L'Hôpital (lim)
            </button>
          </div>

          {/* 1D Differentiation */}
          {subTab1D === 'derivative' && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-100">Symbolic & Numerical Derivatives</h3>
                <span className="rounded-md bg-indigo-500/10 px-2 py-0.5 text-xs text-indigo-400 border border-indigo-500/20">
                  Power, Product, Quotient, Chain Rules
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Function f(x)
                  </label>
                  <input
                    type="text"
                    value={diffInput}
                    onChange={e => setDiffInput(e.target.value)}
                    placeholder="e.g. x^3, sin(x), e^x, (x^2+1)/(x-1)"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-base text-slate-100 focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                  <div className="flex items-center gap-2">
                    <span>Order:</span>
                    {[1, 2, 3].map(ord => (
                      <button
                        key={ord}
                        onClick={() => setDiffOrder(ord)}
                        className={`rounded-md px-2.5 py-1 text-xs font-bold transition ${
                          diffOrder === ord
                            ? 'bg-indigo-600 text-white'
                            : 'border border-slate-800 bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {ord === 1 ? "1st (f')" : ord === 2 ? "2nd (f'')" : "3rd (f''')"}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <span>Variable:</span>
                    <input
                      type="text"
                      value={diffVariable}
                      onChange={e => setDiffVariable(e.target.value)}
                      className="w-12 rounded-md border border-slate-800 bg-slate-950 px-2 py-1 font-mono text-center text-xs text-slate-200"
                    />
                  </div>
                </div>

                <button
                  id="compute-derivative-btn"
                  onClick={handleDifferentiate}
                  disabled={isCalculating}
                  className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-500 disabled:opacity-60 transition"
                >
                  {isCalculating ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin text-white" />
                      <span>Differentiating...</span>
                    </>
                  ) : (
                    <>
                      <span>Compute Derivative</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>

              {/* Progress skeleton */}
              {isCalculating && (
                <ComputationProgress
                  variant="calculus"
                  title="Symbolic Differentiation Engine"
                  message={calcMessage}
                />
              )}

              {!isCalculating && diffResult && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Derivative Result
                      </span>
                      <CopyLatexButton
                        latex={diffResult.latex || diffResult.result}
                        fallbackText={diffResult.result}
                        size="xs"
                        variant="pill"
                      />
                    </div>
                    <button
                      onClick={() =>
                        onOpenSteps(
                          `Derivative of ${diffInput}`,
                          `\\frac{d^{${diffOrder}}}{d${diffVariable}^{${diffOrder}}}\\left(${diffInput}\\right)`,
                          diffResult.result,
                          diffResult.steps,
                          'Calculus - Derivatives'
                        )
                      }
                      className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>View Step-by-Step Working</span>
                    </button>
                  </div>

                  <div className="rounded-lg bg-slate-900 p-4 text-xl font-bold text-emerald-400 overflow-x-auto">
                    <MathView math={diffResult.latex || diffResult.result} />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 1D Integration */}
          {subTab1D === 'integral' && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-100">Indefinite & Definite Integrals</h3>
                <div className="flex items-center gap-2 text-xs">
                  <span className={!isDefinite ? 'text-indigo-400 font-bold' : 'text-slate-500'}>
                    Indefinite (+C)
                  </span>
                  <input
                    type="checkbox"
                    checked={isDefinite}
                    onChange={e => setIsDefinite(e.target.checked)}
                    className="h-4 w-4 rounded-sm border-slate-700 text-indigo-600"
                  />
                  <span className={isDefinite ? 'text-indigo-400 font-bold' : 'text-slate-500'}>
                    Definite [a, b]
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Integrand f(x)
                  </label>
                  <input
                    type="text"
                    value={intInput}
                    onChange={e => setIntInput(e.target.value)}
                    placeholder="e.g. x^2, sin(x), e^x, 1/x"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-base text-slate-100 focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>

                {isDefinite && (
                  <div className="flex items-center gap-4 text-xs text-slate-300">
                    <span>Lower Limit a:</span>
                    <input
                      type="number"
                      value={limitA}
                      onChange={e => setLimitA(e.target.value)}
                      className="w-20 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 font-mono text-xs"
                    />
                    <span>Upper Limit b:</span>
                    <input
                      type="number"
                      value={limitB}
                      onChange={e => setLimitB(e.target.value)}
                      className="w-20 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 font-mono text-xs"
                    />
                  </div>
                )}

                <button
                  id="compute-integral-btn"
                  onClick={handleIntegrate}
                  disabled={isCalculating}
                  className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-500 disabled:opacity-60 transition"
                >
                  {isCalculating ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin text-white" />
                      <span>Integrating...</span>
                    </>
                  ) : (
                    <>
                      <span>Compute Integral</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>

              {/* Progress skeleton */}
              {isCalculating && (
                <ComputationProgress
                  variant="calculus"
                  title="Symbolic & Numerical Integration Engine"
                  message={calcMessage}
                />
              )}

              {!isCalculating && intResult && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Integrated Result
                      </span>
                      <CopyLatexButton
                        latex={intResult.latex || intResult.result}
                        fallbackText={intResult.result}
                        size="xs"
                        variant="pill"
                      />
                    </div>
                    <button
                      onClick={() =>
                        onOpenSteps(
                          `Integral of ${intInput}`,
                          isDefinite
                            ? `\\int_{${limitA}}^{${limitB}} \\left(${intInput}\\right) dx`
                            : `\\int \\left(${intInput}\\right) dx`,
                          intResult.result,
                          intResult.steps,
                          'Calculus - Integration'
                        )
                      }
                      className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>View Step-by-Step Working</span>
                    </button>
                  </div>

                  <div className="rounded-lg bg-slate-900 p-4 text-xl font-bold text-emerald-400 overflow-x-auto">
                    <MathView math={intResult.latex || intResult.result} />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 1D Limits */}
          {subTab1D === 'limit' && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-100">Limits & L'Hôpital's Rule</h3>
                <span className="rounded-md bg-cyan-500/10 px-2 py-0.5 text-xs text-cyan-400 border border-cyan-500/20">
                  0/0 & ∞/∞ Indeterminate Forms
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Expression f(x)
                  </label>
                  <input
                    type="text"
                    value={limitInput}
                    onChange={e => setLimitInput(e.target.value)}
                    placeholder="e.g. sin(x)/x, (x^2-4)/(x-2), (1+1/x)^x"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-base text-slate-100 focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <span>x Approaches (a):</span>
                    <input
                      type="text"
                      value={approachingVal}
                      onChange={e => setApproachingVal(e.target.value)}
                      placeholder="0 or inf"
                      className="w-24 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 font-mono text-xs"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <span>Direction:</span>
                    <button
                      onClick={() => setLimitDirection('both')}
                      className={`rounded-md px-2 py-1 text-xs font-medium transition ${
                        limitDirection === 'both' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      Two-sided
                    </button>
                    <button
                      onClick={() => setLimitDirection('left')}
                      className={`rounded-md px-2 py-1 text-xs font-medium transition ${
                        limitDirection === 'left' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      Left (a⁻)
                    </button>
                    <button
                      onClick={() => setLimitDirection('right')}
                      className={`rounded-md px-2 py-1 text-xs font-medium transition ${
                        limitDirection === 'right' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      Right (a⁺)
                    </button>
                  </div>
                </div>

                <button
                  id="compute-limit-btn"
                  onClick={handleLimit}
                  disabled={isCalculating}
                  className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-500 disabled:opacity-60 transition"
                >
                  {isCalculating ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin text-white" />
                      <span>Evaluating Limit...</span>
                    </>
                  ) : (
                    <>
                      <span>Evaluate Limit</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>

              {/* Progress skeleton */}
              {isCalculating && (
                <ComputationProgress
                  variant="calculus"
                  title="Limit & Asymptotic Engine"
                  message={calcMessage}
                />
              )}

              {!isCalculating && limitResult && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Evaluated Limit
                      </span>
                      <CopyLatexButton
                        latex={limitResult.latex || limitResult.result}
                        fallbackText={limitResult.result}
                        size="xs"
                        variant="pill"
                      />
                    </div>
                    <button
                      onClick={() =>
                        onOpenSteps(
                          `Limit of ${limitInput}`,
                          `\\lim_{x \\to ${approachingVal}} \\left(${limitInput}\\right)`,
                          limitResult.result,
                          limitResult.steps,
                          'Calculus - Limits & L’Hôpital'
                        )
                      }
                      className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>View Step-by-Step Working</span>
                    </button>
                  </div>

                  <div className="rounded-lg bg-slate-900 p-4 text-xl font-bold text-emerald-400 overflow-x-auto">
                    <MathView math={limitResult.latex || limitResult.result} />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* 2D MULTIVARIABLE CALCULUS SECTION */}
      {/* ===================================================================== */}
      {calculusDimension === '2d' && (
        <div className="space-y-6">
          {/* Subtabs for 2D */}
          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1">
            {[
              { id: 'gradient', label: 'Gradient ∇f & Partials' },
              { id: 'tangent', label: 'Tangent Plane & Linearization' },
              { id: 'hessian', label: 'Critical Points & Hessian' },
              { id: 'double_integral', label: 'Double Integral ∬ dA' },
              { id: 'vector_field', label: 'Vector Field (Div & Curl)' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setSubTab2D(tab.id as any)}
                className={`flex-1 min-w-[140px] rounded-lg py-2 text-xs font-semibold transition ${
                  subTab2D === tab.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Controls & Computation */}
            <div className={`lg:col-span-6 rounded-2xl border p-5 space-y-5 transition-colors ${
              isLight ? 'border-slate-200 bg-white text-slate-800 shadow-xs' : 'border-slate-800 bg-slate-900/60 text-slate-100'
            }`}>
              <div className="flex items-center justify-between">
                <h3 className={`text-sm font-bold flex items-center gap-2 ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
                  <Compass className={`h-4 w-4 ${isLight ? 'text-blue-600' : 'text-indigo-400'}`} />
                  <span>2D Function & Parameters</span>
                </h3>
                <span className={`rounded-md px-2 py-0.5 text-[11px] font-mono border ${
                  isLight ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                }`}>
                  f(x, y)
                </span>
              </div>

              {subTab2D !== 'vector_field' ? (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Multivariable Function f(x, y)
                  </label>
                  <input
                    type="text"
                    value={func2DInput}
                    onChange={e => setFunc2DInput(e.target.value)}
                    placeholder="e.g. x^2 - y^2, sin(x)*cos(y), x*y / (x^2+y^2+1)"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-sm text-slate-100 focus:border-indigo-500 focus:outline-hidden"
                  />
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {['x^2 - y^2', 'sin(x)*cos(y)', 'x^2 + y^2', 'x^3 - 3*x*y^2', 'exp(-x^2-y^2)'].map(preset => (
                      <button
                        key={preset}
                        onClick={() => setFunc2DInput(preset)}
                        className="rounded-md border border-slate-800 bg-slate-950/70 px-2 py-0.5 text-[10px] text-slate-400 hover:text-slate-200 hover:border-slate-700"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                      P(x, y) [Horizontal Component i]
                    </label>
                    <input
                      type="text"
                      value={vector2DP}
                      onChange={e => setVector2DP(e.target.value)}
                      placeholder="e.g. -y, 2*x, x*y"
                      className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 font-mono text-sm text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                      Q(x, y) [Vertical Component j]
                    </label>
                    <input
                      type="text"
                      value={vector2DQ}
                      onChange={e => setVector2DQ(e.target.value)}
                      placeholder="e.g. x, 2*y, x^2 - y^2"
                      className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 font-mono text-sm text-slate-100"
                    />
                  </div>
                </div>
              )}

              {/* Point Coordinates (x0, y0) */}
              {(subTab2D === 'gradient' || subTab2D === 'tangent' || subTab2D === 'hessian') && (
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-3">
                  <div className="text-xs font-bold text-slate-300">Point of Evaluation (x₀, y₀):</div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-mono text-slate-400">x₀:</span>
                      <input
                        type="number"
                        step="0.1"
                        value={point2D.x}
                        onChange={e => setPoint2D({ ...point2D, x: parseFloat(e.target.value) || 0 })}
                        className="w-20 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-xs text-white"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-mono text-slate-400">y₀:</span>
                      <input
                        type="number"
                        step="0.1"
                        value={point2D.y}
                        onChange={e => setPoint2D({ ...point2D, y: parseFloat(e.target.value) || 0 })}
                        className="w-20 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-xs text-white"
                      />
                    </div>
                  </div>

                  {subTab2D === 'gradient' && (
                    <div className="pt-2 border-t border-slate-800/80">
                      <span className="text-xs text-slate-400">Direction Vector u = &lt;u_x, u_y&gt;:</span>
                      <div className="mt-1.5 flex items-center gap-3">
                        <input
                          type="number"
                          step="0.1"
                          value={dir2D.x}
                          onChange={e => setDir2D({ ...dir2D, x: parseFloat(e.target.value) || 0 })}
                          className="w-16 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-xs text-white"
                        />
                        <input
                          type="number"
                          step="0.1"
                          value={dir2D.y}
                          onChange={e => setDir2D({ ...dir2D, y: parseFloat(e.target.value) || 0 })}
                          className="w-16 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-xs text-white"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Double Integral Bounds */}
              {subTab2D === 'double_integral' && (
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-3">
                  <div className="text-xs font-bold text-slate-300">Integration Domain R: [x_min, x_max] × [y_min, y_max]</div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400">x Bounds:</span>
                      <div className="mt-1 flex items-center gap-1.5">
                        <input
                          type="number"
                          value={bounds2DX.min}
                          onChange={e => setBounds2DX({ ...bounds2DX, min: parseFloat(e.target.value) || 0 })}
                          className="w-full rounded-md border border-slate-800 bg-slate-900 p-1 font-mono text-xs text-center"
                        />
                        <span className="text-slate-500">to</span>
                        <input
                          type="number"
                          value={bounds2DX.max}
                          onChange={e => setBounds2DX({ ...bounds2DX, max: parseFloat(e.target.value) || 0 })}
                          className="w-full rounded-md border border-slate-800 bg-slate-900 p-1 font-mono text-xs text-center"
                        />
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">y Bounds:</span>
                      <div className="mt-1 flex items-center gap-1.5">
                        <input
                          type="number"
                          value={bounds2DY.min}
                          onChange={e => setBounds2DY({ ...bounds2DY, min: parseFloat(e.target.value) || 0 })}
                          className="w-full rounded-md border border-slate-800 bg-slate-900 p-1 font-mono text-xs text-center"
                        />
                        <span className="text-slate-500">to</span>
                        <input
                          type="number"
                          value={bounds2DY.max}
                          onChange={e => setBounds2DY({ ...bounds2DY, max: parseFloat(e.target.value) || 0 })}
                          className="w-full rounded-md border border-slate-800 bg-slate-900 p-1 font-mono text-xs text-center"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <button
                id="compute-2d-calculus-btn"
                onClick={handleCompute2D}
                disabled={isCalculating}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-500 disabled:opacity-60 transition"
              >
                {isCalculating ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin text-white" />
                    <span>Calculating 2D Solution...</span>
                  </>
                ) : (
                  <>
                    <span>Calculate 2D Multivariable Solution</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              {isCalculating && (
                <ComputationProgress
                  variant="calculus"
                  title="2D Multivariable Engine"
                  message={calcMessage}
                />
              )}

              {!isCalculating && result2D && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-slate-300">{result2D.title}</span>
                      <CopyLatexButton
                        latex={result2D.latex || result2D.result}
                        fallbackText={result2D.result}
                        size="xs"
                        variant="pill"
                      />
                    </div>
                    <button
                      onClick={() =>
                        onOpenSteps(
                          result2D.title,
                          result2D.latex || result2D.result,
                          result2D.result,
                          result2D.steps,
                          '2D Multivariable Calculus'
                        )
                      }
                      className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>View Steps</span>
                    </button>
                  </div>
                  <div className="rounded-lg bg-slate-900 p-3 text-emerald-400 overflow-x-auto text-sm font-bold">
                    <MathView math={result2D.latex || result2D.result} />
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Interactive 2D Visualizer */}
            <div className="lg:col-span-6">
              <Calculus2DVisualizer
                expression={func2DInput}
                selectedPoint={point2D}
                onSelectPoint={setPoint2D}
                vectorMode={subTab2D === 'vector_field'}
                pExpression={vector2DP}
                qExpression={vector2DQ}
                directionalVector={dir2D}
              />
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 3D CALCULUS SECTION */}
      {/* ===================================================================== */}
      {calculusDimension === '3d' && (
        <div className="space-y-6">
          {/* Subtabs for 3D */}
          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1">
            {[
              { id: 'surface', label: '3D Surface & Tangent Plane' },
              { id: 'partials', label: '3D Partials & Laplacian ∇²' },
              { id: 'vector3d', label: '3D Vector Field (Div & Curl)' },
              { id: 'triple_integral', label: 'Triple Integral ∭ dV' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setSubTab3D(tab.id as any)}
                className={`flex-1 min-w-[140px] rounded-lg py-2 text-xs font-semibold transition ${
                  subTab3D === tab.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: 3D Function Inputs & Controls */}
            <div className={`lg:col-span-6 rounded-2xl border p-5 space-y-5 transition-colors ${
              isLight ? 'border-slate-200 bg-white text-slate-800 shadow-xs' : 'border-slate-800 bg-slate-900/60 text-slate-100'
            }`}>
              <div className="flex items-center justify-between">
                <h3 className={`text-sm font-bold flex items-center gap-2 ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
                  <Box className={`h-4 w-4 ${isLight ? 'text-blue-600' : 'text-cyan-400'}`} />
                  <span>3D Mathematical Formulation</span>
                </h3>
                <span className={`rounded-md px-2 py-0.5 text-[11px] font-mono border ${
                  isLight ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                }`}>
                  {subTab3D === 'vector3d' ? 'F(x,y,z)' : 'z = f(x, y)'}
                </span>
              </div>

              {subTab3D !== 'vector3d' ? (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Surface Function z = f(x, y)
                  </label>
                  <input
                    type="text"
                    value={surface3DInput}
                    onChange={e => setSurface3DInput(e.target.value)}
                    placeholder="e.g. sin(x)*cos(y), x^2 - y^2, exp(-x^2-y^2)"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-sm text-slate-100 focus:border-cyan-500 focus:outline-hidden"
                  />
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {['sin(x)*cos(y)', 'x^2 - y^2', 'cos(x^2 + y^2)', 'x*y', '2 - (x^2 + y^2)'].map(preset => (
                      <button
                        key={preset}
                        onClick={() => setSurface3DInput(preset)}
                        className="rounded-md border border-slate-800 bg-slate-950/70 px-2 py-0.5 text-[10px] text-slate-400 hover:text-cyan-300 hover:border-cyan-800"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      P(x, y, z) [i component]
                    </label>
                    <input
                      type="text"
                      value={field3DP}
                      onChange={e => setField3DP(e.target.value)}
                      className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2 font-mono text-xs text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Q(x, y, z) [j component]
                    </label>
                    <input
                      type="text"
                      value={field3DQ}
                      onChange={e => setField3DQ(e.target.value)}
                      className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2 font-mono text-xs text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      R(x, y, z) [k component]
                    </label>
                    <input
                      type="text"
                      value={field3DR}
                      onChange={e => setField3DR(e.target.value)}
                      className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2 font-mono text-xs text-slate-100"
                    />
                  </div>
                </div>
              )}

              {/* Point Coordinates (x0, y0) for 3D Tangency */}
              {subTab3D === 'surface' && (
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-2">
                  <div className="text-xs font-bold text-slate-300">Point of Tangency (x₀, y₀):</div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-mono text-slate-400">x₀:</span>
                      <input
                        type="number"
                        step="0.1"
                        value={point3D.x}
                        onChange={e => setPoint3D({ ...point3D, x: parseFloat(e.target.value) || 0 })}
                        className="w-20 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-xs text-white"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-mono text-slate-400">y₀:</span>
                      <input
                        type="number"
                        step="0.1"
                        value={point3D.y}
                        onChange={e => setPoint3D({ ...point3D, y: parseFloat(e.target.value) || 0 })}
                        className="w-20 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-xs text-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 3D Triple Integral Domain Bounds */}
              {subTab3D === 'triple_integral' && (
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-2 text-xs">
                  <div className="font-bold text-slate-300">3D Cartesian Box Bounds:</div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <span className="text-slate-400">x: [min, max]</span>
                      <div className="mt-1 flex gap-1">
                        <input
                          type="number"
                          value={bounds3DX.min}
                          onChange={e => setBounds3DX({ ...bounds3DX, min: parseFloat(e.target.value) || 0 })}
                          className="w-full rounded bg-slate-900 p-1 text-center font-mono"
                        />
                        <input
                          type="number"
                          value={bounds3DX.max}
                          onChange={e => setBounds3DX({ ...bounds3DX, max: parseFloat(e.target.value) || 0 })}
                          className="w-full rounded bg-slate-900 p-1 text-center font-mono"
                        />
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">y: [min, max]</span>
                      <div className="mt-1 flex gap-1">
                        <input
                          type="number"
                          value={bounds3DY.min}
                          onChange={e => setBounds3DY({ ...bounds3DY, min: parseFloat(e.target.value) || 0 })}
                          className="w-full rounded bg-slate-900 p-1 text-center font-mono"
                        />
                        <input
                          type="number"
                          value={bounds3DY.max}
                          onChange={e => setBounds3DY({ ...bounds3DY, max: parseFloat(e.target.value) || 0 })}
                          className="w-full rounded bg-slate-900 p-1 text-center font-mono"
                        />
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">z: [min, max]</span>
                      <div className="mt-1 flex gap-1">
                        <input
                          type="number"
                          value={bounds3DZ.min}
                          onChange={e => setBounds3DZ({ ...bounds3DZ, min: parseFloat(e.target.value) || 0 })}
                          className="w-full rounded bg-slate-900 p-1 text-center font-mono"
                        />
                        <input
                          type="number"
                          value={bounds3DZ.max}
                          onChange={e => setBounds3DZ({ ...bounds3DZ, max: parseFloat(e.target.value) || 0 })}
                          className="w-full rounded bg-slate-900 p-1 text-center font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <button
                id="compute-3d-calculus-btn"
                onClick={handleCompute3D}
                disabled={isCalculating}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-cyan-600/30 hover:bg-cyan-500 disabled:opacity-60 transition"
              >
                {isCalculating ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin text-white" />
                    <span>Computing 3D Geometry...</span>
                  </>
                ) : (
                  <>
                    <span>Calculate 3D Calculus Solution</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              {isCalculating && (
                <ComputationProgress
                  variant="calculus"
                  title="3D Calculus & Field Engine"
                  message={calcMessage}
                />
              )}

              {!isCalculating && result3D && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-slate-300">{result3D.title}</span>
                      <CopyLatexButton
                        latex={result3D.latex || result3D.result}
                        fallbackText={result3D.result}
                        size="xs"
                        variant="pill"
                      />
                    </div>
                    <button
                      onClick={() =>
                        onOpenSteps(
                          result3D.title,
                          result3D.latex || result3D.result,
                          result3D.result,
                          result3D.steps,
                          '3D Multivariable Calculus'
                        )
                      }
                      className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 transition"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>View Steps</span>
                    </button>
                  </div>
                  <div className="rounded-lg bg-slate-900 p-3 text-cyan-300 overflow-x-auto text-sm font-bold">
                    <MathView math={result3D.latex || result3D.result} />
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Interactive 3D Orbit Surface Visualizer */}
            <div className="lg:col-span-6">
              <Calculus3DVisualizer
                expression={surface3DInput}
                probePoint={{ x: point3D.x, y: point3D.y }}
                onSelectPoint={pt => setPoint3D(prev => ({ ...prev, x: pt.x, y: pt.y }))}
                showTangentPlane={subTab3D === 'surface'}
                vectorMode={subTab3D === 'vector3d'}
                field3D={{ p: field3DP, q: field3DQ, r: field3DR }}
                onExpressionChange={setSurface3DInput}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
