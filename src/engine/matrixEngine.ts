import * as math from 'mathjs';
import { RrefStep, StepItem } from '../types/math';

export type MatrixDisplayMode = 'fraction' | 'decimal';

// Greatest Common Divisor
function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b > 1e-9) {
    const t = b;
    b = a % b;
    a = t;
  }
  return Math.round(a) || 1;
}

// Convert floating point to exact simplified fraction representation if near rational
export function toExactFraction(val: number): {
  text: string;
  latex: string;
  num: number;
  den: number;
} {
  if (Math.abs(val) < 1e-12) return { text: '0', latex: '0', num: 0, den: 1 };
  const sign = val < 0 ? -1 : 1;
  const absVal = Math.abs(val);

  // Check integer
  if (Math.abs(absVal - Math.round(absVal)) < 1e-8) {
    const intVal = Math.round(val);
    return { text: `${intVal}`, latex: `${intVal}`, num: intVal, den: 1 };
  }

  // Find best fraction with denominator up to 1000
  let bestNum = Math.round(absVal);
  let bestDen = 1;
  let minError = Math.abs(absVal - bestNum);

  for (let den = 2; den <= 800; den++) {
    const num = Math.round(absVal * den);
    const err = Math.abs(absVal - num / den);
    if (err < minError) {
      minError = err;
      bestNum = num;
      bestDen = den;
      if (err < 1e-7) break;
    }
  }

  if (minError < 1e-5) {
    const g = gcd(bestNum, bestDen);
    const numFinal = (sign * bestNum) / g;
    const denFinal = bestDen / g;
    return {
      text: `${numFinal}/${denFinal}`,
      latex: denFinal === 1 ? `${numFinal}` : `\\frac{${numFinal}}{${denFinal}}`,
      num: numFinal,
      den: denFinal,
    };
  }

  const rounded = Math.round(val * 1e4) / 1e4;
  return { text: `${rounded}`, latex: `${rounded}`, num: rounded, den: 1 };
}

export function formatMatrixEntry(val: number, mode: MatrixDisplayMode = 'fraction'): string {
  if (mode === 'fraction') {
    return toExactFraction(val).latex;
  }
  const rounded = Math.round(val * 1e4) / 1e4;
  return `${rounded}`;
}

export function matrixToLatex(
  matrix: number[][],
  mode: MatrixDisplayMode = 'fraction'
): string {
  if (!matrix || matrix.length === 0) return '';
  const rows = matrix
    .map(row => row.map(v => formatMatrixEntry(v, mode)).join(' & '))
    .join(' \\\\ ');
  return `\\begin{pmatrix} ${rows} \\end{pmatrix}`;
}

export function createZeroMatrix(rows: number, cols: number): number[][] {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => 0));
}

export function createIdentityMatrix(n: number): number[][] {
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => (r === c ? 1 : 0))
  );
}

export function createRandomMatrix(rows: number, cols: number, min = -5, max = 9): number[][] {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => Math.floor(Math.random() * (max - min + 1)) + min)
  );
}

export function createDiagonalMatrix(diag: number[]): number[][] {
  const n = diag.length;
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => (r === c ? diag[r] : 0))
  );
}

export function matrixAdd(
  A: number[][],
  B: number[][],
  mode: MatrixDisplayMode = 'fraction'
): {
  result: number[][] | null;
  text: string;
  latex: string;
  steps: StepItem[];
} {
  if (A.length !== B.length || A[0].length !== B[0].length) {
    return {
      result: null,
      text: `Dimension Error: Matrix A is ${A.length}×${A[0].length} but Matrix B is ${B.length}×${B[0].length}. Addition requires identical dimensions.`,
      latex: '',
      steps: [],
    };
  }
  const result = math.add(A, B) as number[][];
  return {
    result,
    text: 'Matrix addition complete',
    latex: `${matrixToLatex(A, mode)} + ${matrixToLatex(B, mode)} = ${matrixToLatex(result, mode)}`,
    steps: [
      {
        step: 1,
        title: 'Element-wise Matrix Addition',
        latex: `(A + B)_{ij} = A_{ij} + B_{ij}`,
        explanation: `Sum corresponding entries in each row and column across dimensions ${A.length}×${A[0].length}.`,
      },
    ],
  };
}

export function matrixSubtract(
  A: number[][],
  B: number[][],
  mode: MatrixDisplayMode = 'fraction'
): {
  result: number[][] | null;
  text: string;
  latex: string;
  steps: StepItem[];
} {
  if (A.length !== B.length || A[0].length !== B[0].length) {
    return {
      result: null,
      text: `Dimension Error: Matrix A is ${A.length}×${A[0].length} but Matrix B is ${B.length}×${B[0].length}. Subtraction requires identical dimensions.`,
      latex: '',
      steps: [],
    };
  }
  const result = math.subtract(A, B) as number[][];
  return {
    result,
    text: 'Matrix subtraction complete',
    latex: `${matrixToLatex(A, mode)} - ${matrixToLatex(B, mode)} = ${matrixToLatex(result, mode)}`,
    steps: [
      {
        step: 1,
        title: 'Element-wise Matrix Subtraction',
        latex: `(A - B)_{ij} = A_{ij} - B_{ij}`,
        explanation: `Subtract each entry of Matrix B from the corresponding entry in Matrix A.`,
      },
    ],
  };
}

export function matrixMultiply(
  A: number[][],
  B: number[][],
  mode: MatrixDisplayMode = 'fraction'
): {
  product: number[][] | null;
  text: string;
  latex: string;
  steps: StepItem[];
} {
  if (A[0].length !== B.length) {
    return {
      product: null,
      text: `Dimension Error: Columns of A (${A[0].length}) must equal Rows of B (${B.length}) for matrix multiplication.`,
      latex: '',
      steps: [],
    };
  }
  const raw = math.multiply(A, B) as number[][];
  const cleaned = raw.map(r => r.map(v => Math.round(v * 1e6) / 1e6));

  // Build first entry dot-product explanation for pedagogical value
  const r0 = A[0];
  const c0 = B.map(row => row[0]);
  const dotStr = r0.map((v, i) => `(${v})(${c0[i]})`).join(' + ');

  return {
    product: cleaned,
    text: 'Matrix product complete',
    latex: `${matrixToLatex(A, mode)} \\times ${matrixToLatex(B, mode)} = ${matrixToLatex(cleaned, mode)}`,
    steps: [
      {
        step: 1,
        title: 'Conformability & Output Dimension',
        latex: `(${A.length} \\times ${A[0].length}) \\cdot (${B.length} \\times ${B[0].length}) \\implies ${A.length} \\times ${B[0].length}`,
        explanation: `Inner dimensions match (${A[0].length} = ${B.length}). The resulting matrix will have size ${A.length} × ${B[0].length}.`,
      },
      {
        step: 2,
        title: 'Row-by-Column Dot Product Formula',
        latex: `(AB)_{ij} = \\sum_{k=1}^{n} A_{ik} B_{kj}`,
        explanation: `Entry (1, 1) = ${dotStr} = ${cleaned[0][0]}. Repeat for all row-column pairs.`,
      },
    ],
  };
}

export function matrixScalarMultiply(
  A: number[][],
  k: number,
  mode: MatrixDisplayMode = 'fraction'
): {
  result: number[][];
  latex: string;
  steps: StepItem[];
} {
  const result = (math.multiply(A, k) as number[][]).map(r =>
    r.map(v => Math.round(v * 1e6) / 1e6)
  );
  return {
    result,
    latex: `${k} \\cdot ${matrixToLatex(A, mode)} = ${matrixToLatex(result, mode)}`,
    steps: [
      {
        step: 1,
        title: 'Scalar Multiplication',
        latex: `(kA)_{ij} = k \\cdot A_{ij}`,
        explanation: `Multiply every entry in Matrix A by scalar factor ${k}.`,
      },
    ],
  };
}

export function matrixTranspose(
  A: number[][],
  mode: MatrixDisplayMode = 'fraction'
): {
  transposed: number[][];
  latex: string;
  steps: StepItem[];
} {
  const transposed = math.transpose(A) as number[][];
  return {
    transposed,
    latex: `${matrixToLatex(A, mode)}^T = ${matrixToLatex(transposed, mode)}`,
    steps: [
      {
        step: 1,
        title: 'Transpose Transformation',
        latex: `(A^T)_{ij} = A_{ji}`,
        explanation: `Rows become columns and columns become rows. Size changes from ${A.length}×${A[0].length} to ${transposed.length}×${transposed[0].length}.`,
      },
    ],
  };
}

export function matrixDeterminant(
  A: number[][],
  mode: MatrixDisplayMode = 'fraction'
): {
  det: number;
  latex: string;
  steps: StepItem[];
} {
  if (A.length !== A[0].length) {
    return {
      det: NaN,
      latex: '\\text{Determinant is undefined for non-square matrices}',
      steps: [
        {
          step: 1,
          title: 'Square Matrix Required',
          latex: `\\text{Matrix is } ${A.length} \\times ${A[0].length}`,
          explanation: 'Only square matrices (n × n) have determinants.',
        },
      ],
    };
  }

  try {
    const rawDet = math.det(A);
    const det = Math.round(rawDet * 1e8) / 1e8;
    const n = A.length;
    const steps: StepItem[] = [];

    if (n === 1) {
      steps.push({
        step: 1,
        title: '1×1 Matrix Determinant',
        latex: `\\det([a]) = a = ${A[0][0]}`,
        explanation: `The determinant of a 1×1 matrix is simply its single element.`,
      });
    } else if (n === 2) {
      const ad = A[0][0] * A[1][1];
      const bc = A[0][1] * A[1][0];
      steps.push({
        step: 1,
        title: '2×2 Cross-Product Formula',
        latex: `\\det\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix} = ad - bc`,
        explanation: `\\det(A) = (${A[0][0]})(${A[1][1]}) - (${A[0][1]})(${A[1][0]}) = ${ad} - (${bc}) = ${det}.`,
      });
    } else if (n === 3) {
      const a = A[0][0], b = A[0][1], c = A[0][2];
      const m1 = A[1][1] * A[2][2] - A[1][2] * A[2][1];
      const m2 = A[1][0] * A[2][2] - A[1][2] * A[2][0];
      const m3 = A[1][0] * A[2][1] - A[1][1] * A[2][0];

      steps.push({
        step: 1,
        title: 'Laplace Expansion Along Row 1',
        latex: `\\det(A) = a_{11} M_{11} - a_{12} M_{12} + a_{13} M_{13}`,
        explanation: `Expand by first row minors: ${a}(${m1}) - ${b}(${m2}) + ${c}(${m3}).`,
      });
      steps.push({
        step: 2,
        title: 'Combine Evaluated 2×2 Minors',
        latex: `\\det(A) = (${a})(${m1}) - (${b})(${m2}) + (${c})(${m3}) = ${det}`,
        explanation: `Final determinant result is ${det}.`,
      });
    } else {
      steps.push({
        step: 1,
        title: 'Gaussian Elimination / Pivot Diagonal Product',
        latex: `\\det(A) = (-1)^s \\prod_{i=1}^{n} U_{ii} = ${det}`,
        explanation: `Computed via row reduction to upper triangular form, taking the product of the pivot diagonal elements.`,
      });
    }

    const detLatex = mode === 'fraction' ? toExactFraction(det).latex : `${det}`;

    return {
      det,
      latex: `\\det${matrixToLatex(A, mode)} = ${detLatex}`,
      steps,
    };
  } catch {
    return { det: NaN, latex: '', steps: [] };
  }
}

export function matrixInverse(
  A: number[][],
  mode: MatrixDisplayMode = 'fraction'
): {
  inverse: number[][] | null;
  text: string;
  latex: string;
  steps: StepItem[];
} {
  if (A.length !== A[0].length) {
    return {
      inverse: null,
      text: 'Square matrix required: Matrix must be n × n to possess an inverse.',
      latex: '\\text{Inverse undefined (non-square)}',
      steps: [],
    };
  }

  try {
    const rawDet = math.det(A);
    const det = Math.round(rawDet * 1e8) / 1e8;

    if (Math.abs(det) < 1e-10) {
      return {
        inverse: null,
        text: 'Singular Matrix: Determinant is 0. Inverse matrix does not exist.',
        latex: '\\det(A) = 0 \\implies A^{-1} \\text{ does not exist}',
        steps: [
          {
            step: 1,
            title: 'Singularity Test (det = 0)',
            latex: `\\det(A) = 0`,
            explanation: 'A matrix is invertible (non-singular) if and only if its determinant is non-zero.',
          },
        ],
      };
    }

    const inv = math.inv(A) as number[][];
    const cleaned = inv.map(row => row.map(v => Math.round(v * 1e6) / 1e6));

    const steps: StepItem[] = [
      {
        step: 1,
        title: 'Check Invertibility',
        latex: `\\det(A) = ${det} \\neq 0`,
        explanation: 'Matrix is non-singular, confirming an inverse matrix exists.',
      },
      {
        step: 2,
        title: 'Gauss-Jordan Row Reduction on Augmented Matrix',
        latex: `[A \\mid I] \\xrightarrow{\\text{RREF}} [I \\mid A^{-1}]`,
        explanation: 'Augment with the identity matrix and row-reduce until the left side is transformed into I.',
      },
      {
        step: 3,
        title: 'Inverse Matrix A⁻¹',
        latex: `A^{-1} = ${matrixToLatex(cleaned, mode)}`,
        explanation: 'Resulting inverse matrix verified by condition A · A⁻¹ = I.',
      },
    ];

    return {
      inverse: cleaned,
      text: 'Inverse calculated successfully',
      latex: `A^{-1} = ${matrixToLatex(cleaned, mode)}`,
      steps,
    };
  } catch (err: any) {
    return {
      inverse: null,
      text: err.message || 'Inverse computation failed',
      latex: '',
      steps: [],
    };
  }
}

export function matrixPowers(
  A: number[][],
  power: number,
  mode: MatrixDisplayMode = 'fraction'
): {
  result: number[][] | null;
  latex: string;
  steps: StepItem[];
} {
  if (A.length !== A[0].length) {
    return {
      result: null,
      latex: '\\text{Matrix power requires a square matrix}',
      steps: [],
    };
  }

  const n = A.length;
  if (power === 0) {
    const ident = createIdentityMatrix(n);
    return {
      result: ident,
      latex: `${matrixToLatex(A, mode)}^0 = ${matrixToLatex(ident, mode)}`,
      steps: [
        {
          step: 1,
          title: 'Zeroth Power of Matrix',
          latex: `A^0 = I_{${n}}`,
          explanation: 'Any non-singular square matrix raised to power 0 equals the identity matrix.',
        },
      ],
    };
  }

  if (power === 1) {
    return {
      result: A,
      latex: `${matrixToLatex(A, mode)}^1 = ${matrixToLatex(A, mode)}`,
      steps: [],
    };
  }

  if (power === -1) {
    const invRes = matrixInverse(A, mode);
    return {
      result: invRes.inverse,
      latex: invRes.latex,
      steps: invRes.steps,
    };
  }

  if (power === 2) {
    const p2 = math.multiply(A, A) as number[][];
    const cleaned = p2.map(r => r.map(v => Math.round(v * 1e6) / 1e6));
    return {
      result: cleaned,
      latex: `${matrixToLatex(A, mode)}^2 = ${matrixToLatex(cleaned, mode)}`,
      steps: [
        {
          step: 1,
          title: 'Matrix Square (A × A)',
          latex: `A^2 = A \\times A`,
          explanation: 'Compute self-multiplication by taking row-by-column dot products of matrix A with itself.',
        },
      ],
    };
  }

  if (power === 3) {
    const p2 = math.multiply(A, A) as number[][];
    const p3 = math.multiply(p2, A) as number[][];
    const cleaned = p3.map(r => r.map(v => Math.round(v * 1e6) / 1e6));
    return {
      result: cleaned,
      latex: `${matrixToLatex(A, mode)}^3 = ${matrixToLatex(cleaned, mode)}`,
      steps: [
        {
          step: 1,
          title: 'Matrix Cube (A² × A)',
          latex: `A^3 = (A \\times A) \\times A = A^2 \\times A`,
          explanation: 'First compute A², then multiply the result by matrix A.',
        },
      ],
    };
  }

  // General power
  try {
    let curr = createIdentityMatrix(n);
    const absPower = Math.abs(power);
    let base = A;
    if (power < 0) {
      const inv = matrixInverse(A, mode);
      if (!inv.inverse) throw new Error('Cannot compute negative power of singular matrix');
      base = inv.inverse;
    }

    for (let i = 0; i < absPower; i++) {
      curr = math.multiply(curr, base) as number[][];
    }
    const cleaned = curr.map(r => r.map(v => Math.round(v * 1e6) / 1e6));

    return {
      result: cleaned,
      latex: `${matrixToLatex(A, mode)}^{${power}} = ${matrixToLatex(cleaned, mode)}`,
      steps: [
        {
          step: 1,
          title: `Matrix Power A^${power}`,
          latex: `A^{${power}} = ${matrixToLatex(cleaned, mode)}`,
          explanation: `Computed through repeated multiplication of ${absPower} factors.`,
        },
      ],
    };
  } catch {
    return { result: null, latex: '\\text{Power computation error}', steps: [] };
  }
}

export function matrixTrace(
  A: number[][],
  mode: MatrixDisplayMode = 'fraction'
): {
  trace: number;
  latex: string;
  steps: StepItem[];
} {
  let tr = 0;
  const n = Math.min(A.length, A[0].length);
  const diagElements: number[] = [];
  for (let i = 0; i < n; i++) {
    tr += A[i][i];
    diagElements.push(A[i][i]);
  }
  const rounded = Math.round(tr * 1e8) / 1e8;
  const trLatex = mode === 'fraction' ? toExactFraction(rounded).latex : `${rounded}`;

  return {
    trace: rounded,
    latex: `\\text{Tr}${matrixToLatex(A, mode)} = ${trLatex}`,
    steps: [
      {
        step: 1,
        title: 'Sum of Main Diagonal Elements',
        latex: `\\text{Tr}(A) = \\sum_{i=1}^{n} A_{ii} = ${diagElements.join(' + ')} = ${trLatex}`,
        explanation: `Sum all elements along the principal diagonal: ${diagElements.join(' + ')}.`,
      },
    ],
  };
}

export function computeRREF(matrix: number[][]): {
  rref: number[][];
  steps: RrefStep[];
  rank: number;
} {
  const m = matrix.length;
  const n = matrix[0].length;
  const A = matrix.map(row => [...row]);
  const steps: RrefStep[] = [];

  let lead = 0;
  let stepCount = 1;

  steps.push({
    step: stepCount++,
    matrix: A.map(row => [...row]),
    description: 'Initial Matrix',
  });

  for (let r = 0; r < m; r++) {
    if (lead >= n) break;
    let i = r;
    while (Math.abs(A[i][lead]) < 1e-10) {
      i++;
      if (i === m) {
        i = r;
        lead++;
        if (lead === n) break;
      }
    }
    if (lead >= n) break;

    if (i !== r) {
      const temp = A[i];
      A[i] = A[r];
      A[r] = temp;
      steps.push({
        step: stepCount++,
        matrix: A.map(row => [...row]),
        description: `Swap Row ${r + 1} and Row ${i + 1} (R_${r + 1} \\leftrightarrow R_${i + 1})`,
      });
    }

    const pivot = A[r][lead];
    if (Math.abs(pivot - 1) > 1e-10) {
      for (let j = 0; j < n; j++) {
        A[r][j] /= pivot;
      }
      steps.push({
        step: stepCount++,
        matrix: A.map(row => row.map(v => Math.round(v * 1e6) / 1e6)),
        description: `Normalize pivot: R_${r + 1} \\leftarrow \\frac{1}{${Math.round(pivot * 1e4) / 1e4}} R_${r + 1}`,
      });
    }

    for (let k = 0; k < m; k++) {
      if (k !== r) {
        const factor = A[k][lead];
        if (Math.abs(factor) > 1e-10) {
          for (let j = 0; j < n; j++) {
            A[k][j] -= factor * A[r][j];
          }
          steps.push({
            step: stepCount++,
            matrix: A.map(row => row.map(v => Math.round(v * 1e6) / 1e6)),
            description: `Eliminate column entry: R_${k + 1} \\leftarrow R_${k + 1} - (${Math.round(factor * 1e4) / 1e4}) R_${r + 1}`,
          });
        }
      }
    }
    lead++;
  }

  let rank = 0;
  for (let r = 0; r < m; r++) {
    const isNonZero = A[r].some(v => Math.abs(v) > 1e-8);
    if (isNonZero) rank++;
  }

  const finalRref = A.map(row => row.map(v => Math.round(v * 1e6) / 1e6));
  return { rref: finalRref, steps, rank };
}

export function matrixRank(
  A: number[][],
  mode: MatrixDisplayMode = 'fraction'
): {
  rank: number;
  latex: string;
  steps: StepItem[];
} {
  const { rank, rref } = computeRREF(A);
  return {
    rank,
    latex: `\\text{Rank}${matrixToLatex(A, mode)} = ${rank}`,
    steps: [
      {
        step: 1,
        title: 'Row-Reduce to Echelon Form',
        latex: `\\text{RREF}(A) = ${matrixToLatex(rref, mode)}`,
        explanation: 'Transform the matrix into reduced row echelon form.',
      },
      {
        step: 2,
        title: 'Count Non-Zero Pivot Rows',
        latex: `\\text{Rank}(A) = ${rank}`,
        explanation: `The number of non-zero rows in the echelon form is ${rank}, representing the dimension of the row/column space.`,
      },
    ],
  };
}

export function matrixRREF(
  A: number[][],
  mode: MatrixDisplayMode = 'fraction'
): {
  rref: number[][];
  latex: string;
  steps: StepItem[];
} {
  const { rref, steps } = computeRREF(A);
  const stepItems: StepItem[] = steps.map(s => ({
    step: s.step,
    title: s.description,
    latex: matrixToLatex(s.matrix, mode),
    explanation: s.description,
  }));

  return {
    rref,
    latex: `\\text{RREF}${matrixToLatex(A, mode)} = ${matrixToLatex(rref, mode)}`,
    steps: stepItems,
  };
}

// Sub-matrix by removing row i and column j
function getSubMatrix(A: number[][], rowToRemove: number, colToRemove: number): number[][] {
  return A.filter((_, r) => r !== rowToRemove).map(row =>
    row.filter((_, c) => c !== colToRemove)
  );
}

// Compute Cofactor Matrix C_ij = (-1)^(i+j) * det(M_ij)
export function matrixCofactor(
  A: number[][],
  mode: MatrixDisplayMode = 'fraction'
): {
  cofactor: number[][];
  latex: string;
  steps: StepItem[];
} {
  const n = A.length;
  if (n !== A[0].length) {
    return {
      cofactor: [],
      latex: '\\text{Cofactor matrix requires a square matrix}',
      steps: [],
    };
  }

  if (n === 1) {
    return {
      cofactor: [[1]],
      latex: `\\text{Cof}(A) = \\begin{pmatrix} 1 \\end{pmatrix}`,
      steps: [],
    };
  }

  const cofactor: number[][] = [];
  for (let r = 0; r < n; r++) {
    const row: number[] = [];
    for (let c = 0; c < n; c++) {
      const sub = getSubMatrix(A, r, c);
      const minorDet = math.det(sub);
      const sign = (r + c) % 2 === 0 ? 1 : -1;
      row.push(Math.round(sign * minorDet * 1e6) / 1e6);
    }
    cofactor.push(row);
  }

  return {
    cofactor,
    latex: `\\text{Cof}(A) = ${matrixToLatex(cofactor, mode)}`,
    steps: [
      {
        step: 1,
        title: 'Cofactor Definition',
        latex: `C_{ij} = (-1)^{i+j} \\det(M_{ij})`,
        explanation: 'Each entry is the signed determinant of the submatrix obtained by deleting row i and column j.',
      },
    ],
  };
}

// Adjugate (Adjoint) Matrix: Transpose of Cofactor Matrix
export function matrixAdjugate(
  A: number[][],
  mode: MatrixDisplayMode = 'fraction'
): {
  adjugate: number[][];
  latex: string;
  steps: StepItem[];
} {
  const n = A.length;
  if (n !== A[0].length) {
    return {
      adjugate: [],
      latex: '\\text{Adjugate requires a square matrix}',
      steps: [],
    };
  }

  const { cofactor } = matrixCofactor(A, mode);
  const adjugate = math.transpose(cofactor) as number[][];
  const cleaned = adjugate.map(r => r.map(v => Math.round(v * 1e6) / 1e6));

  return {
    adjugate: cleaned,
    latex: `\\operatorname{adj}${matrixToLatex(A, mode)} = ${matrixToLatex(cleaned, mode)}`,
    steps: [
      {
        step: 1,
        title: 'Compute Cofactor Matrix',
        latex: `C = ${matrixToLatex(cofactor, mode)}`,
        explanation: 'Calculate cofactors C_ij = (-1)^(i+j) * det(M_ij) for every element.',
      },
      {
        step: 2,
        title: 'Transpose the Cofactor Matrix',
        latex: `\\operatorname{adj}(A) = C^T = ${matrixToLatex(cleaned, mode)}`,
        explanation: 'The classical adjoint (adjugate) is the transpose of the cofactor matrix.',
      },
      {
        step: 3,
        title: 'Fundamental Identity Verification',
        latex: `A \\cdot \\operatorname{adj}(A) = \\det(A) \\cdot I`,
        explanation: 'This identity forms the basis of Cramer\'s rule and matrix inversion formula A⁻¹ = (1/det(A)) * adj(A).',
      },
    ],
  };
}

// LU Decomposition (Doolittle Algorithm: A = L * U)
export function matrixLU(
  A: number[][],
  mode: MatrixDisplayMode = 'fraction'
): {
  L: number[][];
  U: number[][];
  latex: string;
  steps: StepItem[];
  isPossible: boolean;
} {
  const n = A.length;
  if (n !== A[0].length) {
    return {
      L: [],
      U: [],
      latex: '\\text{LU decomposition requires a square matrix}',
      steps: [],
      isPossible: false,
    };
  }

  const L = createIdentityMatrix(n);
  const U = createZeroMatrix(n, n);

  for (let i = 0; i < n; i++) {
    // Upper Triangular
    for (let k = i; k < n; k++) {
      let sum = 0;
      for (let j = 0; j < i; j++) {
        sum += L[i][j] * U[j][k];
      }
      U[i][k] = Math.round((A[i][k] - sum) * 1e6) / 1e6;
    }

    // Lower Triangular
    for (let k = i + 1; k < n; k++) {
      let sum = 0;
      for (let j = 0; j < i; j++) {
        sum += L[k][j] * U[j][i];
      }
      if (Math.abs(U[i][i]) < 1e-10) {
        return {
          L: [],
          U: [],
          latex: '\\text{Zero pivot encountered: LU requires row permutation (PLU)}',
          steps: [],
          isPossible: false,
        };
      }
      L[k][i] = Math.round(((A[k][i] - sum) / U[i][i]) * 1e6) / 1e6;
    }
  }

  return {
    L,
    U,
    latex: `A = L \\cdot U = ${matrixToLatex(L, mode)} \\cdot ${matrixToLatex(U, mode)}`,
    steps: [
      {
        step: 1,
        title: 'Doolittle LU Factorization',
        latex: `A = L \\cdot U`,
        explanation: 'Decomposes matrix A into unit lower triangular matrix L and upper triangular matrix U.',
      },
      {
        step: 2,
        title: 'Lower Triangular Matrix L',
        latex: `L = ${matrixToLatex(L, mode)}`,
        explanation: 'Diagonal entries are 1; sub-diagonal entries contain elimination multipliers.',
      },
      {
        step: 3,
        title: 'Upper Triangular Matrix U',
        latex: `U = ${matrixToLatex(U, mode)}`,
        explanation: 'Upper triangular matrix containing the row-reduced echelon pivots.',
      },
    ],
    isPossible: true,
  };
}

// Characteristic Polynomial & Eigenvalues / Eigenvectors (2x2 and 3x3)
export function matrixEigen(
  A: number[][],
  mode: MatrixDisplayMode = 'fraction'
): {
  polynomialLatex: string;
  eigenvalues: number[];
  eigenvectors: { value: number; vector: number[] }[];
  latex: string;
  steps: StepItem[];
} {
  const n = A.length;
  if (n !== A[0].length) {
    return {
      polynomialLatex: '',
      eigenvalues: [],
      eigenvectors: [],
      latex: '\\text{Eigenvalues require a square matrix}',
      steps: [],
    };
  }

  try {
    const eigsResult = math.eigs(A);
    const rawVals: any[] = (eigsResult as any).values || [];
    const eigenvalues = rawVals.map(v => Math.round((typeof v === 'number' ? v : v.re) * 1e4) / 1e4);
    const rawVecs: any[] = (eigsResult as any).eigenvectors || [];
    const eigenvectors = rawVecs.map(ev => ({
      value: Math.round((typeof ev.value === 'number' ? ev.value : ev.value.re) * 1e4) / 1e4,
      vector: (ev.vector || []).map((x: any) => Math.round((typeof x === 'number' ? x : x.re) * 1e4) / 1e4),
    }));

    let polyLatex = '';
    const steps: StepItem[] = [];

    if (n === 2) {
      const tr = A[0][0] + A[1][1];
      const det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
      const trSign = tr >= 0 ? `- ${tr}\\lambda` : `+ ${Math.abs(tr)}\\lambda`;
      const detSign = det >= 0 ? `+ ${det}` : `- ${Math.abs(det)}`;
      polyLatex = `p(\\lambda) = \\lambda^2 ${tr !== 0 ? trSign : ''} ${det !== 0 ? detSign : ''} = 0`;

      steps.push({
        step: 1,
        title: 'Characteristic Equation (2×2)',
        latex: `\\det(A - \\lambda I) = \\lambda^2 - \\text{Tr}(A)\\lambda + \\det(A) = 0`,
        explanation: `With Trace = ${tr} and Determinant = ${det}, the equation is ${polyLatex}.`,
      });
    } else if (n === 3) {
      const c2 = A[0][0] + A[1][1] + A[2][2]; // Trace
      const m1 = A[0][0] * A[1][1] - A[0][1] * A[1][0];
      const m2 = A[1][1] * A[2][2] - A[1][2] * A[2][1];
      const m3 = A[0][0] * A[2][2] - A[0][2] * A[2][0];
      const c1 = m1 + m2 + m3;
      const c0 = math.det(A);
      polyLatex = `p(\\lambda) = \\lambda^3 - (${c2})\\lambda^2 + (${c1})\\lambda - (${Math.round(c0 * 1e4) / 1e4}) = 0`;

      steps.push({
        step: 1,
        title: 'Characteristic Equation (3×3)',
        latex: `\\det(A - \\lambda I) = \\lambda^3 - \\text{Tr}(A)\\lambda^2 + M\\lambda - \\det(A) = 0`,
        explanation: `Characteristic polynomial: ${polyLatex}.`,
      });
    }

    const valLatex = eigenvalues.map((v, i) => `\\lambda_{${i + 1}} = ${formatMatrixEntry(v, mode)}`).join(', \\; ');
    const vecLatex = eigenvectors
      .map(
        (ev, i) =>
          `\\vec{v}_{${i + 1}} = \\begin{pmatrix} ${ev.vector.map(x => formatMatrixEntry(x, mode)).join(' \\\\ ')} \\end{pmatrix}`
      )
      .join(', \\; ');

    steps.push({
      step: 2,
      title: 'Roots of Characteristic Polynomial (Eigenvalues)',
      latex: valLatex,
      explanation: 'Solve p(λ) = 0 to obtain the spectrum of eigenvalues.',
    });

    steps.push({
      step: 3,
      title: 'Corresponding Eigenvectors',
      latex: vecLatex,
      explanation: 'For each eigenvalue λ, solve the homogeneous linear system (A - λI)v = 0.',
    });

    return {
      polynomialLatex: polyLatex,
      eigenvalues,
      eigenvectors,
      latex: `${valLatex} \\quad | \\quad ${vecLatex}`,
      steps,
    };
  } catch {
    return {
      polynomialLatex: '',
      eigenvalues: [],
      eigenvectors: [],
      latex: '\\text{Eigenvalue computation failed}',
      steps: [],
    };
  }
}

// Linear System Solver (A X = B)
export function solveMatrixSystem(
  A: number[][],
  B: number[],
  mode: MatrixDisplayMode = 'fraction'
): {
  solution: number[] | null;
  rref: number[][];
  steps: RrefStep[];
  status: 'unique' | 'infinite' | 'inconsistent';
  latex: string;
} {
  const m = A.length;
  const n = A[0].length;
  const aug = A.map((row, i) => [...row, B[i]]);

  const { rref, steps, rank } = computeRREF(aug);

  for (let r = 0; r < m; r++) {
    const allZeroCoeffs = rref[r].slice(0, n).every(v => Math.abs(v) < 1e-6);
    const nonZeroConst = Math.abs(rref[r][n]) > 1e-6;
    if (allZeroCoeffs && nonZeroConst) {
      return {
        solution: null,
        rref,
        steps,
        status: 'inconsistent',
        latex: '\\text{Inconsistent System (No Solution)}',
      };
    }
  }

  if (rank < n) {
    return {
      solution: null,
      rref,
      steps,
      status: 'infinite',
      latex: '\\text{Dependent System (Infinitely Many Solutions)}',
    };
  }

  const solution = rref.slice(0, n).map(row => Math.round(row[n] * 1e6) / 1e6);
  const solLatex = solution
    .map((val, idx) => `x_{${idx + 1}} = ${formatMatrixEntry(val, mode)}`)
    .join(', \\; ');

  return {
    solution,
    rref,
    steps,
    status: 'unique',
    latex: solLatex,
  };
}

// Elementary Row Operation (ERO) on matrix
export type RowOpType = 'swap' | 'scale' | 'add';
export interface RowOperation {
  type: RowOpType;
  r1: number; // 0-indexed
  r2?: number; // 0-indexed
  k?: number; // scalar
}

export function applyRowOperation(
  matrix: number[][],
  op: RowOperation
): {
  result: number[][];
  notation: string;
  explanation: string;
} {
  const res = matrix.map(row => [...row]);
  const m = res.length;
  const n = res[0].length;

  if (op.type === 'swap') {
    const r1 = op.r1;
    const r2 = op.r2 ?? 0;
    if (r1 >= 0 && r1 < m && r2 >= 0 && r2 < m && r1 !== r2) {
      const temp = res[r1];
      res[r1] = res[r2];
      res[r2] = temp;
      return {
        result: res,
        notation: `R_{${r1 + 1}} \\leftrightarrow R_{${r2 + 1}}`,
        explanation: `Swap Row ${r1 + 1} with Row ${r2 + 1}.`,
      };
    }
  } else if (op.type === 'scale') {
    const r = op.r1;
    const k = op.k ?? 1;
    if (r >= 0 && r < m && Math.abs(k) > 1e-10) {
      for (let j = 0; j < n; j++) {
        res[r][j] = Math.round(res[r][j] * k * 1e6) / 1e6;
      }
      return {
        result: res,
        notation: `R_{${r + 1}} \\leftarrow (${k}) R_{${r + 1}}`,
        explanation: `Multiply Row ${r + 1} by scalar ${k}.`,
      };
    }
  } else if (op.type === 'add') {
    const r1 = op.r1;
    const r2 = op.r2 ?? 0;
    const k = op.k ?? 1;
    if (r1 >= 0 && r1 < m && r2 >= 0 && r2 < m && r1 !== r2) {
      for (let j = 0; j < n; j++) {
        res[r1][j] = Math.round((res[r1][j] + k * res[r2][j]) * 1e6) / 1e6;
      }
      const signStr = k >= 0 ? `+ ${k}` : `- ${Math.abs(k)}`;
      return {
        result: res,
        notation: `R_{${r1 + 1}} \\leftarrow R_{${r1 + 1}} ${signStr} R_{${r2 + 1}}`,
        explanation: `Add ${k} times Row ${r2 + 1} into Row ${r1 + 1}.`,
      };
    }
  }

  return {
    result: res,
    notation: '\\text{Identity Operation}',
    explanation: 'No row operation applied.',
  };
}

// Casio fx-991CW Matrix Expression Parser & Evaluator
// Supports expressions like:
// "MatA + MatB", "3 * MatA - 2 * MatB", "MatA * MatB", "MatA^2", "MatA^3", "MatA^-1", "Det(MatA)", "Trn(MatA)", "Adj(MatA)", "Rank(MatA)", "Tr(MatA)"
export function evaluateMatrixExpression(
  expression: string,
  matrices: {
    MatA: number[][];
    MatB: number[][];
    MatC: number[][];
    MatD: number[][];
    MatAns?: number[][];
  },
  mode: MatrixDisplayMode = 'fraction'
): {
  type: 'matrix' | 'scalar' | 'error';
  matrixResult: number[][] | null;
  scalarResult: number | null;
  text: string;
  latex: string;
  steps: StepItem[];
} {
  if (!expression || !expression.trim()) {
    return {
      type: 'error',
      matrixResult: null,
      scalarResult: null,
      text: 'Empty matrix expression',
      latex: '',
      steps: [],
    };
  }

  try {
    // Normalize unicode symbols & casio notations
    let expr = expression
      .replace(/×/g, '*')
      .replace(/−/g, '-')
      .replace(/·/g, '*')
      .replace(/²/g, '^2')
      .replace(/³/g, '^3')
      .replace(/⁻¹/g, '^-1')
      .replace(/ᵀ/g, "'");

    // Standardize matrix identifiers
    expr = expr
      .replace(/\bmata\b/gi, 'MatA')
      .replace(/\bmatb\b/gi, 'MatB')
      .replace(/\bmatc\b/gi, 'MatC')
      .replace(/\bmatd\b/gi, 'MatD')
      .replace(/\bmatans\b/gi, 'MatAns')
      .replace(/\bans\b/gi, 'MatAns');

    // Handle implicit multiplication like 2MatA -> 2 * MatA
    expr = expr.replace(/(\d)\s*(Mat[A-D]|MatAns)/g, '$1 * $2');
    expr = expr.replace(/(Mat[A-D]|MatAns)\s*(\()/g, '$1 * $2');

    function toArr(m: any): number[][] {
      if (!m) return [];
      if (typeof m.toArray === 'function') return m.toArray();
      if (Array.isArray(m)) {
        return Array.isArray(m[0]) ? m : [m];
      }
      return [[Number(m)]];
    }

    const scope: Record<string, any> = {
      MatA: matrices.MatA,
      MatB: matrices.MatB,
      MatC: matrices.MatC,
      MatD: matrices.MatD,
      MatAns: matrices.MatAns || matrices.MatA,
      // Built-in Casio Matrix Functions
      Det: (m: any) => matrixDeterminant(toArr(m), mode).det,
      det: (m: any) => matrixDeterminant(toArr(m), mode).det,
      Trn: (m: any) => matrixTranspose(toArr(m), mode).transposed,
      trn: (m: any) => matrixTranspose(toArr(m), mode).transposed,
      Inv: (m: any) => {
        const inv = matrixInverse(toArr(m), mode);
        if (!inv.inverse) throw new Error('Singular matrix in Inv()');
        return inv.inverse;
      },
      inv: (m: any) => {
        const inv = matrixInverse(toArr(m), mode);
        if (!inv.inverse) throw new Error('Singular matrix in Inv()');
        return inv.inverse;
      },
      Adj: (m: any) => matrixAdjugate(toArr(m), mode).adjugate,
      adj: (m: any) => matrixAdjugate(toArr(m), mode).adjugate,
      Rank: (m: any) => matrixRank(toArr(m), mode).rank,
      rank: (m: any) => matrixRank(toArr(m), mode).rank,
      Tr: (m: any) => matrixTrace(toArr(m), mode).trace,
      tr: (m: any) => matrixTrace(toArr(m), mode).trace,
      trace: (m: any) => matrixTrace(toArr(m), mode).trace,
      Cof: (m: any) => matrixCofactor(toArr(m), mode).cofactor,
      cof: (m: any) => matrixCofactor(toArr(m), mode).cofactor,
      Identity: (n: number) => createIdentityMatrix(n),
      identity: (n: number) => createIdentityMatrix(n),
    };

    const evaluated = math.evaluate(expr, scope);

    if (evaluated && (typeof evaluated === 'object' || Array.isArray(evaluated))) {
      const rawArr = toArr(evaluated);
      const cleaned = rawArr.map(row => row.map(v => Math.round(v * 1e6) / 1e6));
      return {
        type: 'matrix',
        matrixResult: cleaned,
        scalarResult: null,
        text: `Matrix Result (${cleaned.length}×${cleaned[0].length})`,
        latex: matrixToLatex(cleaned, mode),
        steps: [
          {
            step: 1,
            title: 'Matrix Expression Evaluation',
            latex: `${expression} = ${matrixToLatex(cleaned, mode)}`,
            explanation: `Computed matrix result using Casio fx-991CW Natural V.P.A.M. algebraic syntax.`,
          },
        ],
      };
    } else if (typeof evaluated === 'number') {
      const rounded = Math.round(evaluated * 1e8) / 1e8;
      const valLatex = mode === 'fraction' ? toExactFraction(rounded).latex : `${rounded}`;
      return {
        type: 'scalar',
        matrixResult: null,
        scalarResult: rounded,
        text: `${rounded}`,
        latex: `${valLatex}`,
        steps: [
          {
            step: 1,
            title: 'Scalar Evaluation',
            latex: `${expression} = ${valLatex}`,
            explanation: `Calculated scalar value = ${rounded}.`,
          },
        ],
      };
    }

    return {
      type: 'error',
      matrixResult: null,
      scalarResult: null,
      text: 'Invalid expression format',
      latex: '',
      steps: [],
    };
  } catch (err: any) {
    return {
      type: 'error',
      matrixResult: null,
      scalarResult: null,
      text: err.message || 'Syntax Error in matrix expression',
      latex: `\\text{Error: } ${err.message || 'Syntax Error'}`,
      steps: [],
    };
  }
}
