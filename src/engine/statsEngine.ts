import { factorial, nCr } from './mathCore';
import { StepItem } from '../types/math';

export interface DescriptiveStats {
  count: number;
  mean: number;
  median: number;
  mode: number[];
  variance: number;
  sampleVariance: number;
  popSd: number;
  sampleSd: number;
  stdDev: number;
  sampleStdDev: number;
  min: number;
  max: number;
  range: number;
  q1: number;
  q3: number;
  iqr: number;
  steps: StepItem[];
}

export function computeDescriptiveStats(numbers: number[]): DescriptiveStats | null {
  if (!numbers || numbers.length === 0) return null;
  const n = numbers.length;
  const sorted = [...numbers].sort((a, b) => a - b);

  const sum = sorted.reduce((a, b) => a + b, 0);
  const mean = sum / n;

  // Median
  let median = 0;
  if (n % 2 === 1) {
    median = sorted[Math.floor(n / 2)];
  } else {
    median = (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  }

  // Mode
  const freq: { [key: number]: number } = {};
  let maxFreq = 0;
  sorted.forEach(val => {
    freq[val] = (freq[val] || 0) + 1;
    if (freq[val] > maxFreq) maxFreq = freq[val];
  });
  const mode = Object.keys(freq)
    .filter(k => freq[Number(k)] === maxFreq && maxFreq > 1)
    .map(Number);

  // Variance & StdDev
  const ss = sorted.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0);
  const variance = ss / n;
  const stdDev = Math.sqrt(variance);

  const sampleVariance = n > 1 ? ss / (n - 1) : 0;
  const sampleStdDev = Math.sqrt(sampleVariance);

  const min = sorted[0];
  const max = sorted[n - 1];
  const range = max - min;

  // Quartiles
  const getMedian = (arr: number[]) => {
    const len = arr.length;
    if (len === 0) return 0;
    if (len % 2 === 1) return arr[Math.floor(len / 2)];
    return (arr[len / 2 - 1] + arr[len / 2]) / 2;
  };

  const midIdx = Math.floor(n / 2);
  const lowerHalf = sorted.slice(0, midIdx);
  const upperHalf = n % 2 === 1 ? sorted.slice(midIdx + 1) : sorted.slice(midIdx);

  const q1 = getMedian(lowerHalf);
  const q3 = getMedian(upperHalf);
  const iqr = q3 - q1;

  const round = (num: number) => Math.round(num * 1e4) / 1e4;

  const steps: StepItem[] = [
    {
      step: 1,
      title: 'Order Data Ascending',
      latex: `\\{${sorted.slice(0, 10).join(', ')}${sorted.length > 10 ? ', \\dots' : ''}\\}`,
      explanation: `Total observations N = ${n}.`,
    },
    {
      step: 2,
      title: 'Calculate Arithmetic Mean',
      latex: `\\bar{x} = \\frac{1}{N} \\sum_{i=1}^N x_i = \\frac{${round(sum)}}{${n}} = ${round(mean)}`,
      explanation: 'Sum of all elements divided by total element count.',
    },
    {
      step: 3,
      title: 'Standard Deviation & Dispersion',
      latex: `s = \\sqrt{\\frac{1}{N-1}\\sum (x_i - \\bar{x})^2} = ${round(sampleStdDev)}`,
      explanation: `Sample variance s² = ${round(sampleVariance)}, Population σ = ${round(stdDev)}.`,
    },
    {
      step: 4,
      title: 'Quartiles & IQR',
      latex: `Q_1 = ${round(q1)},\\; Q_2 = ${round(median)},\\; Q_3 = ${round(q3)},\\; \\text{IQR} = ${round(iqr)}`,
      explanation: 'Five-number summary computed from ordered array.',
    },
  ];

  return {
    count: n,
    mean: round(mean),
    median: round(median),
    mode,
    variance: round(variance),
    sampleVariance: round(sampleVariance),
    popSd: round(stdDev),
    sampleSd: round(sampleStdDev),
    stdDev: round(stdDev),
    sampleStdDev: round(sampleStdDev),
    min: round(min),
    max: round(max),
    range: round(range),
    q1: round(q1),
    q3: round(q3),
    iqr: round(iqr),
    steps,
  };
}

export const calculateDescriptiveStats = computeDescriptiveStats;

// Binomial Distribution: P(X = k) = C(n, k) * p^k * (1-p)^(n-k)
export function binomialProbability(n: number, k: number, p: number): number {
  if (k < 0 || k > n || p < 0 || p > 1) return 0;
  const q = 1 - p;
  const combinations = nCr(n, k);
  const prob = combinations * Math.pow(p, k) * Math.pow(q, n - k);
  return Math.round(prob * 1e6) / 1e6;
}

// Normal PDF
export function normalPDF(x: number, mean: number = 0, stdDev: number = 1): number {
  if (stdDev <= 0) return 0;
  const z = (x - mean) / stdDev;
  const val = (1 / (stdDev * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z);
  return Math.round(val * 1e6) / 1e6;
}

// Standard Normal CDF approximation (Abramowitz & Stegun)
export function normalCDF(x: number, mean: number = 0, stdDev: number = 1): number {
  if (stdDev <= 0) return 0;
  const z = (x - mean) / stdDev;
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  let p =
    d *
    t *
    (0.3193815 +
      t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  if (z > 0) p = 1 - p;
  return Math.round(p * 1e6) / 1e6;
}

export const normalCdf = normalCDF;

// Poisson PMF: P(X = k) = (lambda^k * e^(-lambda)) / k!
export function poissonProbability(lambda: number, k: number): number {
  if (lambda <= 0 || k < 0) return 0;
  const prob = (Math.pow(lambda, k) * Math.exp(-lambda)) / factorial(k);
  return Math.round(prob * 1e6) / 1e6;
}

// Z-Score calculation
export function zScore(x: number, mean: number, stdDev: number): number {
  if (stdDev === 0) return 0;
  return Math.round(((x - mean) / stdDev) * 1e4) / 1e4;
}
