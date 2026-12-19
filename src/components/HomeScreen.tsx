import React, { useState, useRef } from 'react';
import { ActiveTab, HistoryItem, StepItem } from '../types/math';
import { evaluateExpression } from '../engine/mathCore';
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  AnimatePresence,
} from 'motion/react';
import {
  Compass,
  GitCommit,
  Cpu,
  Bot,
  LineChart,
  Sigma,
  Grid3X3,
  BarChart2,
  Binary,
  Calculator,
  ArrowRight,
  ArrowUpRight,
  History,
  CornerDownLeft,
  BookOpen,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { MATH_GUIDES } from '../data/mathGuides';

interface HomeScreenProps {
  onNavigate: (tab: ActiveTab) => void;
  onOpenGuide: (slug?: string) => void;
  recentHistory: HistoryItem[];
  onOpenSteps: (
    title: string,
    expression: string,
    result: string,
    steps: StepItem[],
    topic?: string
  ) => void;
  onAddHistory: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => void;
}

type CategoryKey = 'all' | 'algebra' | 'visual' | 'analysis';

interface ModuleItem {
  id: ActiveTab;
  index: string;
  domain: string;
  category: Exclude<CategoryKey, 'all'>;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  accentDark: string;
  accentLight: string;
  glowColor: string;
}

const WORKSPACE_MODULES: ModuleItem[] = [
  {
    id: 'calculator',
    index: '01',
    domain: 'Core Arithmetic',
    category: 'algebra',
    title: 'Scientific Calculator',
    description:
      'High-precision expression evaluation, trigonometric functions, RAD/DEG switching, and variable memory.',
    icon: Calculator,
    accentDark: 'text-sky-300',
    accentLight: 'text-blue-600',
    glowColor: 'rgba(56, 189, 248, 0.16)',
  },
  {
    id: 'graph',
    index: '02',
    domain: '2D & 3D Plotting',
    category: 'visual',
    title: 'Interactive Grapher',
    description:
      'Multi-curve plotting, conic sections, tangent & normal lines, and adaptive decimal-precision intersections.',
    icon: LineChart,
    accentDark: 'text-indigo-300',
    accentLight: 'text-indigo-600',
    glowColor: 'rgba(99, 102, 241, 0.18)',
  },
  {
    id: 'calculus',
    index: '03',
    domain: 'Analysis Engine',
    category: 'analysis',
    title: 'Calculus Studio',
    description:
      'Symbolic derivatives, definite & improper integrals, directional limits, Taylor expansions, and 3D vector fields.',
    icon: Sigma,
    accentDark: 'text-amber-300',
    accentLight: 'text-amber-600',
    glowColor: 'rgba(245, 158, 11, 0.15)',
  },
  {
    id: 'cas',
    index: '04',
    domain: 'Symbolic Algebra',
    category: 'algebra',
    title: 'Symbolic CAS',
    description:
      'Polynomial long division with Q(x) and R(x) separation, algebraic expansion, factoring, and exact equation solving.',
    icon: Cpu,
    accentDark: 'text-violet-300',
    accentLight: 'text-violet-600',
    glowColor: 'rgba(139, 92, 246, 0.17)',
  },
  {
    id: 'complex',
    index: '05',
    domain: 'Argand Plane',
    category: 'visual',
    title: 'Complex & Root Studio',
    description:
      'Solve zⁿ = w and complex quadratics while inspecting symmetric roots of unity polygons on the complex plane.',
    icon: Compass,
    accentDark: 'text-cyan-300',
    accentLight: 'text-cyan-700',
    glowColor: 'rgba(6, 182, 212, 0.16)',
  },
  {
    id: 'projection',
    index: '06',
    domain: 'Vector Geometry',
    category: 'visual',
    title: 'Orthogonal Projection',
    description:
      'Interactive 2D/3D vector decomposition, proj_v(u), scalar projection length, and perpendicular component geometry.',
    icon: GitCommit,
    accentDark: 'text-emerald-300',
    accentLight: 'text-emerald-700',
    glowColor: 'rgba(16, 185, 129, 0.16)',
  },
  {
    id: 'matrix',
    index: '07',
    domain: 'Linear Algebra',
    category: 'algebra',
    title: 'Matrices & Eigenvalues',
    description:
      'Determinants, matrix inverses, RREF Gaussian elimination tableau, eigenvalues, and characteristic polynomials.',
    icon: Grid3X3,
    accentDark: 'text-rose-300',
    accentLight: 'text-rose-600',
    glowColor: 'rgba(244, 63, 94, 0.15)',
  },
  {
    id: 'stats',
    index: '08',
    domain: 'Stochastic Models',
    category: 'analysis',
    title: 'Statistics & Probability',
    description:
      'Normal, Binomial & Poisson distributions, linear regression fit diagnostics, and tabular hypothesis testing.',
    icon: BarChart2,
    accentDark: 'text-blue-300',
    accentLight: 'text-blue-700',
    glowColor: 'rgba(59, 130, 246, 0.16)',
  },
  {
    id: 'numerical',
    index: '09',
    domain: 'Iterative Solvers',
    category: 'analysis',
    title: 'Numerical Methods',
    description:
      'Newton-Raphson & bisection root convergence, Simpson quadrature, and Runge-Kutta ODE approximation tables.',
    icon: Binary,
    accentDark: 'text-teal-300',
    accentLight: 'text-teal-700',
    glowColor: 'rgba(20, 184, 166, 0.16)',
  },
  {
    id: 'ai-assistant',
    index: '10',
    domain: 'Photo & Proofs',
    category: 'analysis',
    title: 'AI Math Tutor',
    description:
      'Snap or paste handwritten math problems for guided hints, step-by-step proofs, and direct graph plotting.',
    icon: Bot,
    accentDark: 'text-sky-200',
    accentLight: 'text-indigo-600',
    glowColor: 'rgba(56, 189, 248, 0.2)',
  },
];

const CATEGORY_TABS: { key: CategoryKey; label: string }[] = [
  { key: 'all', label: 'All Suites' },
  { key: 'algebra', label: 'Algebra & Linear' },
  { key: 'visual', label: 'Graph & Geometry' },
  { key: 'analysis', label: 'Calculus & AI' },
];

type SpotlightId = 'graph' | 'cas' | 'projection' | 'ai-assistant';

const SPOTLIGHT_TABS: {
  id: SpotlightId;
  label: string;
  subtitle: string;
  cta: string;
}[] = [
  {
    id: 'graph',
    label: 'Graphing',
    subtitle: '2D & 3D curve analysis with adaptive intersection precision',
    cta: 'Open Graph Studio',
  },
  {
    id: 'cas',
    label: 'Symbolic CAS',
    subtitle: 'Exact polynomial division, factoring & equation solving',
    cta: 'Open CAS Engine',
  },
  {
    id: 'projection',
    label: 'Projection',
    subtitle: 'Orthogonal vector decomposition in 2D and 3D subspaces',
    cta: 'Open Projection Canvas',
  },
  {
    id: 'ai-assistant',
    label: 'AI Tutor',
    subtitle: 'Handwritten photo recognition & interactive derivations',
    cta: 'Open AI Assistant',
  },
];

const QUICK_STARTERS: {
  index: string;
  title: string;
  expression: string;
  desc: string;
  tab: ActiveTab;
}[] = [
  {
    index: 'A1',
    title: 'Complex Roots of Unity',
    expression: 'z³ = -8',
    desc: 'Inspect three symmetric roots across the Argand circle.',
    tab: 'complex',
  },
  {
    index: 'A2',
    title: 'Orthogonal Vector Drop',
    expression: 'proj_v(u) · (4, 3) on (5, 1)',
    desc: 'Decompose parallel and perpendicular components visually.',
    tab: 'projection',
  },
  {
    index: 'A3',
    title: 'Polynomial Long Division',
    expression: '(x³ - 4x² + 5x - 2) ÷ (x - 2)',
    desc: 'Step through exact quotient Q(x) and remainder R(x).',
    tab: 'cas',
  },
  {
    index: 'A4',
    title: 'Photo & Derivation Assist',
    expression: 'Snap or paste equation',
    desc: 'Upload handwritten problems for structured step proofs.',
    tab: 'ai-assistant',
  },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onNavigate,
  onOpenGuide,
  recentHistory,
  onOpenSteps,
  onAddHistory,
}) => {
  const { isLight, theme } = useTheme();
  const [quickInput, setQuickInput] = useState('');
  const [quickResult, setQuickResult] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<CategoryKey>('all');
  const [spotlight, setSpotlight] = useState<SpotlightId>('graph');

  const heroRef = useRef<HTMLElement | null>(null);
  const directoryRef = useRef<HTMLElement | null>(null);
  const showcaseRef = useRef<HTMLElement | null>(null);

  // Global scroll progress hairline
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  // Hero scroll-linked depth & horizon parallax
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const horizonY = useTransform(heroScroll, [0, 1], [0, 96]);
  const heroStageY = useTransform(heroScroll, [0, 1], [0, 32]);
  const heroStageScale = useTransform(heroScroll, [0, 1], [1, 0.96]);

  // Directory differential column scroll motion (Cosmoq-inspired depth)
  const { scrollYProgress: dirScroll } = useScroll({
    target: directoryRef,
    offset: ['start end', 'end start'],
  });
  const leftColY = useTransform(dirScroll, [0, 1], [10, -8]);
  const rightColY = useTransform(dirScroll, [0, 1], [20, -16]);

  // Showcase scroll-driven scale & drift
  const { scrollYProgress: showcaseScroll } = useScroll({
    target: showcaseRef,
    offset: ['start end', 'end start'],
  });
  const showcaseScale = useTransform(showcaseScroll, [0, 0.45, 1], [0.95, 1, 0.98]);
  const showcaseY = useTransform(showcaseScroll, [0, 1], [28, -16]);
  const ribbonX = useTransform(showcaseScroll, [0, 1], [-28, 28]);

  const handleQuickEval = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickInput.trim()) return;
    const res = evaluateExpression(quickInput, 'RAD');
    setQuickResult(res.text);

    onAddHistory({
      expression: quickInput,
      result: res.text,
      latex: res.latex,
      category: 'calc',
    });
  };

  const filteredModules =
    activeCategory === 'all'
      ? WORKSPACE_MODULES
      : WORKSPACE_MODULES.filter(mod => mod.category === activeCategory);

  const activeSpotlightMeta =
    SPOTLIGHT_TABS.find(t => t.id === spotlight) || SPOTLIGHT_TABS[0];

  return (
    <div
      className={`relative w-full overflow-x-clip ${
        isLight
          ? 'bg-gradient-to-b from-[#f8fafc] via-[#f1f5fb] to-[#f8fafc] text-slate-900'
          : 'bg-[#050814] text-slate-100'
      }`}
    >
      {/* Dynamic Scroll Progress Hairline */}
      <motion.div
        aria-hidden="true"
        style={{
          scaleX: smoothProgress,
          background: isLight
            ? 'linear-gradient(90deg, #2563eb, #0284c7, #4f46e5)'
            : `linear-gradient(90deg, ${theme.tab.indicatorColor}, #38bdf8, #818cf8)`,
        }}
        className="fixed top-0 left-0 right-0 z-50 h-[2px] origin-left pointer-events-none"
      />

      {/* =====================================================================
          SECTION 1: UNDERTONE CALM-TECH HORIZON HERO & INTERACTIVE TAB STAGE
         ===================================================================== */}
      <section
        ref={heroRef}
        className="relative -mt-[68px] sm:-mt-[78px] pt-[92px] sm:pt-[116px] pb-16 sm:pb-24 border-b border-white/[0.06]"
        style={{
          borderColor: isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.06)',
        }}
      >
        {/* Horizon Atmospheric Glow (Parallax on Scroll) */}
        <motion.div
          aria-hidden="true"
          style={{ y: horizonY }}
          className="pointer-events-none absolute inset-x-0 -top-24 h-[520px] overflow-hidden"
        >
          <div
            className="mx-auto h-full max-w-6xl opacity-90"
            style={{
              background: isLight
                ? 'radial-gradient(ellipse 75% 55% at 50% 10%, rgba(59, 130, 246, 0.14), rgba(14, 165, 233, 0.06) 45%, transparent 75%)'
                : 'radial-gradient(ellipse 75% 55% at 50% 8%, rgba(56, 189, 248, 0.17), rgba(99, 102, 241, 0.11) 42%, transparent 75%)',
            }}
          />
          <div
            className={`absolute inset-0 ${
              isLight ? 'undertone-grid-light' : 'undertone-grid-dark'
            }`}
          />
          {/* Subtle Undertone Horizon Arc */}
          <div
            className="mx-auto mt-10 h-px max-w-4xl"
            style={{
              background: isLight
                ? 'linear-gradient(90deg, transparent, rgba(37, 99, 235, 0.35), transparent)'
                : 'linear-gradient(90deg, transparent, rgba(125, 211, 252, 0.4), transparent)',
            }}
          />
        </motion.div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Editorial Headline & Quick Evaluator */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 space-y-6"
            >
              {/* Quiet unboxed metadata kicker */}
              <div
                className={`flex flex-wrap items-center gap-2 text-xs font-medium tracking-wide ${
                  isLight ? 'text-slate-500' : 'text-slate-400'
                }`}
              >
                <span className={isLight ? 'text-blue-700 font-semibold' : 'text-sky-300 font-semibold'}>
                  GenMath Workspace
                </span>
                <span>·</span>
                <span>Symbolic CAS</span>
                <span>·</span>
                <span>2D / 3D Geometry</span>
                <span>·</span>
                <span>AI Tutor</span>
              </div>

              <h1
                className={`font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.1] ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                Mathematics, crafted for{' '}
                <span
                  className={`font-serif-accent italic font-normal ${
                    isLight ? 'text-blue-700' : 'text-sky-300'
                  }`}
                >
                  calm precision
                </span>
                .
              </h1>

              <p
                className={`max-w-xl text-sm sm:text-base leading-relaxed ${
                  isLight ? 'text-slate-600' : 'text-slate-300/90'
                }`}
              >
                Switch effortlessly across symbolic algebra, vector projections, Argand root polygons, and step-by-step derivations—without visual noise.
              </p>

              {/* Quick Expression Evaluator */}
              <div className="space-y-2.5 max-w-xl pt-1">
                <form
                  onSubmit={handleQuickEval}
                  className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-2xl border p-1.5 backdrop-blur-md transition-colors ${
                    isLight
                      ? 'border-slate-200/90 bg-white/90 shadow-sm focus-within:border-blue-400'
                      : 'border-white/10 bg-white/[0.04] focus-within:border-sky-400/50'
                  }`}
                >
                  <input
                    id="home-quick-eval-input"
                    type="text"
                    value={quickInput}
                    onChange={e => setQuickInput(e.target.value)}
                    placeholder="Evaluate e.g. sqrt(144) * sin(pi/3) or 2^10"
                    className={`flex-1 rounded-xl bg-transparent px-3.5 py-2.5 text-sm font-mono focus:outline-hidden ${
                      isLight
                        ? 'text-slate-900 placeholder-slate-400'
                        : 'text-slate-100 placeholder-slate-500'
                    }`}
                  />
                  <button
                    type="submit"
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white transition active:scale-[0.98] whitespace-nowrap shrink-0 ${
                      isLight
                        ? 'bg-blue-600 hover:bg-blue-500 shadow-xs'
                        : 'bg-indigo-500 hover:bg-indigo-400 shadow-md shadow-indigo-950/50'
                    }`}
                  >
                    <span>Evaluate</span>
                    <CornerDownLeft className="h-3.5 w-3.5 opacity-80" />
                  </button>
                </form>

                <AnimatePresence mode="wait">
                  {quickResult && (
                    <motion.div
                      key={quickResult}
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-mono tabular-nums ${
                        isLight
                          ? 'border-emerald-200 bg-emerald-50/90 text-emerald-800'
                          : 'border-emerald-400/25 bg-emerald-500/10 text-emerald-300'
                      }`}
                    >
                      <span>= {quickResult}</span>
                      <button
                        type="button"
                        onClick={() => onNavigate('calculator')}
                        className="font-sans font-semibold underline-offset-2 hover:underline opacity-85 hover:opacity-100"
                      >
                        Open Calculator
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>

            {/* Right Column: Undertone Interactive Studio Tab Stage */}
            <motion.div
              style={{ y: heroStageY, scale: heroStageScale }}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6"
            >
              <div
                className={`rounded-3xl border p-4 sm:p-5 backdrop-blur-xl transition-colors ${
                  isLight
                    ? 'border-slate-200/90 bg-white/85 shadow-xl shadow-slate-900/[0.06]'
                    : 'border-white/[0.1] bg-[#0a1022]/85 shadow-2xl shadow-black/50'
                }`}
              >
                {/* Floating Pill Stage Tab Strip */}
                <div
                  className={`flex items-center gap-1 rounded-full border p-1 overflow-x-auto scrollbar-none shadow-xs ${
                    isLight
                      ? 'border-slate-200/80 bg-slate-100/80'
                      : 'border-white/[0.09] bg-white/[0.03]'
                  }`}
                >
                  {SPOTLIGHT_TABS.map(tab => {
                    const isSelected = spotlight === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSpotlight(tab.id)}
                        className={`relative flex-1 min-w-[84px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          isSelected
                            ? isLight
                              ? 'text-slate-900 font-semibold'
                              : 'text-white font-semibold'
                            : isLight
                              ? 'text-slate-500 hover:text-slate-800'
                              : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="hero-stage-tab-pill"
                            transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                            className={`absolute inset-0 rounded-full border ${
                              isLight
                                ? 'bg-white border-slate-200 shadow-xs'
                                : 'bg-white/[0.1] border-white/[0.16]'
                            }`}
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Live Tab Preview Canvas */}
                <div className="mt-4">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={spotlight}
                      initial={{ opacity: 0, y: 10, scale: 0.985 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.985 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className={`rounded-2xl border p-4 sm:p-5 ${
                        isLight
                          ? 'border-slate-200/80 bg-slate-50/70'
                          : 'border-white/[0.07] bg-[#060a17]/90'
                      }`}
                    >
                      {spotlight === 'graph' && (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className={isLight ? 'text-blue-700' : 'text-sky-300'}>
                              f(x) = e^(-0.18x) · sin(2.4x)
                            </span>
                            <span className={`tabular-nums ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                              x ∈ [0, 8.00]
                            </span>
                          </div>
                          <svg
                            viewBox="0 0 360 130"
                            className="w-full h-32 overflow-visible"
                            aria-hidden="true"
                          >
                            {/* Subtle axis grid */}
                            <line
                              x1="12"
                              y1="65"
                              x2="348"
                              y2="65"
                              stroke={isLight ? '#cbd5e1' : 'rgba(148,163,184,0.2)'}
                              strokeWidth="1"
                            />
                            <line
                              x1="40"
                              y1="10"
                              x2="40"
                              y2="120"
                              stroke={isLight ? '#cbd5e1' : 'rgba(148,163,184,0.2)'}
                              strokeWidth="1"
                            />
                            {/* Damped wave curve */}
                            <motion.path
                              initial={{ pathLength: 0 }}
                              animate={{ pathLength: 1 }}
                              transition={{ duration: 0.8, ease: 'easeOut' }}
                              d="M 40 65 C 58 14, 76 14, 94 65 C 112 110, 130 110, 148 65 C 166 28, 184 28, 202 65 C 220 94, 238 94, 256 65 C 274 44, 292 44, 310 65 C 324 80, 336 80, 348 65"
                              fill="none"
                              stroke={isLight ? '#2563eb' : '#38bdf8'}
                              strokeWidth="2.5"
                              strokeLinecap="round"
                            />
                            {/* Intersection marker */}
                            <circle
                              cx="94"
                              cy="65"
                              r="4"
                              fill={isLight ? '#2563eb' : '#38bdf8'}
                            />
                            <text
                              x="98"
                              y="56"
                              fontSize="10"
                              fontFamily="Fira Code, monospace"
                              fill={isLight ? '#334155' : '#cbd5e1'}
                            >
                              (1.31, 0.00)
                            </text>
                          </svg>
                        </div>
                      )}

                      {spotlight === 'cas' && (
                        <div className="space-y-3 font-mono text-xs">
                          <div className="flex items-center justify-between">
                            <span className={isLight ? 'text-violet-700' : 'text-violet-300'}>
                              Polynomial Division Tableau
                            </span>
                            <span className={isLight ? 'text-slate-500' : 'text-slate-400'}>
                              Exact Form
                            </span>
                          </div>
                          <div
                            className={`rounded-xl border p-3.5 space-y-2 ${
                              isLight
                                ? 'border-slate-200 bg-white text-slate-800'
                                : 'border-white/[0.06] bg-white/[0.02] text-slate-200'
                            }`}
                          >
                            <div>(x³ − 4x² + 5x − 2) ÷ (x − 2)</div>
                            <div className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                              Q(x) = x² − 2x + 1 &nbsp;·&nbsp; R(x) = 0
                            </div>
                            <div className={isLight ? 'text-emerald-700 font-semibold' : 'text-emerald-300 font-semibold'}>
                              = (x − 1)² · exact factor verified
                            </div>
                          </div>
                        </div>
                      )}

                      {spotlight === 'projection' && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className={isLight ? 'text-emerald-700' : 'text-emerald-300'}>
                              proj_v(u) = ((u · v) / ||v||²) · v
                            </span>
                            <span className={isLight ? 'text-slate-500' : 'text-slate-400'}>
                              u⊥v check
                            </span>
                          </div>
                          <svg
                            viewBox="0 0 360 120"
                            className="w-full h-28 overflow-visible"
                            aria-hidden="true"
                          >
                            {/* Base vector v */}
                            <line
                              x1="40"
                              y1="100"
                              x2="310"
                              y2="75"
                              stroke={isLight ? '#94a3b8' : 'rgba(148,163,184,0.45)'}
                              strokeWidth="2"
                            />
                            {/* Vector u */}
                            <line
                              x1="40"
                              y1="100"
                              x2="215"
                              y2="22"
                              stroke={isLight ? '#2563eb' : '#818cf8'}
                              strokeWidth="2.5"
                            />
                            {/* Orthogonal drop */}
                            <line
                              x1="215"
                              y1="22"
                              x2="222"
                              y2="83"
                              stroke={isLight ? '#059669' : '#34d399'}
                              strokeWidth="1.5"
                              strokeDasharray="4 4"
                            />
                            {/* Projected vector */}
                            <line
                              x1="40"
                              y1="100"
                              x2="222"
                              y2="83"
                              stroke={isLight ? '#059669' : '#34d399'}
                              strokeWidth="3"
                            />
                            <text
                              x="120"
                              y="48"
                              fontSize="11"
                              fontFamily="Fira Code, monospace"
                              fill={isLight ? '#1e40af' : '#a5b4fc'}
                            >
                              u = (4, 3)
                            </text>
                            <text
                              x="130"
                              y="108"
                              fontSize="11"
                              fontFamily="Fira Code, monospace"
                              fill={isLight ? '#047857' : '#6ee7b7'}
                            >
                              proj_v(u)
                            </text>
                          </svg>
                        </div>
                      )}

                      {spotlight === 'ai-assistant' && (
                        <div className="space-y-3 text-xs">
                          <div className="flex items-center justify-between font-mono">
                            <span className={isLight ? 'text-indigo-700' : 'text-sky-300'}>
                              Step Derivation · Integration by Parts
                            </span>
                            <span className={isLight ? 'text-slate-500' : 'text-slate-400'}>
                              Photo / Text
                            </span>
                          </div>
                          <div
                            className={`rounded-xl border p-3.5 space-y-1.5 font-mono ${
                              isLight
                                ? 'border-slate-200 bg-white text-slate-800'
                                : 'border-white/[0.06] bg-white/[0.02] text-slate-200'
                            }`}
                          >
                            <div>∫ x · cos(x) dx</div>
                            <div className={isLight ? 'text-slate-500' : 'text-slate-400'}>
                              u = x, dv = cos(x) dx → du = dx, v = sin(x)
                            </div>
                            <div className={isLight ? 'text-blue-700 font-semibold' : 'text-sky-300 font-semibold'}>
                              = x · sin(x) + cos(x) + C
                            </div>
                          </div>
                        </div>
                      )}

                      <div
                        className={`mt-4 pt-3.5 border-t flex items-center justify-between gap-4 ${
                          isLight ? 'border-slate-200/80' : 'border-white/[0.06]'
                        }`}
                      >
                        <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                          {activeSpotlightMeta.subtitle}
                        </p>
                        <button
                          type="button"
                          onClick={() => onNavigate(spotlight)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition shrink-0 whitespace-nowrap ${
                            isLight
                              ? 'bg-slate-900 text-white hover:bg-slate-800'
                              : 'bg-white text-slate-950 hover:bg-slate-200'
                          }`}
                        >
                          <span>{activeSpotlightMeta.cta}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 2: UNDERTONE WORKSPACE TABS DIRECTORY + COSMOQ SCROLL DEPTH
         ===================================================================== */}
      <section ref={directoryRef} className="relative py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
          {/* Header & Category Tabs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col md:flex-row md:items-end justify-between gap-6"
          >
            <div className="space-y-2 max-w-2xl">
              <div
                className={`text-xs font-semibold uppercase tracking-[0.16em] ${
                  isLight ? 'text-blue-600' : 'text-sky-400'
                }`}
              >
                Workspace Tabs
              </div>
              <h2
                className={`font-display text-2xl sm:text-4xl font-bold tracking-tight ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                Every mathematical suite,{' '}
                <span className={`font-serif-accent italic font-normal ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                  one click away
                </span>
                .
              </h2>
            </div>

            {/* Interactive Floating Pill Category Filter Tabs */}
            <div
              className={`inline-flex items-center gap-1 rounded-full border p-1 self-start md:self-auto overflow-x-auto max-w-full scrollbar-none ${
                isLight
                  ? 'border-slate-200/90 bg-white/95 shadow-sm shadow-slate-900/[0.04]'
                  : 'border-white/[0.1] bg-[#0b1224]/85 shadow-lg shadow-black/25'
              }`}
            >
              {CATEGORY_TABS.map(cat => {
                const active = activeCategory === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setActiveCategory(cat.key)}
                    className={`relative rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? isLight
                          ? 'text-slate-900 font-semibold'
                          : 'text-white font-semibold'
                        : isLight
                          ? 'text-slate-500 hover:text-slate-800'
                          : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="directory-category-pill"
                        transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                        className={`absolute inset-0 rounded-full border ${
                          isLight
                            ? 'bg-slate-100 border-slate-200'
                            : 'bg-white/[0.1] border-white/[0.16]'
                        }`}
                      />
                    )}
                    <span className="relative z-10">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Cosmoq Scroll-Driven Staggered Directory Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
            {filteredModules.map((mod, idx) => {
              const Icon = mod.icon;
              const isOdd = idx % 2 === 1;
              return (
                <motion.div
                  key={mod.id}
                  style={{ y: isOdd ? rightColY : leftColY }}
                  initial={{ opacity: 0, y: 24, scale: 0.97 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{
                    duration: 0.45,
                    delay: Math.min(idx * 0.04, 0.25),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onNavigate(mod.id)}
                    className={`group relative h-full w-full text-left rounded-2xl border p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 ${
                      isLight
                        ? 'border-slate-200/90 bg-white hover:border-blue-400/70 hover:shadow-lg hover:shadow-slate-900/[0.06]'
                        : 'border-white/[0.08] bg-[#0a1021]/80 hover:border-white/[0.2] hover:bg-[#0e162c]/95'
                    }`}
                  >
                    {/* Subtle hover illumination */}
                    {!isLight && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        style={{
                          background: `radial-gradient(circle at 20% 0%, ${mod.glowColor}, transparent 70%)`,
                        }}
                      />
                    )}

                    <div className="relative z-10 space-y-4">
                      {/* Unboxed editorial metadata header */}
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-mono text-[11px] font-medium tracking-tight ${
                            isLight ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          {mod.index} · {mod.domain}
                        </span>
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105 ${
                            isLight
                              ? `border-slate-200/80 bg-slate-50 ${mod.accentLight}`
                              : `border-white/[0.08] bg-white/[0.04] ${mod.accentDark}`
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                      </div>

                      <div>
                        <h3
                          className={`font-display text-base font-semibold tracking-tight transition-colors ${
                            isLight
                              ? 'text-slate-900 group-hover:text-blue-700'
                              : 'text-slate-100 group-hover:text-white'
                          }`}
                        >
                          {mod.title}
                        </h3>
                        <p
                          className={`mt-1.5 text-xs leading-relaxed ${
                            isLight ? 'text-slate-500' : 'text-slate-400'
                          }`}
                        >
                          {mod.description}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`relative z-10 mt-5 pt-3 border-t flex items-center justify-between text-xs font-medium ${
                        isLight
                          ? 'border-slate-100 text-slate-500 group-hover:text-blue-600'
                          : 'border-white/[0.06] text-slate-400 group-hover:text-sky-300'
                      }`}
                    >
                      <span>Open Tab</span>
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </button>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 3: COSMOQ SCROLL-LINKED DEPTH SHOWCASE & QUICK LAUNCHES
         ===================================================================== */}
      <section ref={showcaseRef} className="relative py-12 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
          {/* Dynamic Scroll-Scaled Editorial Showcase Panel */}
          <motion.div
            style={{ scale: showcaseScale, y: showcaseY }}
            className={`relative overflow-hidden rounded-3xl border p-6 sm:p-10 ${
              isLight
                ? 'border-slate-200/90 bg-white shadow-xl shadow-slate-900/[0.05]'
                : 'border-white/[0.09] bg-gradient-to-br from-[#0c1329] via-[#090e1f] to-[#060914] shadow-2xl shadow-black/50'
            }`}
          >
            {/* Subtle horizontal scroll-linked formula ribbon */}
            <motion.div
              aria-hidden="true"
              style={{ x: ribbonX }}
              className={`pointer-events-none mb-6 flex items-center gap-6 whitespace-nowrap font-mono text-xs select-none ${
                isLight ? 'text-slate-300' : 'text-white/[0.14]'
              }`}
            >
              <span>∇ × F = 0</span>
              <span>·</span>
              <span>e^(iπ) + 1 = 0</span>
              <span>·</span>
              <span>proj_v(u) = (u·v / ||v||²) v</span>
              <span>·</span>
              <span>det(A − λI) = 0</span>
              <span>·</span>
              <span>∫₋∞^∞ e^(-x²) dx = √π</span>
              <span>·</span>
              <span>Q(x)·D(x) + R(x)</span>
            </motion.div>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <span
                  className={`text-xs font-semibold uppercase tracking-[0.16em] ${
                    isLight ? 'text-blue-600' : 'text-sky-400'
                  }`}
                >
                  Quick Launch Activities
                </span>
                <h2
                  className={`font-display text-2xl sm:text-3xl font-bold tracking-tight ${
                    isLight ? 'text-slate-900' : 'text-white'
                  }`}
                >
                  Jump directly into live{' '}
                  <span className={`font-serif-accent italic font-normal ${isLight ? 'text-blue-700' : 'text-sky-300'}`}>
                    problem solving
                  </span>
                </h2>
              </div>
              <p className={`text-xs sm:text-sm max-w-sm ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Preloaded mathematical workspaces ready for instant exploration and step-by-step verification.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {QUICK_STARTERS.map((item, idx) => (
                <motion.button
                  key={item.index}
                  type="button"
                  onClick={() => onNavigate(item.tab)}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.06,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`group text-left rounded-2xl border p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 ${
                    isLight
                      ? 'border-slate-200/80 bg-slate-50/70 hover:bg-white hover:border-blue-400/70 hover:shadow-md'
                      : 'border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] hover:border-sky-400/40'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className={isLight ? 'text-slate-400' : 'text-slate-500'}>
                        {item.index}
                      </span>
                      <ArrowRight
                        className={`h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1 ${
                          isLight ? 'text-blue-600' : 'text-sky-400'
                        }`}
                      />
                    </div>
                    <div
                      className={`font-display text-sm font-semibold ${
                        isLight ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      {item.title}
                    </div>
                    <div
                      className={`font-mono text-xs truncate ${
                        isLight ? 'text-blue-700' : 'text-sky-300'
                      }`}
                    >
                      {item.expression}
                    </div>
                    <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      {item.desc}
                    </p>
                  </div>
                </motion.button>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 4: FEATURED MATH GUIDES & EDITORIAL OVERVIEW
         ===================================================================== */}
      <section className="py-12 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div
                className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] ${
                  isLight ? 'text-blue-600' : 'text-sky-400'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Math Reference Library</span>
              </div>
              <h2
                className={`font-display text-2xl sm:text-4xl font-bold tracking-tight ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                Learn the theory behind{' '}
                <span className={`font-serif-accent italic font-normal ${isLight ? 'text-blue-700' : 'text-sky-300'}`}>
                  every result
                </span>
                .
              </h2>
              <p className={`text-sm leading-relaxed max-w-xl ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                Each GenMath workspace is paired with written tutorials covering key formulas, complete worked examples, common pitfalls, and exam-ready sanity checks.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenGuide(undefined)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold self-start md:self-auto transition whitespace-nowrap ${
                isLight
                  ? 'border-slate-300 bg-white text-slate-900 hover:border-blue-400 hover:text-blue-700'
                  : 'border-white/[0.14] bg-white/[0.04] text-slate-100 hover:border-sky-400/50 hover:text-sky-300'
              }`}
            >
              <span>Browse All {MATH_GUIDES.length} Guides</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {MATH_GUIDES.slice(0, 4).map(guide => (
              <a
                key={guide.slug}
                href={`/guides/${guide.slug}`}
                onClick={e => {
                  e.preventDefault();
                  onOpenGuide(guide.slug);
                }}
                className={`group rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-1 ${
                  isLight
                    ? 'border-slate-200/90 bg-white hover:border-blue-400/70 hover:shadow-md'
                    : 'border-white/[0.08] bg-[#0a1021]/80 hover:border-white/[0.2] hover:bg-[#0e162c]/95'
                }`}
              >
                <div className="space-y-2.5">
                  <div className={`text-[11px] font-medium ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    {guide.category} · {guide.readTime}
                  </div>
                  <h3
                    className={`font-display text-sm sm:text-base font-semibold leading-snug transition-colors ${
                      isLight
                        ? 'text-slate-900 group-hover:text-blue-700'
                        : 'text-slate-100 group-hover:text-sky-200'
                    }`}
                  >
                    {guide.title}
                  </h3>
                  <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    {guide.summary}
                  </p>
                </div>
                <span className={`inline-flex items-center gap-1 text-xs font-semibold ${isLight ? 'text-blue-700' : 'text-sky-300'}`}>
                  <span>Read Guide</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </a>
            ))}
          </div>

          {/* Concise Editorial Overview & Platform FAQ */}
          <div
            className={`rounded-3xl border p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-8 ${
              isLight
                ? 'border-slate-200/90 bg-white/90'
                : 'border-white/[0.08] bg-[#0a1021]/65'
            }`}
          >
            <div className="space-y-2">
              <h3 className={`font-display text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Built for deep understanding
              </h3>
              <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                Whether verifying polynomial long division remainders, inspecting orthogonal vector components, or checking definite integrals by differentiation, GenMath pairs interactive computing with transparent step reasoning.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className={`font-display text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Why RAD vs. DEG matters
              </h3>
              <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                Calculus derivatives and Euler’s exponential notation require radians, while triangle geometry often uses degrees. Switch modes anytime in the top floating dock before evaluating trigonometric expressions.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className={`font-display text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Optional sync, private by default
              </h3>
              <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                Every calculator and tutorial works immediately without sign-in, storing guest history only in your browser. Signing in with Google syncs your history across devices through your private account drawer.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 5: RECENT COMPUTATIONS FEED
         ===================================================================== */}
      {recentHistory.length > 0 && (
        <section className="pb-16 sm:pb-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className={`rounded-3xl border p-6 sm:p-8 space-y-5 ${
                isLight
                  ? 'border-slate-200/90 bg-white shadow-sm'
                  : 'border-white/[0.08] bg-[#0a1021]/75'
              }`}
            >
              <div
                className={`flex items-center justify-between border-b pb-4 ${
                  isLight ? 'border-slate-200' : 'border-white/[0.08]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <History className={`h-4 w-4 ${isLight ? 'text-blue-600' : 'text-sky-400'}`} />
                  <h3
                    className={`font-display text-sm font-semibold tracking-tight ${
                      isLight ? 'text-slate-900' : 'text-white'
                    }`}
                  >
                    Recent Computations
                  </h3>
                </div>
                <span
                  className={`text-xs font-mono tabular-nums ${
                    isLight ? 'text-slate-500' : 'text-slate-400'
                  }`}
                >
                  {recentHistory.length} logged
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {recentHistory.slice(0, 6).map((item, idx) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.35, delay: idx * 0.04 }}
                    className={`rounded-2xl border p-4 text-xs space-y-2 flex flex-col justify-between transition-colors ${
                      isLight
                        ? 'border-slate-200/80 bg-slate-50/70 hover:bg-white text-slate-800'
                        : 'border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.04] text-slate-200'
                    }`}
                  >
                    <div>
                      <div className={`font-mono truncate font-medium ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                        {item.expression}
                      </div>
                      <div className={`font-mono font-semibold tabular-nums truncate mt-1 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`}>
                        = {item.result}
                      </div>
                    </div>
                    {item.steps && item.steps.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenSteps(
                            item.expression,
                            item.latex || item.expression,
                            item.result,
                            item.steps || [],
                            item.category
                          )
                        }
                        className={`self-start text-[11px] font-semibold transition ${
                          isLight ? 'text-blue-600 hover:text-blue-700' : 'text-sky-400 hover:text-sky-300'
                        }`}
                      >
                        View Steps &rarr;
                      </button>
                    )}
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>
      )}
    </div>
  );
};
