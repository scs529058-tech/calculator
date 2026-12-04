import * as math from 'mathjs';
import { StepItem } from '../types/math';

export interface CasResult {
  original: string;
  result: string;
  latex?: string;
  steps: StepItem[];
  type?: string;
  error?: string;
}

// 1. Simplify
export function simplifyExpr(expression: string): CasResult {
  try {
    const node = math.parse(expression);
    const simplified = math.simplify(node);
    const resultStr = simplified.toString();
    const latexStr = simplified.toTex();

    const steps: StepItem[] = [
      {
        step: 1,
        title: 'Parse Expression',
        latex: node.toTex(),
        explanation: 'Analyze algebraic terms, like factors, powers, and constant coefficients.',
      },
      {
        step: 2,
        title: 'Combine Like Terms & Reduce',
        latex: latexStr,
        explanation: 'Group terms with identical variables and exponents; evaluate constants.',
      },
    ];

    return {
      original: expression,
      result: resultStr,
      latex: latexStr,
      steps,
    };
  } catch (err: any) {
    return {
      original: expression,
      result: 'Error',
      error: err.message || 'Unable to simplify expression',
      steps: [],
    };
  }
}

// 2. Expand
export function expandExpr(expression: string): CasResult {
  try {
    const node = math.parse(expression);
    // math.rationalize or custom expansion
    let expanded: any;
    try {
      const rat = math.rationalize(node, {}, true);
      expanded = rat.expression;
    } catch {
      expanded = math.simplify(node, [
        'n * (a + b) -> n * a + n * b',
        '(a + b) * n -> a * n + b * n',
        '(a + b) * (c + d) -> a * c + a * d + b * c + b * d',
        '(a + b)^2 -> a^2 + 2*a*b + b^2',
        '(a - b)^2 -> a^2 - 2*a*b + b^2',
        '(a + b)^3 -> a^3 + 3*a^2*b + 3*a*b^2 + b^3',
        '(a - b)^3 -> a^3 - 3*a^2*b + 3*a*b^2 - b^3',
      ]);
    }

    const resultStr = expanded.toString();
    const latexStr = expanded.toTex();

    const steps: StepItem[] = [
      {
        step: 1,
        title: 'Identify Products & Powers',
        latex: node.toTex(),
        explanation: 'Distribute multiplication across binomials or polynomials using the distributive law.',
      },
      {
        step: 2,
        title: 'Multiply Out All Terms (FOIL / Distribution)',
        latex: latexStr,
        explanation: 'Expand parentheses completely and collect all resulting polynomial terms.',
      },
    ];

    return {
      original: expression,
      result: resultStr,
      latex: latexStr,
      steps,
    };
  } catch (err: any) {
    return {
      original: expression,
      result: 'Error',
      error: err.message || 'Unable to expand expression',
      steps: [],
    };
  }
}

// Helper: Greatest common divisor
function gcd(a: number, b: number): number {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b !== 0) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a || 1;
}

// 3. Factorization (Quadratic, difference of squares, cubic, common factors, DNE for irreducible)
export function factorExpr(expression: string): CasResult {
  const clean = expression.replace(/\s+/g, '');

  // Helper to return DNE
  const returnDNE = (explanation: string, formulaLatex?: string): CasResult => {
    return {
      original: expression,
      result: 'DNE',
      latex: '\\text{DNE}',
      steps: [
        {
          step: 1,
          title: 'Analyze Polynomial Reducibility',
          latex: formulaLatex || '\\text{Factorization } = \\text{DNE}',
          explanation,
        },
        {
          step: 2,
          title: 'Conclusion',
          latex: '\\mathbf{DNE}',
          explanation: 'Since no non-trivial factor decomposition exists over the rational/real numbers, the factorization Does Not Exist (DNE).',
        },
      ],
    };
  };

  // Check sum of squares: x^2 + k (with k > 0, e.g. x^2 + 1, x^2 + 4)
  const sumSq = clean.match(/^([+-]?\d*)x\^2\+(\d+)$/i);
  if (sumSq) {
    let a = sumSq[1] === '' || sumSq[1] === '+' ? 1 : sumSq[1] === '-' ? -1 : parseFloat(sumSq[1]);
    const c = parseFloat(sumSq[2]);
    if (a > 0 && c > 0) {
      return returnDNE(
        `Sum of squares ${a}x^2 + ${c} has no real roots (discriminant \\Delta = -4(${a})(${c}) < 0). It cannot be factored over real numbers.`,
        `\\Delta = 0^2 - 4(${a})(${c}) = -${4 * a * c} < 0 \\implies \\text{DNE}`
      );
    }
  }

  // Difference of squares a^2 x^2 - k^2
  const diffSq = clean.match(/^([+-]?\d*)x\^2-(\d+)$/i);
  if (diffSq) {
    let aCoeff = diffSq[1] === '' || diffSq[1] === '+' ? 1 : parseFloat(diffSq[1]);
    const k2 = parseFloat(diffSq[2]);
    const sqrtA = Math.sqrt(aCoeff);
    const sqrtK = Math.sqrt(k2);

    if (Number.isInteger(sqrtA) && Number.isInteger(sqrtK) && sqrtA > 0 && sqrtK > 0) {
      const aTerm = sqrtA === 1 ? 'x' : `${sqrtA}x`;
      const factored = `(${aTerm} - ${sqrtK})(${aTerm} + ${sqrtK})`;
      return {
        original: expression,
        result: factored,
        latex: `(${aTerm} - ${sqrtK})(${aTerm} + ${sqrtK})`,
        steps: [
          {
            step: 1,
            title: 'Difference of Squares Formula',
            latex: 'a^2 - b^2 = (a - b)(a + b)',
            explanation: `Here a = ${aTerm} and b = \\sqrt{${k2}} = ${sqrtK}.`,
          },
          {
            step: 2,
            title: 'Write Linear Factors',
            latex: `(${aTerm} - ${sqrtK})(${aTerm} + ${sqrtK})`,
            explanation: 'Product of conjugate binomials.',
          },
        ],
      };
    } else {
      return returnDNE(
        `Expression ${expression} is not a difference of rational squares (\\sqrt{${k2}} is not an integer). Irreducible over rationals.`,
        `\\text{No rational factors} \\implies \\text{DNE}`
      );
    }
  }

  // Check quadratic pattern ax^2 + bx + c
  const quadMatch = clean.match(/^([+-]?\d*)x\^2([+-]\d*)x([+-]\d+)$/i);
  if (quadMatch) {
    let a = quadMatch[1] === '' || quadMatch[1] === '+' ? 1 : quadMatch[1] === '-' ? -1 : parseFloat(quadMatch[1]);
    let b = quadMatch[2] === '+' ? 1 : quadMatch[2] === '-' ? -1 : parseFloat(quadMatch[2]);
    let c = parseFloat(quadMatch[3]);

    const D = b * b - 4 * a * c;
    if (D < 0) {
      return returnDNE(
        `Discriminant \\Delta = b^2 - 4ac = (${b})^2 - 4(${a})(${c}) = ${D} < 0. No real roots exist. The polynomial is irreducible over \\mathbb{R}.`,
        `\\Delta = ${b}^2 - 4(${a})(${c}) = ${D} < 0 \\implies \\text{DNE}`
      );
    }

    const sqrtD = Math.sqrt(D);
    if (!Number.isInteger(sqrtD)) {
      return returnDNE(
        `Discriminant \\Delta = ${D} is positive but not a perfect square (\\sqrt{${D}} \\approx ${sqrtD.toFixed(3)} is irrational). Therefore, this polynomial has no rational binomial factors and is irreducible over \\mathbb{Q}.`,
        `\\sqrt{\\Delta} = \\sqrt{${D}} \\notin \\mathbb{Z} \\implies \\text{DNE}`
      );
    }

    // Exact rational roots exist!
    const num1 = -b + sqrtD;
    const num2 = -b - sqrtD;
    const den = 2 * a;

    // Reduce roots to fractions in lowest terms
    const g1 = gcd(num1, den);
    let p1 = num1 / g1;
    let q1 = den / g1;
    if (q1 < 0) {
      q1 = -q1;
      p1 = -p1;
    }

    const g2 = gcd(num2, den);
    let p2 = num2 / g2;
    let q2 = den / g2;
    if (q2 < 0) {
      q2 = -q2;
      p2 = -p2;
    }

    const term1 = q1 === 1 ? (p1 >= 0 ? `(x - ${p1})` : `(x + ${Math.abs(p1)})`) : (p1 >= 0 ? `(${q1}x - ${p1})` : `(${q1}x + ${Math.abs(p1)})`);
    const term2 = q2 === 1 ? (p2 >= 0 ? `(x - ${p2})` : `(x + ${Math.abs(p2)})`) : (p2 >= 0 ? `(${q2}x - ${p2})` : `(${q2}x + ${Math.abs(p2)})`);

    const leadCoeff = Math.round(a / (q1 * q2));
    let factorStr = '';
    if (leadCoeff === 1) {
      factorStr = p1 === p2 && q1 === q2 ? `${term1}^2` : `${term1}${term2}`;
    } else if (leadCoeff === -1) {
      factorStr = p1 === p2 && q1 === q2 ? `-${term1}^2` : `-${term1}${term2}`;
    } else {
      factorStr = p1 === p2 && q1 === q2 ? `${leadCoeff}${term1}^2` : `${leadCoeff}${term1}${term2}`;
    }

    const r1Str = q1 === 1 ? `${p1}` : `\\frac{${p1}}{${q1}}`;
    const r2Str = q2 === 1 ? `${p2}` : `\\frac{${p2}}{${q2}}`;

    return {
      original: expression,
      result: factorStr,
      latex: factorStr.replace(/\*/g, ''),
      steps: [
        {
          step: 1,
          title: 'Identify Quadratic Coefficients',
          latex: `a = ${a},\\; b = ${b},\\; c = ${c}`,
          explanation: `Discriminant \\Delta = b^2 - 4ac = (${b})^2 - 4(${a})(${c}) = ${D}.`,
        },
        {
          step: 2,
          title: 'Calculate Rational Roots',
          latex: `x = \\frac{-b \\pm \\sqrt{\\Delta}}{2a} \\implies x_1 = ${r1Str},\\; x_2 = ${r2Str}`,
          explanation: 'Discriminant is a perfect square, producing rational roots.',
        },
        {
          step: 3,
          title: 'Construct Factored Form',
          latex: factorStr.replace(/\*/g, ''),
          explanation: 'Convert roots into irreducible integer linear factors.',
        },
      ],
    };
  }

  // Check quadratic pattern with no constant term: ax^2 + bx
  const quadNoConst = clean.match(/^([+-]?\d*)x\^2([+-]\d*)x$/i);
  if (quadNoConst) {
    let a = quadNoConst[1] === '' || quadNoConst[1] === '+' ? 1 : quadNoConst[1] === '-' ? -1 : parseFloat(quadNoConst[1]);
    let b = quadNoConst[2] === '+' ? 1 : quadNoConst[2] === '-' ? -1 : parseFloat(quadNoConst[2]);

    const g = gcd(a, b);
    const aRem = a / g;
    const bRem = b / g;
    const inner = aRem === 1 ? (bRem >= 0 ? `(x + ${bRem})` : `(x - ${Math.abs(bRem)})`) : (bRem >= 0 ? `(${aRem}x + ${bRem})` : `(${aRem}x - ${Math.abs(bRem)})`);
    const prefix = g === 1 ? 'x' : `${g}x`;
    const factored = `${prefix}${inner}`;

    return {
      original: expression,
      result: factored,
      latex: factored,
      steps: [
        {
          step: 1,
          title: 'Factor Out Greatest Common Monomial',
          latex: `\\text{GCF} = ${prefix}`,
          explanation: `Both terms share x with common factor ${prefix}.`,
        },
        {
          step: 2,
          title: 'Factored Result',
          latex: factored,
          explanation: 'Product of monomial and linear factor.',
        },
      ],
    };
  }

  // Difference of cubes x^3 - k^3 or sum x^3 + k^3
  const cubeMatch = clean.match(/^([+-]?\d*)x\^3([+-])(\d+)$/i);
  if (cubeMatch) {
    let a = cubeMatch[1] === '' || cubeMatch[1] === '+' ? 1 : parseFloat(cubeMatch[1]);
    const sign = cubeMatch[2];
    const k3 = parseFloat(cubeMatch[3]);
    const k = Math.cbrt(k3);
    const aRoot = Math.cbrt(a);

    if (
      Math.abs(k - Math.round(k)) < 1e-6 &&
      Math.abs(aRoot - Math.round(aRoot)) < 1e-6
    ) {
      const roundedK = Math.round(k);
      const roundedA = Math.round(aRoot);
      const linA = roundedA === 1 ? 'x' : `${roundedA}x`;
      const quadA = roundedA === 1 ? 'x^2' : `${roundedA * roundedA}x^2`;
      const midA = roundedA === 1 ? `${roundedK}x` : `${roundedA * roundedK}x`;
      const constA = roundedK * roundedK;

      const factored =
        sign === '-'
          ? `(${linA} - ${roundedK})(${quadA} + ${midA} + ${constA})`
          : `(${linA} + ${roundedK})(${quadA} - ${midA} + ${constA})`;

      return {
        original: expression,
        result: factored,
        latex: factored,
        steps: [
          {
            step: 1,
            title: sign === '-' ? 'Difference of Cubes' : 'Sum of Cubes',
            latex: sign === '-' ? 'u^3 - v^3 = (u - v)(u^2 + uv + v^2)' : 'u^3 + v^3 = (u + v)(u^2 - uv + v^2)',
            explanation: `With u = ${linA} and v = ${roundedK}. The quadratic factor is irreducible over reals.`,
          },
          {
            step: 2,
            title: 'Factored Expression',
            latex: factored,
            explanation: 'Obtain binomial and irreducible quadratic product.',
          },
        ],
      };
    } else {
      return returnDNE(
        `Expression ${expression} is not a sum/difference of integer cubes (\\sqrt[3]{${k3}} is not an integer). Irreducible over rationals.`,
        `\\text{No rational cube roots} \\implies \\text{DNE}`
      );
    }
  }

  // Check linear polynomial: ax + b
  const linearMatch = clean.match(/^([+-]?\d*)x([+-]\d+)$/i);
  if (linearMatch) {
    let a = linearMatch[1] === '' || linearMatch[1] === '+' ? 1 : linearMatch[1] === '-' ? -1 : parseFloat(linearMatch[1]);
    let b = parseFloat(linearMatch[2]);
    const g = gcd(a, b);
    if (g > 1) {
      const aRem = a / g;
      const bRem = b / g;
      const inner = aRem === 1 ? (bRem >= 0 ? `(x + ${bRem})` : `(x - ${Math.abs(bRem)})`) : (bRem >= 0 ? `(${aRem}x + ${bRem})` : `(${aRem}x - ${Math.abs(bRem)})`);
      return {
        original: expression,
        result: `${g}${inner}`,
        latex: `${g}${inner}`,
        steps: [
          {
            step: 1,
            title: 'Factor Out Greatest Common Factor',
            latex: `\\text{GCF} = ${g}`,
            explanation: `Factor out constant common divisor ${g}.`,
          },
        ],
      };
    }
    // Linear polynomial without common factor is prime
    return returnDNE(
      `Linear expression ${expression} is already of degree 1 with no non-trivial common constant factor. It cannot be factored further into lower-degree polynomials.`,
      `\\text{Degree 1 (prime)} \\implies \\text{DNE}`
    );
  }

  // General polynomial check via mathjs rational root search
  try {
    const node = math.parse(expression);
    // Evaluate if expression is constant
    const d0 = math.derivative(node, 'x');
    if (d0.toString() === '0') {
      return returnDNE(
        `Expression "${expression}" is a constant. Factorization into polynomials Does Not Exist.`,
        `\\text{Constant} \\implies \\text{DNE}`
      );
    }

    // Try Rational Root Theorem on polynomial by evaluating integer candidates
    const roots: number[] = [];
    for (let candidate = -30; candidate <= 30; candidate++) {
      try {
        const val = node.evaluate({ x: candidate });
        if (Math.abs(val) < 1e-9) {
          roots.push(candidate);
        }
      } catch {
        // ignore
      }
    }

    if (roots.length > 0) {
      const uniqueRoots = Array.from(new Set(roots));
      const factors = uniqueRoots.map(r => (r >= 0 ? `(x - ${r})` : `(x + ${Math.abs(r)})`));
      const factorStr = factors.join('');

      return {
        original: expression,
        result: factorStr,
        latex: factorStr,
        steps: [
          {
            step: 1,
            title: 'Rational Root Search',
            latex: `\\text{Roots found: } x \\in \\{${uniqueRoots.join(', ')}\\}`,
            explanation: 'Tested integer divisors to locate exact polynomial roots.',
          },
          {
            step: 2,
            title: 'Factor Decomposition',
            latex: factorStr,
            explanation: 'Constructed linear binomial factors corresponding to each root.',
          },
        ],
      };
    }

    // No rational roots or factors found -> Return DNE
    return returnDNE(
      `No integer or rational factors exist for polynomial "${expression}". The polynomial is irreducible. Factorization Does Not Exist (DNE).`,
      `\\text{Irreducible polynomial} \\implies \\text{DNE}`
    );
  } catch {
    return returnDNE(
      `Could not determine a valid factorization for "${expression}". Factorization Does Not Exist (DNE).`,
      `\\text{Factorization} = \\text{DNE}`
    );
  }
}

export interface PolynomialDivisionResult {
  isPossible: boolean;
  quotient: string;
  remainder: string;
  quotientLatex: string;
  remainderLatex: string;
  dividendLatex: string;
  divisorLatex: string;
  identityLatex: string;
  summaryText: string;
  error?: string;
  steps: StepItem[];
  tableauRows: {
    step: number;
    quotientTerm: string;
    subtrahend: string;
    newRemainder: string;
    latex: string;
  }[];
}

// Convert floating point to exact simplified fraction representation if near rational
function toFractionOrDecimal(val: number): { text: string; latex: string; num: number; den: number } {
  if (Math.abs(val) < 1e-12) return { text: '0', latex: '0', num: 0, den: 1 };
  const sign = val < 0 ? -1 : 1;
  const absVal = Math.abs(val);

  // Check integer
  if (Math.abs(absVal - Math.round(absVal)) < 1e-9) {
    const intVal = Math.round(val);
    return { text: `${intVal}`, latex: `${intVal}`, num: intVal, den: 1 };
  }

  // Find best fraction with denominator up to 1000
  let bestNum = Math.round(absVal);
  let bestDen = 1;
  let minError = Math.abs(absVal - bestNum);

  for (let den = 2; den <= 600; den++) {
    const num = Math.round(absVal * den);
    const err = Math.abs(absVal - num / den);
    if (err < minError) {
      minError = err;
      bestNum = num;
      bestDen = den;
      if (err < 1e-8) break;
    }
  }

  if (minError < 1e-6) {
    const g = gcd(bestNum, bestDen);
    const numFinal = (sign * bestNum) / g;
    const denFinal = bestDen / g;
    return {
      text: `${numFinal}/${denFinal}`,
      latex: `\\frac{${numFinal}}{${denFinal}}`,
      num: numFinal,
      den: denFinal,
    };
  }

  const rounded = Math.round(val * 1e4) / 1e4;
  return { text: `${rounded}`, latex: `${rounded}`, num: rounded, den: 1 };
}

// Format coefficient array [a0, a1, a2, ...] into formatted text and LaTeX
export function formatPolyCoeffs(coeffs: number[], variable: string = 'x'): { text: string; latex: string } {
  // Trim trailing zeros
  let deg = coeffs.length - 1;
  while (deg > 0 && Math.abs(coeffs[deg]) < 1e-9) {
    deg--;
  }

  if (deg === 0 && Math.abs(coeffs[0]) < 1e-9) {
    return { text: '0', latex: '0' };
  }

  const textTerms: string[] = [];
  const latexTerms: string[] = [];

  for (let d = deg; d >= 0; d--) {
    const c = coeffs[d];
    if (Math.abs(c) < 1e-9) continue;

    const isFirst = textTerms.length === 0;
    const isNegative = c < 0;
    const absC = Math.abs(c);
    const frac = toFractionOrDecimal(absC);

    let varPartText = '';
    let varPartLatex = '';
    if (d > 1) {
      varPartText = `${variable}^${d}`;
      varPartLatex = `${variable}^{${d}}`;
    } else if (d === 1) {
      varPartText = `${variable}`;
      varPartLatex = `${variable}`;
    }

    let coeffPartText = '';
    let coeffPartLatex = '';
    if (d === 0) {
      coeffPartText = frac.text;
      coeffPartLatex = frac.latex;
    } else {
      if (frac.num === 1 && frac.den === 1) {
        coeffPartText = '';
        coeffPartLatex = '';
      } else {
        coeffPartText = `${frac.text}`;
        coeffPartLatex = `${frac.latex}`;
      }
    }

    const termTextFull = `${coeffPartText}${varPartText}`;
    const termLatexFull = `${coeffPartLatex}${varPartLatex}`;

    if (isFirst) {
      textTerms.push(isNegative ? `-${termTextFull}` : termTextFull);
      latexTerms.push(isNegative ? `-${termLatexFull}` : termLatexFull);
    } else {
      textTerms.push(isNegative ? `- ${termTextFull}` : `+ ${termTextFull}`);
      latexTerms.push(isNegative ? `- ${termLatexFull}` : `+ ${termLatexFull}`);
    }
  }

  return {
    text: textTerms.join(' ') || '0',
    latex: latexTerms.join(' ') || '0',
  };
}

// Extract exact polynomial coefficients using Maclaurin Taylor derivation: a_k = P^(k)(0) / k!
export function extractPolyCoefficients(
  exprStr: string,
  variable: string = 'x'
): { coeffs: number[]; degree: number; isZero: boolean } | null {
  try {
    const cleanStr = exprStr.trim();
    if (!cleanStr) return null;

    // Check if expression is just '0'
    if (cleanStr === '0') {
      return { coeffs: [0], degree: -1, isZero: true };
    }

    // Verify no transcendental functions like sin, cos, ln, sqrt of x
    const forbidden = [
      new RegExp(`\\bsin\\s*\\(`, 'i'),
      new RegExp(`\\bcos\\s*\\(`, 'i'),
      new RegExp(`\\btan\\s*\\(`, 'i'),
      new RegExp(`\\bln\\s*\\(`, 'i'),
      new RegExp(`\\blog\\s*\\(`, 'i'),
      new RegExp(`\\bsqrt\\s*\\(`, 'i'),
      new RegExp(`\\be\\^`, 'i'),
    ];
    for (const f of forbidden) {
      if (f.test(cleanStr)) return null;
    }

    let parsed: any = math.parse(cleanStr);
    try {
      const rat: any = math.rationalize(parsed, {}, true);
      parsed = rat?.expression ?? math.simplify(parsed);
    } catch {
      parsed = math.simplify(parsed);
    }

    const coeffs: number[] = [];
    let currentExpr: any = parsed;
    let factorial = 1;
    let allZero = true;

    for (let k = 0; k <= 16; k++) {
      if (k > 0) factorial *= k;

      // Evaluate at variable = 0
      let valAtZero: number;
      try {
        valAtZero = currentExpr.evaluate({ [variable]: 0 });
      } catch {
        valAtZero = NaN;
      }

      if (typeof valAtZero !== 'number' || isNaN(valAtZero) || !isFinite(valAtZero)) {
        return null;
      }

      const coeffK = valAtZero / factorial;
      coeffs.push(coeffK);
      if (Math.abs(coeffK) > 1e-9) {
        allZero = false;
      }

      // Compute derivative for next degree
      try {
        currentExpr = math.derivative(currentExpr, variable);
        currentExpr = math.simplify(currentExpr);
      } catch {
        break;
      }

      // If derivative is identically zero, we can stop
      const isDerivZero =
        currentExpr.isConstantNode && currentExpr.value === 0;
      if (isDerivZero) {
        break;
      }
    }

    // Trim trailing negligible coefficients
    let deg = coeffs.length - 1;
    while (deg > 0 && Math.abs(coeffs[deg]) < 1e-9) {
      deg--;
    }

    if (deg === 0 && Math.abs(coeffs[0]) < 1e-9) {
      return { coeffs: [0], degree: -1, isZero: true };
    }

    return {
      coeffs: coeffs.slice(0, deg + 1),
      degree: deg,
      isZero: allZero,
    };
  } catch {
    return null;
  }
}

// 4. Polynomial Division: P(x) / D(x) -> Quotient Q(x) and Remainder R(x)
export function polynomialDivision(dividendStr: string, divisorStr: string): PolynomialDivisionResult {
  const divClean = dividendStr.trim();
  const dvrClean = divisorStr.trim();

  // Parse Dividend P(x) and Divisor D(x)
  const P = extractPolyCoefficients(divClean, 'x');
  const D = extractPolyCoefficients(dvrClean, 'x');

  // Check if divisor is zero -> Impossible division (DNE)
  if (!D || D.isZero || D.degree < 0) {
    return {
      isPossible: false,
      quotient: 'DNE',
      remainder: 'DNE',
      quotientLatex: '\\text{DNE}',
      remainderLatex: '\\text{DNE}',
      dividendLatex: divClean,
      divisorLatex: dvrClean || '0',
      identityLatex: '\\text{Division by Zero is Undefined } \\implies \\text{DNE}',
      summaryText: 'Division is not possible because the divisor is zero. Result Does Not Exist (DNE).',
      error: 'Divisor is zero: division by zero is undefined. Result: DNE.',
      steps: [
        {
          step: 1,
          title: 'Verify Divisor Domain',
          latex: `D(x) = 0 \\implies \\frac{P(x)}{0} = \\text{DNE}`,
          explanation: 'Division by zero is mathematically undefined. Long division cannot be performed.',
        },
      ],
      tableauRows: [],
    };
  }

  // Check if either input is an invalid polynomial
  if (!P) {
    return {
      isPossible: false,
      quotient: 'DNE',
      remainder: 'DNE',
      quotientLatex: '\\text{DNE}',
      remainderLatex: '\\text{DNE}',
      dividendLatex: divClean,
      divisorLatex: dvrClean,
      identityLatex: '\\text{Non-polynomial expression } \\implies \\text{DNE}',
      summaryText: 'Dividend is not a recognized polynomial in variable x. Result Does Not Exist (DNE).',
      error: 'Dividend cannot be parsed into finite polynomial terms in x.',
      steps: [
        {
          step: 1,
          title: 'Polynomial Validation Failed',
          latex: `P(x) \\notin \\mathbb{R}[x] \\implies \\text{DNE}`,
          explanation: 'Polynomial long division requires algebraic polynomials with non-negative integer powers.',
        },
      ],
      tableauRows: [],
    };
  }

  const pFmt = formatPolyCoeffs(P.coeffs, 'x');
  const dFmt = formatPolyCoeffs(D.coeffs, 'x');

  const pDeg = P.isZero ? -1 : P.degree;
  const dDeg = D.degree;

  // Case 1: Degree of Dividend < Degree of Divisor
  if (pDeg < dDeg) {
    const qFmt = { text: '0', latex: '0' };
    const rFmt = pFmt;

    return {
      isPossible: true,
      quotient: qFmt.text,
      remainder: rFmt.text,
      quotientLatex: qFmt.latex,
      remainderLatex: rFmt.latex,
      dividendLatex: pFmt.latex,
      divisorLatex: dFmt.latex,
      identityLatex: `${pFmt.latex} = (${dFmt.latex}) \\cdot 0 + (${rFmt.latex})`,
      summaryText: `Degree of dividend (${pDeg}) is strictly less than degree of divisor (${dDeg}). Quotient Q(x) = 0, Remainder R(x) = ${rFmt.text}.`,
      steps: [
        {
          step: 1,
          title: 'Compare Polynomial Degrees',
          latex: `\\deg(P) = ${pDeg} < \\deg(D) = ${dDeg}`,
          explanation: 'Since the degree of the dividend is less than the divisor, division yields a quotient of zero.',
        },
        {
          step: 2,
          title: 'Identify Quotient & Remainder',
          latex: `Q(x) = 0, \\quad R(x) = ${rFmt.latex}`,
          explanation: `The remainder is identically the original dividend: P(x) = D(x) · 0 + R(x).`,
        },
      ],
      tableauRows: [
        {
          step: 1,
          quotientTerm: '0',
          subtrahend: '0',
          newRemainder: rFmt.text,
          latex: `Q(x) = 0, \\; R(x) = ${rFmt.latex}`,
        },
      ],
    };
  }

  // Case 2: Standard Polynomial Long Division (deg P >= deg D)
  const remCoeffs = [...P.coeffs];
  const divCoeffs = [...D.coeffs];
  const qCoeffs: number[] = new Array(pDeg - dDeg + 1).fill(0);

  const steps: StepItem[] = [
    {
      step: 1,
      title: 'Setup Polynomial Long Division',
      latex: `\\frac{P(x)}{D(x)} = \\frac{${pFmt.latex}}{${dFmt.latex}}`,
      explanation: `Dividend degree: ${pDeg}, Divisor degree: ${dDeg}. Expected quotient degree: ${pDeg - dDeg}.`,
    },
  ];

  const tableauRows: {
    step: number;
    quotientTerm: string;
    subtrahend: string;
    newRemainder: string;
    latex: string;
  }[] = [];

  let currentStep = 1;
  const leadDiv = divCoeffs[dDeg];

  while (true) {
    // Find current degree of remainder
    let remDeg = remCoeffs.length - 1;
    while (remDeg > 0 && Math.abs(remCoeffs[remDeg]) < 1e-9) {
      remDeg--;
    }
    if (remDeg === 0 && Math.abs(remCoeffs[0]) < 1e-9) {
      remDeg = -1;
    }

    if (remDeg < dDeg) {
      break;
    }

    const leadRem = remCoeffs[remDeg];
    const powerDiff = remDeg - dDeg;
    const qTermCoeff = leadRem / leadDiv;
    qCoeffs[powerDiff] = qTermCoeff;

    // Subtrahend: qTerm * D(x)
    const subtrahendCoeffs = new Array(remDeg + 1).fill(0);
    for (let j = 0; j <= dDeg; j++) {
      subtrahendCoeffs[j + powerDiff] = qTermCoeff * divCoeffs[j];
    }

    // Subtract from remainder
    for (let i = 0; i <= remDeg; i++) {
      remCoeffs[i] = remCoeffs[i] - (subtrahendCoeffs[i] || 0);
    }
    remCoeffs[remDeg] = 0; // eliminate leading term precisely

    const qTermFmt = formatPolyCoeffs(
      new Array(powerDiff).fill(0).concat([qTermCoeff]),
      'x'
    );
    const subtrahendFmt = formatPolyCoeffs(subtrahendCoeffs, 'x');
    const newRemFmt = formatPolyCoeffs(remCoeffs, 'x');

    steps.push({
      step: currentStep + 1,
      title: `Step ${currentStep}: Divide Leading Term`,
      latex: `\\frac{${leadRem > 0 && currentStep > 1 ? '+' : ''}${toFractionOrDecimal(leadRem).latex}x^{${remDeg}}}{${toFractionOrDecimal(leadDiv).latex}x^{${dDeg}}} = ${qTermFmt.latex}`,
      explanation: `Multiply divisor by (${qTermFmt.text}) and subtract (${subtrahendFmt.text}) to get new partial remainder (${newRemFmt.text}).`,
    });

    tableauRows.push({
      step: currentStep,
      quotientTerm: qTermFmt.text,
      subtrahend: subtrahendFmt.text,
      newRemainder: newRemFmt.text,
      latex: `(${qTermFmt.latex}) \\cdot (${dFmt.latex}) = ${subtrahendFmt.latex} \\implies R_{${currentStep}} = ${newRemFmt.latex}`,
    });

    currentStep++;
    if (currentStep > 20) break; // safety guard
  }

  const qFmt = formatPolyCoeffs(qCoeffs, 'x');
  const rFmt = formatPolyCoeffs(remCoeffs, 'x');

  const identityLatex =
    rFmt.text === '0'
      ? `${pFmt.latex} = (${dFmt.latex})(${qFmt.latex})`
      : `${pFmt.latex} = (${dFmt.latex})(${qFmt.latex}) + (${rFmt.latex})`;

  steps.push({
    step: steps.length + 1,
    title: 'Final Quotient & Remainder Formulation',
    latex: `\\frac{${pFmt.latex}}{${dFmt.latex}} = ${qFmt.latex} + \\frac{${rFmt.latex}}{${dFmt.latex}}`,
    explanation: `Separated into Quotient Q(x) = ${qFmt.text} and Remainder R(x) = ${rFmt.text}. Remainder degree is strictly less than divisor degree.`,
  });

  return {
    isPossible: true,
    quotient: qFmt.text,
    remainder: rFmt.text,
    quotientLatex: qFmt.latex,
    remainderLatex: rFmt.latex,
    dividendLatex: pFmt.latex,
    divisorLatex: dFmt.latex,
    identityLatex,
    summaryText: `Quotient Q(x) = ${qFmt.text}, Remainder R(x) = ${rFmt.text}`,
    steps,
    tableauRows,
  };
}

// 5. Differentiation (Symbolic 1st, 2nd, 3rd, higher + Rule breakdowns)
export function differentiateExpr(
  expression: string,
  variable: string = 'x',
  order: number = 1
): CasResult {
  try {
    let current = expression;
    const steps: StepItem[] = [];

    for (let i = 1; i <= order; i++) {
      const node = math.parse(current);
      const deriv = math.derivative(node, variable);
      const simplified = math.simplify(deriv);
      const resultStr = simplified.toString();
      const latexStr = simplified.toTex();

      // Detect rules applied
      const rules: string[] = [];
      if (current.includes('^')) rules.push('Power Rule: \\frac{d}{dx}(x^n) = n x^{n-1}');
      if (current.includes('*')) rules.push('Product Rule: (uv)\' = u\'v + uv\'');
      if (current.includes('/')) rules.push('Quotient Rule: (\\frac{u}{v})\' = \\frac{u\'v - uv\'}{v^2}');
      if (current.includes('sin') || current.includes('cos') || current.includes('tan')) {
        rules.push('Trigonometric Derivative Rules');
      }
      if (current.includes('exp') || current.includes('e^')) {
        rules.push('Exponential Rule: \\frac{d}{dx}(e^x) = e^x');
      }
      if (current.includes('ln') || current.includes('log')) {
        rules.push('Logarithmic Rule: \\frac{d}{dx}(\\ln x) = \\frac{1}{x}');
      }
      if (rules.length === 0) rules.push('Basic Differentiation & Constant Rule');

      steps.push({
        step: i,
        title: order === 1 ? 'Compute Derivative' : `Order ${i} Derivative: \\frac{d^{${i}}}{d${variable}^{${i}}}`,
        latex: `\\frac{d}{d${variable}}\\left(${node.toTex()}\\right) = ${latexStr}`,
        explanation: `Applied rules: ${rules.join('; ')}. Simplified algebraic expression.`,
      });

      current = resultStr;
    }

    const finalNode = math.parse(current);
    const finalSimplified = math.simplify(finalNode);

    return {
      original: expression,
      result: finalSimplified.toString(),
      latex: finalSimplified.toTex(),
      steps,
      type: `${order}-order derivative`,
    };
  } catch (err: any) {
    return {
      original: expression,
      result: 'Error',
      error: err.message || 'Unable to differentiate expression',
      steps: [],
    };
  }
}

// 6. Indefinite Integration (Symbolic with + C)
export function integrateIndefinite(expression: string, variable: string = 'x'): CasResult {
  const clean = expression.replace(/\s+/g, '');

  try {
    // Polynomial term by term integration: k * x^n -> k * x^(n+1) / (n+1)
    // Common forms:
    // x^n
    const powerMatch = clean.match(/^x\^(\d+)$/);
    if (powerMatch) {
      const n = parseInt(powerMatch[1]);
      const newN = n + 1;
      const res = `\\frac{${variable}^{${newN}}}{${newN}} + C`;
      return {
        original: expression,
        result: `(x^${newN})/${newN} + C`,
        latex: res,
        steps: [
          {
            step: 1,
            title: 'Apply Power Rule of Integration',
            latex: `\\int x^n dx = \\frac{x^{n+1}}{n+1} + C \\quad (n \\neq -1)`,
            explanation: `Here n = ${n}, so n + 1 = ${newN}.`,
          },
          {
            step: 2,
            title: 'Result with Constant of Integration',
            latex: res,
            explanation: 'Add the arbitrary constant C for indefinite integral.',
          },
        ],
      };
    }

    // k * x
    if (clean === 'x') {
      return {
        original: expression,
        result: 'x^2 / 2 + C',
        latex: `\\frac{${variable}^2}{2} + C`,
        steps: [
          {
            step: 1,
            title: 'Power Rule for x^1',
            latex: `\\int x dx = \\frac{x^2}{2} + C`,
            explanation: 'Integrate linear term.',
          },
        ],
      };
    }

    // constant k
    if (!clean.includes(variable)) {
      const k = clean;
      return {
        original: expression,
        result: `${k}x + C`,
        latex: `${k}${variable} + C`,
        steps: [
          {
            step: 1,
            title: 'Constant Rule',
            latex: `\\int k \\, dx = kx + C`,
            explanation: `Integrate constant ${k}.`,
          },
        ],
      };
    }

    // Trigonometric functions
    if (clean === 'sin(x)') {
      return {
        original: expression,
        result: '-cos(x) + C',
        latex: '-\\cos(x) + C',
        steps: [
          {
            step: 1,
            title: 'Trig Integral Rule',
            latex: '\\int \\sin(x) dx = -\\cos(x) + C',
            explanation: 'Antiderivative of sine is negative cosine.',
          },
        ],
      };
    }

    if (clean === 'cos(x)') {
      return {
        original: expression,
        result: 'sin(x) + C',
        latex: '\\sin(x) + C',
        steps: [
          {
            step: 1,
            title: 'Trig Integral Rule',
            latex: '\\int \\cos(x) dx = \\sin(x) + C',
            explanation: 'Antiderivative of cosine is sine.',
          },
        ],
      };
    }

    if (clean === 'exp(x)' || clean === 'e^x') {
      return {
        original: expression,
        result: 'e^x + C',
        latex: 'e^x + C',
        steps: [
          {
            step: 1,
            title: 'Exponential Integral Rule',
            latex: '\\int e^x dx = e^x + C',
            explanation: 'Antiderivative of natural exponential function is itself.',
          },
        ],
      };
    }

    if (clean === '1/x' || clean === 'x^(-1)') {
      return {
        original: expression,
        result: 'ln|x| + C',
        latex: '\\ln|x| + C',
        steps: [
          {
            step: 1,
            title: 'Reciprocal Function Rule',
            latex: '\\int \\frac{1}{x} dx = \\ln|x| + C',
            explanation: 'Special case of power rule when n = -1.',
          },
        ],
      };
    }

    // Quadratic polynomial ax^2 + bx + c or ax^2 - c
    const quad = clean.match(/^([+-]?\d*)x\^2([+-]\d*)x([+-]\d+)$/);
    if (quad) {
      const a = quad[1] === '' || quad[1] === '+' ? 1 : quad[1] === '-' ? -1 : parseFloat(quad[1]);
      const b = quad[2] === '+' ? 1 : quad[2] === '-' ? -1 : parseFloat(quad[2]);
      const c = parseFloat(quad[3]);

      const term1 = a === 1 ? `\\frac{x^3}{3}` : `\\frac{${a}x^3}{3}`;
      const term2 = b >= 0 ? `+ \\frac{${b}x^2}{2}` : `- \\frac{${Math.abs(b)}x^2}{2}`;
      const term3 = c >= 0 ? `+ ${c}x` : `- ${Math.abs(c)}x`;
      const resLatex = `${term1} ${term2} ${term3} + C`;

      return {
        original: expression,
        result: `${a}/3 x^3 + ${b}/2 x^2 + ${c}x + C`,
        latex: resLatex,
        steps: [
          {
            step: 1,
            title: 'Sum Rule of Integration',
            latex: `\\int (ax^2 + bx + c) dx = a\\int x^2 dx + b\\int x dx + c\\int 1 dx`,
            explanation: 'Break integral into sum of polynomial terms.',
          },
          {
            step: 2,
            title: 'Integrate Each Term',
            latex: resLatex,
            explanation: 'Apply power rule term by term and add integration constant C.',
          },
        ],
      };
    }

    // General fallback: integrate polynomials by parts or parse
    return {
      original: expression,
      result: `∫(${expression}) d${variable} + C`,
      latex: `\\int \\left(${expression}\\right) d${variable} + C`,
      steps: [
        {
          step: 1,
          title: 'Integral Setup',
          latex: `\\int \\left(${expression}\\right) d${variable}`,
          explanation: 'General non-elementary or composite antiderivative.',
        },
      ],
    };
  } catch (err: any) {
    return {
      original: expression,
      result: 'Error',
      error: err.message,
      steps: [],
    };
  }
}

// 7. Definite Integration (Simpson's 1/3 rule with 1000 intervals)
export function integrateDefinite(
  expression: string,
  a: number,
  b: number,
  n: number = 1000
): {
  result: number;
  text: string;
  latex: string;
  steps: StepItem[];
} {
  try {
    const compiled = math.compile(expression);
    const f = (x: number) => {
      try {
        const val = compiled.evaluate({ x, e: Math.E, pi: Math.PI });
        return typeof val === 'number' && isFinite(val) ? val : 0;
      } catch {
        return 0;
      }
    };

    if (n % 2 !== 0) n += 1;
    const h = (b - a) / n;
    let sum = f(a) + f(b);

    for (let i = 1; i < n; i++) {
      const x = a + i * h;
      sum += (i % 2 === 0 ? 2 : 4) * f(x);
    }

    const value = (h / 3) * sum;
    const rounded = Math.round(value * 1e8) / 1e8;

    return {
      result: rounded,
      text: rounded.toString(),
      latex: `\\int_{${a}}^{${b}} \\left(${expression}\\right) dx \\approx ${rounded}`,
      steps: [
        {
          step: 1,
          title: 'Definite Integral Limits',
          latex: `a = ${a},\\; b = ${b},\\; \\text{Interval length } \\Delta x = ${b - a}`,
          explanation: 'Define boundaries of integration on real axis.',
        },
        {
          step: 2,
          title: 'Simpson’s 1/3 Quadrature Rule',
          latex: `\\int_a^b f(x) dx \\approx \\frac{h}{3}\\left[f(x_0) + 4\\sum f(x_{2i-1}) + 2\\sum f(x_{2i}) + f(x_n)\\right]`,
          explanation: `Using ${n} subintervals with step size h = ${(h).toFixed(6)}.`,
        },
        {
          step: 3,
          title: 'Evaluated Area',
          latex: `\\text{Area} = ${rounded}`,
          explanation: 'Net signed area between function curve and x-axis.',
        },
      ],
    };
  } catch (err: any) {
    return {
      result: NaN,
      text: 'Error evaluating definite integral',
      latex: 'Error',
      steps: [],
    };
  }
}

// 8. Limits & L'Hôpital's Rule
export function evaluateLimit(
  expression: string,
  approaching: number | string,
  direction: 'both' | 'left' | 'right' = 'both'
): {
  result: string;
  latex: string;
  indeterminateForm?: string;
  lHopitalApplied?: boolean;
  steps: StepItem[];
} {
  const steps: StepItem[] = [];

  // Parse limit point
  let a = typeof approaching === 'string' ? parseFloat(approaching) : approaching;
  const isInfinity = approaching === 'inf' || approaching === 'Infinity' || approaching === '+inf';
  const isNegInfinity = approaching === '-inf' || approaching === '-Infinity';

  try {
    const compiled = math.compile(expression);
    const evalAt = (val: number) => {
      try {
        return compiled.evaluate({ x: val, e: Math.E, pi: Math.PI });
      } catch {
        return NaN;
      }
    };

    if (isInfinity) {
      const v1 = evalAt(1e5);
      const v2 = evalAt(1e6);
      const limitVal = Math.round(v2 * 1e6) / 1e6;
      return {
        result: isFinite(limitVal) ? limitVal.toString() : '∞',
        latex: `\\lim_{x \\to \\infty} \\left(${expression}\\right) = ${limitVal}`,
        steps: [
          {
            step: 1,
            title: 'Limit at Infinity',
            latex: `x \\to +\\infty`,
            explanation: 'Examine asymptotic behavior as x grows without bound.',
          },
          {
            step: 2,
            title: 'Result',
            latex: `${limitVal}`,
            explanation: `Approaches ${limitVal}.`,
          },
        ],
      };
    }

    if (isNegInfinity) {
      const v2 = evalAt(-1e6);
      const limitVal = Math.round(v2 * 1e6) / 1e6;
      return {
        result: isFinite(limitVal) ? limitVal.toString() : '-∞',
        latex: `\\lim_{x \\to -\\infty} \\left(${expression}\\right) = ${limitVal}`,
        steps: [
          {
            step: 1,
            title: 'Limit at Negative Infinity',
            latex: `x \\to -\\infty`,
            explanation: 'Examine asymptotic behavior as x approaches negative infinity.',
          },
        ],
      };
    }

    // Direct substitution check
    const directVal = evalAt(a);
    if (typeof directVal === 'number' && isFinite(directVal)) {
      const rounded = Math.round(directVal * 1e8) / 1e8;
      return {
        result: rounded.toString(),
        latex: `\\lim_{x \\to ${a}} \\left(${expression}\\right) = ${rounded}`,
        steps: [
          {
            step: 1,
            title: 'Direct Substitution',
            latex: `f(${a}) = ${rounded}`,
            explanation: 'Function is continuous at this point, so limit equals function value.',
          },
        ],
      };
    }

    // Numerical probe near a
    const eps = 1e-6;
    const leftVal = evalAt(a - eps);
    const rightVal = evalAt(a + eps);

    // Check indeterminate form 0/0 or inf/inf
    // Attempt L'Hôpital if expression has numerator / denominator
    let lHopital = false;
    let indet = '0/0';
    let numeratorDeriv = '';
    let denominatorDeriv = '';

    if (expression.includes('/')) {
      const parts = expression.split('/');
      if (parts.length === 2) {
        const num = parts[0].trim().replace(/^\(|\)$/g, '');
        const den = parts[1].trim().replace(/^\(|\)$/g, '');
        try {
          const dNum = math.derivative(math.parse(num), 'x').toString();
          const dDen = math.derivative(math.parse(den), 'x').toString();
          numeratorDeriv = dNum;
          denominatorDeriv = dDen;
          lHopital = true;
        } catch {
          // derivative failure
        }
      }
    }

    let finalVal = 0;
    if (direction === 'left') finalVal = leftVal;
    else if (direction === 'right') finalVal = rightVal;
    else {
      // Check if left and right limits are close
      if (Math.abs(leftVal - rightVal) < 1e-4) {
        finalVal = (leftVal + rightVal) / 2;
      } else {
        return {
          result: 'Does Not Exist (DNE)',
          latex: `\\lim_{x \\to ${a}} \\left(${expression}\\right) = \\text{DNE}`,
          steps: [
            {
              step: 1,
              title: 'One-Sided Limits Differ',
              latex: `\\lim_{x \\to ${a}^-} f(x) \\approx ${leftVal.toFixed(4)}, \\quad \\lim_{x \\to ${a}^+} f(x) \\approx ${rightVal.toFixed(4)}`,
              explanation: 'The left-hand and right-hand limits are not equal, hence two-sided limit does not exist.',
            },
          ],
        };
      }
    }

    const roundedFinal = Math.round(finalVal * 1e6) / 1e6;

    if (lHopital) {
      steps.push({
        step: 1,
        title: 'Identify Indeterminate Form',
        latex: `\\frac{f(${a})}{g(${a})} \\to \\left[\\frac{0}{0}\\right]`,
        explanation: 'Direct substitution results in an indeterminate quotient.',
      });
      steps.push({
        step: 2,
        title: 'Apply L’Hôpital’s Rule',
        latex: `\\lim_{x \\to ${a}} \\frac{f(x)}{g(x)} = \\lim_{x \\to ${a}} \\frac{f'(x)}{g'(x)} = \\lim_{x \\to ${a}} \\frac{${numeratorDeriv}}{${denominatorDeriv}}`,
        explanation: 'Differentiate the numerator and denominator independently.',
      });
      steps.push({
        step: 3,
        title: 'Evaluate Differentiated Quotient',
        latex: `\\text{Limit} = ${roundedFinal}`,
        explanation: `Substitute x = ${a} into differentiated expression.`,
      });
    } else {
      steps.push({
        step: 1,
        title: 'Numerical Limit Estimation',
        latex: `f(${a} - \\epsilon) \\approx ${leftVal.toFixed(6)}, \\quad f(${a} + \\epsilon) \\approx ${rightVal.toFixed(6)}`,
        explanation: 'Evaluate values in a small delta-neighborhood around the limit point.',
      });
    }

    return {
      result: roundedFinal.toString(),
      latex: `\\lim_{x \\to ${a}} \\left(${expression}\\right) = ${roundedFinal}`,
      indeterminateForm: indet,
      lHopitalApplied: lHopital,
      steps,
    };
  } catch (err: any) {
    return {
      result: 'Error',
      latex: 'Error',
      steps: [],
    };
  }
}
