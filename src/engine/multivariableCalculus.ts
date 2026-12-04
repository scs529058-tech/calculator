import * as math from 'mathjs';
import { StepItem } from '../types/math';

export interface MultivariableResult {
  title: string;
  result: string;
  latex?: string;
  steps: StepItem[];
  extraDetails?: Record<string, any>;
  error?: string;
}

/**
 * Pre-processes and normalizes multivariable expressions
 * Replaces implicit multiplications like 2x, xy, 3y with explicit 2*x, x*y, 3*y
 */
export function cleanMultivariableExpr(expr: string): string {
  let cleaned = expr.trim();
  if (cleaned.startsWith('z =') || cleaned.startsWith('z=')) {
    cleaned = cleaned.replace(/^z\s*=\s*/i, '').trim();
  }
  if (cleaned.startsWith('f(x,y) =') || cleaned.startsWith('f(x, y)=')) {
    cleaned = cleaned.replace(/^f\(x,\s*y\)\s*=\s*/i, '').trim();
  }

  // Insert multiplication between numbers and variables: 2x -> 2*x, 3y -> 3*y, 4z -> 4*z
  cleaned = cleaned.replace(/(\d+)\s*([a-zA-Z])/g, '$1*$2');
  // Insert multiplication between adjacent single variables: xy -> x*y, yz -> y*z, xz -> x*z
  // But be careful not to break functions like sin, cos, tan, exp, log, abs, sqrt
  const reserved = ['sin', 'cos', 'tan', 'exp', 'log', 'abs', 'sqrt', 'sinh', 'cosh', 'tanh', 'asin', 'acos', 'atan'];
  for (const fn of reserved) {
    cleaned = cleaned.replace(new RegExp(`\\*?(${fn})`, 'g'), '___$1___');
  }
  // Replace x y or xy where both are single letters
  cleaned = cleaned.replace(/([xyz])\s*([xyz])/g, '$1*$2');
  cleaned = cleaned.replace(/(\))([xyz\d])/g, '$1*$2');
  cleaned = cleaned.replace(/([xyz\d])(\()/g, '$1*$2');

  for (const fn of reserved) {
    cleaned = cleaned.replace(new RegExp(`___${fn}___`, 'g'), fn);
  }

  return cleaned;
}

// -----------------------------------------------------------------------------
// 2D CALCULUS ENGINE
// -----------------------------------------------------------------------------

/**
 * Compute 2D partial derivatives ∂f/∂x and ∂f/∂y with step-by-step working
 */
export function computePartialDerivatives2D(expr: string): MultivariableResult {
  try {
    const clean = cleanMultivariableExpr(expr);
    const node = math.parse(clean);

    const df_dx = math.simplify(math.derivative(node, 'x'));
    const df_dy = math.simplify(math.derivative(node, 'y'));

    const df_dx2 = math.simplify(math.derivative(df_dx, 'x'));
    const df_dy2 = math.simplify(math.derivative(df_dy, 'y'));
    const df_dxy = math.simplify(math.derivative(df_dx, 'y'));

    const latexStr = `\\begin{aligned}
\\frac{\\partial f}{\\partial x} &= ${df_dx.toTex()} \\\\[4pt]
\\frac{\\partial f}{\\partial y} &= ${df_dy.toTex()} \\\\[6pt]
f_{xx} &= ${df_dx2.toTex()}, \\quad f_{yy} = ${df_dy2.toTex()}, \\quad f_{xy} = ${df_dxy.toTex()}
\\end{aligned}`;

    const textStr = `fx = ${df_dx.toString()}, fy = ${df_dy.toString()}`;

    const steps: StepItem[] = [
      {
        step: 1,
        title: 'Compute First Partial Derivative with respect to x (treating y as constant)',
        latex: `\\frac{\\partial}{\\partial x}\\left(${node.toTex()}\\right) = ${df_dx.toTex()}`,
        explanation: 'Differentiate each term with respect to x while keeping variable y fixed as a constant.',
      },
      {
        step: 2,
        title: 'Compute First Partial Derivative with respect to y (treating x as constant)',
        latex: `\\frac{\\partial}{\\partial y}\\left(${node.toTex()}\\right) = ${df_dy.toTex()}`,
        explanation: 'Differentiate each term with respect to y while keeping variable x fixed as a constant.',
      },
      {
        step: 3,
        title: 'Second-Order Partials (Clairaut / Schwarz Theorem)',
        latex: `f_{xx} = ${df_dx2.toTex()}, \\quad f_{yy} = ${df_dy2.toTex()}, \\quad f_{xy} = f_{yx} = ${df_dxy.toTex()}`,
        explanation: 'Mixed second partials are symmetric for smooth continuous multivariable functions.',
      },
    ];

    return {
      title: '2D Partial Derivatives',
      result: textStr,
      latex: latexStr,
      steps,
      extraDetails: {
        fx: df_dx.toString(),
        fy: df_dy.toString(),
        fxx: df_dx2.toString(),
        fyy: df_dy2.toString(),
        fxy: df_dxy.toString(),
      },
    };
  } catch (err: any) {
    return {
      title: '2D Partial Derivatives',
      result: 'Error',
      error: err.message || 'Failed to compute partial derivatives',
      steps: [],
    };
  }
}

/**
 * Compute 2D Gradient Vector ∇f(x0, y0) and Directional Derivative
 */
export function computeGradient2D(
  expr: string,
  x0: number,
  y0: number,
  dirX: number = 1,
  dirY: number = 1
): MultivariableResult {
  try {
    const clean = cleanMultivariableExpr(expr);
    const node = math.parse(clean);

    const df_dx = math.simplify(math.derivative(node, 'x'));
    const df_dy = math.simplify(math.derivative(node, 'y'));

    const fxVal = Number(df_dx.evaluate({ x: x0, y: y0, e: Math.E, pi: Math.PI }));
    const fyVal = Number(df_dy.evaluate({ x: x0, y: y0, e: Math.E, pi: Math.PI }));

    const gradMagnitude = Math.hypot(fxVal, fyVal);

    // Direction vector normalization
    const dirMag = Math.hypot(dirX, dirY);
    const uX = dirMag > 0 ? dirX / dirMag : 0;
    const uY = dirMag > 0 ? dirY / dirMag : 0;
    const directionalDeriv = fxVal * uX + fyVal * uY;

    const latexStr = `\\begin{aligned}
\\nabla f(x, y) &= \\left\\langle ${df_dx.toTex()}, \\; ${df_dy.toTex()} \\right\\rangle \\\\[4pt]
\\nabla f(${x0}, ${y0}) &= \\left\\langle ${fxVal.toFixed(4)}, \\; ${fyVal.toFixed(4)} \\right\\rangle \\\\[4pt]
\\|\\nabla f(${x0}, ${y0})\\| &= ${gradMagnitude.toFixed(4)} \\quad \\text{(Maximum rate of increase)} \\\\[4pt]
D_{\\mathbf{u}} f(${x0}, ${y0}) &= \\nabla f \\cdot \\hat{\\mathbf{u}} = ${directionalDeriv.toFixed(4)}
\\end{aligned}`;

    const steps: StepItem[] = [
      {
        step: 1,
        title: 'Determine Gradient Vector Formula',
        latex: `\\nabla f(x, y) = \\left\\langle \\frac{\\partial f}{\\partial x}, \\frac{\\partial f}{\\partial y} \\right\\rangle = \\left\\langle ${df_dx.toTex()}, ${df_dy.toTex()} \\right\\rangle`,
        explanation: 'The gradient vector points in the direction of steepest ascent of the scalar field f.',
      },
      {
        step: 2,
        title: `Evaluate Gradient at (${x0}, ${y0})`,
        latex: `\\nabla f(${x0}, ${y0}) = \\left\\langle ${fxVal.toFixed(4)}, ${fyVal.toFixed(4)} \\right\\rangle`,
        explanation: `Substituted x = ${x0}, y = ${y0} into the partial derivatives.`,
      },
      {
        step: 3,
        title: 'Directional Derivative along Direction Vector',
        latex: `\\hat{\\mathbf{u}} = \\left\\langle ${uX.toFixed(3)}, ${uY.toFixed(3)} \\right\\rangle \\implies D_{\\mathbf{u}} f = \\nabla f \\cdot \\hat{\\mathbf{u}} = ${directionalDeriv.toFixed(4)}`,
        explanation: 'The directional derivative measures the rate of change along the specified unit vector direction.',
      },
    ];

    return {
      title: '2D Gradient & Directional Derivative',
      result: `∇f(${x0}, ${y0}) = <${fxVal.toFixed(4)}, ${fyVal.toFixed(4)}>, Mag = ${gradMagnitude.toFixed(4)}, Du(f) = ${directionalDeriv.toFixed(4)}`,
      latex: latexStr,
      steps,
      extraDetails: { fxVal, fyVal, gradMagnitude, directionalDeriv, uX, uY },
    };
  } catch (err: any) {
    return {
      title: '2D Gradient',
      result: 'Error',
      error: err.message || 'Failed to compute gradient',
      steps: [],
    };
  }
}

/**
 * Compute 2D Tangent Plane and Linearization at (x0, y0)
 */
export function computeTangentPlane2D(expr: string, x0: number, y0: number): MultivariableResult {
  try {
    const clean = cleanMultivariableExpr(expr);
    const node = math.parse(clean);
    const compiled = node.compile();

    const z0 = Number(compiled.evaluate({ x: x0, y: y0, e: Math.E, pi: Math.PI }));

    const df_dx = math.simplify(math.derivative(node, 'x'));
    const df_dy = math.simplify(math.derivative(node, 'y'));

    const fxVal = Number(df_dx.evaluate({ x: x0, y: y0, e: Math.E, pi: Math.PI }));
    const fyVal = Number(df_dy.evaluate({ x: x0, y: y0, e: Math.E, pi: Math.PI }));

    // z - z0 = fx*(x - x0) + fy*(y - y0)
    // z = z0 + fx*(x - x0) + fy*(y - y0)
    // fx*x + fy*y - z + (z0 - fx*x0 - fy*y0) = 0
    const constD = z0 - fxVal * x0 - fyVal * y0;

    const planeLatex = `z = ${z0.toFixed(3)} + ${fxVal.toFixed(3)}(x - ${x0}) + ${fyVal.toFixed(3)}(y - ${y0})`;
    const normalVectorLatex = `\\mathbf{n} = \\left\\langle -${fxVal.toFixed(3)}, \\; -${fyVal.toFixed(3)}, \\; 1 \\right\\rangle`;

    const steps: StepItem[] = [
      {
        step: 1,
        title: 'Evaluate Surface Height at Point of Tangency',
        latex: `z_0 = f(${x0}, ${y0}) = ${z0.toFixed(4)}`,
        explanation: `Calculated base coordinate point P_0 = (${x0}, ${y0}, ${z0.toFixed(4)}).`,
      },
      {
        step: 2,
        title: 'Calculate Slopes (Partial Derivatives) at Point',
        latex: `f_x(${x0}, ${y0}) = ${fxVal.toFixed(4)}, \\quad f_y(${x0}, ${y0}) = ${fyVal.toFixed(4)}`,
        explanation: 'These partial derivatives represent the tangent slopes in the x and y directions.',
      },
      {
        step: 3,
        title: 'Construct Tangent Plane Equation & Normal Vector',
        latex: `z - ${z0.toFixed(3)} = ${fxVal.toFixed(3)}(x - ${x0}) + ${fyVal.toFixed(3)}(y - ${y0})`,
        explanation: `Standard linear approximation L(x, y) around (${x0}, ${y0}). Normal vector is ${normalVectorLatex}.`,
      },
    ];

    return {
      title: '2D Tangent Plane & Linearization',
      result: `z = ${z0.toFixed(3)} + ${fxVal.toFixed(3)}(x - ${x0}) + ${fyVal.toFixed(3)}(y - ${y0})`,
      latex: `\\begin{aligned}
\\text{Tangent Plane: } & ${planeLatex} \\\\[4pt]
\\text{Normal Vector: } & ${normalVectorLatex} \\\\[4pt]
\\text{General Form: } & ${fxVal.toFixed(3)}x + ${fyVal.toFixed(3)}y - z + ${constD.toFixed(3)} = 0
\\end{aligned}`,
      steps,
      extraDetails: { z0, fxVal, fyVal, constD },
    };
  } catch (err: any) {
    return {
      title: 'Tangent Plane',
      result: 'Error',
      error: err.message || 'Failed to compute tangent plane',
      steps: [],
    };
  }
}

/**
 * Classify Critical Points / Hessian Determinant in 2D
 */
export function classifyCriticalPoint2D(expr: string, x0: number, y0: number): MultivariableResult {
  try {
    const clean = cleanMultivariableExpr(expr);
    const node = math.parse(clean);

    const df_dx = math.simplify(math.derivative(node, 'x'));
    const df_dy = math.simplify(math.derivative(node, 'y'));
    const df_dx2 = math.simplify(math.derivative(df_dx, 'x'));
    const df_dy2 = math.simplify(math.derivative(df_dy, 'y'));
    const df_dxy = math.simplify(math.derivative(df_dx, 'y'));

    const fxVal = Number(df_dx.evaluate({ x: x0, y: y0, e: Math.E, pi: Math.PI }));
    const fyVal = Number(df_dy.evaluate({ x: x0, y: y0, e: Math.E, pi: Math.PI }));
    const fxxVal = Number(df_dx2.evaluate({ x: x0, y: y0, e: Math.E, pi: Math.PI }));
    const fyyVal = Number(df_dy2.evaluate({ x: x0, y: y0, e: Math.E, pi: Math.PI }));
    const fxyVal = Number(df_dxy.evaluate({ x: x0, y: y0, e: Math.E, pi: Math.PI }));

    // Hessian Determinant D = fxx*fyy - (fxy)^2
    const D = fxxVal * fyyVal - fxyVal * fxyVal;

    let classification = '';
    let explanation = '';
    const isCritical = Math.abs(fxVal) < 1e-4 && Math.abs(fyVal) < 1e-4;

    if (D > 0) {
      if (fxxVal > 0) {
        classification = 'Local Minimum';
        explanation = 'Since D > 0 and f_xx > 0, the surface curves upward in all directions (Local Minimum).';
      } else if (fxxVal < 0) {
        classification = 'Local Maximum';
        explanation = 'Since D > 0 and f_xx < 0, the surface curves downward in all directions (Local Maximum).';
      } else {
        classification = 'Inconclusive (f_xx = 0)';
        explanation = 'D > 0 but second derivative is zero.';
      }
    } else if (D < 0) {
      classification = 'Saddle Point';
      explanation = 'Since D < 0, the eigenvalues of the Hessian matrix have opposite signs, creating a mountain pass / saddle point.';
    } else {
      classification = 'Inconclusive (D = 0)';
      explanation = 'Second derivative test gives D = 0; higher order analysis is needed.';
    }

    const steps: StepItem[] = [
      {
        step: 1,
        title: 'Evaluate First Derivatives (Gradient Condition)',
        latex: `f_x(${x0}, ${y0}) = ${fxVal.toFixed(4)}, \\quad f_y(${x0}, ${y0}) = ${fyVal.toFixed(4)}`,
        explanation: isCritical
          ? 'Both partials are approximately 0; this point is a genuine stationary/critical point.'
          : 'Partials are non-zero; analyzing local curvature tensor at this coordinate.',
      },
      {
        step: 2,
        title: 'Construct Hessian Matrix H',
        latex: `H = \\begin{pmatrix} f_{xx} & f_{xy} \\\\ f_{yx} & f_{yy} \\end{pmatrix} = \\begin{pmatrix} ${fxxVal.toFixed(3)} & ${fxyVal.toFixed(3)} \\\\ ${fxyVal.toFixed(3)} & ${fyyVal.toFixed(3)} \\end{pmatrix}`,
        explanation: 'The Hessian matrix encapsulates all second-order directional curvatures.',
      },
      {
        step: 3,
        title: 'Compute Discriminant D = det(H)',
        latex: `D = f_{xx}f_{yy} - (f_{xy})^2 = (${fxxVal.toFixed(3)})(${fyyVal.toFixed(3)}) - (${fxyVal.toFixed(3)})^2 = ${D.toFixed(4)}`,
        explanation,
      },
    ];

    return {
      title: 'Hessian Test & Critical Point Classification',
      result: `${classification} (D = ${D.toFixed(4)}, f_xx = ${fxxVal.toFixed(4)})`,
      latex: `\\begin{aligned}
\\text{Point: } & (${x0}, ${y0}) \\\\[3pt]
\\text{Discriminant } D &= ${D.toFixed(4)} \\\\[3pt]
f_{xx} &= ${fxxVal.toFixed(4)}, \\quad f_{yy} = ${fyyVal.toFixed(4)}, \\quad f_{xy} = ${fxyVal.toFixed(4)} \\\\[4pt]
\\mathbf{\\text{Result: }} & \\mathbf{${classification}}
\\end{aligned}`,
      steps,
      extraDetails: { D, fxxVal, fyyVal, fxyVal, classification },
    };
  } catch (err: any) {
    return {
      title: 'Hessian Classification',
      result: 'Error',
      error: err.message || 'Failed to classify critical point',
      steps: [],
    };
  }
}

/**
 * Numerical Double Integral ∬_R f(x, y) dx dy over [xMin, xMax] × [yMin, yMax]
 */
export function computeDoubleIntegral2D(
  expr: string,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  nx: number = 40,
  ny: number = 40
): MultivariableResult {
  try {
    const clean = cleanMultivariableExpr(expr);
    const node = math.parse(clean);
    const compiled = node.compile();

    // 2D Simpson's Composite Rule
    // Ensure even number of subdivisions
    const Nx = nx % 2 === 0 ? nx : nx + 1;
    const Ny = ny % 2 === 0 ? ny : ny + 1;

    const hx = (xMax - xMin) / Nx;
    const hy = (yMax - yMin) / Ny;

    const weight = (i: number, N: number) => {
      if (i === 0 || i === N) return 1;
      return i % 2 === 1 ? 4 : 2;
    };

    let totalSum = 0;
    for (let i = 0; i <= Nx; i++) {
      const x = xMin + i * hx;
      const wx = weight(i, Nx);

      for (let j = 0; j <= Ny; j++) {
        const y = yMin + j * hy;
        const wy = weight(j, Ny);

        let val = 0;
        try {
          const evalRes = compiled.evaluate({ x, y, e: Math.E, pi: Math.PI });
          val = typeof evalRes === 'number' && isFinite(evalRes) ? evalRes : 0;
        } catch {
          val = 0;
        }

        totalSum += wx * wy * val;
      }
    }

    const volume = (hx * hy / 9) * totalSum;

    const steps: StepItem[] = [
      {
        step: 1,
        title: 'Define Double Integral Bounds',
        latex: `\\iint_R f(x, y) \\, dA = \\int_{${yMin}}^{${yMax}} \\left( \\int_{${xMin}}^{${xMax}} \\left(${node.toTex()}\\right) dx \\right) dy`,
        explanation: `Region R = [${xMin}, ${xMax}] \\times [${yMin}, ${yMax}]. Subdivisions: ${Nx} \\times ${Ny} grid cells.`,
      },
      {
        step: 2,
        title: '2D Composite Simpson Quadrature',
        latex: `V \\approx \\frac{h_x h_y}{9} \\sum_{i=0}^{N_x} \\sum_{j=0}^{N_y} w_i w_j f(x_i, y_j) = ${volume.toFixed(5)}`,
        explanation: 'Applied 2D Simpson rule with 4th-order polynomial convergence.',
      },
    ];

    return {
      title: 'Double Integral (Volume / Mass)',
      result: volume.toFixed(5),
      latex: `\\int_{${yMin}}^{${yMax}} \\int_{${xMin}}^{${xMax}} \\left(${node.toTex()}\\right) dx \\, dy = ${volume.toFixed(5)}`,
      steps,
      extraDetails: { volume, xMin, xMax, yMin, yMax },
    };
  } catch (err: any) {
    return {
      title: 'Double Integral',
      result: 'Error',
      error: err.message || 'Failed to compute double integral',
      steps: [],
    };
  }
}

/**
 * 2D Vector Calculus: Divergence & Curl of F(x, y) = <P, Q>
 */
export function computeVectorCalculus2D(pExpr: string, qExpr: string): MultivariableResult {
  try {
    const cleanP = cleanMultivariableExpr(pExpr);
    const cleanQ = cleanMultivariableExpr(qExpr);

    const nodeP = math.parse(cleanP);
    const nodeQ = math.parse(cleanQ);

    const dP_dx = math.simplify(math.derivative(nodeP, 'x'));
    const dP_dy = math.simplify(math.derivative(nodeP, 'y'));
    const dQ_dx = math.simplify(math.derivative(nodeQ, 'x'));
    const dQ_dy = math.simplify(math.derivative(nodeQ, 'y'));

    // Divergence: dP/dx + dQ/dy
    const divNode = math.simplify(math.parse(`(${dP_dx.toString()}) + (${dQ_dy.toString()})`));

    // 2D Curl (scalar): dQ/dx - dP/dy
    const curlNode = math.simplify(math.parse(`(${dQ_dx.toString()}) - (${dP_dy.toString()})`));

    const isConservative = curlNode.toString() === '0';

    const latexStr = `\\begin{aligned}
\\mathbf{F}(x, y) &= \\left\\langle ${nodeP.toTex()}, \\; ${nodeQ.toTex()} \\right\\rangle \\\\[4pt]
\\text{div } \\mathbf{F} = \\nabla \\cdot \\mathbf{F} &= \\frac{\\partial P}{\\partial x} + \\frac{\\partial Q}{\\partial y} = ${divNode.toTex()} \\\\[4pt]
\\text{curl } \\mathbf{F} = \\nabla \\times \\mathbf{F} &= \\frac{\\partial Q}{\\partial x} - \\frac{\\partial P}{\\partial y} = ${curlNode.toTex()} \\\\[4pt]
\\text{Field Type: } & ${isConservative ? '\\mathbf{\\text{Conservative (Irrotational)}}' : '\\text{Non-conservative}'}
\\end{aligned}`;

    const steps: StepItem[] = [
      {
        step: 1,
        title: 'Calculate Partial Derivatives of Components P and Q',
        latex: `\\frac{\\partial P}{\\partial x} = ${dP_dx.toTex()}, \\quad \\frac{\\partial Q}{\\partial y} = ${dQ_dy.toTex()}, \\quad \\frac{\\partial Q}{\\partial x} = ${dQ_dx.toTex()}, \\quad \\frac{\\partial P}{\\partial y} = ${dP_dy.toTex()}`,
        explanation: 'Component P is the horizontal flow; component Q is the vertical flow.',
      },
      {
        step: 2,
        title: 'Divergence (Flux Expansion / Compression Rate)',
        latex: `\\text{div } \\mathbf{F} = \\nabla \\cdot \\mathbf{F} = ${divNode.toTex()}`,
        explanation: 'Positive divergence indicates a source; negative divergence indicates a sink.',
      },
      {
        step: 3,
        title: 'Scalar Curl (Vorticity / Circulation Density)',
        latex: `\\text{curl } \\mathbf{F} = \\frac{\\partial Q}{\\partial x} - \\frac{\\partial P}{\\partial y} = ${curlNode.toTex()}`,
        explanation: isConservative
          ? 'Curl is identically zero. By Green’s theorem, the vector field is conservative and path-independent.'
          : 'Curl is non-zero, meaning the vector field possesses microscopic circulation.',
      },
    ];

    return {
      title: '2D Vector Field: Divergence & Curl',
      result: `div = ${divNode.toString()}, curl = ${curlNode.toString()}`,
      latex: latexStr,
      steps,
      extraDetails: {
        div: divNode.toString(),
        curl: curlNode.toString(),
        isConservative,
      },
    };
  } catch (err: any) {
    return {
      title: '2D Vector Calculus',
      result: 'Error',
      error: err.message || 'Failed to compute 2D vector calculus',
      steps: [],
    };
  }
}

// -----------------------------------------------------------------------------
// 3D CALCULUS ENGINE
// -----------------------------------------------------------------------------

/**
 * Compute 3D Partial Derivatives ∂f/∂x, ∂f/∂y, ∂f/∂z & Laplacian ∇²f
 */
export function computePartialDerivatives3D(expr: string): MultivariableResult {
  try {
    const clean = cleanMultivariableExpr(expr);
    const node = math.parse(clean);

    const df_dx = math.simplify(math.derivative(node, 'x'));
    const df_dy = math.simplify(math.derivative(node, 'y'));
    const df_dz = math.simplify(math.derivative(node, 'z'));

    const df_dx2 = math.simplify(math.derivative(df_dx, 'x'));
    const df_dy2 = math.simplify(math.derivative(df_dy, 'y'));
    const df_dz2 = math.simplify(math.derivative(df_dz, 'z'));

    // Laplacian ∇²f = fxx + fyy + fzz
    const laplacian = math.simplify(
      math.parse(`(${df_dx2.toString()}) + (${df_dy2.toString()}) + (${df_dz2.toString()})`)
    );

    const latexStr = `\\begin{aligned}
\\nabla f(x, y, z) &= \\left\\langle ${df_dx.toTex()}, \\; ${df_dy.toTex()}, \\; ${df_dz.toTex()} \\right\\rangle \\\\[4pt]
\\nabla^2 f &= \\frac{\\partial^2 f}{\\partial x^2} + \\frac{\\partial^2 f}{\\partial y^2} + \\frac{\\partial^2 f}{\\partial z^2} = ${laplacian.toTex()}
\\end{aligned}`;

    const steps: StepItem[] = [
      {
        step: 1,
        title: 'Compute 3D Partials (Gradient Vector Components)',
        latex: `\\frac{\\partial f}{\\partial x} = ${df_dx.toTex()}, \\quad \\frac{\\partial f}{\\partial y} = ${df_dy.toTex()}, \\quad \\frac{\\partial f}{\\partial z} = ${df_dz.toTex()}`,
        explanation: 'Each partial derivative fixes two spatial coordinates while differentiating with respect to the third.',
      },
      {
        step: 2,
        title: 'Compute Second-Order Direct Partials',
        latex: `f_{xx} = ${df_dx2.toTex()}, \\quad f_{yy} = ${df_dy2.toTex()}, \\quad f_{zz} = ${df_dz2.toTex()}`,
        explanation: 'Second derivatives determine spatial concavity and curvature in Cartesian space.',
      },
      {
        step: 3,
        title: 'Compute Laplacian Operator ∇²f',
        latex: `\\nabla^2 f = f_{xx} + f_{yy} + f_{zz} = ${laplacian.toTex()}`,
        explanation: 'The Laplacian governs heat diffusion, wave propagation, and electrostatic potential (Poisson/Laplace equations).',
      },
    ];

    return {
      title: '3D Partials & Laplacian',
      result: `∇f = <${df_dx.toString()}, ${df_dy.toString()}, ${df_dz.toString()}>, ∇²f = ${laplacian.toString()}`,
      latex: latexStr,
      steps,
      extraDetails: {
        fx: df_dx.toString(),
        fy: df_dy.toString(),
        fz: df_dz.toString(),
        laplacian: laplacian.toString(),
      },
    };
  } catch (err: any) {
    return {
      title: '3D Partial Derivatives',
      result: 'Error',
      error: err.message || 'Failed to compute 3D partial derivatives',
      steps: [],
    };
  }
}

/**
 * Compute 3D Vector Calculus: Divergence, Curl & Laplacian for F(x, y, z) = <P, Q, R>
 */
export function computeVectorCalculus3D(
  pExpr: string,
  qExpr: string,
  rExpr: string
): MultivariableResult {
  try {
    const cleanP = cleanMultivariableExpr(pExpr);
    const cleanQ = cleanMultivariableExpr(qExpr);
    const cleanR = cleanMultivariableExpr(rExpr);

    const nodeP = math.parse(cleanP);
    const nodeQ = math.parse(cleanQ);
    const nodeR = math.parse(cleanR);

    // Partials for Divergence: dP/dx + dQ/dy + dR/dz
    const dP_dx = math.simplify(math.derivative(nodeP, 'x'));
    const dQ_dy = math.simplify(math.derivative(nodeQ, 'y'));
    const dR_dz = math.simplify(math.derivative(nodeR, 'z'));

    const divNode = math.simplify(
      math.parse(`(${dP_dx.toString()}) + (${dQ_dy.toString()}) + (${dR_dz.toString()})`)
    );

    // Partials for Curl:
    // curl F = < dR/dy - dQ/dz, dP/dz - dR/dx, dQ/dx - dP/dy >
    const dR_dy = math.simplify(math.derivative(nodeR, 'y'));
    const dQ_dz = math.simplify(math.derivative(nodeQ, 'z'));
    const curlX = math.simplify(math.parse(`(${dR_dy.toString()}) - (${dQ_dz.toString()})`));

    const dP_dz = math.simplify(math.derivative(nodeP, 'z'));
    const dR_dx = math.simplify(math.derivative(nodeR, 'x'));
    const curlY = math.simplify(math.parse(`(${dP_dz.toString()}) - (${dR_dx.toString()})`));

    const dQ_dx = math.simplify(math.derivative(nodeQ, 'x'));
    const dP_dy = math.simplify(math.derivative(nodeP, 'y'));
    const curlZ = math.simplify(math.parse(`(${dQ_dx.toString()}) - (${dP_dy.toString()})`));

    const isSolenoidal = divNode.toString() === '0';
    const isIrrotational =
      curlX.toString() === '0' && curlY.toString() === '0' && curlZ.toString() === '0';

    const latexStr = `\\begin{aligned}
\\mathbf{F} &= \\left\\langle ${nodeP.toTex()}, \\; ${nodeQ.toTex()}, \\; ${nodeR.toTex()} \\right\\rangle \\\\[4pt]
\\text{div } \\mathbf{F} &= \\nabla \\cdot \\mathbf{F} = \\frac{\\partial P}{\\partial x} + \\frac{\\partial Q}{\\partial y} + \\frac{\\partial R}{\\partial z} = ${divNode.toTex()} \\\\[4pt]
\\text{curl } \\mathbf{F} &= \\nabla \\times \\mathbf{F} = \\left\\langle ${curlX.toTex()}, \\; ${curlY.toTex()}, \\; ${curlZ.toTex()} \\right\\rangle \\\\[4pt]
\\text{Properties: } & ${isSolenoidal ? '\\text{Solenoidal (Incompressible)}; ' : '\\text{Compressible}; '} ${isIrrotational ? '\\text{Irrotational (Conservative)}' : '\\text{Rotational}'}
\\end{aligned}`;

    const steps: StepItem[] = [
      {
        step: 1,
        title: 'Compute Divergence: ∇ · F',
        latex: `\\nabla \\cdot \\mathbf{F} = \\frac{\\partial P}{\\partial x} + \\frac{\\partial Q}{\\partial y} + \\frac{\\partial R}{\\partial z} = ${divNode.toTex()}`,
        explanation: 'Divergence measures the net outward volumetric flux per unit volume at any spatial point.',
      },
      {
        step: 2,
        title: 'Compute 3D Curl Determinant: ∇ × F',
        latex: `\\nabla \\times \\mathbf{F} = \\begin{vmatrix} \\mathbf{i} & \\mathbf{j} & \\mathbf{k} \\\\ \\frac{\\partial}{\\partial x} & \\frac{\\partial}{\\partial y} & \\frac{\\partial}{\\partial z} \\\\ P & Q & R \\end{vmatrix} = \\left\\langle ${curlX.toTex()}, \\; ${curlY.toTex()}, \\; ${curlZ.toTex()} \\right\\rangle`,
        explanation: 'Curl measures microscopic angular rotation / vorticity of the vector field around each Cartesian axis.',
      },
      {
        step: 3,
        title: 'Vector Field Physical Characteristics',
        latex: `\\text{Incompressible (div = 0): } ${isSolenoidal ? '\\text{YES}' : '\\text{NO}'}, \\quad \\text{Conservative (curl = 0): } ${isIrrotational ? '\\text{YES}' : '\\text{NO}'}`,
        explanation: 'In Maxwell’s electromagnetism and Navier-Stokes fluid mechanics, curl and div dictate field lines and potentials.',
      },
    ];

    return {
      title: '3D Vector Calculus: Divergence & Curl',
      result: `div = ${divNode.toString()}, curl = <${curlX.toString()}, ${curlY.toString()}, ${curlZ.toString()}>`,
      latex: latexStr,
      steps,
      extraDetails: {
        div: divNode.toString(),
        curlX: curlX.toString(),
        curlY: curlY.toString(),
        curlZ: curlZ.toString(),
        isSolenoidal,
        isIrrotational,
      },
    };
  } catch (err: any) {
    return {
      title: '3D Vector Calculus',
      result: 'Error',
      error: err.message || 'Failed to compute 3D vector calculus',
      steps: [],
    };
  }
}

/**
 * Numerical Triple Integral ∭_V f(x, y, z) dV over [xMin, xMax] × [yMin, yMax] × [zMin, zMax]
 */
export function computeTripleIntegral3D(
  expr: string,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  zMin: number,
  zMax: number,
  nx: number = 16,
  ny: number = 16,
  nz: number = 16
): MultivariableResult {
  try {
    const clean = cleanMultivariableExpr(expr);
    const node = math.parse(clean);
    const compiled = node.compile();

    const hx = (xMax - xMin) / nx;
    const hy = (yMax - yMin) / ny;
    const hz = (zMax - zMin) / nz;

    // Midpoint rule in 3D for high stability and efficiency
    let totalSum = 0;
    for (let i = 0; i < nx; i++) {
      const x = xMin + (i + 0.5) * hx;
      for (let j = 0; j < ny; j++) {
        const y = yMin + (j + 0.5) * hy;
        for (let k = 0; k < nz; k++) {
          const z = zMin + (k + 0.5) * hz;
          try {
            const val = Number(compiled.evaluate({ x, y, z, e: Math.E, pi: Math.PI }));
            if (isFinite(val)) {
              totalSum += val;
            }
          } catch {
            // ignore
          }
        }
      }
    }

    const volumeIntegral = totalSum * (hx * hy * hz);

    const steps: StepItem[] = [
      {
        step: 1,
        title: 'Define 3D Integration Box Domain',
        latex: `\\iiint_V f(x, y, z) \\, dV = \\int_{${zMin}}^{${zMax}} \\int_{${yMin}}^{${yMax}} \\int_{${xMin}}^{${xMax}} \\left(${node.toTex()}\\right) dx \\, dy \\, dz`,
        explanation: `Domain V = [${xMin}, ${xMax}] \\times [${yMin}, ${yMax}] \\times [${zMin}, ${zMax}]. Total volume elements: ${nx * ny * nz}.`,
      },
      {
        step: 2,
        title: '3D Cubature Numerical Evaluation',
        latex: `I \\approx \\Delta x \\Delta y \\Delta z \\sum_{i,j,k} f(x_i^*, y_j^*, z_k^*) = ${volumeIntegral.toFixed(5)}`,
        explanation: 'Evaluated scalar density across volumetric Cartesian grid.',
      },
    ];

    return {
      title: 'Triple Integral (Mass / Hypervolume)',
      result: volumeIntegral.toFixed(5),
      latex: `\\int_{${zMin}}^{${zMax}} \\int_{${yMin}}^{${yMax}} \\int_{${xMin}}^{${xMax}} \\left(${node.toTex()}\\right) dx \\, dy \\, dz = ${volumeIntegral.toFixed(5)}`,
      steps,
      extraDetails: { volumeIntegral },
    };
  } catch (err: any) {
    return {
      title: 'Triple Integral',
      result: 'Error',
      error: err.message || 'Failed to compute triple integral',
      steps: [],
    };
  }
}
