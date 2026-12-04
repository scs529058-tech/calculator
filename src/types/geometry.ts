import { Point2D } from './math';

export type GeometryType =
  | 'line'
  | 'circle'
  | 'ellipse'
  | 'parabola'
  | 'hyperbola';

export type LineInputMode = 'slope-intercept' | 'standard' | 'vertical' | 'two-points';

export interface GeometryShape {
  id: string;
  name: string; // e.g., "L₁: 2x - 3y = 6", "C₁: x² + y² = 25"
  type: GeometryType;
  color: string;
  visible: boolean;
  
  // Straight Line parameters: Ax + By = C
  lineA?: number;
  lineB?: number;
  lineC?: number;
  lineSlope?: number; // m in y = mx + c
  lineIntercept?: number; // c in y = mx + c
  lineXIntercept?: number; // k in x = k
  lineMode?: LineInputMode;
  p1?: { x: number; y: number };
  p2?: { x: number; y: number };

  // Circle / Ellipse / Parabola / Hyperbola parameters
  h: number; // Center or vertex X
  k: number; // Center or vertex Y
  r?: number; // Radius for Circle
  a?: number; // Semi-major axis for Ellipse/Hyperbola, or focal length 'a' for Parabola (4a)
  b?: number; // Semi-minor axis for Ellipse/Hyperbola
  orientation?: 'horizontal' | 'vertical'; // For Parabola & Hyperbola

  // Additional display info
  description?: string;
  equationLatex?: string;
}

export interface IntersectionDetail {
  point: Point2D;
  entityA: string;
  entityB: string;
  type: 'axis-x' | 'axis-y' | 'geometry-geometry' | 'function-geometry' | 'function-function';
  formattedCoord: string;
  equationA?: string;
  equationB?: string;
}
