import * as math from 'mathjs';
import { StepItem } from '../types/math';

export interface ComplexAnalysis {
  re: number;
  im: number;
  cartesian: string;
  cartesianLatex: string;
  magnitude: number;
  magnitudeLatex: string;
  argumentRad: number;
  argumentDeg: number;
  polar: string;
  polarLatex: string;
  euler: string;
  eulerLatex: string;
  conjugate: string;
  conjugateLatex: string;
  inverse?: string;
  rootsOfUnity?: { re: number; im: number; angleRad: number; label: string }[];
  steps: StepItem[];
}

export function analyzeComplex(a: number, b: number): ComplexAnalysis {
  const r = Math.sqrt(a * a + b * b);
  const thetaRad = Math.atan2(b, a);
  const thetaDeg = (thetaRad * 180) / Math.PI;

  const roundR = Math.round(r * 1e6) / 1e6;
  const roundThetaRad = Math.round(thetaRad * 1e4) / 1e4;
  const roundThetaDeg = Math.round(thetaDeg * 1e2) / 1e2;

  const cartesian = `${a} ${b >= 0 ? '+' : '-'} ${Math.abs(b)}i`;
  const cartesianLatex = `${a} ${b >= 0 ? '+' : '-'} ${Math.abs(b)}i`;

  const magnitudeLatex = `|z| = \\sqrt{(${a})^2 + (${b})^2} = ${roundR}`;
  const polar = `${roundR} (cos(${roundThetaDeg}°) + i sin(${roundThetaDeg}°))`;
  const polarLatex = `${roundR} \\left(\\cos(${roundThetaRad}) + i\\sin(${roundThetaRad})\\right)`;

  const euler = `${roundR} e^(${roundThetaRad}i)`;
  const eulerLatex = `${roundR} e^{${roundThetaRad} i}`;

  const conj = `${a} ${-b >= 0 ? '+' : '-'} ${Math.abs(-b)}i`;
  const conjLatex = `\\bar{z} = ${a} ${-b >= 0 ? '+' : '-'} ${Math.abs(b)}i`;

  const steps: StepItem[] = [
    {
      step: 1,
      title: 'Cartesian Representation',
      latex: `z = a + bi = ${cartesianLatex}`,
      explanation: `Real part \\text{Re}(z) = ${a}, Imaginary part \\text{Im}(z) = ${b}.`,
    },
    {
      step: 2,
      title: 'Modulus / Magnitude',
      latex: magnitudeLatex,
      explanation: 'Euclidean distance from origin in the complex Argand plane.',
    },
    {
      step: 3,
      title: 'Argument / Phase Angle',
      latex: `\\theta = \\text{atan2}(b, a) = ${roundThetaRad} \\text{ rad} = ${roundThetaDeg}^\\circ`,
      explanation: 'Counter-clockwise angle with positive real axis.',
    },
    {
      step: 4,
      title: 'Polar & Euler Form',
      latex: `z = r e^{i\\theta} = ${eulerLatex}`,
      explanation: 'Using Euler’s formula: e^{i\\theta} = \\cos(\\theta) + i\\sin(\\theta).',
    },
    {
      step: 5,
      title: 'Complex Conjugate',
      latex: conjLatex,
      explanation: 'Reflection of z across the real axis (negate the imaginary component).',
    },
  ];

  return {
    re: a,
    im: b,
    cartesian,
    cartesianLatex,
    magnitude: roundR,
    magnitudeLatex,
    argumentRad: roundThetaRad,
    argumentDeg: roundThetaDeg,
    polar,
    polarLatex,
    euler,
    eulerLatex,
    conjugate: conj,
    conjugateLatex: conjLatex,
    steps,
  };
}

export interface ComplexNumberVal {
  re: number;
  im: number;
}

export interface ComplexEquationResult {
  equation: string;
  equationLatex: string;
  degree: number;
  roots: {
    index: number;
    label: string;
    re: number;
    im: number;
    magnitude: number;
    argumentRad: number;
    argumentDeg: number;
    cartesian: string;
    cartesianLatex: string;
    polarLatex: string;
    eulerLatex: string;
  }[];
  radius: number;
  polygonPoints: { re: number; im: number }[];
  discriminant?: { re: number; im: number; latex: string };
  steps: StepItem[];
}

// Basic complex arithmetic operations
export function cAdd(a: ComplexNumberVal, b: ComplexNumberVal): ComplexNumberVal {
  return { re: a.re + b.re, im: a.im + b.im };
}

export function cSub(a: ComplexNumberVal, b: ComplexNumberVal): ComplexNumberVal {
  return { re: a.re - b.re, im: a.im - b.im };
}

export function cMul(a: ComplexNumberVal, b: ComplexNumberVal): ComplexNumberVal {
  return {
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  };
}

export function cDiv(a: ComplexNumberVal, b: ComplexNumberVal): ComplexNumberVal {
  const denom = b.re * b.re + b.im * b.im;
  if (denom === 0) return { re: NaN, im: NaN };
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  };
}

export function cMag(a: ComplexNumberVal): number {
  return Math.sqrt(a.re * a.re + a.im * a.im);
}

export function cArg(a: ComplexNumberVal): number {
  return Math.atan2(a.im, a.re);
}

export function cSqrt(a: ComplexNumberVal): [ComplexNumberVal, ComplexNumberVal] {
  const r = cMag(a);
  const theta = cArg(a);
  const sqrtR = Math.sqrt(r);
  const z1: ComplexNumberVal = {
    re: sqrtR * Math.cos(theta / 2),
    im: sqrtR * Math.sin(theta / 2),
  };
  const z2: ComplexNumberVal = {
    re: -z1.re,
    im: -z1.im,
  };
  return [z1, z2];
}

export function formatComplexCartesian(c: ComplexNumberVal): { text: string; latex: string } {
  const rRe = Math.round(c.re * 1e5) / 1e5;
  const rIm = Math.round(c.im * 1e5) / 1e5;

  if (Math.abs(rIm) < 1e-9) {
    return { text: `${rRe}`, latex: `${rRe}` };
  }
  if (Math.abs(rRe) < 1e-9) {
    const imPart = rIm === 1 ? 'i' : rIm === -1 ? '-i' : `${rIm}i`;
    return { text: imPart, latex: imPart };
  }

  const sign = rIm >= 0 ? '+' : '-';
  const absIm = Math.abs(rIm);
  const imPart = absIm === 1 ? 'i' : `${absIm}i`;
  return {
    text: `${rRe} ${sign} ${imPart}`,
    latex: `${rRe} ${sign} ${imPart}`,
  };
}

// Solve complex equations: z^n = w or Az^2 + Bz + C = 0
export function solveComplexEquation(input: string): ComplexEquationResult {
  const clean = input.replace(/\s+/g, '').replace(/−/g, '-');

  // Case 1: z^n = w (e.g., z^3 = -8, z^4 = 16i, z^6 = 1, z^3 = -1 - i)
  const nthMatch = clean.match(/^z\^(\d+)=([+-]?\d+(?:\.\d+)?(?:[+-]\d+(?:\.\d+)?i)?|[+-]?\d*(?:\.\d+)?i|[+-]?\d+(?:\.\d+)?)$/i) ||
    clean.match(/^z\^(\d+)-([+-]?\d+(?:\.\d+)?(?:[+-]\d+(?:\.\d+)?i)?|[+-]?\d*(?:\.\d+)?i|[+-]?\d+(?:\.\d+)?)=0$/i);

  if (nthMatch) {
    const n = parseInt(nthMatch[1], 10);
    const targetStr = nthMatch[2];
    let w: ComplexNumberVal = { re: 0, im: 0 };

    // Parse w (real, pure imaginary, or a + bi)
    if (targetStr === 'i' || targetStr === '+i') {
      w = { re: 0, im: 1 };
    } else if (targetStr === '-i') {
      w = { re: 0, im: -1 };
    } else if (targetStr.endsWith('i') && !targetStr.includes('+') && !targetStr.slice(1).includes('-')) {
      const num = parseFloat(targetStr.replace('i', ''));
      w = { re: 0, im: isNaN(num) ? 1 : num };
    } else if (targetStr.includes('i')) {
      const parts = targetStr.match(/^([+-]?\d+(?:\.\d+)?)([+-]\d*(?:\.\d+)?)i$/);
      if (parts) {
        const re = parseFloat(parts[1]);
        let imStr = parts[2];
        let im = imStr === '+' ? 1 : imStr === '-' ? -1 : parseFloat(imStr);
        w = { re, im };
      } else {
        w = { re: parseFloat(targetStr), im: 0 };
      }
    } else {
      w = { re: parseFloat(targetStr), im: 0 };
    }

    const r = cMag(w);
    const theta = cArg(w);
    const rRoot = Math.pow(r, 1 / n);

    const roots: ComplexEquationResult['roots'] = [];
    for (let k = 0; k < n; k++) {
      const phi = (theta + 2 * Math.PI * k) / n;
      const re = Math.round(rRoot * Math.cos(phi) * 1e5) / 1e5;
      const im = Math.round(rRoot * Math.sin(phi) * 1e5) / 1e5;
      const mag = Math.round(rRoot * 1e5) / 1e5;
      const deg = Math.round(((phi * 180) / Math.PI) * 1e2) / 1e2;
      const rad = Math.round(phi * 1e4) / 1e4;
      const fmt = formatComplexCartesian({ re, im });

      roots.push({
        index: k,
        label: `z_{${k}}`,
        re,
        im,
        magnitude: mag,
        argumentRad: rad,
        argumentDeg: deg,
        cartesian: fmt.text,
        cartesianLatex: fmt.latex,
        polarLatex: `${mag}\\left(\\cos(${deg}^\\circ) + i\\sin(${deg}^\\circ)\\right)`,
        eulerLatex: `${mag}e^{${rad}i}`,
      });
    }

    // Sort polygon points cyclically by angle
    const polygonPoints = [...roots]
      .sort((a, b) => a.argumentRad - b.argumentRad)
      .map(r => ({ re: r.re, im: r.im }));

    const wFmt = formatComplexCartesian(w);
    const steps: StepItem[] = [
      {
        step: 1,
        title: 'Formulate in Polar Coordinates',
        latex: `z^${n} = ${wFmt.latex} \\implies r = |w| = ${r.toFixed(4)}, \\quad \\theta = \\operatorname{Arg}(w) = ${(theta * 180 / Math.PI).toFixed(2)}^\\circ`,
        explanation: `Convert right-hand side constant into polar form w = r e^{i\\theta}.`,
      },
      {
        step: 2,
        title: "Apply De Moivre's Theorem for n-th Roots",
        latex: `z_k = \\sqrt[${n}]{r} \\left[\\cos\\left(\\frac{\\theta + 2k\\pi}{${n}}\\right) + i\\sin\\left(\\frac{\\theta + 2k\\pi}{${n}}\\right)\\right], \\quad k \\in \\{0, 1, \\dots, ${n - 1}\\}`,
        explanation: `Radius of the roots circle R = \\sqrt[${n}]{${r.toFixed(4)}} = ${rRoot.toFixed(4)}. Consecutive roots are separated by 2\\pi/${n} = ${(360 / n).toFixed(2)}^\\circ.`,
      },
      {
        step: 3,
        title: 'Computed Roots in Complex Plane',
        latex: roots.map(r => `z_{${r.index}} = ${r.cartesianLatex}`).join(',\\quad '),
        explanation: `Forms a regular ${n}-gon centered at the origin on the Argand plane.`,
      },
    ];

    return {
      equation: input,
      equationLatex: `z^{${n}} = ${wFmt.latex}`,
      degree: n,
      roots,
      radius: rRoot,
      polygonPoints,
      steps,
    };
  }

  // Case 2: Quadratic Equation in z: a z^2 + b z + c = 0
  // Default fallback or quadratic parser (e.g. z^2 + 4z + 13 = 0, z^2 - 2z + 2 = 0)
  let aVal = 1;
  let bVal = 0;
  let cVal = 0;

  const quadMatch = clean.match(/^([+-]?\d*)z\^2([+-]\d*)z([+-]\d+)=0$/i) ||
    clean.match(/^([+-]?\d*)z\^2([+-]\d+)=0$/i);

  if (quadMatch) {
    if (quadMatch.length === 4) {
      aVal = quadMatch[1] === '' || quadMatch[1] === '+' ? 1 : quadMatch[1] === '-' ? -1 : parseFloat(quadMatch[1]);
      bVal = quadMatch[2] === '+' ? 1 : quadMatch[2] === '-' ? -1 : parseFloat(quadMatch[2]);
      cVal = parseFloat(quadMatch[3]);
    } else {
      aVal = quadMatch[1] === '' || quadMatch[1] === '+' ? 1 : quadMatch[1] === '-' ? -1 : parseFloat(quadMatch[1]);
      bVal = 0;
      cVal = parseFloat(quadMatch[2]);
    }
  } else {
    // Default fallback to z^2 + 4z + 13 = 0
    aVal = 1;
    bVal = 4;
    cVal = 13;
  }

  const D = bVal * bVal - 4 * aVal * cVal;
  const discriminantComplex: ComplexNumberVal = { re: D, im: 0 };
  const [sqrtD1] = cSqrt(discriminantComplex);

  const z1 = cDiv(cAdd({ re: -bVal, im: 0 }, sqrtD1), { re: 2 * aVal, im: 0 });
  const z2 = cDiv(cSub({ re: -bVal, im: 0 }, sqrtD1), { re: 2 * aVal, im: 0 });

  const rawRoots = [z1, z2];
  const roots: ComplexEquationResult['roots'] = rawRoots.map((rt, i) => {
    const re = Math.round(rt.re * 1e5) / 1e5;
    const im = Math.round(rt.im * 1e5) / 1e5;
    const mag = Math.round(cMag({ re, im }) * 1e5) / 1e5;
    const rad = Math.round(cArg({ re, im }) * 1e4) / 1e4;
    const deg = Math.round(((rad * 180) / Math.PI) * 1e2) / 1e2;
    const fmt = formatComplexCartesian({ re, im });

    return {
      index: i,
      label: `z_{${i + 1}}`,
      re,
      im,
      magnitude: mag,
      argumentRad: rad,
      argumentDeg: deg,
      cartesian: fmt.text,
      cartesianLatex: fmt.latex,
      polarLatex: `${mag}\\left(\\cos(${deg}^\\circ) + i\\sin(${deg}^\\circ)\\right)`,
      eulerLatex: `${mag}e^{${rad}i}`,
    };
  });

  const maxR = Math.max(...roots.map(r => r.magnitude));
  const steps: StepItem[] = [
    {
      step: 1,
      title: 'Calculate Discriminant Delta in C',
      latex: `\\Delta = b^2 - 4ac = (${bVal})^2 - 4(${aVal})(${cVal}) = ${D}`,
      explanation: D < 0 ? 'Since \\Delta < 0, roots are complex conjugate pairs.' : 'Real discriminant.',
    },
    {
      step: 2,
      title: 'Quadratic Formula with Complex Square Roots',
      latex: `z = \\frac{-b \\pm \\sqrt{\\Delta}}{2a} = \\frac{-(${bVal}) \\pm ${Math.sqrt(Math.abs(D))}i}{${2 * aVal}}`,
      explanation: 'Evaluate both roots by resolving complex radical.',
    },
    {
      step: 3,
      title: 'Final Complex Roots',
      latex: roots.map(r => `${r.label} = ${r.cartesianLatex}`).join(',\\quad '),
      explanation: 'Symmetric conjugate pair on the Argand plane.',
    },
  ];

  return {
    equation: `${aVal === 1 ? '' : aVal === -1 ? '-' : aVal}z^2 ${bVal >= 0 ? '+' : '-'} ${Math.abs(bVal)}z ${cVal >= 0 ? '+' : '-'} ${Math.abs(cVal)} = 0`,
    equationLatex: `${aVal === 1 ? '' : aVal === -1 ? '-' : aVal}z^2 ${bVal >= 0 ? '+' : '-'} ${Math.abs(bVal)}z ${cVal >= 0 ? '+' : '-'} ${Math.abs(cVal)} = 0`,
    degree: 2,
    roots,
    radius: maxR,
    polygonPoints: roots.map(r => ({ re: r.re, im: r.im })),
    discriminant: {
      re: D,
      im: 0,
      latex: `\\Delta = ${D}`,
    },
    steps,
  };
}

// Compute n-th roots of z using De Moivre's Theorem
export function computeNthRoots(a: number, b: number, n: number): {
  roots: { re: number; im: number; angleRad: number; label: string }[];
  steps: StepItem[];
} {
  const r = Math.sqrt(a * a + b * b);
  const theta = Math.atan2(b, a);
  const rN = Math.pow(r, 1 / n);

  const roots: { re: number; im: number; angleRad: number; label: string }[] = [];
  const steps: StepItem[] = [
    {
      step: 1,
      title: "De Moivre's Theorem for Roots",
      latex: `z^{1/n} = \\sqrt[n]{r} \\left[\\cos\\left(\\frac{\\theta + 2k\\pi}{n}\\right) + i\\sin\\left(\\frac{\\theta + 2k\\pi}{n}\\right)\\right], \\quad k = 0, 1, \\dots, n-1`,
      explanation: `With r = ${r.toFixed(4)}, \\theta = ${theta.toFixed(4)} rad, n = ${n}.`,
    },
  ];

  for (let k = 0; k < n; k++) {
    const angle = (theta + 2 * Math.PI * k) / n;
    const re = Math.round(rN * Math.cos(angle) * 1e6) / 1e6;
    const im = Math.round(rN * Math.sin(angle) * 1e6) / 1e6;
    const label = `w_{${k}} = ${re} ${im >= 0 ? '+' : '-'} ${Math.abs(im)}i`;
    roots.push({ re, im, angleRad: angle, label });
  }

  steps.push({
    step: 2,
    title: 'Evaluated Roots',
    latex: roots.map((rt, i) => `w_{${i}} = ${rt.re} ${rt.im >= 0 ? '+' : '-'} ${Math.abs(rt.im)}i`).join(',\\quad '),
    explanation: 'The n roots lie symmetrically on a circle of radius r^{1/n} in the Argand plane.',
  });

  return { roots, steps };
}

