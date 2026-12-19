import { ActiveTab } from '../types/math';

export type GuideCategory =
  | 'Algebra'
  | 'Calculus'
  | 'Geometry & Vectors'
  | 'Statistics & Numerical';

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  formula?: string;
  formulaCaption?: string;
}

export interface WorkedStep {
  title: string;
  latex: string;
  explanation: string;
}

export interface GuideFaq {
  question: string;
  answer: string;
}

export interface MathGuide {
  slug: string;
  title: string;
  shortTitle: string;
  category: GuideCategory;
  readTime: string;
  level: 'Foundation' | 'Intermediate' | 'Advanced';
  updated: string;
  targetTab: ActiveTab;
  targetTabLabel: string;
  summary: string;
  intro: string[];
  keyFormula: string;
  keyFormulaLabel: string;
  sections: GuideSection[];
  workedExample: {
    problemLatex: string;
    problemText: string;
    steps: WorkedStep[];
    conclusion: string;
  };
  pitfalls: string[];
  faqs: GuideFaq[];
}

export const MATH_GUIDES: MathGuide[] = [
  {
    slug: 'polynomial-long-division',
    title: 'Polynomial Long Division: Step-by-Step Guide & Worked Examples',
    shortTitle: 'Polynomial Long Division',
    category: 'Algebra',
    readTime: '6 min read',
    level: 'Intermediate',
    updated: 'December 2026',
    targetTab: 'cas',
    targetTabLabel: 'Open Symbolic CAS',
    summary:
      'Learn how to divide polynomials systematically to obtain the exact quotient Q(x) and remainder R(x), check roots using the Remainder Theorem, and avoid sign errors.',
    intro: [
      'Polynomial long division mirrors the arithmetic long division you learned with whole numbers, except that every step aligns terms by descending powers of a variable such as x rather than decimal place value.',
      'Whenever you divide a dividend polynomial P(x) by a non-zero divisor D(x), the Division Algorithm guarantees a unique quotient Q(x) and remainder R(x) such that either R(x) = 0 or the degree of R(x) is strictly smaller than the degree of D(x).',
    ],
    keyFormula: 'P(x) = D(x) \\cdot Q(x) + R(x), \\quad \\deg(R) < \\deg(D)',
    keyFormulaLabel: 'Polynomial Division Algorithm',
    sections: [
      {
        heading: '1. Prepare Both Polynomials in Standard Form',
        paragraphs: [
          'Before writing the division bracket, arrange both the dividend and divisor in strictly descending degree order. If any intermediate power is missing—for example, an x³ polynomial with no x² term—insert a zero placeholder such as 0x².',
          'Placeholders preserve vertical alignment during subtraction and prevent the most frequent beginner mistake: combining unlike powers of x in the same column.',
        ],
      },
      {
        heading: '2. Follow the Divide, Multiply, Subtract, Bring Down Cycle',
        paragraphs: [
          'Start by dividing only the leading term of the current remainder by the leading term of the divisor. Write that result in the quotient row, multiply the entire divisor by this single term, and subtract the resulting polynomial from the aligned dividend terms.',
          'Always enclose the subtracted row in parentheses mentally—or flip every sign explicitly before adding—so negative coefficients do not cancel incorrectly.',
        ],
        formula: 'q_k = \\frac{\\text{leading term of remainder}}{\\text{leading term of } D(x)}',
        formulaCaption: 'Leading-term rule for each division cycle.',
      },
      {
        heading: '3. Connect Division to Factoring via the Remainder Theorem',
        paragraphs: [
          'When dividing by a linear binomial (x − c), the Remainder Theorem states that the constant remainder R equals P(c). If R = 0, then (x − c) is an exact linear factor of P(x), and c is a root of the polynomial equation P(x) = 0.',
          'For rational functions P(x)/D(x), rewriting the fraction as Q(x) + R(x)/D(x) also reveals slant (oblique) asymptotes whenever deg(P) = deg(D) + 1.',
        ],
      },
    ],
    workedExample: {
      problemText: 'Divide x³ − 4x² + 5x − 2 by (x − 2) and identify Q(x) and R(x).',
      problemLatex: '\\frac{x^3 - 4x^2 + 5x - 2}{x - 2}',
      steps: [
        {
          title: 'First quotient term',
          latex: '\\frac{x^3}{x} = x^2 \\implies x^2(x - 2) = x^3 - 2x^2',
          explanation: 'Subtract (x³ − 2x²) from (x³ − 4x²) to leave −2x². Bring down +5x.',
        },
        {
          title: 'Second quotient term',
          latex: '\\frac{-2x^2}{x} = -2x \\implies -2x(x - 2) = -2x^2 + 4x',
          explanation: 'Subtract (−2x² + 4x) from (−2x² + 5x) to leave +x. Bring down −2.',
        },
        {
          title: 'Third quotient term',
          latex: '\\frac{x}{x} = 1 \\implies 1(x - 2) = x - 2',
          explanation: 'Subtract (x − 2) from (x − 2) to obtain remainder R(x) = 0.',
        },
      ],
      conclusion: 'Thus Q(x) = x² − 2x + 1 = (x − 1)² and R(x) = 0, proving that x³ − 4x² + 5x − 2 = (x − 2)(x − 1)².',
    },
    pitfalls: [
      'Forgetting zero placeholders (such as 0x² or 0x) when terms are missing from the dividend.',
      'Subtracting only the first term of the product instead of distributing the minus sign across the entire divisor multiple.',
      'Stopping too early when the remainder still has degree equal to the divisor.',
    ],
    faqs: [
      {
        question: 'When can I use synthetic division instead of long division?',
        answer:
          'Synthetic division is a compact shortcut that applies when the divisor is a monic linear binomial of the form (x − c). Whenever the divisor has degree 2 or higher—or a leading coefficient other than 1—full polynomial long division is safer and more general.',
      },
      {
        question: 'How do I verify my answer quickly?',
        answer:
          'Multiply your quotient Q(x) by the divisor D(x) and add R(x). The expanded expression must match the original dividend P(x) term for term. Testing one simple number like x = 3 is also a fast sanity check.',
      },
    ],
  },
  {
    slug: 'orthogonal-projections',
    title: 'Understanding Orthogonal Vector Projections in 2D & 3D',
    shortTitle: 'Orthogonal Projections',
    category: 'Geometry & Vectors',
    readTime: '7 min read',
    level: 'Intermediate',
    updated: 'December 2026',
    targetTab: 'projection',
    targetTabLabel: 'Open Projection Studio',
    summary:
      'Build clear geometric intuition for projecting one vector onto another, decomposing vectors into parallel and perpendicular components, and computing shortest distances in 2D and 3D.',
    intro: [
      'The orthogonal projection of vector u onto a non-zero vector v answers a simple geometric question: if you shine a lamp straight down perpendicular to the line spanned by v, what shadow does u cast along that line?',
      'That shadow is a fundamental building block across physics (resolving forces along an inclined plane), computer graphics (surface shading and reflection), linear regression (projecting data onto a model subspace), and Gram-Schmidt orthogonalization.',
    ],
    keyFormula: '\\operatorname{proj}_{\\mathbf{v}}(\\mathbf{u}) = \\frac{\\mathbf{u} \\cdot \\mathbf{v}}{\\|\\mathbf{v}\\|^2}\\,\\mathbf{v}',
    keyFormulaLabel: 'Vector Projection Formula',
    sections: [
      {
        heading: '1. Scalar Projection vs. Vector Projection',
        paragraphs: [
          'The scalar projection (often written comp_v(u)) is a signed real number giving the length of the shadow along the direction of v. It is positive when the angle θ between u and v is acute, zero when they are perpendicular, and negative when θ is obtuse.',
          'To convert that signed length into an actual vector pointing along v, multiply by the unit vector v / ||v||. Combining the two factors of ||v|| produces the familiar squared norm in the denominator.',
        ],
        formula: '\\operatorname{comp}_{\\mathbf{v}}(\\mathbf{u}) = \\frac{\\mathbf{u} \\cdot \\mathbf{v}}{\\|\\mathbf{v}\\|} = \\|\\mathbf{u}\\| \\cos\\theta',
        formulaCaption: 'Scalar component of u along unit direction v / ||v||.',
      },
      {
        heading: '2. Orthogonal Decomposition (Parallel + Perpendicular)',
        paragraphs: [
          'Every vector u splits uniquely into a parallel part proj_v(u) lying along v, and an orthogonal remainder (called the rejection) u_perp = u − proj_v(u).',
          'Because the rejection meets v at a right angle, the dot product u_perp · v always equals zero. The norm ||u_perp|| directly measures the shortest distance from the tip of u to the line spanned by v.',
        ],
        formula: '\\mathbf{u} = \\mathbf{u}_{\\parallel} + \\mathbf{u}_{\\perp}, \\quad \\mathbf{u}_{\\perp} = \\mathbf{u} - \\operatorname{proj}_{\\mathbf{v}}(\\mathbf{u})',
        formulaCaption: 'Unique orthogonal decomposition relative to span(v).',
      },
      {
        heading: '3. Scale Invariance of the Base Vector',
        paragraphs: [
          'Notice that multiplying v by any non-zero constant k does not change the projected vector: k cancels between the numerator (u · kv) and denominator (||kv||²). Only the line direction spanned by v matters, never how long v happens to be drawn.',
        ],
      },
    ],
    workedExample: {
      problemText: 'Find the vector projection of u = (4, 3) onto v = (5, 1) and verify orthogonality of the rejection.',
      problemLatex: '\\mathbf{u} = (4, 3), \\quad \\mathbf{v} = (5, 1)',
      steps: [
        {
          title: 'Compute dot product and squared norm',
          latex: '\\mathbf{u} \\cdot \\mathbf{v} = 4(5) + 3(1) = 23, \\quad \\|\\mathbf{v}\\|^2 = 5^2 + 1^2 = 26',
          explanation: 'Evaluate both numerator and denominator directly from component coordinates.',
        },
        {
          title: 'Form the projection vector',
          latex: '\\operatorname{proj}_{\\mathbf{v}}(\\mathbf{u}) = \\frac{23}{26}(5, 1) = \\left(\\frac{115}{26}, \\frac{23}{26}\\right) \\approx (4.42, 0.88)',
          explanation: 'Multiply the scalar ratio 23/26 by each component of v.',
        },
        {
          title: 'Check the orthogonal rejection',
          latex: '\\mathbf{u}_{\\perp} = (4, 3) - \\left(\\frac{115}{26}, \\frac{23}{26}\\right) = \\left(-\\frac{11}{26}, \\frac{55}{26}\\right)',
          explanation: 'Verify u_perp · v = (-11·5 + 55·1)/26 = 0, confirming a precise 90° right angle.',
        },
      ],
      conclusion: 'The parallel component is (115/26, 23/26) and its perpendicular residual meets v orthogonally.',
    },
    pitfalls: [
      'Using ||v|| instead of ||v||² in the vector projection denominator when v is not already a unit vector.',
      'Swapping u and v: proj_v(u) lies along v, whereas proj_u(v) lies along u.',
      'Dropping the negative sign when u · v < 0; a negative scalar projection means the shadow points opposite to v.',
    ],
    faqs: [
      {
        question: 'Can the projection be longer than the vector u itself?',
        answer:
          'No. Because ||proj_v(u)|| = ||u|| |cos θ| and |cos θ| ≤ 1, the projection can never exceed ||u||. It equals ||u|| only when u and v are parallel.',
      },
      {
        question: 'Does the same formula work in 3D space?',
        answer:
          'Yes. Simply add the third coordinate product u_z v_z to the dot product and v_z² to the squared norm. The geometric interpretation as a perpendicular drop onto the line spanned by v stays identical.',
      },
    ],
  },
  {
    slug: 'complex-roots-of-unity',
    title: "Complex Roots of Unity & De Moivre's Theorem Explained",
    shortTitle: 'Complex Roots of Unity',
    category: 'Geometry & Vectors',
    readTime: '6 min read',
    level: 'Intermediate',
    updated: 'December 2026',
    targetTab: 'complex',
    targetTabLabel: 'Open Complex Studio',
    summary:
      'Convert complex numbers into polar and Euler form, apply De Moivre’s Theorem to solve zⁿ = w, and visualize why the n roots always form a regular polygon on the Argand plane.',
    intro: [
      'In the real number system, an equation such as z³ = −8 yields only a single root, z = −2. Over the complex numbers, the Fundamental Theorem of Algebra guarantees exactly n distinct solutions for zⁿ = w whenever w ≠ 0.',
      'Understanding those solutions geometrically transforms intimidating algebra into crisp rotational symmetry: taking an nth root divides the angle by n and takes the real nth root of the modulus.',
    ],
    keyFormula: 'z_k = r^{1/n} \\exp\\!\\left(i\\,\\frac{\\theta + 2\\pi k}{n}\\right), \\quad k = 0, 1, \\dots, n-1',
    keyFormulaLabel: 'General nth Root Formula',
    sections: [
      {
        heading: '1. Polar and Euler Representations',
        paragraphs: [
          'Every complex number w = a + bi can be plotted as a point (a, b) on the Argand plane. Its distance from the origin is the modulus r = √(a² + b²), and the counterclockwise angle from the positive real axis is the argument θ = atan2(b, a).',
          'Euler’s formula e^(iθ) = cos θ + i sin θ turns multiplication into angle addition and powers into simple scaling of the angle.',
        ],
        formula: 'w = a + bi = r(\\cos\\theta + i\\sin\\theta) = r e^{i\\theta}',
        formulaCaption: 'Cartesian, trigonometric polar, and Euler exponential forms.',
      },
      {
        heading: '2. Why Adding 2πk Produces Distinct Roots',
        paragraphs: [
          'A complex angle θ describes the same point as θ + 2πk for any integer k. When you divide by n, however, the shifts 2πk/n become distinct angles spaced evenly by 360°/n around the circle.',
          'Once k reaches n, the angle wraps back to θ/n + 2π, repeating z₀. That is why exactly n distinct roots exist and why connecting them in order forms a regular n-gon centered at the origin.',
        ],
      },
      {
        heading: '3. Sum of All Roots Equals Zero',
        paragraphs: [
          'For every integer n ≥ 2, the vector sum of all n roots of zⁿ = w equals zero. Visually, the regular polygon is perfectly balanced around the origin, so all horizontal and vertical components cancel exactly.',
        ],
      },
    ],
    workedExample: {
      problemText: 'Find all three complex solutions to z³ = −8 in Cartesian and polar form.',
      problemLatex: 'z^3 = -8',
      steps: [
        {
          title: 'Write −8 in polar form',
          latex: 'r = |-8| = 8, \\quad \\theta = \\pi \\implies -8 = 8 e^{i(\\pi + 2\\pi k)}',
          explanation: 'Because −8 lies on the negative real axis, its principal argument is π radians (180°).',
        },
        {
          title: 'Take the cube root of modulus and divide angle by 3',
          latex: 'z_k = 2 e^{i\\,(\\pi + 2\\pi k)/3}, \\quad k \\in \\{0, 1, 2\\}',
          explanation: 'All three roots lie on the circle of radius 2, separated by 2π/3 radians (120°).',
        },
        {
          title: 'Evaluate Cartesian coordinates',
          latex: 'z_0 = 1 + i\\sqrt{3}, \\quad z_1 = -2, \\quad z_2 = 1 - i\\sqrt{3}',
          explanation: 'Substitute k = 0, 1, 2 into cos(φ) + i sin(φ) and multiply by radius 2.',
        },
      ],
      conclusion: 'The three roots form an equilateral triangle inscribed in the circle |z| = 2, and z₀ + z₁ + z₂ = 0.',
    },
    pitfalls: [
      'Using arctan(b/a) without checking the quadrant—always add π when a < 0.',
      'Forgetting the +2πk term before dividing by n, which loses all roots except the principal root.',
      'Mixing degrees and radians inside Euler’s exponential notation e^(iθ).',
    ],
    faqs: [
      {
        question: 'Why do non-real roots of z³ = −8 come in conjugate pairs?',
        answer:
          'Because the coefficients of z³ + 8 = 0 are purely real. By the Complex Conjugate Root Theorem, if a + bi is a root of a real-coefficient polynomial, then a − bi must also be a root.',
      },
      {
        question: 'What is the principal root?',
        answer:
          'The principal nth root typically chooses the principal argument θ ∈ (−π, π] and k = 0, giving the root with the smallest non-negative angle in the counter-clockwise convention.',
      },
    ],
  },
  {
    slug: 'calculus-essentials',
    title: 'Calculus Essentials: Derivatives, Integrals & Integration by Parts',
    shortTitle: 'Calculus Essentials',
    category: 'Calculus',
    readTime: '8 min read',
    level: 'Intermediate',
    updated: 'December 2026',
    targetTab: 'calculus',
    targetTabLabel: 'Open Calculus Studio',
    summary:
      'Master the core connection between derivatives and integrals, choose the right differentiation rule instantly, and apply integration by parts with the LIATE heuristic.',
    intro: [
      'Calculus studies continuous change through two complementary lenses: differentiation measures instantaneous rate of change (the slope of a curve at a single point), while integration accumulates infinitely many tiny contributions into total area, displacement, or volume.',
      'The Fundamental Theorem of Calculus links both ideas directly, showing that taking the derivative of an accumulation function recovers the original curve.',
    ],
    keyFormula: '\\int u\\,dv = u v - \\int v\\,du',
    keyFormulaLabel: 'Integration by Parts Identity',
    sections: [
      {
        heading: '1. Core Differentiation Rules at a Glance',
        paragraphs: [
          'Most symbolic derivatives reduce to combining four rules cleanly: linearity (sum/difference and constant multiples), the product rule (fg)′ = f′g + fg′, the quotient rule (f/g)′ = (f′g − fg′)/g², and the chain rule d/dx[f(g(x))] = f′(g(x))·g′(x).',
          'Before differentiating, check whether simple algebraic rewriting—such as turning 1/x³ into x⁻³ or expanding a tiny product—eliminates an unnecessary quotient or product rule.',
        ],
      },
      {
        heading: '2. Picking u and dv with the LIATE Guideline',
        paragraphs: [
          'Integration by parts reverses the product rule. To ensure the new integral ∫ v du is simpler than the original ∫ u dv, pick u as the function type that simplifies most rapidly when differentiated: Logarithmic, Inverse trig, Algebraic (polynomials), Trigonometric, then Exponential (LIATE).',
          'For products such as x·cos(x) or x²·eˣ, choosing the polynomial as u reduces its degree by one on every application.',
        ],
      },
      {
        heading: '3. Definite Integrals and Signed Area',
        paragraphs: [
          'For a definite integral over [a, b], evaluate the antiderivative F(x) at the upper bound minus the lower bound: F(b) − F(a). Remember that regions below the x-axis contribute negative area unless you integrate |f(x)|.',
        ],
        formula: '\\int_a^b f(x)\\,dx = F(b) - F(a), \\quad F\'(x) = f(x)',
        formulaCaption: 'Fundamental Theorem of Calculus, Part 2.',
      },
    ],
    workedExample: {
      problemText: 'Evaluate the indefinite integral ∫ x · cos(x) dx using integration by parts.',
      problemLatex: '\\int x\\cos(x)\\,dx',
      steps: [
        {
          title: 'Choose u and dv',
          latex: 'u = x, \\quad dv = \\cos(x)\\,dx',
          explanation: 'By LIATE, algebraic x comes before trigonometric cos(x).',
        },
        {
          title: 'Differentiate u and integrate dv',
          latex: 'du = dx, \\quad v = \\sin(x)',
          explanation: 'Taking the derivative of x eliminates the variable factor completely.',
        },
        {
          title: 'Substitute into the parts formula',
          latex: 'x\\sin(x) - \\int \\sin(x)\\,dx = x\\sin(x) + \\cos(x) + C',
          explanation: 'Because the integral of sin(x) is −cos(x), the double negative becomes +cos(x).',
        },
      ],
      conclusion: 'Sanity check by differentiating: d/dx[x sin(x) + cos(x) + C] = sin(x) + x cos(x) − sin(x) = x cos(x).',
    },
    pitfalls: [
      'Omitting the constant of integration +C in indefinite integrals.',
      'Forgetting the inner derivative factor when applying the chain rule inside trigonometric or exponential expressions.',
      'Dropping a minus sign when subtracting ∫ v du with a negative antiderivative v.',
    ],
    faqs: [
      {
        question: 'When should I try substitution (u-sub) before integration by parts?',
        answer:
          'Check for u-substitution first whenever you see a composite function alongside a scalar multiple of the inner derivative—such as x·e^(x²) or cos(x)/sin(x). If the factors are unrelated types like x·eˣ, use integration by parts.',
      },
      {
        question: 'How do I check an antiderivative without a solution key?',
        answer:
          'Differentiate your final result. If the derivative simplifies back to the original integrand, your indefinite integral is guaranteed to be correct (up to the additive constant C).',
      },
    ],
  },
  {
    slug: 'linear-algebra-matrices',
    title: 'Matrix Determinants, Inverses & Eigenvalues Made Clear',
    shortTitle: 'Matrices & Eigenvalues',
    category: 'Algebra',
    readTime: '7 min read',
    level: 'Intermediate',
    updated: 'December 2026',
    targetTab: 'matrix',
    targetTabLabel: 'Open Matrix Studio',
    summary:
      'Interpret determinants geometrically as area/volume scaling, compute matrix inverses reliably, and find eigenvalues and eigenvectors from the characteristic equation.',
    intro: [
      'A matrix is far more than a rectangular grid of numbers: it represents a linear transformation that stretches, rotates, shears, or reflects space while keeping the origin fixed and straight lines parallel.',
      'Once you see a matrix as a geometric action, determinants, inverses, and eigenvalues become natural descriptions of how that transformation behaves.',
    ],
    keyFormula: '\\det(A - \\lambda I) = 0',
    keyFormulaLabel: 'Characteristic Equation for Eigenvalues',
    sections: [
      {
        heading: '1. Determinants as Volume Scaling Factors',
        paragraphs: [
          'For a 2×2 matrix [[a, b], [c, d]], the determinant ad − bc measures the signed area of the parallelogram formed by the column vectors. A negative determinant indicates that orientation (left vs. right handedness) has been flipped.',
          'If det(A) = 0, the transformation flattens space onto a lower-dimensional line or point, meaning information is lost and no inverse matrix A⁻¹ exists.',
        ],
        formula: 'A^{-1} = \\frac{1}{ad - bc} \\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}',
        formulaCaption: 'Exact inverse formula for an invertible 2×2 matrix.',
      },
      {
        heading: '2. Row Reduction (RREF) for Larger Matrices',
        paragraphs: [
          'For 3×3 and larger systems, Gaussian elimination reduces the augmented matrix [A | I] to Reduced Row Echelon Form using three elementary row operations: swapping two rows, scaling a row by a non-zero number, and adding a multiple of one row to another.',
          'If the left block reaches the identity matrix I, the right block automatically reveals A⁻¹.',
        ],
      },
      {
        heading: '3. Eigenvalues & Invariant Directions',
        paragraphs: [
          'Most vectors change direction when multiplied by A. Eigenvectors are the special non-zero directions that stay on their own line, scaled purely by their eigenvalue λ: A v = λ v.',
          'As quick verification checks, the sum of all eigenvalues always equals the trace of A (sum of diagonal entries), and their product always equals det(A).',
        ],
      },
    ],
    workedExample: {
      problemText: 'Find the eigenvalues of A = [[4, 1], [2, 3]] and verify using trace and determinant.',
      problemLatex: 'A = \\begin{pmatrix} 4 & 1 \\\\ 2 & 3 \\end{pmatrix}',
      steps: [
        {
          title: 'Form the characteristic determinant',
          latex: '\\det(A - \\lambda I) = (4 - \\lambda)(3 - \\lambda) - (1)(2) = \\lambda^2 - 7\\lambda + 10',
          explanation: 'Subtract λ from each diagonal element and compute the 2×2 determinant.',
        },
        {
          title: 'Factor and solve for λ',
          latex: '(\\lambda - 5)(\\lambda - 2) = 0 \\implies \\lambda_1 = 5, \\; \\lambda_2 = 2',
          explanation: 'The two invariant scaling factors are 5 and 2.',
        },
        {
          title: 'Check trace and determinant invariants',
          latex: '\\lambda_1 + \\lambda_2 = 7 = \\operatorname{tr}(A), \\quad \\lambda_1 \\lambda_2 = 10 = \\det(A)',
          explanation: 'Both invariants match exact matrix entries, confirming no arithmetic errors.',
        },
      ],
      conclusion: 'The matrix stretches vectors along its two eigenspaces by factors of 5 and 2.',
    },
    pitfalls: [
      'Assuming matrix multiplication commutes: in general, AB ≠ BA.',
      'Forgetting to check det(A) ≠ 0 before attempting to compute an inverse.',
      'Including the zero vector as an eigenvector—eigenvectors must be non-zero by definition.',
    ],
    faqs: [
      {
        question: 'Can a real matrix have complex eigenvalues?',
        answer:
          'Yes. Pure rotation matrices in 2D have no real invariant directions, so their characteristic polynomial produces complex conjugate eigenvalues representing the rotation angle.',
      },
      {
        question: 'Why does the trace check catch sign mistakes so well?',
        answer:
          'Because tr(A) = Σλᵢ and det(A) = Πλᵢ take seconds to evaluate mentally. If either fails to match your computed eigenvalues, you immediately know to re-check the characteristic polynomial.',
      },
    ],
  },
  {
    slug: 'numerical-methods',
    title: 'Newton-Raphson & Numerical Root-Finding Methods',
    shortTitle: 'Numerical Methods',
    category: 'Statistics & Numerical',
    readTime: '6 min read',
    level: 'Advanced',
    updated: 'December 2026',
    targetTab: 'numerical',
    targetTabLabel: 'Open Numerical Studio',
    summary:
      'Solve equations that have no closed-form algebraic solution using bisection bracketing and quadratically converging Newton-Raphson tangent steps.',
    intro: [
      'Most real-world equations—such as cos(x) = x or eˣ − 4x = 0—cannot be rearranged algebraically with standard radicals or logarithms. Numerical methods replace exact symbolic manipulation with disciplined sequences of approximations that converge toward the true root.',
      'Choosing between bracketing methods (like Bisection) and open derivative methods (like Newton-Raphson) balances guaranteed safety against raw convergence speed.',
    ],
    keyFormula: 'x_{n+1} = x_n - \\frac{f(x_n)}{f\'(x_n)}',
    keyFormulaLabel: 'Newton-Raphson Iteration',
    sections: [
      {
        heading: '1. Geometric Meaning of Newton-Raphson',
        paragraphs: [
          'At your current estimate x_n, draw the tangent line to y = f(x). The next estimate x_{n+1} is simply the point where that straight tangent crosses the x-axis.',
          'Near a simple root where f′(r) ≠ 0, Newton-Raphson achieves quadratic convergence—roughly doubling the number of accurate decimal digits on every single iteration.',
        ],
      },
      {
        heading: '2. When Bisection Is the Safer Choice',
        paragraphs: [
          'If f is continuous on [a, b] and f(a) and f(b) have opposite signs, the Intermediate Value Theorem guarantees at least one root inside the interval. Bisection repeatedly halves the interval, keeping the sign change intact.',
          'It converges more slowly (linearly), but it cannot diverge or shoot off to infinity when the slope is nearly flat.',
        ],
      },
      {
        heading: '3. Practical Stopping Criteria',
        paragraphs: [
          'Always stop an iterative solver using both a residual test |f(x_n)| < ε and a step-change test |x_{n+1} − x_n| < δ, plus a maximum iteration guard to prevent infinite loops near oscillating or divergent starting points.',
        ],
      },
    ],
    workedExample: {
      problemText: 'Approximate √2 by solving f(x) = x² − 2 = 0 starting at x₀ = 1.5.',
      problemLatex: 'x_{n+1} = x_n - \\frac{x_n^2 - 2}{2x_n} = \\frac{1}{2}\\left(x_n + \\frac{2}{x_n}\\right)',
      steps: [
        {
          title: 'Iteration 1',
          latex: 'x_1 = 1.5 - \\frac{2.25 - 2}{3} = 1.416667',
          explanation: 'Error shrinks immediately from 0.0858 to 0.00245.',
        },
        {
          title: 'Iteration 2',
          latex: 'x_2 = 1.416667 - \\frac{0.006944}{2.833333} = 1.414216',
          explanation: 'Already accurate to 5 decimal places after just two tangent steps.',
        },
        {
          title: 'Iteration 3',
          latex: 'x_3 \\approx 1.41421356',
          explanation: 'Matches √2 to 8 decimal places (quadratic convergence in action).',
        },
      ],
      conclusion: 'From a rough guess of 1.5, three Newton-Raphson updates recover √2 to full calculator precision.',
    },
    pitfalls: [
      'Starting near a local maximum or minimum where f′(x_n) ≈ 0, causing huge jumps or division by zero.',
      'Assuming a small |f(x)| automatically means x is close to the root on very flat curves.',
      'Forgetting to switch the calculator into radians before differentiating trigonometric functions.',
    ],
    faqs: [
      {
        question: 'Why does Newton-Raphson slow down at multiple roots?',
        answer:
          'When a root has multiplicity m > 1 (such as x = 0 for f(x) = x²), the derivative f′(x) also approaches zero at the root, reducing convergence from quadratic to linear unless modified.',
      },
      {
        question: 'How should I pick an initial guess x₀?',
        answer:
          'Plot the function first in the Graph tab to spot where the curve crosses the x-axis cleanly, or run a few steps of bisection before switching to Newton-Raphson for rapid polishing.',
      },
    ],
  },
  {
    slug: 'statistics-probability',
    title: 'Probability Distributions & Hypothesis Testing Fundamentals',
    shortTitle: 'Statistics & Probability',
    category: 'Statistics & Numerical',
    readTime: '7 min read',
    level: 'Foundation',
    updated: 'December 2026',
    targetTab: 'stats',
    targetTabLabel: 'Open Statistics Studio',
    summary:
      'Choose accurately between Normal, Binomial, and Poisson models, standardize observations with z-scores, and interpret p-values without common statistical misconceptions.',
    intro: [
      'Statistics turns noisy samples into disciplined conclusions about uncertainty. Choosing the right probability distribution is the single most important modeling decision: discrete counts follow different laws than continuous measurements.',
      'Understanding mean, variance, standardization, and hypothesis tests helps you evaluate scientific studies, quality metrics, and experimental data rigorously.',
    ],
    keyFormula: 'z = \\frac{x - \\mu}{\\sigma}',
    keyFormulaLabel: 'Standard Normal Z-Score',
    sections: [
      {
        heading: '1. Selecting Normal, Binomial, or Poisson',
        paragraphs: [
          'Use the Binomial distribution B(n, p) when counting successes across a fixed number n of independent yes/no trials with constant probability p. Use the Poisson distribution Pois(λ) for rare event counts arriving over a fixed interval of time or space at average rate λ.',
          'Use the Normal distribution N(μ, σ²) for continuous measurements clustered symmetrically around a mean μ, such as measurement errors, heights, or standardized test averages via the Central Limit Theorem.',
        ],
      },
      {
        heading: '2. What the Z-Score Tells You',
        paragraphs: [
          'A z-score measures how many standard deviations an observation lies above or below the mean. Roughly 68% of values in a Normal distribution fall within |z| ≤ 1, 95% within |z| ≤ 1.96, and 99.7% within |z| ≤ 3.',
        ],
      },
      {
        heading: '3. Interpreting P-Values Correctly',
        paragraphs: [
          'A p-value is the probability of observing a test statistic at least as extreme as your sample result assuming the null hypothesis H₀ is true. It is not the probability that H₀ itself is true.',
          'Always weigh statistical significance (p < α) alongside practical effect size and confidence intervals.',
        ],
      },
    ],
    workedExample: {
      problemText: 'Scores follow N(70, 10²). Find the z-score for x = 85 and interpret its rarity.',
      problemLatex: 'X \\sim N(70, 10^2), \\quad x = 85',
      steps: [
        {
          title: 'Standardize the observation',
          latex: 'z = \\frac{85 - 70}{10} = 1.5',
          explanation: 'The score sits 1.5 standard deviations above the distribution mean.',
        },
        {
          title: 'Lookup cumulative probability',
          latex: 'P(Z \\le 1.5) \\approx 0.9332',
          explanation: 'Approximately 93.32% of observations fall at or below 85.',
        },
        {
          title: 'Compute upper-tail probability',
          latex: 'P(X > 85) = 1 - 0.9332 = 0.0668 \\; (6.68\\%)',
          explanation: 'About 6.68% of values exceed 85 under this Normal model.',
        },
      ],
      conclusion: 'A score of 85 is above average (top ~6.7%), though not extreme at the traditional 5% two-sided threshold.',
    },
    pitfalls: [
      'Confusing variance σ² with standard deviation σ inside the z-score denominator.',
      'Misreading a small p-value as proof that the effect size is large or practically important.',
      'Applying a one-tailed test after looking at the data instead of choosing the hypothesis before sampling.',
    ],
    faqs: [
      {
        question: 'When can a Binomial distribution be approximated by a Normal curve?',
        answer:
          'When both np ≥ 10 and n(1 − p) ≥ 10, the Binomial shape becomes nearly symmetric and is well approximated by N(np, np(1 − p)), ideally with a ±0.5 continuity correction.',
      },
      {
        question: 'What is the difference between standard deviation and standard error?',
        answer:
          'Standard deviation measures spread among individual data points, while standard error (σ / √n) measures the expected spread of the sample mean across repeated samples of size n.',
      },
    ],
  },
  {
    slug: 'graphing-functions-guide',
    title: 'Graphing Functions, Conic Sections & Adaptive Intersections',
    shortTitle: 'Graphing & Intersections',
    category: 'Geometry & Vectors',
    readTime: '6 min read',
    level: 'Foundation',
    updated: 'December 2026',
    targetTab: 'graph',
    targetTabLabel: 'Open Graph Studio',
    summary:
      'Analyze domain, intercepts, asymptotes, and curvature directly from plotted equations, and zoom in with decimal precision to pinpoint exact curve intersections.',
    intro: [
      'Plotting an equation often reveals insights that pages of algebra hide: sudden vertical asymptotes, symmetry across axes, turning points, and the exact number of real intersections between competing curves.',
      'Pairing visual exploration with algebraic verification builds strong mathematical intuition for precalculus, calculus, and analytic geometry.',
    ],
    keyFormula: 'f(x) = g(x) \\iff h(x) = f(x) - g(x) = 0',
    keyFormulaLabel: 'Intersection Equivalence Principle',
    sections: [
      {
        heading: '1. Four Features to Inspect on Every Curve',
        paragraphs: [
          'Start every graph reading by checking intercepts (where y = 0 or x = 0), end behavior as x → ±∞, discontinuities or holes where denominators vanish, and symmetry (even f(−x) = f(x) vs. odd f(−x) = −f(x)).',
          'For rational functions, compare numerator and denominator degrees to spot horizontal or slant asymptotes before adjusting your viewport range.',
        ],
      },
      {
        heading: '2. Finding Intersections with Controlled Precision',
        paragraphs: [
          'Intersections between two graphs f(x) and g(x) correspond to roots of their difference h(x) = f(x) − g(x). In GenMath’s Graph Studio, switching between Auto, 0.1 View, and 0.01 View rounds displayed coordinates consistently so values match the active grid scale.',
        ],
      },
      {
        heading: '3. Recognizing Standard Conic Equations',
        paragraphs: [
          'Circles satisfy (x − h)² + (y − k)² = r², ellipses normalize positive squared terms to 1, hyperbolas subtract squared terms, and parabolas keep only one variable squared. Identifying the standard form immediately gives centers, radii, and axes of symmetry.',
        ],
      },
    ],
    workedExample: {
      problemText: 'Find the intersection points of the parabola y = x² − 2 and the line y = x.',
      problemLatex: 'x^2 - 2 = x',
      steps: [
        {
          title: 'Move all terms to one side',
          latex: 'x^2 - x - 2 = 0',
          explanation: 'Convert the two-curve intersection problem into a standard quadratic equation.',
        },
        {
          title: 'Factor the quadratic',
          latex: '(x - 2)(x + 1) = 0 \\implies x = 2 \\text{ or } x = -1',
          explanation: 'Obtain both x-coordinates where the curves cross.',
        },
        {
          title: 'Compute matching y-coordinates',
          latex: 'P_1 = (-1, -1), \\quad P_2 = (2, 2)',
          explanation: 'Substitute each x into y = x (and verify with y = x² − 2).',
        },
      ],
      conclusion: 'The line crosses the parabola cleanly at (−1, −1) and (2, 2).',
    },
    pitfalls: [
      'Viewing too narrow a zoom window and missing secondary intersections outside the frame.',
      'Mistaking a vertical asymptote jump line for a genuine continuous curve crossing.',
      'Assuming rounded coordinate decimals are exact irrational values like √2 or π/3.',
    ],
    faqs: [
      {
        question: 'How do I decide whether to view coordinates to 1 or 2 decimal places?',
        answer:
          'Match precision to your task: 1 decimal place works well for sketching trends and rough comparisons, while 2 or 3 decimal places suit intersection verification, homework checks, and tangent approximations.',
      },
      {
        question: 'Why does a circle fail the vertical line test?',
        answer:
          'A circle is an implicit relation rather than a single-valued function y = f(x), because most x-values inside its diameter correspond to both an upper and lower y-value.',
      },
    ],
  },
];

export const GUIDE_CATEGORIES: ('All' | GuideCategory)[] = [
  'All',
  'Algebra',
  'Calculus',
  'Geometry & Vectors',
  'Statistics & Numerical',
];
