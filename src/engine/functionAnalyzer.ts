import * as math from 'mathjs';
import { FunctionAnalysis, Point2D } from '../types/math';

/**
 * Clean mathematical expression by removing prefixes (y=, f(x)=) and normalizing notation (|x|, √)
 */
export function cleanExpression(expr: string): string {
  let clean = expr.trim();
  clean = clean.replace(/^[a-zA-Z]+\s*(\(\s*x\s*\))?\s*=\s*/i, '').trim();
  clean = clean.replace(/^y\s*=\s*/i, '').trim();
  // |x| -> abs(x)
  clean = clean.replace(/\|([^|]+)\|/g, 'abs($1)');
  // √(x) -> sqrt(x), √x -> sqrt(x)
  clean = clean.replace(/√\((.*?)\)/g, 'sqrt($1)');
  clean = clean.replace(/√([0-9a-zA-Z]+)/g, 'sqrt($1)');
  return clean;
}

/**
 * High-precision bisection root solver
 */
export function bisectionRoot(
  fn: (x: number) => number,
  a: number,
  b: number,
  maxIter: number = 24
): number {
  let left = a;
  let right = b;
  let fLeft = fn(left);
  for (let iter = 0; iter < maxIter; iter++) {
    const mid = (left + right) / 2;
    const fMid = fn(mid);
    if (!isFinite(fMid) || Math.abs(fMid) < 1e-12 || right - left < 1e-9) {
      return mid;
    }
    if (fLeft * fMid <= 0) {
      right = mid;
    } else {
      left = mid;
      fLeft = fMid;
    }
  }
  return (left + right) / 2;
}

export function analyzeFunction(
  expression: string,
  xMin: number = -10,
  xMax: number = 10
): FunctionAnalysis & { keyPoints: Point2D[] } {
  const keyPoints: Point2D[] = [];

  let firstDerivative = '0';
  let secondDerivative = '0';
  let node: math.MathNode | null = null;
  let compiled: math.EvalFunction | null = null;

  try {
    node = math.parse(expression);
    compiled = node.compile();

    try {
      const d1 = math.derivative(node, 'x');
      firstDerivative = math.simplify(d1).toString();
      const d2 = math.derivative(d1, 'x');
      secondDerivative = math.simplify(d2).toString();
    } catch {
      // Numerical derivative fallback
    }
  } catch {
    // Return empty fallback if invalid expression
    return {
      domain: 'ℝ (estimated)',
      rangeEst: 'ℝ (estimated)',
      roots: [],
      yIntercept: null,
      criticalPoints: [],
      localExtrema: [],
      inflectionPoints: [],
      firstDerivative: 'N/A',
      secondDerivative: 'N/A',
      concavity: 'Unknown',
      asymptotes: { vertical: [], horizontal: [] },
      increasingIntervals: 'Analyzing...',
      decreasingIntervals: 'Analyzing...',
      keyPoints: [],
    };
  }

  const f = (x: number): number => {
    try {
      if (!compiled) return NaN;
      const res = compiled.evaluate({ x, e: Math.E, pi: Math.PI });
      if (typeof res === 'number' && isFinite(res)) return res;
      if (res && typeof res === 'object' && 're' in res && typeof res.re === 'number') {
        if (('im' in res && Math.abs(res.im) < 1e-9) || !('im' in res)) {
          return isFinite(res.re) ? res.re : NaN;
        }
      }
      return NaN;
    } catch {
      return NaN;
    }
  };

  // 1. Y-intercept: (0, f(0))
  let yIntercept: number | null = null;
  const f0 = f(0);
  if (isFinite(f0)) {
    yIntercept = Math.round(f0 * 1e4) / 1e4;
    keyPoints.push({
      x: 0,
      y: yIntercept,
      label: `Y-intercept (0, ${yIntercept})`,
      type: 'y-intercept',
    });
  }

  // 2. Scan for roots, extrema, and asymptotes across [xMin, xMax]
  const roots: number[] = [];
  const criticalPoints: number[] = [];
  const localExtrema: { x: number; y: number; type: 'min' | 'max' }[] = [];
  const inflectionPoints: number[] = [];
  const verticalAsymptotes: number[] = [];

  const steps = 800;
  const dx = (xMax - xMin) / steps;
  let prevX = xMin;
  let prevY = f(prevX);
  let yMinSeen = isFinite(prevY) ? prevY : Infinity;
  let yMaxSeen = isFinite(prevY) ? prevY : -Infinity;

  let prevDy: number | null = null;
  let prevD2y: number | null = null;

  for (let i = 1; i <= steps; i++) {
    const x = xMin + i * dx;
    const y = f(x);

    if (isFinite(y)) {
      if (y < yMinSeen) yMinSeen = y;
      if (y > yMaxSeen) yMaxSeen = y;

      // Check sign change for roots: f(prevX) * f(x) <= 0
      if (isFinite(prevY) && prevY * y <= 0) {
        const rootCandidate = bisectionRoot(f, prevX, x);
        const roundedRoot = Math.round(rootCandidate * 1e4) / 1e4;
        if (!roots.some(r => Math.abs(r - roundedRoot) < 0.05)) {
          roots.push(roundedRoot);
          keyPoints.push({
            x: roundedRoot,
            y: 0,
            label: `Root (${roundedRoot}, 0)`,
            type: 'root',
          });
        }
      }

      // Numerical first derivative: dy/dx
      const dy = (y - prevY) / dx;
      if (prevDy !== null) {
        // Extrema when dy changes sign
        if (prevDy * dy < 0) {
          const extX = Math.round(((prevX + x) / 2) * 1e4) / 1e4;
          const extY = Math.round(f(extX) * 1e4) / 1e4;
          const type = prevDy > 0 ? 'max' : 'min';

          // If extremum touches 0, it's also a double root / tangent root
          if (Math.abs(extY) < 1e-4 && !roots.some(r => Math.abs(r - extX) < 0.05)) {
            roots.push(extX);
            keyPoints.push({
              x: extX,
              y: 0,
              label: `Root (${extX}, 0)`,
              type: 'root',
            });
          }

          if (!localExtrema.some(e => Math.abs(e.x - extX) < 0.1)) {
            localExtrema.push({ x: extX, y: extY, type });
            criticalPoints.push(extX);
            keyPoints.push({
              x: extX,
              y: extY,
              label: `Local ${type === 'max' ? 'Max' : 'Min'} (${extX}, ${extY})`,
              type: 'extrema',
            });
          }
        }

        // Numerical second derivative: d2y/dx2
        const d2y = (dy - prevDy) / dx;
        if (prevD2y !== null && prevD2y * d2y < 0) {
          const inflX = Math.round((prevX + x) / 2 * 1e4) / 1e4;
          const inflY = Math.round(f(inflX) * 1e4) / 1e4;
          if (!inflectionPoints.some(p => Math.abs(p - inflX) < 0.15)) {
            inflectionPoints.push(inflX);
            keyPoints.push({
              x: inflX,
              y: inflY,
              label: `Inflection Point (${inflX}, ${inflY})`,
              type: 'inflection',
            });
          }
        }
        prevD2y = d2y;
      }
      prevDy = dy;
    } else {
      // Possible vertical asymptote or discontinuity
      if (isFinite(prevY)) {
        const asymX = Math.round(x * 1e2) / 1e2;
        if (!verticalAsymptotes.some(a => Math.abs(a - asymX) < 0.2)) {
          verticalAsymptotes.push(asymX);
        }
      }
      prevDy = null;
      prevD2y = null;
    }

    prevX = x;
    prevY = y;
  }

  // Check Horizontal Asymptotes as x -> ±1000
  const horizontalAsymptotes: number[] = [];
  const farRight = f(1000);
  const farRight2 = f(2000);
  if (isFinite(farRight) && Math.abs(farRight - farRight2) < 0.01) {
    horizontalAsymptotes.push(Math.round(farRight * 1e2) / 1e2);
  }
  const farLeft = f(-1000);
  const farLeft2 = f(-2000);
  if (isFinite(farLeft) && Math.abs(farLeft - farLeft2) < 0.01) {
    const roundLeft = Math.round(farLeft * 1e2) / 1e2;
    if (!horizontalAsymptotes.includes(roundLeft)) {
      horizontalAsymptotes.push(roundLeft);
    }
  }

  // Domain description
  let domain = 'ℝ (All Real Numbers)';
  if (verticalAsymptotes.length > 0) {
    domain = `ℝ \\ { ${verticalAsymptotes.join(', ')} }`;
  } else if (expression.includes('sqrt') || expression.includes('√')) {
    domain = 'Restricted domain (radicand ≥ 0)';
  } else if (expression.includes('ln') || expression.includes('log')) {
    domain = 'x > 0';
  }

  // Range estimation
  let rangeEst = '(-∞, +∞)';
  if (isFinite(yMinSeen) && isFinite(yMaxSeen)) {
    if (localExtrema.length === 1 && localExtrema[0].type === 'min') {
      rangeEst = `[${localExtrema[0].y}, +∞)`;
    } else if (localExtrema.length === 1 && localExtrema[0].type === 'max') {
      rangeEst = `(-∞, ${localExtrema[0].y}]`;
    } else {
      rangeEst = `≈ [${Math.round(yMinSeen * 1e2) / 1e2}, ${Math.round(yMaxSeen * 1e2) / 1e2}]`;
    }
  }

  // Intervals of increase/decrease
  let incDesc = 'Varies over critical points';
  if (criticalPoints.length === 0) {
    const dVal = f(1) - f(0);
    incDesc = dVal > 0 ? 'Monotonically Increasing' : 'Monotonically Decreasing';
  }

  // Concavity
  let concavity = 'Inflection points present';
  if (inflectionPoints.length === 0) {
    concavity = localExtrema.some(e => e.type === 'min')
      ? 'Concave Upwards (f\'\'(x) > 0)'
      : localExtrema.some(e => e.type === 'max')
      ? 'Concave Downwards (f\'\'(x) < 0)'
      : 'Linear / Constant Curvature';
  }

  return {
    domain,
    rangeEst,
    roots,
    yIntercept,
    criticalPoints,
    localExtrema,
    inflectionPoints,
    firstDerivative,
    secondDerivative,
    concavity,
    asymptotes: {
      vertical: verticalAsymptotes,
      horizontal: horizontalAsymptotes,
    },
    increasingIntervals: incDesc,
    decreasingIntervals: incDesc,
    keyPoints,
  };
}

// Find intersections between two compiled functions f and g
export function findIntersections(
  fStr: string,
  gStr: string,
  xMin: number = -10,
  xMax: number = 10
): Point2D[] {
  const cleanF = cleanExpression(fStr);
  const cleanG = cleanExpression(gStr);

  let fCompiled: math.EvalFunction | null = null;
  let gCompiled: math.EvalFunction | null = null;

  try {
    fCompiled = math.compile(cleanF);
    gCompiled = math.compile(cleanG);
  } catch {
    return [];
  }

  const evalF = (x: number): number => {
    try {
      if (!fCompiled) return NaN;
      const res = fCompiled.evaluate({ x, e: Math.E, pi: Math.PI });
      if (typeof res === 'number' && isFinite(res)) return res;
      if (res && typeof res === 'object' && 're' in res && typeof res.re === 'number') {
        if (('im' in res && Math.abs(res.im) < 1e-9) || !('im' in res)) {
          return isFinite(res.re) ? res.re : NaN;
        }
      }
      return NaN;
    } catch {
      return NaN;
    }
  };

  const evalG = (x: number): number => {
    try {
      if (!gCompiled) return NaN;
      const res = gCompiled.evaluate({ x, e: Math.E, pi: Math.PI });
      if (typeof res === 'number' && isFinite(res)) return res;
      if (res && typeof res === 'object' && 're' in res && typeof res.re === 'number') {
        if (('im' in res && Math.abs(res.im) < 1e-9) || !('im' in res)) {
          return isFinite(res.re) ? res.re : NaN;
        }
      }
      return NaN;
    } catch {
      return NaN;
    }
  };

  const evalDiff = (x: number): number => {
    const yF = evalF(x);
    const yG = evalG(x);
    if (!isFinite(yF) || !isFinite(yG)) return NaN;
    return yF - yG;
  };

  const intersections: Point2D[] = [];
  const steps = 1200;
  const dx = (xMax - xMin) / steps;

  let prevX = xMin;
  let prevDiff = evalDiff(prevX);

  for (let i = 1; i <= steps; i++) {
    const curX = xMin + i * dx;
    const curDiff = evalDiff(curX);

    if (isFinite(prevDiff) && isFinite(curDiff)) {
      // 1. Sign change (curves cross each other)
      if (prevDiff * curDiff <= 0) {
        const rootX = bisectionRoot(evalDiff, prevX, curX, 28);
        const yF = evalF(rootX);
        const yG = evalG(rootX);
        const rootY = isFinite(yF) ? yF : isFinite(yG) ? yG : NaN;

        if (isFinite(rootY)) {
          const roundedX = Math.round(rootX * 1e4) / 1e4;
          const roundedY = Math.round(rootY * 1e4) / 1e4;

          if (!intersections.some(pt => Math.hypot(pt.x - roundedX, pt.y - roundedY) < 0.05)) {
            intersections.push({
              x: roundedX,
              y: roundedY,
              label: `Intersection (${roundedX}, ${roundedY})`,
              type: 'intersection',
            });
          }
        }
      } else if (Math.abs(curDiff) < 1e-3) {
        // 2. Tangent touch (curves touch without crossing)
        const yF = evalF(curX);
        if (isFinite(yF)) {
          const roundedX = Math.round(curX * 1e4) / 1e4;
          const roundedY = Math.round(yF * 1e4) / 1e4;
          if (!intersections.some(pt => Math.hypot(pt.x - roundedX, pt.y - roundedY) < 0.05)) {
            intersections.push({
              x: roundedX,
              y: roundedY,
              label: `Intersection (${roundedX}, ${roundedY})`,
              type: 'intersection',
            });
          }
        }
      }
    }

    prevX = curX;
    prevDiff = curDiff;
  }

  return intersections;
}
