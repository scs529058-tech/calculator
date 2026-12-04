import { StepItem, OrthogonalProjectionData } from '../types/math';

export interface Vector2D {
  x: number;
  y: number;
}

export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

export interface Projection3DResult {
  u: Vector3D;
  v: Vector3D;
  dotProduct: number;
  vNorm: number;
  scalarProj: number;
  k: number;
  proj: Vector3D;
  rejection: Vector3D;
  angleDeg: number;
  steps: StepItem[];
}

export function computeOrthogonalProjection2D(u: Vector2D, v: Vector2D): OrthogonalProjectionData {
  const dot = u.x * v.x + u.y * v.y;
  const vNormSq = v.x * v.x + v.y * v.y;
  const vNorm = Math.sqrt(vNormSq);
  const uNorm = Math.sqrt(u.x * u.x + u.y * u.y);

  if (vNormSq === 0) {
    return {
      u,
      v,
      dotProduct: 0,
      vNormSquared: 0,
      vNorm: 0,
      scalarProj: 0,
      scalarMultiplier: 0,
      proj: { x: 0, y: 0 },
      rejection: { x: u.x, y: u.y },
      angleRad: 0,
      angleDeg: 0,
      steps: [
        {
          step: 1,
          title: 'Degenerate Zero Divisor Vector',
          latex: '\\vec{v} = \\vec{0}',
          explanation: 'Projection onto the zero vector is undefined. Projection vector set to (0, 0).',
        },
      ],
    };
  }

  const k = dot / vNormSq;
  const proj: Vector2D = {
    x: Math.round(k * v.x * 1e5) / 1e5,
    y: Math.round(k * v.y * 1e5) / 1e5,
  };

  const rejection: Vector2D = {
    x: Math.round((u.x - proj.x) * 1e5) / 1e5,
    y: Math.round((u.y - proj.y) * 1e5) / 1e5,
  };

  const scalarProj = Math.round((dot / vNorm) * 1e5) / 1e5;

  const cosTheta = uNorm * vNorm > 0 ? Math.max(-1, Math.min(1, dot / (uNorm * vNorm))) : 1;
  const angleRad = Math.round(Math.acos(cosTheta) * 1e4) / 1e4;
  const angleDeg = Math.round(((angleRad * 180) / Math.PI) * 1e2) / 1e2;

  const steps: StepItem[] = [
    {
      step: 1,
      title: 'Vector Dot Product',
      latex: `\\vec{u} \\cdot \\vec{v} = (${u.x})(${v.x}) + (${u.y})(${v.y}) = ${dot}`,
      explanation: 'Calculates the directional alignment between vector u and target vector v.',
    },
    {
      step: 2,
      title: 'Norm and Norm Squared of Target Vector',
      latex: `\\|\\vec{v}\\|^2 = (${v.x})^2 + (${v.y})^2 = ${vNormSq}, \\quad \\|\\vec{v}\\| = ${vNorm.toFixed(4)}`,
      explanation: 'Magnitude of the subspace onto which we project.',
    },
    {
      step: 3,
      title: 'Scalar Projection (Component of u along v)',
      latex: `\\operatorname{comp}_{\\vec{v}}(\\vec{u}) = \\frac{\\vec{u} \\cdot \\vec{v}}{\\|\\vec{v}\\|} = \\frac{${dot}}{${vNorm.toFixed(4)}} = ${scalarProj}`,
      explanation: 'Signed length of the shadow that u casts onto the line spanned by v.',
    },
    {
      step: 4,
      title: 'Vector Orthogonal Projection',
      latex: `\\operatorname{proj}_{\\vec{v}}(\\vec{u}) = \\left(\\frac{\\vec{u} \\cdot \\vec{v}}{\\|\\vec{v}\\|^2}\\right) \\vec{v} = \\left(\\frac{${dot}}{${vNormSq}}\\right) \\begin{pmatrix} ${v.x} \\\\ ${v.y} \\end{pmatrix} = \\begin{pmatrix} ${proj.x} \\\\ ${proj.y} \\end{pmatrix}`,
      explanation: 'The closest point on span(v) to the tip of vector u.',
    },
    {
      step: 5,
      title: 'Orthogonal Complement / Rejection Vector',
      latex: `\\operatorname{rej}_{\\vec{v}}(\\vec{u}) = \\vec{u} - \\operatorname{proj}_{\\vec{v}}(\\vec{u}) = \\begin{pmatrix} ${u.x} - (${proj.x}) \\\\ ${u.y} - (${proj.y}) \\end{pmatrix} = \\begin{pmatrix} ${rejection.x} \\\\ ${rejection.y} \\end{pmatrix}`,
      explanation: `Perpendicular component satisfying \\operatorname{proj} \\cdot \\operatorname{rej} = ${(proj.x * rejection.x + proj.y * rejection.y).toFixed(4)} \\approx 0.`,
    },
    {
      step: 6,
      title: 'Pythagorean Decomposition Verification',
      latex: `\\|\\vec{u}\\|^2 = \\|\\operatorname{proj}\\|^2 + \\|\\operatorname{rej}\\|^2 \\implies ${(uNorm * uNorm).toFixed(3)} \\approx ${(proj.x * proj.x + proj.y * proj.y).toFixed(3)} + ${(rejection.x * rejection.x + rejection.y * rejection.y).toFixed(3)}`,
      explanation: 'Confirms exact orthogonality and energy conservation.',
    },
  ];

  return {
    u,
    v,
    dotProduct: dot,
    vNormSquared: vNormSq,
    vNorm: Math.round(vNorm * 1e5) / 1e5,
    scalarProj,
    scalarMultiplier: Math.round(k * 1e5) / 1e5,
    proj,
    rejection,
    angleRad,
    angleDeg,
    steps,
  };
}

export function computeOrthogonalProjection3D(u: Vector3D, v: Vector3D): Projection3DResult {
  const dot = u.x * v.x + u.y * v.y + u.z * v.z;
  const vNormSq = v.x * v.x + v.y * v.y + v.z * v.z;
  const vNorm = Math.sqrt(vNormSq);
  const uNorm = Math.sqrt(u.x * u.x + u.y * u.y + u.z * u.z);

  if (vNormSq === 0) {
    return {
      u,
      v,
      dotProduct: 0,
      vNorm: 0,
      scalarProj: 0,
      k: 0,
      proj: { x: 0, y: 0, z: 0 },
      rejection: { ...u },
      angleDeg: 0,
      steps: [],
    };
  }

  const k = dot / vNormSq;
  const proj: Vector3D = {
    x: Math.round(k * v.x * 1e4) / 1e4,
    y: Math.round(k * v.y * 1e4) / 1e4,
    z: Math.round(k * v.z * 1e4) / 1e4,
  };

  const rejection: Vector3D = {
    x: Math.round((u.x - proj.x) * 1e4) / 1e4,
    y: Math.round((u.y - proj.y) * 1e4) / 1e4,
    z: Math.round((u.z - proj.z) * 1e4) / 1e4,
  };

  const scalarProj = Math.round((dot / vNorm) * 1e4) / 1e4;
  const cosTheta = uNorm * vNorm > 0 ? Math.max(-1, Math.min(1, dot / (uNorm * vNorm))) : 1;
  const angleDeg = Math.round(((Math.acos(cosTheta) * 180) / Math.PI) * 1e2) / 1e2;

  const steps: StepItem[] = [
    {
      step: 1,
      title: '3D Dot Product & Norm',
      latex: `\\vec{u} \\cdot \\vec{v} = (${u.x})(${v.x}) + (${u.y})(${v.y}) + (${u.z})(${v.z}) = ${dot}`,
      explanation: `Denominator \\|\\vec{v}\\|^2 = ${vNormSq}.`,
    },
    {
      step: 2,
      title: '3D Projection Vector',
      latex: `\\operatorname{proj}_{\\vec{v}}(\\vec{u}) = \\frac{${dot}}{${vNormSq}} \\begin{pmatrix} ${v.x} \\\\ ${v.y} \\\\ ${v.z} \\end{pmatrix} = \\begin{pmatrix} ${proj.x} \\\\ ${proj.y} \\\\ ${proj.z} \\end{pmatrix}`,
      explanation: 'Orthogonal projection onto 1D subspace in R^3.',
    },
  ];

  return {
    u,
    v,
    dotProduct: dot,
    vNorm: Math.round(vNorm * 1e4) / 1e4,
    scalarProj,
    k: Math.round(k * 1e4) / 1e4,
    proj,
    rejection,
    angleDeg,
    steps,
  };
}
