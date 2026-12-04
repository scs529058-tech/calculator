import { Point2D, GraphFunction } from '../types/math';
import { GeometryShape, IntersectionDetail } from '../types/geometry';
import * as math from 'mathjs';

const EPSILON = 1e-7;

/**
 * Standardize Line to Ax + By = C
 */
export function getStandardLineCoeffs(shape: GeometryShape): { A: number; B: number; C: number } {
  if (shape.type !== 'line') return { A: 0, B: 0, C: 0 };

  if (shape.lineMode === 'vertical') {
    const k = shape.lineXIntercept ?? shape.lineC ?? 0;
    return { A: 1, B: 0, C: k };
  }

  if (shape.lineMode === 'slope-intercept') {
    const m = shape.lineSlope ?? 1;
    const c = shape.lineIntercept ?? 0;
    // y = mx + c => -mx + y = c => mx - y = -c
    return { A: m, B: -1, C: -c };
  }

  if (shape.lineMode === 'two-points' && shape.p1 && shape.p2) {
    const { x: x1, y: y1 } = shape.p1;
    const { x: x2, y: y2 } = shape.p2;
    // (y2 - y1)x - (x2 - x1)y = (y2 - y1)x1 - (x2 - x1)y1
    const A = y2 - y1;
    const B = -(x2 - x1);
    const C = A * x1 + B * y1;
    return { A, B, C };
  }

  // Default standard: Ax + By = C
  const A = shape.lineA ?? 1;
  const B = shape.lineB ?? -1;
  const C = shape.lineC ?? 0;
  return { A, B, C };
}

/**
 * Format math expression and LaTeX representation for geometry shapes
 */
export function getGeometryEquationString(shape: GeometryShape): { text: string; latex: string } {
  const round = (n: number) => {
    const r = Math.round(n * 1e3) / 1e3;
    return Object.is(r, -0) ? 0 : r;
  };

  switch (shape.type) {
    case 'line': {
      const { A, B, C } = getStandardLineCoeffs(shape);
      if (Math.abs(B) < EPSILON) {
        const val = round(C / A);
        return { text: `x = ${val}`, latex: `x = ${val}` };
      }
      if (Math.abs(A) < EPSILON) {
        const val = round(C / B);
        return { text: `y = ${val}`, latex: `y = ${val}` };
      }
      const m = round(-A / B);
      const c = round(C / B);
      const sign = c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`;
      return {
        text: `y = ${m}x ${sign}`,
        latex: `y = ${m}x ${sign}`,
      };
    }

    case 'circle': {
      const h = round(shape.h);
      const k = round(shape.k);
      const r = round(shape.r ?? 5);
      const rSq = round(r * r);
      const hPart = h === 0 ? 'x^2' : `(x ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2`;
      const kPart = k === 0 ? 'y^2' : `(y ${k > 0 ? `- ${k}` : `+ ${Math.abs(k)}`})^2`;
      return {
        text: `${hPart} + ${kPart} = ${rSq}`,
        latex: `${hPart} + ${kPart} = ${rSq}`,
      };
    }

    case 'ellipse': {
      const h = round(shape.h);
      const k = round(shape.k);
      const a = round(shape.a ?? 5);
      const b = round(shape.b ?? 3);
      const aSq = round(a * a);
      const bSq = round(b * b);
      const hPart = h === 0 ? 'x^2' : `(x ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2`;
      const kPart = k === 0 ? 'y^2' : `(y ${k > 0 ? `- ${k}` : `+ ${Math.abs(k)}`})^2`;
      return {
        text: `${hPart}/${aSq} + ${kPart}/${bSq} = 1`,
        latex: `\\frac{${hPart}}{${aSq}} + \\frac{${kPart}}{${bSq}} = 1`,
      };
    }

    case 'parabola': {
      const h = round(shape.h);
      const k = round(shape.k);
      const a = round(shape.a ?? 1);
      const coeff = round(4 * a);
      if (shape.orientation === 'vertical') {
        const xPart = h === 0 ? 'x^2' : `(x ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2`;
        const yPart = k === 0 ? 'y' : `(y ${k > 0 ? `- ${k}` : `+ ${Math.abs(k)}`})`;
        return {
          text: `${xPart} = ${coeff}${yPart}`,
          latex: `${xPart} = ${coeff}${yPart}`,
        };
      } else {
        const yPart = k === 0 ? 'y^2' : `(y ${k > 0 ? `- ${k}` : `+ ${Math.abs(k)}`})^2`;
        const xPart = h === 0 ? 'x' : `(x ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})`;
        return {
          text: `${yPart} = ${coeff}${xPart}`,
          latex: `${yPart} = ${coeff}${xPart}`,
        };
      }
    }

    case 'hyperbola': {
      const h = round(shape.h);
      const k = round(shape.k);
      const a = round(shape.a ?? 4);
      const b = round(shape.b ?? 3);
      const aSq = round(a * a);
      const bSq = round(b * b);
      const hPart = h === 0 ? 'x^2' : `(x ${h > 0 ? `- ${h}` : `+ ${Math.abs(h)}`})^2`;
      const kPart = k === 0 ? 'y^2' : `(y ${k > 0 ? `- ${k}` : `+ ${Math.abs(k)}`})^2`;
      return {
        text: `${hPart}/${aSq} - ${kPart}/${bSq} = 1`,
        latex: `\\frac{${hPart}}{${aSq}} - \\frac{${kPart}}{${bSq}} = 1`,
      };
    }
  }
}

/**
 * 1. Find Points of Intersection on Axes (X-axis y=0, Y-axis x=0)
 */
export function getAxisIntersections(shape: GeometryShape): IntersectionDetail[] {
  if (!shape.visible) return [];
  const results: IntersectionDetail[] = [];
  const name = shape.name;
  const eq = getGeometryEquationString(shape).text;

  const addPoint = (x: number, y: number, isXAxis: boolean) => {
    const rx = Math.round(x * 1e4) / 1e4;
    const ry = Math.round(y * 1e4) / 1e4;
    // avoid duplicates
    if (results.some(r => Math.hypot(r.point.x - rx, r.point.y - ry) < 1e-4)) return;

    results.push({
      point: {
        x: rx,
        y: ry,
        label: isXAxis ? `X-Axis Root: (${rx}, 0)` : `Y-Axis Intercept: (0, ${ry})`,
        type: isXAxis ? 'root' : 'y-intercept',
      },
      entityA: name,
      entityB: isXAxis ? 'X-Axis (y = 0)' : 'Y-Axis (x = 0)',
      type: isXAxis ? 'axis-x' : 'axis-y',
      formattedCoord: `(${rx.toFixed(3)}, ${ry.toFixed(3)})`,
      equationA: eq,
      equationB: isXAxis ? 'y = 0' : 'x = 0',
    });
  };

  switch (shape.type) {
    case 'line': {
      const { A, B, C } = getStandardLineCoeffs(shape);
      // X-intercept: Ax + B(0) = C => x = C/A
      if (Math.abs(A) > EPSILON) {
        addPoint(C / A, 0, true);
      }
      // Y-intercept: A(0) + By = C => y = C/B
      if (Math.abs(B) > EPSILON) {
        addPoint(0, C / B, false);
      }
      break;
    }

    case 'circle': {
      const { h, k, r = 5 } = shape;
      const rSq = r * r;

      // X-intercepts: (x - h)^2 + (0 - k)^2 = r^2 => (x - h)^2 = r^2 - k^2
      const xDiffSq = rSq - k * k;
      if (xDiffSq >= -EPSILON) {
        const sqVal = Math.sqrt(Math.max(0, xDiffSq));
        addPoint(h + sqVal, 0, true);
        if (sqVal > EPSILON) {
          addPoint(h - sqVal, 0, true);
        }
      }

      // Y-intercepts: (0 - h)^2 + (y - k)^2 = r^2 => (y - k)^2 = r^2 - h^2
      const yDiffSq = rSq - h * h;
      if (yDiffSq >= -EPSILON) {
        const sqVal = Math.sqrt(Math.max(0, yDiffSq));
        addPoint(0, k + sqVal, false);
        if (sqVal > EPSILON) {
          addPoint(0, k - sqVal, false);
        }
      }
      break;
    }

    case 'ellipse': {
      const { h, k, a = 5, b = 3 } = shape;
      const aSq = a * a;
      const bSq = b * b;

      // X-intercepts (y = 0): (x - h)^2 / a^2 + k^2 / b^2 = 1 => (x - h)^2 = a^2 (1 - k^2 / b^2)
      const xTerm = 1 - (k * k) / bSq;
      if (xTerm >= -EPSILON) {
        const sqVal = a * Math.sqrt(Math.max(0, xTerm));
        addPoint(h + sqVal, 0, true);
        if (sqVal > EPSILON) addPoint(h - sqVal, 0, true);
      }

      // Y-intercepts (x = 0): h^2 / a^2 + (y - k)^2 / b^2 = 1 => (y - k)^2 = b^2 (1 - h^2 / a^2)
      const yTerm = 1 - (h * h) / aSq;
      if (yTerm >= -EPSILON) {
        const sqVal = b * Math.sqrt(Math.max(0, yTerm));
        addPoint(0, k + sqVal, false);
        if (sqVal > EPSILON) addPoint(0, k - sqVal, false);
      }
      break;
    }

    case 'parabola': {
      const { h, k, a = 1, orientation = 'horizontal' } = shape;
      const coeff = 4 * a;
      if (orientation === 'horizontal') {
        // (y - k)^2 = 4a(x - h)
        // y = 0 => k^2 = 4a(x - h) => x = h + k^2 / (4a)
        if (Math.abs(coeff) > EPSILON) {
          addPoint(h + (k * k) / coeff, 0, true);
        }
        // x = 0 => (y - k)^2 = -4ah
        const val = -coeff * h;
        if (val >= -EPSILON) {
          const sqVal = Math.sqrt(Math.max(0, val));
          addPoint(0, k + sqVal, false);
          if (sqVal > EPSILON) addPoint(0, k - sqVal, false);
        }
      } else {
        // (x - h)^2 = 4a(y - k)
        // x = 0 => h^2 = 4a(y - k) => y = k + h^2 / (4a)
        if (Math.abs(coeff) > EPSILON) {
          addPoint(0, k + (h * h) / coeff, false);
        }
        // y = 0 => (x - h)^2 = -4ak
        const val = -coeff * k;
        if (val >= -EPSILON) {
          const sqVal = Math.sqrt(Math.max(0, val));
          addPoint(h + sqVal, 0, true);
          if (sqVal > EPSILON) addPoint(h - sqVal, 0, true);
        }
      }
      break;
    }

    case 'hyperbola': {
      const { h, k, a = 4, b = 3 } = shape;
      const aSq = a * a;
      const bSq = b * b;

      // X-intercepts (y = 0): (x - h)^2 / a^2 - k^2 / b^2 = 1 => (x - h)^2 = a^2 (1 + k^2 / b^2)
      const xTerm = 1 + (k * k) / bSq;
      const sqValX = a * Math.sqrt(xTerm);
      addPoint(h + sqValX, 0, true);
      addPoint(h - sqValX, 0, true);

      // Y-intercepts (x = 0): - (y - k)^2 / b^2 = 1 - h^2 / a^2 => (y - k)^2 = b^2 (h^2 / a^2 - 1)
      const yTerm = (h * h) / aSq - 1;
      if (yTerm >= -EPSILON) {
        const sqValY = b * Math.sqrt(Math.max(0, yTerm));
        addPoint(0, k + sqValY, false);
        if (sqValY > EPSILON) addPoint(0, k - sqValY, false);
      }
      break;
    }
  }

  return results;
}

/**
 * 2. Find Intersections between two Geometries (Line-Line, Line-Circle, Circle-Circle, etc.)
 */
export function getGeometryPairIntersections(
  g1: GeometryShape,
  g2: GeometryShape
): IntersectionDetail[] {
  if (!g1.visible || !g2.visible) return [];
  const results: IntersectionDetail[] = [];

  const addPoint = (x: number, y: number, note?: string) => {
    const rx = Math.round(x * 1e4) / 1e4;
    const ry = Math.round(y * 1e4) / 1e4;
    if (results.some(r => Math.hypot(r.point.x - rx, r.point.y - ry) < 1e-4)) return;

    results.push({
      point: {
        x: rx,
        y: ry,
        label: `${g1.name} ∩ ${g2.name}: (${rx}, ${ry})`,
        type: 'intersection',
      },
      entityA: g1.name,
      entityB: g2.name,
      type: 'geometry-geometry',
      formattedCoord: `(${rx.toFixed(3)}, ${ry.toFixed(3)})`,
      equationA: getGeometryEquationString(g1).text,
      equationB: getGeometryEquationString(g2).text,
    });
  };

  // Ensure Line is treated first if one is a line
  if (g1.type !== 'line' && g2.type === 'line') {
    return getGeometryPairIntersections(g2, g1);
  }

  // A. Line & Line
  if (g1.type === 'line' && g2.type === 'line') {
    const l1 = getStandardLineCoeffs(g1);
    const l2 = getStandardLineCoeffs(g2);
    const det = l1.A * l2.B - l2.A * l1.B;

    if (Math.abs(det) > EPSILON) {
      const x = (l1.C * l2.B - l2.C * l1.B) / det;
      const y = (l1.A * l2.C - l2.A * l1.C) / det;
      addPoint(x, y);
    }
    return results;
  }

  // B. Line & Circle
  if (g1.type === 'line' && g2.type === 'circle') {
    const { A, B, C } = getStandardLineCoeffs(g1);
    const { h, k, r = 5 } = g2;

    if (Math.abs(B) > EPSILON) {
      // y = (C - Ax)/B => (x - h)^2 + ((C - Ax)/B - k)^2 = r^2
      // Let m = -A/B, d = C/B - k
      const m = -A / B;
      const d = C / B - k;
      // (1 + m^2) x^2 + 2(m*d - h) x + (h^2 + d^2 - r^2) = 0
      const P = 1 + m * m;
      const Q = 2 * (m * d - h);
      const R = h * h + d * d - r * r;

      const disc = Q * Q - 4 * P * R;
      if (disc >= -EPSILON) {
        const sq = Math.sqrt(Math.max(0, disc));
        const x1 = (-Q + sq) / (2 * P);
        const y1 = (C - A * x1) / B;
        addPoint(x1, y1);

        if (sq > EPSILON) {
          const x2 = (-Q - sq) / (2 * P);
          const y2 = (C - A * x2) / B;
          addPoint(x2, y2);
        }
      }
    } else if (Math.abs(A) > EPSILON) {
      // Vertical line x = C/A
      const x = C / A;
      const rem = r * r - (x - h) * (x - h);
      if (rem >= -EPSILON) {
        const sq = Math.sqrt(Math.max(0, rem));
        addPoint(x, k + sq);
        if (sq > EPSILON) {
          addPoint(x, k - sq);
        }
      }
    }
    return results;
  }

  // C. Circle & Circle
  if (g1.type === 'circle' && g2.type === 'circle') {
    const { h: h1, k: k1, r: r1 = 5 } = g1;
    const { h: h2, k: k2, r: r2 = 5 } = g2;

    const d = Math.hypot(h2 - h1, k2 - k1);
    if (d > EPSILON && d <= r1 + r2 + EPSILON && d >= Math.abs(r1 - r2) - EPSILON) {
      const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
      const hDist = Math.sqrt(Math.max(0, r1 * r1 - a * a));

      const x2 = h1 + (a * (h2 - h1)) / d;
      const y2 = k1 + (a * (k2 - k1)) / d;

      addPoint(x2 + (hDist * (k2 - k1)) / d, y2 - (hDist * (h2 - h1)) / d);
      if (hDist > EPSILON) {
        addPoint(x2 - (hDist * (k2 - k1)) / d, y2 + (hDist * (h2 - h1)) / d);
      }
    }
    return results;
  }

  // D. Line & Ellipse
  if (g1.type === 'line' && g2.type === 'ellipse') {
    const { A, B, C } = getStandardLineCoeffs(g1);
    const { h, k, a = 5, b = 3 } = g2;
    const aSq = a * a;
    const bSq = b * b;

    if (Math.abs(B) > EPSILON) {
      const m = -A / B;
      const d = C / B - k; // (y - k) = mx + d
      // (x - h)^2 / a^2 + (mx + d)^2 / b^2 = 1
      // b^2 (x^2 - 2hx + h^2) + a^2 (m^2 x^2 + 2md x + d^2) = a^2 b^2
      const P = bSq + aSq * m * m;
      const Q = -2 * bSq * h + 2 * aSq * m * d;
      const R = bSq * h * h + aSq * d * d - aSq * bSq;

      const disc = Q * Q - 4 * P * R;
      if (disc >= -EPSILON) {
        const sq = Math.sqrt(Math.max(0, disc));
        const x1 = (-Q + sq) / (2 * P);
        const y1 = (C - A * x1) / B;
        addPoint(x1, y1);
        if (sq > EPSILON) {
          const x2 = (-Q - sq) / (2 * P);
          const y2 = (C - A * x2) / B;
          addPoint(x2, y2);
        }
      }
    } else if (Math.abs(A) > EPSILON) {
      const x = C / A;
      const rem = 1 - ((x - h) * (x - h)) / aSq;
      if (rem >= -EPSILON) {
        const sq = b * Math.sqrt(Math.max(0, rem));
        addPoint(x, k + sq);
        if (sq > EPSILON) addPoint(x, k - sq);
      }
    }
    return results;
  }

  // E. Line & Parabola
  if (g1.type === 'line' && g2.type === 'parabola') {
    const { A, B, C } = getStandardLineCoeffs(g1);
    const { h, k, a = 1, orientation = 'horizontal' } = g2;
    const coeff = 4 * a;

    if (orientation === 'horizontal') {
      // (y - k)^2 = 4a(x - h)
      if (Math.abs(A) > EPSILON) {
        // x = (C - By)/A => (y - k)^2 = 4a((C - By)/A - h)
        // A(y^2 - 2ky + k^2) = 4a(C - By - Ah) => A y^2 + (-2Ak + 4aB) y + (A k^2 - 4aC + 4aAh) = 0
        const P = A;
        const Q = -2 * A * k + coeff * B;
        const R = A * k * k - coeff * C + coeff * A * h;
        const disc = Q * Q - 4 * P * R;
        if (disc >= -EPSILON) {
          const sq = Math.sqrt(Math.max(0, disc));
          const y1 = (-Q + sq) / (2 * P);
          const x1 = (C - B * y1) / A;
          addPoint(x1, y1);
          if (sq > EPSILON) {
            const y2 = (-Q - sq) / (2 * P);
            const x2 = (C - B * y2) / A;
            addPoint(x2, y2);
          }
        }
      } else if (Math.abs(B) > EPSILON) {
        // Horizontal line y = C/B
        const y = C / B;
        if (Math.abs(coeff) > EPSILON) {
          const x = h + Math.pow(y - k, 2) / coeff;
          addPoint(x, y);
        }
      }
    } else {
      // (x - h)^2 = 4a(y - k)
      if (Math.abs(B) > EPSILON) {
        // y = (C - Ax)/B => (x - h)^2 = 4a((C - Ax)/B - k)
        const P = B;
        const Q = -2 * B * h + coeff * A;
        const R = B * h * h - coeff * C + coeff * B * k;
        const disc = Q * Q - 4 * P * R;
        if (disc >= -EPSILON) {
          const sq = Math.sqrt(Math.max(0, disc));
          const x1 = (-Q + sq) / (2 * P);
          const y1 = (C - A * x1) / B;
          addPoint(x1, y1);
          if (sq > EPSILON) {
            const x2 = (-Q - sq) / (2 * P);
            const y2 = (C - A * x2) / B;
            addPoint(x2, y2);
          }
        }
      }
    }
    return results;
  }

  // F. General Conic numerical search fallback for non-line pairs
  const stepCount = 200;
  const tMin = 0;
  const tMax = Math.PI * 2;
  const dt = (tMax - tMin) / stepCount;

  // Parametric evaluation for shape 1
  const evalShape1 = (t: number): { x: number; y: number } | null => {
    if (g1.type === 'circle') {
      const r = g1.r ?? 5;
      return { x: g1.h + r * Math.cos(t), y: g1.k + r * Math.sin(t) };
    }
    if (g1.type === 'ellipse') {
      const a = g1.a ?? 5;
      const b = g1.b ?? 3;
      return { x: g1.h + a * Math.cos(t), y: g1.k + b * Math.sin(t) };
    }
    return null;
  };

  // Implicit evaluation for shape 2
  const evalShape2Residual = (x: number, y: number): number => {
    if (g2.type === 'circle') {
      const r = g2.r ?? 5;
      return Math.pow(x - g2.h, 2) + Math.pow(y - g2.k, 2) - r * r;
    }
    if (g2.type === 'ellipse') {
      const a = g2.a ?? 5;
      const b = g2.b ?? 3;
      return Math.pow(x - g2.h, 2) / (a * a) + Math.pow(y - g2.k, 2) / (b * b) - 1;
    }
    if (g2.type === 'parabola') {
      const a = g2.a ?? 1;
      return g2.orientation === 'vertical'
        ? Math.pow(x - g2.h, 2) - 4 * a * (y - g2.k)
        : Math.pow(y - g2.k, 2) - 4 * a * (x - g2.h);
    }
    return 1;
  };

  if (evalShape1(0)) {
    let prevRes: number | null = null;
    let prevPt: { x: number; y: number } | null = null;

    for (let i = 0; i <= stepCount; i++) {
      const t = tMin + i * dt;
      const pt = evalShape1(t);
      if (!pt) continue;
      const res = evalShape2Residual(pt.x, pt.y);

      if (prevRes !== null && prevPt && prevRes * res <= 0) {
        // Root candidate via bisection / interpolation
        const frac = Math.abs(prevRes) / (Math.abs(prevRes) + Math.abs(res) + 1e-12);
        const mx = prevPt.x + frac * (pt.x - prevPt.x);
        const my = prevPt.y + frac * (pt.y - prevPt.y);
        addPoint(mx, my);
      }
      prevRes = res;
      prevPt = pt;
    }
  }

  return results;
}

/**
 * 3. Find Intersections between a Function f(x) and a Geometry Shape
 */
export function getFunctionAndGeometryIntersections(
  fn: GraphFunction,
  shape: GeometryShape,
  xMin: number = -10,
  xMax: number = 10
): IntersectionDetail[] {
  if (!fn.visible || !fn.isValid || !fn.compiledFn || !shape.visible) return [];
  const results: IntersectionDetail[] = [];
  const f = fn.compiledFn;

  const addPoint = (x: number, y: number) => {
    const rx = Math.round(x * 1e4) / 1e4;
    const ry = Math.round(y * 1e4) / 1e4;
    if (results.some(r => Math.hypot(r.point.x - rx, r.point.y - ry) < 0.05)) return;

    results.push({
      point: {
        x: rx,
        y: ry,
        label: `${fn.name}(x) ∩ ${shape.name}: (${rx}, ${ry})`,
        type: 'intersection',
      },
      entityA: `${fn.name}(x) = ${fn.expression}`,
      entityB: shape.name,
      type: 'function-geometry',
      formattedCoord: `(${rx.toFixed(3)}, ${ry.toFixed(3)})`,
      equationA: fn.expression,
      equationB: getGeometryEquationString(shape).text,
    });
  };

  // Function & Line
  if (shape.type === 'line') {
    const { A, B, C } = getStandardLineCoeffs(shape);
    if (Math.abs(B) < EPSILON) {
      // Vertical line x = C/A
      const vx = C / A;
      if (vx >= xMin && vx <= xMax) {
        const vy = f(vx);
        if (isFinite(vy)) addPoint(vx, vy);
      }
      return results;
    }

    // Line is y = (C - Ax)/B => difference function diff(x) = f(x) - (C - Ax)/B
    const lineY = (x: number) => (C - A * x) / B;
    const diff = (x: number) => f(x) - lineY(x);
    const steps = 800;
    const dx = (xMax - xMin) / steps;
    let prevX = xMin;
    let prevDiff = diff(prevX);

    for (let i = 1; i <= steps; i++) {
      const curX = xMin + i * dx;
      const curDiff = diff(curX);

      if (isFinite(prevDiff) && isFinite(curDiff)) {
        if (prevDiff * curDiff <= 0) {
          // Bisection refinement
          let l = prevX;
          let r = curX;
          let fL = prevDiff;
          for (let k = 0; k < 20; k++) {
            const m = (l + r) / 2;
            const fM = diff(m);
            if (!isFinite(fM) || Math.abs(fM) < 1e-10) {
              l = m;
              break;
            }
            if (fL * fM <= 0) {
              r = m;
            } else {
              l = m;
              fL = fM;
            }
          }
          const rootX = (l + r) / 2;
          const rootY = lineY(rootX);
          if (isFinite(rootY)) addPoint(rootX, rootY);
        } else if (Math.abs(curDiff) < 1e-3) {
          // Tangent contact
          const rootY = lineY(curX);
          if (isFinite(rootY)) addPoint(curX, rootY);
        }
      }
      prevX = curX;
      prevDiff = curDiff;
    }
    return results;
  }

  // Function & Circle
  if (shape.type === 'circle') {
    const { h, k, r = 5 } = shape;
    const xStart = Math.max(xMin, h - r);
    const xEnd = Math.min(xMax, h + r);

    if (xStart <= xEnd) {
      const steps = 400;
      const dx = (xEnd - xStart) / steps;

      // Scan upper semicircle: y = k + sqrt(r^2 - (x-h)^2)
      // and lower semicircle: y = k - sqrt(r^2 - (x-h)^2)
      const scanBranch = (isUpper: boolean) => {
        let prevX = xStart;
        const getGeomY = (x: number) => {
          const rem = Math.max(0, r * r - (x - h) * (x - h));
          return isUpper ? k + Math.sqrt(rem) : k - Math.sqrt(rem);
        };

        let prevDiff = f(prevX) - getGeomY(prevX);
        for (let i = 1; i <= steps; i++) {
          const curX = xStart + i * dx;
          const curDiff = f(curX) - getGeomY(curX);

          if (isFinite(prevDiff) && isFinite(curDiff) && prevDiff * curDiff <= 0) {
            const rootX = Math.abs(curDiff - prevDiff) > 1e-12
              ? prevX - prevDiff * ((curX - prevX) / (curDiff - prevDiff))
              : curX;
            const rootY = getGeomY(rootX);
            if (isFinite(rootY)) addPoint(rootX, rootY);
          }
          prevX = curX;
          prevDiff = curDiff;
        }
      };

      scanBranch(true);
      scanBranch(false);
    }
    return results;
  }

  // General residual scan across [xMin, xMax] for other geometry shapes
  const residual = (x: number, y: number): number => {
    if (shape.type === 'ellipse') {
      const a = shape.a ?? 5;
      const b = shape.b ?? 3;
      return Math.pow(x - shape.h, 2) / (a * a) + Math.pow(y - shape.k, 2) / (b * b) - 1;
    }
    if (shape.type === 'parabola') {
      const a = shape.a ?? 1;
      return shape.orientation === 'vertical'
        ? Math.pow(x - shape.h, 2) - 4 * a * (y - shape.k)
        : Math.pow(y - shape.k, 2) - 4 * a * (x - shape.h);
    }
    return 1;
  };

  const steps = 600;
  const dx = (xMax - xMin) / steps;
  let prevX = xMin;
  let prevY = f(prevX);
  let prevRes = isFinite(prevY) ? residual(prevX, prevY) : NaN;

  for (let i = 1; i <= steps; i++) {
    const curX = xMin + i * dx;
    const curY = f(curX);
    const curRes = isFinite(curY) ? residual(curX, curY) : NaN;

    if (isFinite(prevRes) && isFinite(curRes) && prevRes * curRes <= 0) {
      const rootX = (prevX + curX) / 2;
      const rootY = f(rootX);
      if (isFinite(rootY)) addPoint(rootX, rootY);
    }
    prevX = curX;
    prevY = curY;
    prevRes = curRes;
  }

  return results;
}
