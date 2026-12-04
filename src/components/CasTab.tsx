import React, { useState } from 'react';
import {
  expandExpr,
  factorExpr,
  polynomialDivision,
  PolynomialDivisionResult,
} from '../engine/casEngine';
import {
  solveLinearEquation,
  solveQuadratic,
  solveSystem2x2,
} from '../engine/equationSolver';
import { StepItem, HistoryItem } from '../types/math';
import { MathView } from './MathView';
import { CopyLatexButton } from './CopyLatexButton';
import {
  Cpu,
  Layers,
  Sparkles,
  ArrowRight,
  FileText,
  HelpCircle,
  Equal,
  AlertCircle,
  CheckCircle2,
  Table,
} from 'lucide-react';

interface CasTabProps {
  onAddHistory: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => void;
  onOpenSteps: (title: string, expression: string, result: string, steps: StepItem[], topic?: string) => void;
}

export const CasTab: React.FC<CasTabProps> = ({
  onAddHistory,
  onOpenSteps,
}) => {
  const [activeModule, setActiveModule] = useState<'expand' | 'factor' | 'polyDiv' | 'equation'>('expand');

  // CAS inputs & outputs
  const [casInput, setCasInput] = useState('(x + 2) * (x + 3)');
  const [casResult, setCasResult] = useState<{ result: string; latex?: string; steps: StepItem[] } | null>(null);

  // Polynomial Division inputs
  const [dividend, setDividend] = useState('x^3 - 2x^2 + x - 2');
  const [divisor, setDivisor] = useState('x - 2');
  const [divResult, setDivResult] = useState<PolynomialDivisionResult | null>(null);

  // Equation Solvers
  const [eqMode, setEqMode] = useState<'linear' | 'quadratic' | 'system'>('linear');
  const [linearEq, setLinearEq] = useState('2x + 5 = 15');
  const [linearRes, setLinearRes] = useState<{ result: number; text: string; latex: string; steps: StepItem[] } | null>(null);

  // Quadratic inputs: a, b, c
  const [quadA, setQuadA] = useState('1');
  const [quadB, setQuadB] = useState('-5');
  const [quadC, setQuadC] = useState('6');
  const [quadRes, setQuadRes] = useState<any>(null);

  // 2x2 System inputs
  const [sysA1, setSysA1] = useState('2');
  const [sysB1, setSysB1] = useState('1');
  const [sysC1, setSysC1] = useState('5');
  const [sysA2, setSysA2] = useState('1');
  const [sysB2, setSysB2] = useState('-1');
  const [sysC2, setSysC2] = useState('1');
  const [sysRes, setSysRes] = useState<any>(null);

  // Handle CAS Operations
  const handleRunCas = (type: 'expand' | 'factor') => {
    if (!casInput.trim()) return;

    let res: any = null;
    let label = '';
    if (type === 'expand') {
      res = expandExpr(casInput);
      label = `Expand ${casInput}`;
    } else if (type === 'factor') {
      res = factorExpr(casInput);
      label = `Factor ${casInput}`;
    }

    setCasResult(res);
    onAddHistory({
      expression: `${type}(${casInput})`,
      result: res.result,
      latex: res.latex,
      category: 'cas',
      steps: res.steps,
    });
  };

  // Run Poly division
  const handleRunPolyDiv = () => {
    if (!dividend.trim() || !divisor.trim()) return;
    const res = polynomialDivision(dividend, divisor);
    setDivResult(res);
    onAddHistory({
      expression: `(${dividend}) / (${divisor})`,
      result: res.isPossible
        ? `Q(x) = ${res.quotient}, R(x) = ${res.remainder}`
        : 'Division DNE',
      latex: res.isPossible ? `Q(x) = ${res.quotientLatex}` : '\\text{DNE}',
      category: 'cas',
      steps: res.steps,
    });
  };

  // Run linear equation
  const handleSolveLinear = () => {
    if (!linearEq.trim()) return;
    const res = solveLinearEquation(linearEq);
    setLinearRes(res);
    onAddHistory({
      expression: linearEq,
      result: res.text,
      latex: res.latex,
      category: 'solver',
      steps: res.steps,
    });
  };

  // Run quadratic
  const handleSolveQuad = () => {
    const a = parseFloat(quadA) || 1;
    const b = parseFloat(quadB) || 0;
    const c = parseFloat(quadC) || 0;
    const res = solveQuadratic(a, b, c);
    setQuadRes(res);
    const rootsText = res.roots.map(r => r.text).join(', ');
    onAddHistory({
      expression: `${a}x^2 + (${b})x + (${c}) = 0`,
      result: rootsText,
      latex: res.roots.map(r => r.latex).join(',\\; '),
      category: 'solver',
      steps: res.steps,
    });
  };

  // Run 2x2 system
  const handleSolveSystem = () => {
    const a1 = parseFloat(sysA1) || 1;
    const b1 = parseFloat(sysB1) || 1;
    const c1 = parseFloat(sysC1) || 0;
    const a2 = parseFloat(sysA2) || 1;
    const b2 = parseFloat(sysB2) || -1;
    const c2 = parseFloat(sysC2) || 0;

    const res = solveSystem2x2(a1, b1, c1, a2, b2, c2);
    setSysRes(res);
    const solText = `x = ${res.solutions.x}, y = ${res.solutions.y}`;
    onAddHistory({
      expression: `${a1}x + ${b1}y = ${c1}; ${a2}x + ${b2}y = ${c2}`,
      result: solText,
      latex: `x = ${res.solutions.x},\\; y = ${res.solutions.y}`,
      category: 'solver',
      steps: res.steps,
    });
  };

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6 space-y-6">
      {/* Module Selector */}
      <div className="flex flex-wrap rounded-xl border border-slate-800 bg-slate-900 p-1">
        <button
          onClick={() => {
            setActiveModule('expand');
            setCasInput('(x + 2) * (x + 3)');
          }}
          className={`flex-1 rounded-lg py-2 px-3 text-xs font-semibold transition ${
            activeModule === 'expand'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Expand
        </button>
        <button
          onClick={() => {
            setActiveModule('factor');
            setCasInput('x^2 - 5x + 6');
          }}
          className={`flex-1 rounded-lg py-2 px-3 text-xs font-semibold transition ${
            activeModule === 'factor'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Factorize
        </button>
        <button
          onClick={() => setActiveModule('polyDiv')}
          className={`flex-1 rounded-lg py-2 px-3 text-xs font-semibold transition ${
            activeModule === 'polyDiv'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Polynomial Division
        </button>
        <button
          onClick={() => setActiveModule('equation')}
          className={`flex-1 rounded-lg py-2 px-3 text-xs font-semibold transition ${
            activeModule === 'equation'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Equation Solver
        </button>
      </div>

      {/* CAS CORE (EXPAND / FACTOR) */}
      {(activeModule === 'expand' || activeModule === 'factor') && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-100 uppercase tracking-wide">
              {activeModule === 'expand' && 'Polynomial Expansion'}
              {activeModule === 'factor' && 'Polynomial Factorization'}
            </h3>
            <span className="rounded-md bg-indigo-500/10 px-2 py-0.5 text-xs text-indigo-400 border border-indigo-500/20 font-mono">
              Symbolic Engine
            </span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Algebraic Expression
              </label>
              <input
                type="text"
                value={casInput}
                onChange={e => setCasInput(e.target.value)}
                placeholder="e.g. (x+2)(x+3), x^2 - 5x + 6, (x+1)^3"
                className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-base text-slate-100 focus:border-indigo-500 focus:outline-hidden"
              />
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="text-slate-500 py-1">Presets:</span>
              <button
                onClick={() => setCasInput('(x + 2) * (x + 3)')}
                className="rounded-md bg-slate-800 px-2.5 py-1 text-slate-300 hover:bg-slate-700"
              >
                (x+2)(x+3)
              </button>
              <button
                onClick={() => setCasInput('x^2 - 5x + 6')}
                className="rounded-md bg-slate-800 px-2.5 py-1 text-slate-300 hover:bg-slate-700"
              >
                x² - 5x + 6
              </button>
              <button
                onClick={() => setCasInput('x^2 - 4')}
                className="rounded-md bg-slate-800 px-2.5 py-1 text-slate-300 hover:bg-slate-700"
              >
                x² - 4
              </button>
              <button
                onClick={() => setCasInput('x^2 + 1')}
                className="rounded-md bg-slate-800 px-2.5 py-1 text-amber-300/90 border border-amber-500/20 hover:bg-slate-700"
                title="Irreducible polynomial (Discriminant < 0) -> Outputs DNE"
              >
                x² + 1 (DNE)
              </button>
              <button
                onClick={() => setCasInput('x^2 + x + 1')}
                className="rounded-md bg-slate-800 px-2.5 py-1 text-amber-300/90 border border-amber-500/20 hover:bg-slate-700"
                title="Irreducible quadratic -> Outputs DNE"
              >
                x² + x + 1 (DNE)
              </button>
              <button
                onClick={() => setCasInput('x^3 - 8')}
                className="rounded-md bg-slate-800 px-2.5 py-1 text-slate-300 hover:bg-slate-700"
              >
                x³ - 8
              </button>
            </div>

            <button
              id="run-cas-op-btn"
              onClick={() => handleRunCas(activeModule as 'expand' | 'factor')}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-500 transition"
            >
              <span>Evaluate {activeModule.toUpperCase()}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {casResult && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Result
                  </span>
                  <CopyLatexButton
                    latex={casResult.latex || casResult.result}
                    fallbackText={casResult.result}
                    size="xs"
                    variant="pill"
                  />
                </div>
                <button
                  onClick={() =>
                    onOpenSteps(
                      `${activeModule.toUpperCase()} of ${casInput}`,
                      casInput,
                      casResult.result,
                      casResult.steps,
                      'Symbolic CAS'
                    )
                  }
                  className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>View Step-by-Step Derivation</span>
                </button>
              </div>

              <div
                className={`rounded-lg p-4 text-xl font-bold overflow-x-auto ${
                  casResult.result === 'DNE'
                    ? 'bg-amber-950/30 border border-amber-500/40 text-amber-400'
                    : 'bg-slate-900 text-emerald-400'
                }`}
              >
                <MathView math={casResult.latex || casResult.result} />
              </div>

              {casResult.result === 'DNE' && (
                <div className="flex items-center gap-2 rounded-lg bg-amber-500/10 border border-amber-500/20 px-3.5 py-2.5 text-xs text-amber-300">
                  <AlertCircle className="h-4 w-4 text-amber-400 shrink-0" />
                  <span>
                    Factorization is not possible over rational/real numbers (polynomial is irreducible). Output is <strong>DNE</strong> (Does Not Exist).
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* POLYNOMIAL DIVISION */}
      {activeModule === 'polyDiv' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <span>Polynomial Long Division</span>
                <span className="rounded-md bg-indigo-500/10 px-2 py-0.5 text-xs text-indigo-400 border border-indigo-500/20 font-mono">
                  P(x) = Q(x)·D(x) + R(x)
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Exact symbolic quotient Q(x) and remainder R(x) decomposition. Displays DNE if division is undefined or impossible.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Dividend P(x) (Numerator)
              </label>
              <input
                id="poly-dividend-input"
                type="text"
                value={dividend}
                onChange={e => setDividend(e.target.value)}
                placeholder="e.g. x^3 - 2x^2 + x - 2"
                className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-sm text-slate-100 focus:border-indigo-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Divisor D(x) (Denominator)
              </label>
              <input
                id="poly-divisor-input"
                type="text"
                value={divisor}
                onChange={e => setDivisor(e.target.value)}
                placeholder="e.g. x - 2"
                className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-sm text-slate-100 focus:border-indigo-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 py-1">Quick Presets:</span>
            <button
              onClick={() => {
                setDividend('x^3 - 2x^2 + x - 2');
                setDivisor('x - 2');
              }}
              className="rounded-md bg-slate-800 px-2.5 py-1 text-slate-300 hover:bg-slate-700 transition"
            >
              (x³ - 2x² + x - 2) ÷ (x - 2)
            </button>
            <button
              onClick={() => {
                setDividend('2x^3 - 3x^2 + 4x + 5');
                setDivisor('x + 2');
              }}
              className="rounded-md bg-slate-800 px-2.5 py-1 text-slate-300 hover:bg-slate-700 transition"
            >
              (2x³ - 3x² + 4x + 5) ÷ (x + 2)
            </button>
            <button
              onClick={() => {
                setDividend('x^4 + 3x^3 - 5x + 1');
                setDivisor('x^2 - 1');
              }}
              className="rounded-md bg-slate-800 px-2.5 py-1 text-slate-300 hover:bg-slate-700 transition"
            >
              (x⁴ + 3x³ - 5x + 1) ÷ (x² - 1)
            </button>
            <button
              onClick={() => {
                setDividend('x - 3');
                setDivisor('x^2 + 4');
              }}
              className="rounded-md bg-slate-800 px-2.5 py-1 text-slate-300 hover:bg-slate-700 transition"
              title="deg(P) < deg(D) -> Q(x) = 0, R(x) = x - 3"
            >
              deg(P) &lt; deg(D) (Q=0)
            </button>
            <button
              onClick={() => {
                setDividend('x^3 - 4x');
                setDivisor('0');
              }}
              className="rounded-md bg-rose-500/10 border border-rose-500/30 px-2.5 py-1 text-rose-300 hover:bg-rose-500/20 transition"
              title="Divisor is 0 -> Division is impossible, outputs DNE"
            >
              Divisor = 0 (DNE)
            </button>
          </div>

          <button
            id="divide-polynomial-btn"
            onClick={handleRunPolyDiv}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-500 transition"
          >
            <span>Execute Polynomial Division</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          {divResult && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Division Analysis
                  </span>
                  {divResult.isPossible ? (
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Valid Division</span>
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-full">
                      <AlertCircle className="h-3 w-3" />
                      <span>Does Not Exist (DNE)</span>
                    </span>
                  )}
                </div>

                <button
                  onClick={() =>
                    onOpenSteps(
                      `Polynomial Long Division: (${dividend}) ÷ (${divisor})`,
                      `\\frac{${dividend}}{${divisor}}`,
                      divResult.isPossible
                        ? `Q(x) = ${divResult.quotient}, \\; R(x) = ${divResult.remainder}`
                        : 'Division DNE',
                      divResult.steps,
                      'Algebra - Polynomial Long Division'
                    )
                  }
                  className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>View Step-by-Step Derivation</span>
                </button>
              </div>

              {/* DNE Alert Banner if division impossible */}
              {!divResult.isPossible && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-950/25 p-4 text-rose-200 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-rose-500 text-white font-bold text-xs px-2 py-0.5">
                      DNE
                    </span>
                    <span className="font-semibold text-sm text-rose-300">
                      Division Does Not Exist (DNE)
                    </span>
                  </div>
                  <p className="text-xs text-rose-300/90 leading-relaxed">
                    {divResult.error || divResult.summaryText}
                  </p>
                </div>
              )}

              {/* Separate Q(x) and R(x) Display Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Quotient Card */}
                <div
                  className={`rounded-xl border p-4 space-y-2 ${
                    divResult.isPossible
                      ? 'border-emerald-500/30 bg-emerald-950/20'
                      : 'border-rose-500/30 bg-rose-950/20'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Quotient Q(x)
                    </span>
                    <div className="flex items-center gap-2">
                      {divResult.isPossible && (
                        <CopyLatexButton
                          latex={divResult.quotientLatex || divResult.quotient}
                          fallbackText={divResult.quotient}
                          size="xs"
                          variant="compact"
                        />
                      )}
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-md ${
                          divResult.isPossible
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                        }`}
                      >
                        {divResult.isPossible ? 'Result of division' : 'Undefined'}
                      </span>
                    </div>
                  </div>
                  <div
                    className={`font-mono text-xl font-bold py-2 overflow-x-auto ${
                      divResult.isPossible ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    <MathView math={divResult.quotientLatex || divResult.quotient} />
                  </div>
                  <p className="text-[11px] text-slate-400 font-mono">
                    Text: {divResult.quotient}
                  </p>
                </div>

                {/* Remainder Card */}
                <div
                  className={`rounded-xl border p-4 space-y-2 ${
                    divResult.isPossible
                      ? 'border-cyan-500/30 bg-cyan-950/20'
                      : 'border-rose-500/30 bg-rose-950/20'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Remainder R(x)
                    </span>
                    <div className="flex items-center gap-2">
                      {divResult.isPossible && (
                        <CopyLatexButton
                          latex={divResult.remainderLatex || divResult.remainder}
                          fallbackText={divResult.remainder}
                          size="xs"
                          variant="compact"
                        />
                      )}
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-md ${
                          divResult.isPossible
                            ? divResult.remainder === '0'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                            : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                        }`}
                      >
                      {divResult.isPossible
                        ? divResult.remainder === '0'
                          ? 'Exact Divisor (R = 0)'
                          : 'deg(R) < deg(D)'
                        : 'Undefined'}
                    </span>
                  </div>
                </div>
                  <div
                    className={`font-mono text-xl font-bold py-2 overflow-x-auto ${
                      divResult.isPossible ? 'text-cyan-400' : 'text-rose-400'
                    }`}
                  >
                    <MathView math={divResult.remainderLatex || divResult.remainder} />
                  </div>
                  <p className="text-[11px] text-slate-400 font-mono">
                    Text: {divResult.remainder}
                  </p>
                </div>
              </div>

              {/* Complete Division Identity Statement */}
              {divResult.isPossible && (
                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
                    <span className="font-semibold uppercase tracking-wider">
                      Division Algorithm Identity: P(x) = D(x) · Q(x) + R(x)
                    </span>
                    <div className="flex items-center gap-2">
                      <CopyLatexButton
                        latex={divResult.identityLatex}
                        size="xs"
                        variant="compact"
                      />
                      <span className="text-indigo-400 font-mono text-[11px]">
                        Verified
                      </span>
                    </div>
                  </div>
                  <div className="py-1 text-base text-indigo-200 overflow-x-auto">
                    <MathView math={divResult.identityLatex} />
                  </div>
                </div>
              )}

              {/* Step-by-Step Long Division Tableau */}
              {divResult.isPossible && divResult.tableauRows && divResult.tableauRows.length > 0 && (
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                    <Table className="h-4 w-4 text-indigo-400" />
                    <span>Long Division Tableau Steps</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    {divResult.tableauRows.map(row => (
                      <div
                        key={row.step}
                        className="rounded-lg border border-slate-800/80 bg-slate-950/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-indigo-600/30 text-indigo-300 font-mono text-[10px] px-1.5 py-0.5 border border-indigo-500/20">
                            Step {row.step}
                          </span>
                          <span className="text-slate-400">
                            Quotient term:
                          </span>
                          <span className="font-mono text-emerald-400 font-bold">
                            {row.quotientTerm}
                          </span>
                        </div>
                        <div className="text-slate-300 font-mono text-[11px] overflow-x-auto">
                          <MathView math={row.latex} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* EQUATION SOLVER (LINEAR, QUADRATIC, SIMULTANEOUS) */}
      {activeModule === 'equation' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-100">Equation Solver</h3>
            <div className="flex gap-1">
              <button
                onClick={() => setEqMode('linear')}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  eqMode === 'linear' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
                }`}
              >
                Linear (1 var)
              </button>
              <button
                onClick={() => setEqMode('quadratic')}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  eqMode === 'quadratic' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
                }`}
              >
                Quadratic (ax²+bx+c=0)
              </button>
              <button
                onClick={() => setEqMode('system')}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  eqMode === 'system' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
                }`}
              >
                Simultaneous (2x2)
              </button>
            </div>
          </div>

          {/* Linear equation */}
          {eqMode === 'linear' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Enter Equation (e.g., 2x + 5 = 15 or 3(x - 4) = 2x + 1)
                </label>
                <input
                  type="text"
                  value={linearEq}
                  onChange={e => setLinearEq(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-base text-slate-100 focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <button
                id="solve-linear-eq-btn"
                onClick={handleSolveLinear}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-500 transition"
              >
                <span>Solve Linear Equation</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {linearRes && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Solution
                      </span>
                      <CopyLatexButton
                        latex={linearRes.latex || `x = ${linearRes.text}`}
                        fallbackText={linearRes.text}
                        size="xs"
                        variant="pill"
                      />
                    </div>
                    <button
                      onClick={() =>
                        onOpenSteps(
                          `Solve ${linearEq}`,
                          linearEq,
                          linearRes.text,
                          linearRes.steps,
                          'Algebra - Linear Equation'
                        )
                      }
                      className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>View Step-by-Step Working</span>
                    </button>
                  </div>
                  <div className="text-2xl font-bold text-emerald-400 font-mono">
                    {linearRes.text}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Quadratic equation */}
          {eqMode === 'quadratic' && (
            <div className="space-y-4">
              <div className="text-xs text-slate-400">
                Standard Quadratic Form: <span className="font-mono text-indigo-300">a·x² + b·x + c = 0</span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Coeff a</label>
                  <input
                    type="number"
                    value={quadA}
                    onChange={e => setQuadA(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 font-mono text-sm text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Coeff b</label>
                  <input
                    type="number"
                    value={quadB}
                    onChange={e => setQuadB(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 font-mono text-sm text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Const c</label>
                  <input
                    type="number"
                    value={quadC}
                    onChange={e => setQuadC(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 font-mono text-sm text-slate-100"
                  />
                </div>
              </div>

              <button
                id="solve-quadratic-eq-btn"
                onClick={handleSolveQuad}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-500 transition"
              >
                <span>Solve Quadratic (Roots & Discriminant)</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {quadRes && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="text-xs text-slate-400">
                        Discriminant Δ = <span className="text-cyan-400 font-bold">{quadRes.discriminant}</span>
                      </div>
                      <CopyLatexButton
                        latex={quadRes.roots.map((r: any, idx: number) => `x_{${idx + 1}} = ${r.latex || r.text}`).join(', ')}
                        fallbackText={quadRes.roots.map((r: any) => r.text).join(', ')}
                        size="xs"
                        variant="pill"
                      />
                    </div>
                    <button
                      onClick={() =>
                        onOpenSteps(
                          `Quadratic Equation`,
                          `${quadA}x^2 + (${quadB})x + (${quadC}) = 0`,
                          quadRes.roots.map((r: any) => r.text).join(', '),
                          quadRes.steps,
                          'Algebra - Quadratic Equation'
                        )
                      }
                      className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>View Step-by-Step Working</span>
                    </button>
                  </div>
                  <div className="text-xl font-bold text-emerald-400 font-mono">
                    {quadRes.roots.map((r: any, idx: number) => (
                      <span key={idx} className="mr-4">
                        x_{idx + 1} = {r.text}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Simultaneous 2x2 System */}
          {eqMode === 'system' && (
            <div className="space-y-4">
              <div className="text-xs text-slate-400">
                System: <span className="font-mono text-indigo-300">a₁x + b₁y = c₁</span> and <span className="font-mono text-indigo-300">a₂x + b₂y = c₂</span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  value={sysA1}
                  onChange={e => setSysA1(e.target.value)}
                  placeholder="a1"
                  className="rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-xs text-center"
                />
                <input
                  type="number"
                  value={sysB1}
                  onChange={e => setSysB1(e.target.value)}
                  placeholder="b1"
                  className="rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-xs text-center"
                />
                <input
                  type="number"
                  value={sysC1}
                  onChange={e => setSysC1(e.target.value)}
                  placeholder="c1"
                  className="rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-xs text-center"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  value={sysA2}
                  onChange={e => setSysA2(e.target.value)}
                  placeholder="a2"
                  className="rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-xs text-center"
                />
                <input
                  type="number"
                  value={sysB2}
                  onChange={e => setSysB2(e.target.value)}
                  placeholder="b2"
                  className="rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-xs text-center"
                />
                <input
                  type="number"
                  value={sysC2}
                  onChange={e => setSysC2(e.target.value)}
                  placeholder="c2"
                  className="rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-xs text-center"
                />
              </div>

              <button
                id="solve-system-eq-btn"
                onClick={handleSolveSystem}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-500 transition"
              >
                <span>Solve Linear System (Cramer's Rule)</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {sysRes && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Intersection Solution
                      </span>
                      <CopyLatexButton
                        latex={`x = ${sysRes.solutions.x}, \\; y = ${sysRes.solutions.y}`}
                        fallbackText={`x = ${sysRes.solutions.x}, y = ${sysRes.solutions.y}`}
                        size="xs"
                        variant="pill"
                      />
                    </div>
                    <button
                      onClick={() =>
                        onOpenSteps(
                          'Simultaneous Linear System',
                          `\\begin{cases} ${sysA1}x + ${sysB1}y = ${sysC1} \\\\ ${sysA2}x + ${sysB2}y = ${sysC2} \\end{cases}`,
                          `x = ${sysRes.solutions.x}, y = ${sysRes.solutions.y}`,
                          sysRes.steps,
                          'Algebra - Linear Systems'
                        )
                      }
                      className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>View Step-by-Step Working</span>
                    </button>
                  </div>
                  <div className="text-xl font-bold text-emerald-400 font-mono">
                    x = {sysRes.solutions.x}, y = {sysRes.solutions.y}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
