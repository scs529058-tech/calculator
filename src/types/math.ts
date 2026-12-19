export type AngleMode = 'RAD' | 'DEG';

export interface HistoryItem {
  id: string;
  timestamp: number;
  expression: string;
  result: string;
  latex?: string;
  category: 'calc' | 'cas' | 'calculus' | 'matrix' | 'complex' | 'solver';
  steps?: StepItem[];
}

export interface StepItem {
  step: number;
  title: string;
  latex: string;
  explanation: string;
}

export interface GraphFunction {
  id: string;
  name: string; // e.g. f, g, h
  expression: string; // e.g. x^2 - 4
  color: string;
  visible: boolean;
  isValid: boolean;
  compiledFn?: (x: number) => number;
}

export interface Point2D {
  x: number;
  y: number;
  label?: string;
  type?: 'root' | 'y-intercept' | 'intersection' | 'extrema' | 'inflection' | 'custom';
}

export interface FunctionAnalysis {
  domain: string;
  rangeEst: string;
  roots: number[];
  yIntercept: number | null;
  criticalPoints: number[];
  localExtrema: { x: number; y: number; type: 'min' | 'max' }[];
  inflectionPoints: number[];
  firstDerivative: string;
  secondDerivative: string;
  concavity: string;
  asymptotes: { vertical: number[]; horizontal: number[] };
  increasingIntervals: string;
  decreasingIntervals: string;
}

export interface ComplexNumber {
  re: number;
  im: number;
}

export interface MatrixData {
  rows: number;
  cols: number;
  data: number[][];
}

export interface RrefStep {
  step: number;
  matrix: number[][];
  description: string;
}

export interface NumericalIteration {
  iteration: number;
  x: number;
  fx: number;
  dfx?: number;
  error?: number;
}

export interface ComplexEquationRoot {
  index: number;
  label: string;
  re: number;
  im: number;
  magnitude: number;
  argumentRad: number;
  argumentDeg: number;
  latexCartesian: string;
  latexPolar: string;
  latexEuler: string;
}

export interface OrthogonalProjectionData {
  u: { x: number; y: number; z?: number };
  v: { x: number; y: number; z?: number };
  dotProduct: number;
  vNormSquared: number;
  vNorm: number;
  scalarProj: number; // comp_v(u)
  scalarMultiplier: number; // (u.v)/(|v|^2)
  proj: { x: number; y: number; z?: number };
  rejection: { x: number; y: number; z?: number }; // u - proj
  angleRad: number;
  angleDeg: number;
  steps: StepItem[];
}

export type ActiveTab =
  | 'home'
  | 'calculator'
  | 'graph'
  | 'calculus'
  | 'cas'
  | 'complex'
  | 'projection'
  | 'matrix'
  | 'stats'
  | 'numerical'
  | 'ai-assistant'
  | 'guides'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms';
