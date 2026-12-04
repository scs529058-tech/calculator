import * as math from 'mathjs';
import { AngleMode } from '../types/math';

export interface EvalResult {
  value: any;
  text: string;
  latex?: string;
  isComplex?: boolean;
  isApproximation?: boolean;
  error?: string;
}

// Create a configured mathjs instance
export const createMathContext = (angleMode: AngleMode) => {
  const customMath = math.create(math.all);

  if (angleMode === 'DEG') {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const toDeg = (rad: number) => (rad * 180) / Math.PI;

    customMath.import(
      {
        sin: (x: any) => (typeof x === 'number' ? Math.sin(toRad(x)) : customMath.sin(x)),
        cos: (x: any) => (typeof x === 'number' ? Math.cos(toRad(x)) : customMath.cos(x)),
        tan: (x: any) => {
          if (typeof x === 'number') {
            const rad = toRad(x);
            // Handle asymptote near 90, 270...
            if (Math.abs(Math.cos(rad)) < 1e-12) throw new Error('Undefined (tan asymptote)');
            return Math.tan(rad);
          }
          return customMath.tan(x);
        },
        cot: (x: any) => {
          if (typeof x === 'number') {
            const rad = toRad(x);
            if (Math.abs(Math.sin(rad)) < 1e-12) throw new Error('Undefined (cot asymptote)');
            return 1 / Math.tan(rad);
          }
          return customMath.divide(1, customMath.tan(x));
        },
        sec: (x: any) => {
          if (typeof x === 'number') {
            const rad = toRad(x);
            if (Math.abs(Math.cos(rad)) < 1e-12) throw new Error('Undefined (sec asymptote)');
            return 1 / Math.cos(rad);
          }
          return customMath.divide(1, customMath.cos(x));
        },
        csc: (x: any) => {
          if (typeof x === 'number') {
            const rad = toRad(x);
            if (Math.abs(Math.sin(rad)) < 1e-12) throw new Error('Undefined (csc asymptote)');
            return 1 / Math.sin(rad);
          }
          return customMath.divide(1, customMath.sin(x));
        },
        asin: (x: any) => (typeof x === 'number' ? toDeg(Math.asin(x)) : customMath.asin(x)),
        acos: (x: any) => (typeof x === 'number' ? toDeg(Math.acos(x)) : customMath.acos(x)),
        atan: (x: any) => (typeof x === 'number' ? toDeg(Math.atan(x)) : customMath.atan(x)),
      },
      { override: true }
    );
  }

  return customMath;
};

// Evaluate math expression with safe error handling and complex number support
export function evaluateExpression(
  expr: string,
  angleMode: AngleMode = 'RAD',
  lastAnswer?: number | string
): EvalResult {
  if (!expr || !expr.trim()) {
    return { value: 0, text: '0' };
  }

  let sanitized = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/\bPI\b/g, 'pi')
    .replace(/\bANS\b/g, 'ans')
    .replace(/√\((.*?)\)/g, 'sqrt($1)')
    .replace(/√([0-9a-zA-Z]+)/g, 'sqrt($1)');

  // Handle percentage syntax like "50%" -> "0.5" or "100 + 10%"
  sanitized = sanitized.replace(/(\d+(\.\d+)?)%/g, '($1 / 100)');

  // Check for division by zero direct patterns like "/ 0"
  if (/\/(\s*0)(?!\.)/g.test(sanitized)) {
    return {
      value: Infinity,
      text: 'Undefined (Division by zero)',
      error: 'Division by zero is undefined',
    };
  }

  try {
    const ctx = createMathContext(angleMode);
    const parsed = ctx.parse(sanitized);
    const compiled = parsed.compile();

    const scope: Record<string, any> = {};
    if (lastAnswer !== undefined && lastAnswer !== null && lastAnswer !== '') {
      const numVal = typeof lastAnswer === 'number' ? lastAnswer : parseFloat(String(lastAnswer));
      if (!isNaN(numVal)) {
        scope.ans = numVal;
        scope.Ans = numVal;
      }
    }

    let result = compiled.evaluate(scope);

    if (result === undefined || result === null) {
      return { value: 0, text: '0' };
    }

    // Check if result is Complex
    if (typeof result === 'object' && 'isComplex' in result && result.isComplex) {
      const re = Math.round(result.re * 1e10) / 1e10;
      const im = Math.round(result.im * 1e10) / 1e10;
      let text = '';
      if (re === 0 && im === 0) text = '0';
      else if (re === 0) text = `${im === 1 ? '' : im === -1 ? '-' : im}i`;
      else if (im === 0) text = `${re}`;
      else text = `${re} ${im > 0 ? '+' : '-'} ${Math.abs(im) === 1 ? '' : Math.abs(im)}i`;

      return {
        value: result,
        text,
        latex: text.replace(/i/g, 'i'),
        isComplex: true,
      };
    }

    // Number check
    if (typeof result === 'number') {
      if (!isFinite(result)) {
        if (isNaN(result)) return { value: NaN, text: 'Undefined (NaN)', error: 'Mathematical undefined' };
        return { value: result, text: result > 0 ? 'Undefined (+∞)' : 'Undefined (-∞)', error: 'Infinite result' };
      }
      const rounded = Math.round(result * 1e10) / 1e10;
      return {
        value: rounded,
        text: rounded.toString(),
        latex: rounded.toString(),
      };
    }

    // Matrix or other objects
    const formatted = ctx.format(result, { precision: 10 });
    return {
      value: result,
      text: formatted,
      latex: formatted,
    };
  } catch (err: any) {
    // If it failed because of negative sqrt (e.g. sqrt(-4)), retry with complex support
    if (sanitized.includes('sqrt(')) {
      try {
        const complexMath = math.create(math.all, { number: 'Complex' } as any);
        const res = complexMath.evaluate(sanitized);
        const re = Math.round(res.re * 1e10) / 1e10;
        const im = Math.round(res.im * 1e10) / 1e10;
        const text = re === 0 ? `${im}i` : `${re} + ${im}i`;
        return {
          value: res,
          text,
          latex: text,
          isComplex: true,
        };
      } catch {
        // continue to generic error
      }
    }

    return {
      value: null,
      text: 'Error',
      error: err.message || 'Invalid syntax',
    };
  }
}

// Prime checker
export function isPrime(n: number): boolean {
  if (n <= 1 || !Number.isInteger(n)) return false;
  if (n <= 3) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

// Prime factorization
export function primeFactorization(n: number): { factor: number; power: number }[] {
  if (n <= 1 || !Number.isInteger(n)) return [];
  const factors: { [key: number]: number } = {};
  let d = 2;
  while (d * d <= n) {
    while (n % d === 0) {
      factors[d] = (factors[d] || 0) + 1;
      n /= d;
    }
    d++;
  }
  if (n > 1) {
    factors[n] = (factors[n] || 0) + 1;
  }
  return Object.keys(factors).map(k => ({ factor: Number(k), power: factors[Number(k)] }));
}

// GCD & LCM
export function gcd(a: number, b: number): number {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a;
}

export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.round((a * b) / gcd(a, b)));
}

// Combinatorics
export function factorial(n: number): number {
  if (n < 0 || !Number.isInteger(n)) return NaN;
  if (n === 0 || n === 1) return 1;
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

export function nPr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  return factorial(n) / factorial(n - r);
}

export function nCr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  return factorial(n) / (factorial(r) * factorial(n - r));
}
