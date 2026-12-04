import React, { useState } from 'react';
import { solveNewtonRaphson, solveBisection } from '../engine/equationSolver';
import { StepItem, HistoryItem } from '../types/math';
import { MathView } from './MathView';
import { CopyLatexButton } from './CopyLatexButton';
import { ComputationProgress } from './ComputationProgress';
import { Binary, ArrowRight, FileText, CheckCircle2, RefreshCw } from 'lucide-react';

interface NumericalTabProps {
  onAddHistory: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => void;
  onOpenSteps: (title: string, expression: string, result: string, steps: StepItem[], topic?: string) => void;
}

export const NumericalTab: React.FC<NumericalTabProps> = ({
  onAddHistory,
  onOpenSteps,
}) => {
  const [method, setMethod] = useState<'newton' | 'bisection'>('newton');

  // Inputs
  const [expression, setExpression] = useState('cos(x) - x');
  const [initialGuess, setInitialGuess] = useState('1');
  const [bracketA, setBracketA] = useState('0');
  const [bracketB, setBracketB] = useState('2');
  const [tolerance, setTolerance] = useState('1e-6');
  const [maxIter, setMaxIter] = useState(25);

  // Loading & Result
  const [isCalculating, setIsCalculating] = useState(false);
  const [solution, setSolution] = useState<any>(null);

  const handleSolve = () => {
    if (!expression.trim()) return;
    setIsCalculating(true);
    const tol = parseFloat(tolerance) || 1e-6;

    setTimeout(() => {
      try {
        if (method === 'newton') {
          const x0 = parseFloat(initialGuess) || 0;
          const res = solveNewtonRaphson(expression, x0, tol, maxIter);
          setSolution(res);
          if (res.root !== null) {
            onAddHistory({
              expression: `Newton-Raphson: ${expression} = 0, x₀ = ${x0}`,
              result: `Root ≈ ${res.root}`,
              latex: `x^* \\approx ${res.root}`,
              category: 'numerical',
              steps: res.steps,
            });
          }
        } else {
          const a = parseFloat(bracketA) || 0;
          const b = parseFloat(bracketB) || 1;
          const res = solveBisection(expression, a, b, tol, maxIter);
          setSolution(res);
          if (res.root !== null) {
            onAddHistory({
              expression: `Bisection: ${expression} = 0 on [${a}, ${b}]`,
              result: `Root ≈ ${res.root}`,
              latex: `x^* \\approx ${res.root}`,
              category: 'numerical',
              steps: res.steps,
            });
          }
        }
      } finally {
        setIsCalculating(false);
      }
    }, 350);
  };

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <Binary className="h-5 w-5 text-indigo-400" />
            <span>Numerical Root Finding Methods</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Newton-Raphson tangent iterations and Bisection interval-halving
          </p>
        </div>

        <div className="flex rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-xs font-semibold">
          <button
            onClick={() => setMethod('newton')}
            className={`rounded-md px-3 py-1.5 transition ${
              method === 'newton' ? 'bg-indigo-600 text-white' : 'text-slate-400'
            }`}
          >
            Newton-Raphson
          </button>
          <button
            onClick={() => setMethod('bisection')}
            className={`rounded-md px-3 py-1.5 transition ${
              method === 'bisection' ? 'bg-indigo-600 text-white' : 'text-slate-400'
            }`}
          >
            Bisection Method
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-5">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Function Equation f(x) = 0
          </label>
          <input
            type="text"
            value={expression}
            onChange={e => setExpression(e.target.value)}
            placeholder="e.g. cos(x) - x, x^3 - 2x - 5, e^(-x) - x"
            className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-base text-slate-100 focus:border-indigo-500 focus:outline-hidden"
          />
        </div>

        {/* Method-specific parameter inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          {method === 'newton' ? (
            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Initial Guess (x₀):
              </label>
              <input
                type="number"
                step="0.5"
                value={initialGuess}
                onChange={e => setInitialGuess(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono text-slate-100"
              />
            </div>
          ) : (
            <>
              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  Interval Start (a):
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={bracketA}
                  onChange={e => setBracketA(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  Interval End (b):
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={bracketB}
                  onChange={e => setBracketB(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono text-slate-100"
                />
              </div>
            </>
          )}

          <div>
            <label className="block font-semibold text-slate-300 mb-1">Tolerance (ε):</label>
            <input
              type="text"
              value={tolerance}
              onChange={e => setTolerance(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono text-slate-100"
            />
          </div>
        </div>

        <button
          id="run-numerical-solver-btn"
          onClick={handleSolve}
          disabled={isCalculating}
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-500 disabled:opacity-60 transition"
        >
          {isCalculating ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin text-white" />
              <span>Computing Iterations...</span>
            </>
          ) : (
            <>
              <span>Find Numerical Root</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>

      {/* Loading Skeleton / Progress Indicator */}
      {isCalculating && (
        <ComputationProgress
          variant="table"
          title={method === 'newton' ? 'Newton-Raphson Solver' : 'Bisection Interval Solver'}
          message={
            method === 'newton'
              ? 'Computing derivative tangent slopes and residual error steps...'
              : 'Subdividing intervals [a, b] & testing Bolzano sign criteria...'
          }
        />
      )}

      {/* Solution & Iterations */}
      {!isCalculating && solution && (
        <div className="rounded-2xl border border-slate-800 bg-slate-950/90 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-2">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                <span>
                  {solution.converged ? 'Converged to Root' : 'Failed to Converge'}
                </span>
              </div>
              {solution.root !== null && (
                <CopyLatexButton
                  latex={`x^* \\approx ${solution.root}`}
                  fallbackText={`x* ≈ ${solution.root}`}
                  size="xs"
                  variant="pill"
                />
              )}
            </div>
            {solution.steps && (
              <button
                onClick={() =>
                  onOpenSteps(
                    `${method === 'newton' ? 'Newton-Raphson' : 'Bisection'} Method`,
                    `f(x) = ${expression} = 0`,
                    solution.root !== null ? `Root ≈ ${solution.root}` : 'No root found',
                    solution.steps,
                    'Numerical Methods'
                  )
                }
                className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>View Full Step Derivations</span>
              </button>
            )}
          </div>

          <div className="text-2xl font-bold font-mono text-emerald-400">
            {solution.root !== null ? (
              <span>x* ≈ {solution.root}</span>
            ) : (
              <span className="text-red-400 text-lg">{solution.error}</span>
            )}
          </div>

          {/* Iterations Table */}
          {solution.iterations && solution.iterations.length > 0 && (
            <div className="overflow-x-auto pt-2">
              <table className="w-full text-left font-mono text-xs text-slate-300">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500">
                    <th className="py-2 px-3">Iter</th>
                    <th className="py-2 px-3">x_n</th>
                    <th className="py-2 px-3">f(x_n)</th>
                    <th className="py-2 px-3">Error / Step</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {solution.iterations.map((row: any) => (
                    <tr key={row.iteration} className="hover:bg-slate-900/40">
                      <td className="py-2 px-3 text-slate-500">{row.iteration}</td>
                      <td className="py-2 px-3 text-indigo-300 font-bold">{row.x}</td>
                      <td className="py-2 px-3 text-emerald-400">{row.fx}</td>
                      <td className="py-2 px-3 text-slate-400">{row.error}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
