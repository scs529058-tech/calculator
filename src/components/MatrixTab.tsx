import React, { useState } from 'react';
import {
  MatrixDisplayMode,
  formatMatrixEntry,
  matrixToLatex,
  createZeroMatrix,
  createIdentityMatrix,
  createRandomMatrix,
  createDiagonalMatrix,
  matrixAdd,
  matrixSubtract,
  matrixMultiply,
  matrixScalarMultiply,
  matrixTranspose,
  matrixDeterminant,
  matrixInverse,
  matrixPowers,
  matrixTrace,
  matrixRank,
  matrixRREF,
  matrixCofactor,
  matrixAdjugate,
  matrixLU,
  matrixEigen,
  solveMatrixSystem,
  applyRowOperation,
  evaluateMatrixExpression,
  RowOperation,
} from '../engine/matrixEngine';
import { StepItem, HistoryItem } from '../types/math';
import { MathView } from './MathView';
import { CopyLatexButton } from './CopyLatexButton';
import { ComputationProgress } from './ComputationProgress';
import { useTheme } from '../context/ThemeContext';
import {
  Grid3X3,
  FileText,
  Plus,
  Minus,
  X,
  RotateCcw,
  Sparkles,
  Calculator,
  SlidersHorizontal,
  Layers,
  ArrowRight,
  RefreshCw,
  Copy,
  ChevronDown,
  Equal,
  Shuffle,
  Binary,
  Check,
} from 'lucide-react';

interface MatrixTabProps {
  onAddHistory: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => void;
  onOpenSteps: (
    title: string,
    expression: string,
    result: string,
    steps: StepItem[],
    topic?: string
  ) => void;
}

type MatrixKey = 'MatA' | 'MatB' | 'MatC' | 'MatD' | 'MatAns';
type TabView = 'terminal' | 'ero' | 'system' | 'eigen' | 'lu';

export const MatrixTab: React.FC<MatrixTabProps> = ({
  onAddHistory,
  onOpenSteps,
}) => {
  const { isLight } = useTheme();
  // Casio Natural-V.P.A.M. Display Format Toggle: Exact Fractions vs Decimals
  const [displayMode, setDisplayMode] = useState<MatrixDisplayMode>('fraction');

  // Sub-tab view
  const [activeSubView, setActiveSubView] = useState<TabView>('terminal');

  // 4 Matrix Registers + MatAns (Casio fx-991CW standard)
  const [activeMatKey, setActiveMatKey] = useState<MatrixKey>('MatA');

  const [matrices, setMatrices] = useState<Record<MatrixKey, number[][]>>({
    MatA: [
      [1, 2, 3],
      [0, 1, 4],
      [5, 6, 0],
    ],
    MatB: [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
    MatC: [
      [2, -1],
      [4, 3],
    ],
    MatD: [
      [3],
      [1],
      [-2],
    ],
    MatAns: [
      [1, 2, 3],
      [0, 1, 4],
      [5, 6, 0],
    ],
  });

  // Expression terminal state (Casio Natural V.P.A.M. command line)
  const [terminalExpr, setTerminalExpr] = useState('MatA * MatB');

  // Scalar multiplier
  const [scalarK, setScalarK] = useState(2);
  const [powerN, setPowerN] = useState(2);

  // Result card state
  const [resultTitle, setResultTitle] = useState('Matrix Result');
  const [resultMatrix, setResultMatrix] = useState<number[][] | null>([
    [1, 2, 3],
    [0, 1, 4],
    [5, 6, 0],
  ]);
  const [resultScalar, setResultScalar] = useState<number | string | null>(null);
  const [resultLatex, setResultLatex] = useState<string>(
    matrixToLatex(
      [
        [1, 2, 3],
        [0, 1, 4],
        [5, 6, 0],
      ],
      'fraction'
    )
  );
  const [activeSteps, setActiveSteps] = useState<StepItem[]>([]);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  // Elementary Row Operations (ERO) Workbench state
  const [eroMatrix, setEroMatrix] = useState<number[][]>([
    [1, 2, 3],
    [0, 1, 4],
    [5, 6, 0],
  ]);
  const [eroHistory, setEroHistory] = useState<
    { matrix: number[][]; notation: string }[]
  >([]);
  const [eroType, setEroType] = useState<'swap' | 'scale' | 'add'>('add');
  const [eroR1, setEroR1] = useState(1); // 1-indexed for display
  const [eroR2, setEroR2] = useState(2); // 1-indexed for display
  const [eroK, setEroK] = useState(-2);

  // System Solver AX = B state
  const [sysMatAKey, setSysMatAKey] = useState<MatrixKey>('MatA');
  const [sysVecB, setSysVecB] = useState<number[]>([1, 2, 3]);

  // Loading indicator for matrix operations
  const [isCalculating, setIsCalculating] = useState(false);
  const [calcMessage, setCalcMessage] = useState('Executing matrix calculation...');

  const runCalculation = (message: string, computeFn: () => void) => {
    setIsCalculating(true);
    setCalcMessage(message);
    setTimeout(() => {
      try {
        computeFn();
      } finally {
        setIsCalculating(false);
      }
    }, 280);
  };

  // Active matrix reference
  const currentMatrix = matrices[activeMatKey];
  const currentRows = currentMatrix.length;
  const currentCols = currentMatrix[0]?.length || 0;

  // Update cell in currently selected matrix
  const handleCellChange = (r: number, c: number, rawVal: string) => {
    let val = 0;
    try {
      // Evaluate simple fractions like "1/2" or "-3/4" directly if entered
      if (rawVal.includes('/')) {
        const parts = rawVal.split('/');
        val = parseFloat(parts[0]) / (parseFloat(parts[1]) || 1);
      } else {
        val = parseFloat(rawVal) || 0;
      }
    } catch {
      val = 0;
    }

    const next = currentMatrix.map((row, ri) =>
      row.map((col, ci) => (ri === r && ci === c ? val : col))
    );

    setMatrices(prev => ({
      ...prev,
      [activeMatKey]: next,
    }));
  };

  // Resize active matrix (1 to 4 rows, 1 to 4 columns)
  const handleResize = (newRows: number, newCols: number) => {
    const next: number[][] = [];
    for (let r = 0; r < newRows; r++) {
      const row: number[] = [];
      for (let c = 0; c < newCols; c++) {
        row.push(currentMatrix[r]?.[c] ?? (r === c ? 1 : 0));
      }
      next.push(row);
    }

    setMatrices(prev => ({
      ...prev,
      [activeMatKey]: next,
    }));
  };

  // Store matrix to target memory slot
  const handleStoreTo = (targetKey: MatrixKey, matToStore: number[][]) => {
    setMatrices(prev => ({
      ...prev,
      [targetKey]: matToStore.map(r => [...r]),
    }));
    setCopyFeedback(`Stored to ${targetKey}`);
    setTimeout(() => setCopyFeedback(null), 2000);
  };

  // Preset Fills for active matrix
  const fillIdentity = () => {
    const sz = Math.min(currentRows, currentCols);
    handleResize(sz, sz);
    setMatrices(prev => ({
      ...prev,
      [activeMatKey]: createIdentityMatrix(sz),
    }));
  };

  const fillZeros = () => {
    setMatrices(prev => ({
      ...prev,
      [activeMatKey]: createZeroMatrix(currentRows, currentCols),
    }));
  };

  const fillRandom = () => {
    setMatrices(prev => ({
      ...prev,
      [activeMatKey]: createRandomMatrix(currentRows, currentCols, -4, 9),
    }));
  };

  const fillDiagonal = () => {
    const sz = Math.min(currentRows, currentCols);
    handleResize(sz, sz);
    setMatrices(prev => ({
      ...prev,
      [activeMatKey]: createDiagonalMatrix([2, 3, 5, 7].slice(0, sz)),
    }));
  };

  // Helper to commit new result
  const commitResult = (
    title: string,
    latex: string,
    mat: number[][] | null,
    scalar: number | string | null,
    steps: StepItem[],
    exprRecord?: string
  ) => {
    setResultTitle(title);
    setResultLatex(latex);
    setResultMatrix(mat);
    setResultScalar(scalar);
    setActiveSteps(steps);

    // Automatically update MatAns with matrix result if available
    if (mat) {
      setMatrices(prev => ({
        ...prev,
        MatAns: mat.map(r => [...r]),
      }));
    }

    if (exprRecord) {
      onAddHistory({
        expression: exprRecord,
        result: scalar ? String(scalar) : 'Matrix',
        latex,
        category: 'matrix',
        steps,
      });
    }
  };

  // Evaluate Casio fx-991CW Natural V.P.A.M. Matrix Expression
  const handleEvaluateTerminal = (exprToEval = terminalExpr) => {
    runCalculation(`Evaluating expression "${exprToEval || ''}"...`, () => {
      const res = evaluateMatrixExpression(exprToEval, matrices, displayMode);
      if (res.type === 'matrix' && res.matrixResult) {
        commitResult(
          `Result: ${exprToEval}`,
          res.latex,
          res.matrixResult,
          null,
          res.steps,
          exprToEval
        );
      } else if (res.type === 'scalar' && res.scalarResult !== null) {
        commitResult(
          `Scalar Result: ${exprToEval}`,
          res.latex,
          null,
          res.scalarResult,
          res.steps,
          exprToEval
        );
      } else {
        commitResult(
          'Evaluation Error',
          res.latex || `\\text{${res.text}}`,
          null,
          res.text,
          res.steps
        );
      }
    });
  };

  // 1-Click Operations on Current Matrix
  const handleDet = () => {
    runCalculation(`Computing determinant det(${activeMatKey})...`, () => {
      const res = matrixDeterminant(currentMatrix, displayMode);
      commitResult(
        `det(${activeMatKey})`,
        res.latex,
        null,
        `det = ${res.det}`,
        res.steps,
        `det(${activeMatKey})`
      );
    });
  };

  const handleInv = () => {
    runCalculation(`Inverting ${activeMatKey} via Gauss-Jordan elimination...`, () => {
      const res = matrixInverse(currentMatrix, displayMode);
      commitResult(
        `${activeMatKey}⁻¹ (Inverse)`,
        res.latex,
        res.inverse,
        res.inverse ? null : res.text,
        res.steps,
        `${activeMatKey}⁻¹`
      );
    });
  };

  const handleTrans = () => {
    runCalculation(`Transposing ${activeMatKey}ᵀ...`, () => {
      const res = matrixTranspose(currentMatrix, displayMode);
      commitResult(
        `${activeMatKey}ᵀ (Transpose)`,
        res.latex,
        res.transposed,
        null,
        res.steps,
        `${activeMatKey}ᵀ`
      );
    });
  };

  const handleTrace = () => {
    runCalculation(`Computing trace Tr(${activeMatKey})...`, () => {
      const res = matrixTrace(currentMatrix, displayMode);
      commitResult(
        `Tr(${activeMatKey})`,
        res.latex,
        null,
        `Tr = ${res.trace}`,
        res.steps,
        `Tr(${activeMatKey})`
      );
    });
  };

  const handleRank = () => {
    runCalculation(`Computing rank of ${activeMatKey} via Gaussian row pivots...`, () => {
      const res = matrixRank(currentMatrix, displayMode);
      commitResult(
        `Rank(${activeMatKey})`,
        res.latex,
        null,
        `Rank = ${res.rank}`,
        res.steps,
        `Rank(${activeMatKey})`
      );
    });
  };

  const handleRref = () => {
    runCalculation(`Transforming ${activeMatKey} to Reduced Row Echelon Form (RREF)...`, () => {
      const res = matrixRREF(currentMatrix, displayMode);
      commitResult(
        `RREF(${activeMatKey})`,
        res.latex,
        res.rref,
        null,
        res.steps,
        `RREF(${activeMatKey})`
      );
    });
  };

  const handleAdjugate = () => {
    runCalculation(`Computing adjugate matrix adj(${activeMatKey})...`, () => {
      const res = matrixAdjugate(currentMatrix, displayMode);
      commitResult(
        `adj(${activeMatKey}) (Adjoint)`,
        res.latex,
        res.adjugate,
        null,
        res.steps,
        `adj(${activeMatKey})`
      );
    });
  };

  const handleCofactor = () => {
    runCalculation(`Generating cofactor minors matrix for ${activeMatKey}...`, () => {
      const res = matrixCofactor(currentMatrix, displayMode);
      commitResult(
        `Cof(${activeMatKey}) (Cofactor Matrix)`,
        res.latex,
        res.cofactor,
        null,
        res.steps,
        `Cof(${activeMatKey})`
      );
    });
  };

  const handlePower = (p: number) => {
    runCalculation(`Computing matrix power ${activeMatKey}^${p}...`, () => {
      const res = matrixPowers(currentMatrix, p, displayMode);
      commitResult(
        `${activeMatKey}^${p} (Power)`,
        res.latex,
        res.result,
        res.result ? null : 'Power undefined',
        res.steps,
        `${activeMatKey}^${p}`
      );
    });
  };

  const handleScalarMul = () => {
    runCalculation(`Multiplying ${activeMatKey} entries by scalar ${scalarK}...`, () => {
      const res = matrixScalarMultiply(currentMatrix, scalarK, displayMode);
      commitResult(
        `${scalarK} · ${activeMatKey}`,
        res.latex,
        res.result,
        null,
        res.steps,
        `${scalarK} · ${activeMatKey}`
      );
    });
  };

  // Dual matrix quick operations (A + B, A - B, A * B)
  const handleAdd = (k1: MatrixKey, k2: MatrixKey) => {
    runCalculation(`Adding matrices ${k1} + ${k2}...`, () => {
      const res = matrixAdd(matrices[k1], matrices[k2], displayMode);
      commitResult(
        `${k1} + ${k2}`,
        res.latex,
        res.result,
        res.result ? null : res.text,
        res.steps,
        `${k1} + ${k2}`
      );
    });
  };

  const handleSub = (k1: MatrixKey, k2: MatrixKey) => {
    runCalculation(`Subtracting matrices ${k1} − ${k2}...`, () => {
      const res = matrixSubtract(matrices[k1], matrices[k2], displayMode);
      commitResult(
        `${k1} − ${k2}`,
        res.latex,
        res.result,
        res.result ? null : res.text,
        res.steps,
        `${k1} - ${k2}`
      );
    });
  };

  const handleMul = (k1: MatrixKey, k2: MatrixKey) => {
    runCalculation(`Multiplying matrices ${k1} × ${k2}...`, () => {
      const res = matrixMultiply(matrices[k1], matrices[k2], displayMode);
      commitResult(
        `${k1} × ${k2}`,
        res.latex,
        res.product,
        res.product ? null : res.text,
        res.steps,
        `${k1} * ${k2}`
      );
    });
  };

  // ERO Workbench Execution
  const handleApplyERO = () => {
    const op: RowOperation = {
      type: eroType,
      r1: eroR1 - 1,
      r2: eroR2 - 1,
      k: eroK,
    };
    const { result, notation } = applyRowOperation(eroMatrix, op);
    setEroHistory(prev => [...prev, { matrix: eroMatrix, notation }]);
    setEroMatrix(result);
  };

  const handleUndoERO = () => {
    if (eroHistory.length === 0) return;
    const last = eroHistory[eroHistory.length - 1];
    setEroMatrix(last.matrix);
    setEroHistory(prev => prev.slice(0, -1));
  };

  const handleResetERO = (matSource = currentMatrix) => {
    setEroMatrix(matSource.map(r => [...r]));
    setEroHistory([]);
  };

  // System Solver Execution
  const handleSolveSystem = () => {
    runCalculation(`Solving linear system ${sysMatAKey} · X = B...`, () => {
      const A = matrices[sysMatAKey];
      const B = sysVecB.slice(0, A.length);
      const res = solveMatrixSystem(A, B, displayMode);
      commitResult(
        `Linear System Solution (${sysMatAKey} · X = B)`,
        res.latex,
        null,
        res.status === 'unique'
          ? `Solution: [${(res.solution || []).map(v => formatMatrixEntry(v, displayMode)).join(', ')}]`
          : res.status === 'infinite'
          ? 'Infinitely many solutions'
          : 'Inconsistent (No solution)',
        res.steps.map(s => ({
          step: s.step,
          title: s.description,
          latex: matrixToLatex(s.matrix, displayMode),
          explanation: s.description,
        })),
        `${sysMatAKey} X = B`
      );
    });
  };

  // Eigenvalues Execution
  const handleComputeEigen = () => {
    runCalculation(`Solving characteristic polynomial det(${activeMatKey} − λI) = 0...`, () => {
      const res = matrixEigen(currentMatrix, displayMode);
      commitResult(
        `Eigenvalues & Spectrum of ${activeMatKey}`,
        res.latex,
        null,
        res.eigenvalues.length > 0
          ? `λ = [${res.eigenvalues.map(v => formatMatrixEntry(v, displayMode)).join(', ')}]`
          : 'Eigenvalues undefined',
        res.steps,
        `eigs(${activeMatKey})`
      );
    });
  };

  // LU Decomposition Execution
  const handleComputeLU = () => {
    runCalculation(`Computing Doolittle LU decomposition for ${activeMatKey}...`, () => {
      const res = matrixLU(currentMatrix, displayMode);
      commitResult(
        `LU Factorization of ${activeMatKey}`,
        res.latex,
        res.U,
        res.isPossible ? null : 'Zero pivot encountered',
        res.steps,
        `LU(${activeMatKey})`
      );
    });
  };

  // Append token to expression terminal
  const appendToken = (token: string) => {
    setTerminalExpr(prev => (prev ? `${prev} ${token}` : token));
  };

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
      {/* Top Header & Casio fx-991CW Natural-V.P.A.M. Mode Bar */}
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4 ${
        isLight ? 'border-slate-200' : 'border-slate-800'
      }`}>
        <div>
          <div className="flex items-center gap-2.5">
            <div className={`rounded-xl border p-2 ${
              isLight ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-indigo-600/20 border-indigo-500/30 text-indigo-400'
            }`}>
              <Grid3X3 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className={`text-lg font-bold ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
                  Casio fx-991CW Matrix Engine
                </h2>
                <span className={`rounded-full border text-[10px] px-2 py-0.5 font-mono uppercase tracking-wider ${
                  isLight ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                }`}>
                  ClassWiz Matrix Mode
                </span>
              </div>
              <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Natural-V.P.A.M. expressions, 4 matrix registers (MatA–MatD), ERO workbench, Eigenvalues, and exact fraction display
              </p>
            </div>
          </div>
        </div>

        {/* Global Casio S <=> D (Format) Button */}
        <div className="flex items-center gap-2">
          <div className={`flex items-center rounded-xl border p-1 ${
            isLight ? 'border-slate-200 bg-slate-100' : 'border-slate-800 bg-slate-900/90'
          }`}>
            <button
              id="mat-format-sd-btn"
              onClick={() =>
                setDisplayMode(prev => (prev === 'fraction' ? 'decimal' : 'fraction'))
              }
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                displayMode === 'fraction'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'bg-indigo-600 text-white shadow-sm'
              }`}
              title="Toggle Casio Natural Display format (Fraction <=> Decimal)"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>
                {displayMode === 'fraction' ? 'S ⇔ D : Fraction' : 'S ⇔ D : Decimal'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Mode Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        {[
          { id: 'terminal', label: 'Expression Terminal & Ops', icon: Calculator },
          { id: 'ero', label: 'ERO Workbench (Row Ops)', icon: SlidersHorizontal },
          { id: 'system', label: 'Linear System (AX = B)', icon: Binary },
          { id: 'eigen', label: 'Eigenvalues & Spectrum', icon: Sparkles },
          { id: 'lu', label: 'LU Factorization', icon: Layers },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeSubView === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubView(tab.id as TabView)}
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'bg-slate-900/70 text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Matrix Register Manager & Grid Editor */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
            {/* Matrix Register Selector Tabs: MatA, MatB, MatC, MatD, MatAns */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Matrix Registers
              </span>
              <div className="flex items-center gap-1.5">
                {(['MatA', 'MatB', 'MatC', 'MatD', 'MatAns'] as MatrixKey[]).map(key => {
                  const m = matrices[key];
                  const isSel = activeMatKey === key;
                  return (
                    <button
                      key={key}
                      onClick={() => setActiveMatKey(key)}
                      className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-mono font-bold transition ${
                        isSel
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-800/80 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                      }`}
                    >
                      <span>{key}</span>
                      <span className="text-[10px] opacity-75 font-normal">
                        [{m.length}×{m[0]?.length || 0}]
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dimension Preset & Quick Sizing */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-300 flex items-center gap-2">
                <span>Current:</span>
                <span className="rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 font-mono text-xs font-bold">
                  {activeMatKey} : {currentRows} × {currentCols}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1 text-xs">
                <span className="text-slate-500 text-[11px] mr-1">Quick Size:</span>
                {['2×2', '3×3', '4×4', '3×1', '2×3'].map(sz => {
                  const [r, c] = sz.split('×').map(Number);
                  const isCurrent = currentRows === r && currentCols === c;
                  return (
                    <button
                      key={sz}
                      onClick={() => handleResize(r, c)}
                      className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold transition ${
                        isCurrent
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Matrix Grid Bracket View (Casio Natural Layout) */}
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 relative overflow-x-auto">
              <div className="flex items-center justify-center min-w-max">
                {/* Left bracket aesthetic */}
                <div className="w-2.5 self-stretch border-l-2 border-t-2 border-b-2 border-indigo-400/70 rounded-l-md mr-2" />

                <div
                  className="grid gap-2.5 py-1"
                  style={{
                    gridTemplateColumns: `repeat(${currentCols}, minmax(56px, 1fr))`,
                  }}
                >
                  {currentMatrix.map((row, r) =>
                    row.map((val, c) => (
                      <div key={`${r}-${c}`} className="relative group">
                        <input
                          type="text"
                          value={val}
                          onChange={e => handleCellChange(r, c, e.target.value)}
                          className="w-14 sm:w-16 h-10 rounded-lg border border-slate-800 bg-slate-900/90 text-center font-mono text-xs text-slate-100 font-semibold focus:border-indigo-500 focus:bg-slate-900 focus:outline-hidden transition"
                        />
                        <span className="absolute bottom-1 right-1 text-[9px] text-slate-600 pointer-events-none group-focus-within:hidden">
                          {r + 1},{c + 1}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                {/* Right bracket aesthetic */}
                <div className="w-2.5 self-stretch border-r-2 border-t-2 border-b-2 border-indigo-400/70 rounded-r-md ml-2" />
              </div>
            </div>

            {/* Matrix Fill Tools & Memory Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <button
                  onClick={fillIdentity}
                  className="rounded-lg bg-slate-800 px-2.5 py-1 font-semibold text-slate-300 hover:bg-slate-700 transition"
                  title="Fill with Identity Matrix (I)"
                >
                  Identity (I)
                </button>
                <button
                  onClick={fillZeros}
                  className="rounded-lg bg-slate-800 px-2.5 py-1 font-semibold text-slate-300 hover:bg-slate-700 transition"
                  title="Fill with Zeros (0)"
                >
                  Zeros (0)
                </button>
                <button
                  onClick={fillDiagonal}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    isLight ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                  title="Fill Diagonal elements"
                >
                  Diag
                </button>
                <button
                  onClick={fillRandom}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
                    isLight ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                  title="Fill with random integers"
                >
                  <Shuffle className={`h-3 w-3 ${isLight ? 'text-blue-600' : 'text-cyan-400'}`} />
                  <span>Random</span>
                </button>
              </div>

              {/* Memory Store Dropdown */}
              <div className="flex items-center gap-1 text-xs">
                <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Copy to:</span>
                {(['MatA', 'MatB', 'MatC', 'MatD'] as MatrixKey[])
                  .filter(k => k !== activeMatKey)
                  .map(targetKey => (
                    <button
                      key={targetKey}
                      onClick={() => handleStoreTo(targetKey, currentMatrix)}
                      className={`rounded-md px-2 py-0.5 font-mono text-[11px] transition ${
                        isLight
                          ? 'bg-slate-100 text-blue-700 hover:bg-blue-600 hover:text-white border border-slate-200'
                          : 'bg-slate-800/90 text-indigo-300 hover:bg-indigo-600 hover:text-white'
                      }`}
                    >
                      {targetKey}
                    </button>
                  ))}
              </div>
            </div>

            {copyFeedback && (
              <div className={`flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded-lg border ${
                isLight ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'bg-emerald-950/30 border-emerald-500/20 text-emerald-400'
              }`}>
                <Check className="h-3.5 w-3.5" />
                <span>{copyFeedback}</span>
              </div>
            )}
          </div>

          {/* Quick 1-Click Operations on Current Matrix */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                1-Click Operations on {activeMatKey}
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                det · inv · trn · rref
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 text-xs font-semibold">
              <button
                id="mat-det-btn"
                onClick={handleDet}
                className="rounded-xl bg-slate-800 p-2.5 text-center text-indigo-300 hover:bg-slate-700 hover:text-indigo-200 transition"
              >
                det({activeMatKey})
              </button>
              <button
                id="mat-inv-btn"
                onClick={handleInv}
                className="rounded-xl bg-slate-800 p-2.5 text-center text-indigo-300 hover:bg-slate-700 hover:text-indigo-200 transition"
              >
                {activeMatKey}⁻¹
              </button>
              <button
                id="mat-trans-btn"
                onClick={handleTrans}
                className="rounded-xl bg-slate-800 p-2.5 text-center text-indigo-300 hover:bg-slate-700 hover:text-indigo-200 transition"
              >
                {activeMatKey}ᵀ
              </button>
              <button
                id="mat-rref-btn"
                onClick={handleRref}
                className="rounded-xl bg-slate-800 p-2.5 text-center text-indigo-300 hover:bg-slate-700 hover:text-indigo-200 transition"
              >
                RREF
              </button>
              <button
                id="mat-rank-btn"
                onClick={handleRank}
                className="rounded-xl bg-slate-800 p-2.5 text-center text-indigo-300 hover:bg-slate-700 hover:text-indigo-200 transition"
              >
                Rank
              </button>
              <button
                id="mat-trace-btn"
                onClick={handleTrace}
                className="rounded-xl bg-slate-800 p-2.5 text-center text-indigo-300 hover:bg-slate-700 hover:text-indigo-200 transition"
              >
                Tr({activeMatKey})
              </button>
              <button
                id="mat-adj-btn"
                onClick={handleAdjugate}
                className="rounded-xl bg-slate-800 p-2.5 text-center text-indigo-300 hover:bg-slate-700 hover:text-indigo-200 transition"
              >
                adj({activeMatKey})
              </button>
              <button
                id="mat-cof-btn"
                onClick={handleCofactor}
                className="rounded-xl bg-slate-800 p-2.5 text-center text-indigo-300 hover:bg-slate-700 hover:text-indigo-200 transition"
              >
                Cofactor
              </button>
            </div>

            {/* Matrix Powers & Scalar Multiplier */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400">Power:</span>
                {[2, 3, 4].map(p => (
                  <button
                    key={p}
                    onClick={() => handlePower(p)}
                    className="rounded-lg bg-slate-800 px-2.5 py-1 font-mono font-bold text-cyan-300 hover:bg-slate-700 transition"
                  >
                    {activeMatKey}
                    <sup>{p}</sup>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-400">Scalar k:</span>
                <input
                  type="number"
                  value={scalarK}
                  onChange={e => setScalarK(parseFloat(e.target.value) || 1)}
                  className="w-14 rounded-lg border border-slate-700 bg-slate-900 text-center font-mono text-xs text-slate-100 py-1"
                />
                <button
                  onClick={handleScalarMul}
                  className="rounded-lg bg-indigo-600 px-2.5 py-1 font-semibold text-white hover:bg-indigo-500 transition"
                >
                  k · {activeMatKey}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: View Sub-mode Panel & Live Result Display */}
        <div className="lg:col-span-6 space-y-4">
          {/* Subview 1: Casio fx-991CW Natural V.P.A.M. Expression Terminal */}
          {activeSubView === 'terminal' && (
            <div className={`rounded-2xl border p-5 space-y-4 transition-colors ${
              isLight ? 'border-slate-200 bg-white text-slate-800 shadow-xs' : 'border-slate-800 bg-slate-900/60 text-slate-100'
            }`}>
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                  isLight ? 'text-slate-800' : 'text-slate-300'
                }`}>
                  <Calculator className={`h-4 w-4 ${isLight ? 'text-blue-600' : 'text-indigo-400'}`} />
                  <span>Natural-V.P.A.M. Matrix Terminal</span>
                </span>
                <span className={`text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                  Casio fx-991CW Syntax
                </span>
              </div>

              {/* Expression Input Bar */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    id="matrix-expr-input"
                    type="text"
                    value={terminalExpr}
                    onChange={e => setTerminalExpr(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleEvaluateTerminal()}
                    placeholder="e.g. MatA * MatB, 2MatA - 3MatB, MatA^2, Det(MatA)"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 font-mono text-sm text-slate-100 placeholder:text-slate-600 focus:border-indigo-500 focus:outline-hidden shadow-inner"
                  />
                </div>
                <button
                  id="matrix-evaluate-btn"
                  onClick={() => handleEvaluateTerminal()}
                  className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-3 font-bold text-white hover:bg-indigo-500 transition shadow-md shadow-indigo-600/20"
                >
                  <Equal className="h-4 w-4" />
                  <span>Execute</span>
                </button>
              </div>

              {/* Interactive Keypad Tokens (one-click insertion) */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-slate-400">
                  Matrix Tokens & Operators:
                </div>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {['MatA', 'MatB', 'MatC', 'MatD', 'MatAns'].map(tok => (
                    <button
                      key={tok}
                      onClick={() => appendToken(tok)}
                      className="rounded-lg bg-indigo-600/20 border border-indigo-500/30 px-2.5 py-1 font-mono font-bold text-indigo-300 hover:bg-indigo-600/40 transition"
                    >
                      [{tok}]
                    </button>
                  ))}
                  {['+', '-', '×', '^2', '^3', '^-1', 'Det()', 'Trn()', 'Adj()', 'Identity(3)'].map(
                    op => (
                      <button
                        key={op}
                        onClick={() => appendToken(op)}
                        className="rounded-lg bg-slate-800 px-2.5 py-1 font-mono text-slate-300 hover:bg-slate-700 transition"
                      >
                        {op}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Quick Dual Matrix Action Presets */}
              <div className={`pt-2 border-t space-y-2 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                <div className={`text-[11px] font-semibold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  Quick Arithmetic:
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    onClick={() => handleAdd('MatA', 'MatB')}
                    className={`flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold transition ${
                      isLight ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100' : 'bg-slate-800 text-emerald-400 hover:bg-slate-700'
                    }`}
                  >
                    <Plus className="h-3 w-3" /> MatA + MatB
                  </button>
                  <button
                    onClick={() => handleSub('MatA', 'MatB')}
                    className={`flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold transition ${
                      isLight ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100' : 'bg-slate-800 text-emerald-400 hover:bg-slate-700'
                    }`}
                  >
                    <Minus className="h-3 w-3" /> MatA − MatB
                  </button>
                  <button
                    onClick={() => handleMul('MatA', 'MatB')}
                    className={`flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold transition ${
                      isLight ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100' : 'bg-slate-800 text-emerald-400 hover:bg-slate-700'
                    }`}
                  >
                    <X className="h-3 w-3" /> MatA × MatB
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Subview 2: Elementary Row Operations (ERO Workbench) */}
          {activeSubView === 'ero' && (
            <div className={`rounded-2xl border p-5 space-y-4 transition-colors ${
              isLight ? 'border-slate-200 bg-white text-slate-800 shadow-xs' : 'border-slate-800 bg-slate-900/60 text-slate-100'
            }`}>
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                  isLight ? 'text-slate-800' : 'text-slate-300'
                }`}>
                  <SlidersHorizontal className={`h-4 w-4 ${isLight ? 'text-blue-600' : 'text-cyan-400'}`} />
                  <span>Elementary Row Operations (ERO Workbench)</span>
                </span>
                <div className="flex items-center gap-1.5 text-xs">
                  <button
                    onClick={handleUndoERO}
                    disabled={eroHistory.length === 0}
                    className={`flex items-center gap-1 rounded-lg px-2.5 py-1 disabled:opacity-40 transition ${
                      isLight ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <RotateCcw className="h-3 w-3" /> Undo
                  </button>
                  <button
                    onClick={() => handleResetERO(currentMatrix)}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      isLight ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    Reset to {activeMatKey}
                  </button>
                </div>
              </div>

              {/* Current Working Matrix in ERO */}
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 overflow-x-auto text-center">
                <div className="inline-block py-1">
                  <MathView
                    math={matrixToLatex(eroMatrix, displayMode)}
                    displayMode
                  />
                </div>
              </div>

              {/* Operation Builder */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-semibold text-slate-400">Operation:</span>
                  {[
                    { type: 'add', label: 'R_i + k·R_j → R_i' },
                    { type: 'swap', label: 'R_i ↔ R_j' },
                    { type: 'scale', label: 'k·R_i → R_i' },
                  ].map(item => (
                    <button
                      key={item.type}
                      onClick={() => setEroType(item.type as any)}
                      className={`rounded-lg px-2.5 py-1 font-mono font-bold transition ${
                        eroType === item.type
                          ? 'bg-cyan-600 text-white'
                          : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2 text-xs">
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400">Target Row R:</span>
                    <select
                      value={eroR1}
                      onChange={e => setEroR1(Number(e.target.value))}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100"
                    >
                      {eroMatrix.map((_, i) => (
                        <option key={i} value={i + 1}>
                          Row {i + 1}
                        </option>
                      ))}
                    </select>
                  </div>

                  {eroType !== 'scale' && (
                    <div className="flex items-center gap-1">
                      <span className="text-slate-400">Second Row R:</span>
                      <select
                        value={eroR2}
                        onChange={e => setEroR2(Number(e.target.value))}
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100"
                      >
                        {eroMatrix.map((_, i) => (
                          <option key={i} value={i + 1}>
                            Row {i + 1}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {eroType !== 'swap' && (
                    <div className="flex items-center gap-1">
                      <span className="text-slate-400">Factor k:</span>
                      <input
                        type="number"
                        value={eroK}
                        onChange={e => setEroK(parseFloat(e.target.value) || 1)}
                        className="w-16 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-center font-mono text-slate-100"
                      />
                    </div>
                  )}

                  <button
                    onClick={handleApplyERO}
                    className="ml-auto rounded-xl bg-cyan-600 px-4 py-1.5 font-bold text-white hover:bg-cyan-500 transition"
                  >
                    Apply Step
                  </button>
                </div>
              </div>

              {/* Applied ERO Audit Trail */}
              {eroHistory.length > 0 && (
                <div className="text-xs space-y-1">
                  <span className="font-semibold text-slate-400">
                    Operation Steps:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {eroHistory.map((h, i) => (
                      <span
                        key={i}
                        className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-cyan-300"
                      >
                        Step {i + 1}: <MathView math={h.notation} />
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Subview 3: Linear System Solver (AX = B) */}
          {activeSubView === 'system' && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <Binary className="h-4 w-4 text-emerald-400" />
                  <span>Linear System Solver (AX = B)</span>
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  Gauss-Jordan & Inversion
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">
                    Coefficient Matrix A:
                  </label>
                  <select
                    value={sysMatAKey}
                    onChange={e => setSysMatAKey(e.target.value as MatrixKey)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2 text-slate-100 font-mono"
                  >
                    {['MatA', 'MatB', 'MatC'].map(k => (
                      <option key={k} value={k}>
                        {k} ({matrices[k as MatrixKey].length}×
                        {matrices[k as MatrixKey][0]?.length})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">
                    Constant Vector B:
                  </label>
                  <div className="flex items-center gap-2">
                    {matrices[sysMatAKey].map((_, i) => (
                      <input
                        key={i}
                        type="number"
                        value={sysVecB[i] ?? 0}
                        onChange={e => {
                          const val = parseFloat(e.target.value) || 0;
                          setSysVecB(prev => {
                            const next = [...prev];
                            next[i] = val;
                            return next;
                          });
                        }}
                        placeholder={`b_${i + 1}`}
                        className="w-14 rounded-lg border border-slate-700 bg-slate-950 p-2 text-center font-mono text-slate-100"
                      />
                    ))}
                  </div>
                </div>
              </div>

              <button
                onClick={handleSolveSystem}
                className="w-full rounded-xl bg-emerald-600 py-2.5 font-bold text-white hover:bg-emerald-500 transition shadow-md shadow-emerald-600/20"
              >
                Solve System (AX = B)
              </button>
            </div>
          )}

          {/* Subview 4: Eigenvalues & Spectrum */}
          {activeSubView === 'eigen' && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-purple-400" />
                  <span>Eigenvalues & Characteristic Equation</span>
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  Square Matrices
                </span>
              </div>

              <p className="text-xs text-slate-400">
                Solves det(A − λI) = 0 to extract the spectrum of eigenvalues and corresponding eigenvectors for {activeMatKey}.
              </p>

              <button
                onClick={handleComputeEigen}
                className="w-full rounded-xl bg-purple-600 py-2.5 font-bold text-white hover:bg-purple-500 transition shadow-md shadow-purple-600/20"
              >
                Compute Eigenvalues & Eigenvectors
              </button>
            </div>
          )}

          {/* Subview 5: LU Factorization */}
          {activeSubView === 'lu' && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-amber-400" />
                  <span>Doolittle LU Factorization (A = L · U)</span>
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  Triangular Decomposition
                </span>
              </div>

              <p className="text-xs text-slate-400">
                Decomposes {activeMatKey} into lower triangular matrix L and upper triangular matrix U.
              </p>

              <button
                onClick={handleComputeLU}
                className="w-full rounded-xl bg-amber-600 py-2.5 font-bold text-white hover:bg-amber-500 transition shadow-md shadow-amber-600/20"
              >
                Factorize A = L · U
              </button>
            </div>
          )}

          {/* Primary Result Display Card or Progress Skeleton */}
          {isCalculating ? (
            <ComputationProgress
              variant="matrix"
              title="Matrix Linear Algebra Engine"
              message={calcMessage}
            />
          ) : (
            <div className="rounded-2xl border border-slate-800 bg-slate-950/90 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-2">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    {resultTitle}
                  </span>
                  <CopyLatexButton
                    latex={resultLatex || String(resultScalar || '')}
                    fallbackText={resultScalar ? String(resultScalar) : ''}
                    size="xs"
                    variant="pill"
                  />
                </div>

                {activeSteps.length > 0 && (
                  <button
                    onClick={() =>
                      onOpenSteps(
                        resultTitle,
                        'Matrix Computation',
                        resultScalar ? String(resultScalar) : 'Matrix Result',
                        activeSteps,
                        'Linear Algebra - Casio fx-991CW'
                      )
                    }
                    className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>View Derivation Steps</span>
                  </button>
                )}
              </div>

              {/* Display in Natural Math LaTeX (Fraction or Decimal according to mode) */}
              <div className="py-2 min-h-16 flex items-center justify-center">
                {resultMatrix ? (
                  <div className="overflow-x-auto py-2">
                    <MathView math={resultLatex} displayMode />
                  </div>
                ) : (
                  <div className="text-xl font-bold font-mono text-emerald-400 text-center py-2">
                    <MathView math={resultLatex || String(resultScalar)} />
                  </div>
                )}
              </div>

              {/* Store Result to Memory Slot */}
              {resultMatrix && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800 text-xs text-slate-400">
                  <span>Save Result to Matrix Register:</span>
                  <div className="flex items-center gap-1.5">
                    {(['MatA', 'MatB', 'MatC', 'MatD'] as MatrixKey[]).map(key => (
                      <button
                        key={key}
                        onClick={() => handleStoreTo(key, resultMatrix)}
                        className="rounded-md bg-slate-800 px-2.5 py-1 font-mono text-indigo-300 hover:bg-indigo-600 hover:text-white transition"
                      >
                        → {key}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
