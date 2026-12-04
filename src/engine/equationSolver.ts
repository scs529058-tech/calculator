import * as math from 'mathjs';
import { StepItem, NumericalIteration } from '../types/math';

export interface LinearSolveResult {
  variable: string;
  value: number;
  steps: StepItem[];
}

export interface QuadraticResult {
  a: number;
  b: number;
  c: number;
  discriminant: number;
  roots: { re: number; im: number; text: string; latex: string }[];
  steps: StepItem[];
}

export interface SystemResult {
  variables: string[];
  solutions: { [key: string]: number };
  steps: StepItem[];
  determinant?: number;
}

// 1. Solve Linear Equation in one variable: e.g. "2x + 4 = 16"
export function solveLinearEquation(equationStr: string): {
  variable: string;
  result: number;
  text: string;
  latex: string;
  steps: StepItem[];
  error?: string;
} {
  try {
    const parts = equationStr.split('=');
    if (parts.length !== 2) {
      throw new Error('Equation must contain a single "=" sign (e.g. 2x + 5 = 15)');
    }

    const lhs = parts[0].trim();
    const rhs = parts[1].trim();

    // Standardize to lhs - rhs = 0
    const diffExpr = `(${lhs}) - (${rhs})`;
    const node = math.parse(diffExpr);
    const simplified = math.simplify(node);

    // Identify variable (default x)
    const varName = (simplified.toString().match(/[a-zA-Z]/) || ['x'])[0];

    // Evaluate at x = 0 to get constant term C, at x = 1 to get M + C
    const cVal = simplified.evaluate({ [varName]: 0 });
    const cPlusM = simplified.evaluate({ [varName]: 1 });
    const mVal = cPlusM - cVal; // coefficient of variable

    if (Math.abs(mVal) < 1e-12) {
      if (Math.abs(cVal) < 1e-12) {
        return {
          variable: varName,
          result: 0,
          text: 'Infinitely many solutions (Identity)',
          latex: '\\infty \\text{ solutions}',
          steps: [],
        };
      } else {
        return {
          variable: varName,
          result: NaN,
          text: 'No solution (Inconsistent equation)',
          latex: '\\text{No solution}',
          steps: [],
        };
      }
    }

    const solution = -cVal / mVal;
    const rounded = Math.round(solution * 1e8) / 1e8;

    const steps: StepItem[] = [
      {
        step: 1,
        title: 'Original Equation',
        latex: `${lhs} = ${rhs}`,
        explanation: 'Move all variable terms to left-hand side and constants to right-hand side.',
      },
      {
        step: 2,
        title: 'Combine Like Terms',
        latex: `${mVal}${varName} + (${cVal}) = 0 \\implies ${mVal}${varName} = ${-cVal}`,
        explanation: `Isolate variable ${varName}.`,
      },
      {
        step: 3,
        title: `Divide by Coefficient of ${varName}`,
        latex: `${varName} = \\frac{${-cVal}}{${mVal}} = ${rounded}`,
        explanation: `Divide both sides by ${mVal} to solve for ${varName}.`,
      },
    ];

    return {
      variable: varName,
      result: rounded,
      text: `${varName} = ${rounded}`,
      latex: `${varName} = ${rounded}`,
      steps,
    };
  } catch (err: any) {
    return {
      variable: 'x',
      result: NaN,
      text: 'Error',
      latex: 'Error',
      error: err.message,
      steps: [],
    };
  }
}

// 2. Solve Quadratic Equation: ax^2 + bx + c = 0
export function solveQuadratic(a: number, b: number, c: number): QuadraticResult {
  const D = b * b - 4 * a * c;
  const steps: StepItem[] = [
    {
      step: 1,
      title: 'Identify Coefficients & Compute Discriminant',
      latex: `a = ${a},\\; b = ${b},\\; c = ${c}`,
      explanation: `Calculate discriminant: \\Delta = b^2 - 4ac = (${b})^2 - 4(${a})(${c}) = ${D}.`,
    },
  ];

  if (D > 0) {
    const sqrtD = Math.sqrt(D);
    const r1 = (-b + sqrtD) / (2 * a);
    const r2 = (-b - sqrtD) / (2 * a);
    const round1 = Math.round(r1 * 1e8) / 1e8;
    const round2 = Math.round(r2 * 1e8) / 1e8;

    steps.push({
      step: 2,
      title: 'Two Distinct Real Roots (Δ > 0)',
      latex: `x = \\frac{-b \\pm \\sqrt{\\Delta}}{2a} = \\frac{-(${b}) \\pm \\sqrt{${D}}}{${2 * a}}`,
      explanation: 'Since discriminant is positive, the parabola intersects the x-axis at two distinct real points.',
    });
    steps.push({
      step: 3,
      title: 'Calculated Roots',
      latex: `x_1 = ${round1}, \\quad x_2 = ${round2}`,
      explanation: 'Final solutions to the quadratic equation.',
    });

    return {
      a,
      b,
      c,
      discriminant: D,
      roots: [
        { re: round1, im: 0, text: `${round1}`, latex: `${round1}` },
        { re: round2, im: 0, text: `${round2}`, latex: `${round2}` },
      ],
      steps,
    };
  } else if (D === 0) {
    const r = -b / (2 * a);
    const round = Math.round(r * 1e8) / 1e8;

    steps.push({
      step: 2,
      title: 'One Repeated Real Root (Δ = 0)',
      latex: `x = -\\frac{b}{2a} = -\\frac{${b}}{${2 * a}} = ${round}`,
      explanation: 'The vertex of the parabola touches the x-axis at a single point (multiplicity 2).',
    });

    return {
      a,
      b,
      c,
      discriminant: 0,
      roots: [{ re: round, im: 0, text: `${round} (repeated)`, latex: `${round}` }],
      steps,
    };
  } else {
    // D < 0 => Complex conjugate roots
    const sqrtAbsD = Math.sqrt(Math.abs(D));
    const re = Math.round((-b / (2 * a)) * 1e8) / 1e8;
    const im = Math.round((sqrtAbsD / (2 * Math.abs(a))) * 1e8) / 1e8;

    steps.push({
      step: 2,
      title: 'Two Complex Conjugate Roots (Δ < 0)',
      latex: `x = \\frac{-b \\pm i\\sqrt{|\\Delta|}}{2a} = \\frac{-(${b}) \\pm i\\sqrt{${Math.abs(D)}}}{${2 * a}}`,
      explanation: 'Since discriminant is negative, no real roots exist. Roots form a complex conjugate pair.',
    });
    steps.push({
      step: 3,
      title: 'Calculated Complex Roots',
      latex: `x = ${re} \\pm ${im}i`,
      explanation: 'Complex solutions in Cartesian form a ± bi.',
    });

    return {
      a,
      b,
      c,
      discriminant: D,
      roots: [
        { re, im, text: `${re} + ${im}i`, latex: `${re} + ${im}i` },
        { re, im: -im, text: `${re} - ${im}i`, latex: `${re} - ${im}i` },
      ],
      steps,
    };
  }
}

// 3. Solve 2x2 Linear System:
// a1*x + b1*y = c1
// a2*x + b2*y = c2
export function solveSystem2x2(
  a1: number,
  b1: number,
  c1: number,
  a2: number,
  b2: number,
  c2: number
): SystemResult {
  const det = a1 * b2 - a2 * b1;
  const steps: StepItem[] = [
    {
      step: 1,
      title: 'Formulate Linear System & Coefficient Matrix',
      latex: `\\begin{pmatrix} ${a1} & ${b1} \\\\ ${a2} & ${b2} \\end{pmatrix} \\begin{pmatrix} x \\\\ y \\end{pmatrix} = \\begin{pmatrix} ${c1} \\\\ ${c2} \\end{pmatrix}`,
      explanation: 'Write system in matrix form AX = B.',
    },
    {
      step: 2,
      title: 'Calculate Determinant of Coefficient Matrix (det A)',
      latex: `\\det(A) = (${a1})(${b2}) - (${b1})(${a2}) = ${det}`,
      explanation: 'Cramer’s rule denominator.',
    },
  ];

  if (Math.abs(det) < 1e-12) {
    const detX = c1 * b2 - c2 * b1;
    if (Math.abs(detX) < 1e-12) {
      steps.push({
        step: 3,
        title: 'Dependent Equations',
        latex: '\\det(A) = 0 \\text{ and } \\det(A_x) = 0',
        explanation: 'Infinitely many solutions (the two lines are coincident).',
      });
      return { variables: ['x', 'y'], solutions: {}, steps, determinant: 0 };
    } else {
      steps.push({
        step: 3,
        title: 'Inconsistent System',
        latex: '\\det(A) = 0 \\text{ with parallel lines}',
        explanation: 'No solution (the lines never intersect).',
      });
      return { variables: ['x', 'y'], solutions: {}, steps, determinant: 0 };
    }
  }

  // Cramer's Rule
  const detX = c1 * b2 - c2 * b1;
  const detY = a1 * c2 - a2 * c1;
  const x = Math.round((detX / det) * 1e8) / 1e8;
  const y = Math.round((detY / det) * 1e8) / 1e8;

  steps.push({
    step: 3,
    title: 'Solve via Cramer’s Rule',
    latex: `x = \\frac{\\det(A_x)}{\\det(A)} = \\frac{${detX}}{${det}} = ${x}, \\quad y = \\frac{\\det(A_y)}{\\det(A)} = \\frac{${detY}}{${det}} = ${y}`,
    explanation: 'Calculate unique intersection point (x, y).',
  });

  return {
    variables: ['x', 'y'],
    solutions: { x, y },
    steps,
    determinant: det,
  };
}

// 4. Newton-Raphson Root Finder: x_{n+1} = x_n - f(x_n)/f'(x_n)
export function newtonRaphson(
  expression: string,
  initialGuess: number = 1.0,
  maxIterations: number = 15,
  tolerance: number = 1e-7
): {
  root: number;
  iterations: NumericalIteration[];
  converged: boolean;
  steps: StepItem[];
} {
  const iterations: NumericalIteration[] = [];
  try {
    const compiledF = math.compile(expression);
    const derivExpr = math.derivative(math.parse(expression), 'x').toString();
    const compiledDF = math.compile(derivExpr);

    let x = initialGuess;
    let converged = false;

    for (let i = 1; i <= maxIterations; i++) {
      const fx = compiledF.evaluate({ x, e: Math.E, pi: Math.PI });
      const dfx = compiledDF.evaluate({ x, e: Math.E, pi: Math.PI });

      if (Math.abs(dfx) < 1e-14) break; // zero derivative

      const xNext = x - fx / dfx;
      const error = Math.abs(xNext - x);

      iterations.push({
        iteration: i,
        x: Math.round(x * 1e8) / 1e8,
        fx: Math.round(fx * 1e8) / 1e8,
        dfx: Math.round(dfx * 1e8) / 1e8,
        error: Math.round(error * 1e8) / 1e8,
      });

      if (error < tolerance) {
        converged = true;
        x = xNext;
        break;
      }
      x = xNext;
    }

    const roundedRoot = Math.round(x * 1e8) / 1e8;
    return {
      root: roundedRoot,
      iterations,
      converged,
      steps: [
        {
          step: 1,
          title: 'Newton-Raphson Iteration Formula',
          latex: `x_{n+1} = x_n - \\frac{f(x_n)}{f'(x_n)}, \\quad f'(x) = ${math.parse(derivExpr).toTex()}`,
          explanation: `Starting from initial guess x_0 = ${initialGuess}.`,
        },
        {
          step: 2,
          title: converged ? 'Convergence Reached' : 'Iterations Stopped',
          latex: `x^* \\approx ${roundedRoot}`,
          explanation: `Converged in ${iterations.length} iterations with error < ${tolerance}.`,
        },
      ],
    };
  } catch (err: any) {
    return {
      root: NaN,
      iterations: [],
      converged: false,
      steps: [],
    };
  }
}

// 5. Bisection Method on [a, b]
export function bisectionMethod(
  expression: string,
  a: number,
  b: number,
  maxIterations: number = 20,
  tolerance: number = 1e-6
): {
  root: number;
  iterations: NumericalIteration[];
  converged: boolean;
  steps: StepItem[];
} {
  const iterations: NumericalIteration[] = [];
  try {
    const compiled = math.compile(expression);
    const f = (val: number) => compiled.evaluate({ x: val, e: Math.E, pi: Math.PI });

    let fa = f(a);
    let fb = f(b);

    if (fa * fb > 0) {
      return {
        root: NaN,
        iterations: [],
        converged: false,
        steps: [
          {
            step: 1,
            title: 'Sign Change Requirement Not Met',
            latex: `f(${a}) \\cdot f(${b}) > 0`,
            explanation: 'Bisection requires that f(a) and f(b) have opposite signs (Intermediate Value Theorem).',
          },
        ],
      };
    }

    let left = a;
    let right = b;
    let mid = (left + right) / 2;
    let converged = false;

    for (let i = 1; i <= maxIterations; i++) {
      mid = (left + right) / 2;
      const fmid = f(mid);
      const error = (right - left) / 2;

      iterations.push({
        iteration: i,
        x: Math.round(mid * 1e8) / 1e8,
        fx: Math.round(fmid * 1e8) / 1e8,
        error: Math.round(error * 1e8) / 1e8,
      });

      if (Math.abs(fmid) < tolerance || error < tolerance) {
        converged = true;
        break;
      }

      if (fa * fmid < 0) {
        right = mid;
      } else {
        left = mid;
        fa = fmid;
      }
    }

    const roundedRoot = Math.round(mid * 1e8) / 1e8;
    return {
      root: roundedRoot,
      iterations,
      converged,
      steps: [
        {
          step: 1,
          title: 'Interval Halving (Bisection)',
          latex: `c = \\frac{a + b}{2}, \\quad [a, b] \\to [${a}, ${b}]`,
          explanation: 'Repeatedly halve interval and retain the sub-interval where f changes sign.',
        },
        {
          step: 2,
          title: 'Approximated Root',
          latex: `x^* \\approx ${roundedRoot}`,
          explanation: `Approximation within error tolerance of ±${tolerance}.`,
        },
      ],
    };
  } catch (err: any) {
    return {
      root: NaN,
      iterations: [],
      converged: false,
      steps: [],
    };
  }
}

export const solveNewtonRaphson = newtonRaphson;
export const solveBisection = bisectionMethod;
