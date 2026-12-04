import React, { useState } from 'react';
import { ActiveTab, HistoryItem, StepItem } from '../types/math';
import { evaluateExpression } from '../engine/mathCore';
import { MathView } from './MathView';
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
  Camera,
  ArrowRight,
  Sparkles,
  History,
  CheckCircle2,
  Lightbulb,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface HomeScreenProps {
  onNavigate: (tab: ActiveTab) => void;
  recentHistory: HistoryItem[];
  onOpenSteps: (title: string, expression: string, result: string, steps: StepItem[], topic?: string) => void;
  onAddHistory: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onNavigate,
  recentHistory,
  onOpenSteps,
  onAddHistory,
}) => {
  const { isLight, theme } = useTheme();
  const [quickInput, setQuickInput] = useState('');
  const [quickResult, setQuickResult] = useState<string | null>(null);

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

  const FEATURE_MODULES = [
    {
      id: 'projection' as ActiveTab,
      title: 'Orthogonal Projection Graphs',
      tag: 'NEW FEATURE',
      tagColor: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
      description: 'Interactive vector decomposition, proj_v(u), scalar projection, right-angle geometry, and 3D subspaces.',
      icon: GitCommit,
      accent: 'text-emerald-400',
      borderHover: 'hover:border-emerald-500/50',
      gradient: 'from-emerald-500/10 to-transparent',
    },
    {
      id: 'complex' as ActiveTab,
      title: 'Complex Equations & Root Studio',
      tag: 'NEW FEATURE',
      tagColor: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-400',
      description: 'Solve zⁿ = w and complex quadratics. Visualize roots of unity regular polygons on the Argand plane.',
      icon: Compass,
      accent: 'text-indigo-400',
      borderHover: 'hover:border-indigo-500/50',
      gradient: 'from-indigo-500/10 to-transparent',
    },
    {
      id: 'ai-assistant' as ActiveTab,
      title: 'AI Math Tutor & Photo Questions',
      tag: 'PHOTO RECOGNITION',
      tagColor: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400',
      description: 'Snap or paste photos of homework and textbook problems. Step-by-step rigorous proofs & hints.',
      icon: Bot,
      accent: 'text-cyan-400',
      borderHover: 'hover:border-cyan-500/50',
      gradient: 'from-cyan-500/10 to-transparent',
    },
    {
      id: 'cas' as ActiveTab,
      title: 'Symbolic CAS & Polynomial Division',
      tag: 'EXPANDED',
      tagColor: 'border-purple-500/30 bg-purple-500/10 text-purple-400',
      description: 'Complete polynomial long division with Q(x) and R(x) separation, DNE detection, factoring, and simplification.',
      icon: Cpu,
      accent: 'text-purple-400',
      borderHover: 'hover:border-purple-500/50',
      gradient: 'from-purple-500/10 to-transparent',
    },
    {
      id: 'graph' as ActiveTab,
      title: '2D & 3D Interactive Grapher',
      tag: 'CORE',
      tagColor: 'border-sky-500/30 bg-sky-500/10 text-sky-400',
      description: 'Multi-curve plotting, geometric lines, circles, conics, tangents, normals, and calculus intersections.',
      icon: LineChart,
      accent: 'text-sky-400',
      borderHover: 'hover:border-sky-500/50',
      gradient: 'from-sky-500/10 to-transparent',
    },
    {
      id: 'calculus' as ActiveTab,
      title: 'Calculus & Multivariable Studio',
      tag: 'CORE',
      tagColor: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
      description: 'Symbolic derivatives, definite & improper integrals, limits, Taylor series, and 3D vector fields.',
      icon: Sigma,
      accent: 'text-amber-400',
      borderHover: 'hover:border-amber-500/50',
      gradient: 'from-amber-500/10 to-transparent',
    },
    {
      id: 'matrix' as ActiveTab,
      title: 'Linear Algebra & Matrices',
      tag: 'CORE',
      tagColor: 'border-pink-500/30 bg-pink-500/10 text-pink-400',
      description: 'Matrix determinants, inverses, eigenvalues, eigenvectors, and Gaussian elimination tableau.',
      icon: Grid3X3,
      accent: 'text-pink-400',
      borderHover: 'hover:border-pink-500/50',
      gradient: 'from-pink-500/10 to-transparent',
    },
    {
      id: 'stats' as ActiveTab,
      title: 'Statistics & Probability',
      tag: 'CORE',
      tagColor: 'border-blue-500/30 bg-blue-500/10 text-blue-400',
      description: 'Distributions (Normal, Binomial, Poisson), linear regression, ANOVA, and hypothesis testing.',
      icon: BarChart2,
      accent: 'text-blue-400',
      borderHover: 'hover:border-blue-500/50',
      gradient: 'from-blue-500/10 to-transparent',
    },
  ];

  const QUICK_STARTERS = [
    {
      title: 'Complex Roots: z³ = -8',
      desc: 'Visualize 3 symmetric roots on Argand circle',
      tab: 'complex' as ActiveTab,
    },
    {
      title: 'Orthogonal Projection: (4, 3) on (5, 1)',
      desc: 'Interactive 2D vector projection canvas',
      tab: 'projection' as ActiveTab,
    },
    {
      title: 'Polynomial Division: (x³-4x²+5x-2) ÷ (x-2)',
      desc: 'Inspect Q(x) and R(x) tableau',
      tab: 'cas' as ActiveTab,
    },
    {
      title: 'Ask Photo Question',
      desc: 'Upload or snap handwritten math problem',
      tab: 'ai-assistant' as ActiveTab,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-8 space-y-8">
      {/* Hero Banner */}
      <div
        className={`relative overflow-hidden rounded-3xl border p-6 sm:p-10 transition-all duration-200 ${
          isLight
            ? 'border-slate-200/90 bg-white/95 text-slate-800 shadow-xl shadow-slate-200/60'
            : 'border-slate-800 bg-gradient-to-b from-slate-900 via-slate-900/90 to-slate-950 text-white shadow-2xl'
        }`}
      >
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="max-w-2xl space-y-4">
            <div
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold ${
                isLight
                  ? 'border border-blue-200 bg-blue-50 text-blue-700'
                  : 'border border-indigo-500/30 bg-indigo-500/10 text-indigo-300'
              }`}
            >
              <Sparkles className={`h-3.5 w-3.5 ${isLight ? 'text-blue-600' : 'text-indigo-400'}`} />
              <span>Next-Gen Mathematical Computing Platform</span>
            </div>

            <h1
              className={`font-display text-2xl sm:text-4xl font-extrabold tracking-tight sm:leading-tight ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}
            >
              Advanced Computer Algebra, Dynamic Geometry & AI Math Studio
            </h1>

            <p className={`text-sm sm:text-base leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
              Solve complex equations, visualize orthogonal projections in 2D/3D, perform polynomial long division with exact quotients & remainders, and get instant photo-assisted AI derivations.
            </p>

            {/* Quick Input Bar */}
            <form onSubmit={handleQuickEval} className="pt-2 flex flex-col sm:flex-row gap-2 max-w-xl">
              <div className="relative flex-1">
                <input
                  id="home-quick-eval-input"
                  type="text"
                  value={quickInput}
                  onChange={e => setQuickInput(e.target.value)}
                  placeholder="Quick calculate (e.g. sqrt(144) * sin(pi/3), 2^10)..."
                  className={`w-full rounded-xl border px-4 py-3 text-sm focus:outline-hidden font-mono ${
                    isLight
                      ? 'border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400 focus:border-blue-500'
                      : 'border-slate-800 bg-slate-950 text-slate-100 placeholder-slate-500 focus:border-indigo-500'
                  }`}
                />
              </div>
              <button
                type="submit"
                className={`rounded-xl px-5 py-3 text-xs font-bold text-white shadow-md active:scale-95 transition ${
                  isLight
                    ? 'bg-blue-600 hover:bg-blue-500 shadow-blue-600/25'
                    : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/30'
                }`}
              >
                Evaluate
              </button>
            </form>

            {quickResult && (
              <div
                className={`rounded-xl border p-3 text-xs font-mono ${
                  isLight
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-emerald-500/30 bg-emerald-950/20 text-emerald-400'
                }`}
              >
                = {quickResult}
              </div>
            )}
          </div>

          {/* Featured Brand Logo */}
          <div className="hidden md:flex flex-col items-center justify-center shrink-0">
            <div className="relative group">
              <div className={`absolute -inset-1.5 rounded-3xl opacity-40 blur-xl group-hover:opacity-75 transition duration-500 ${
                isLight ? 'bg-gradient-to-r from-blue-400 to-indigo-400 opacity-20' : 'bg-gradient-to-r from-cyan-500 via-indigo-500 to-purple-600'
              }`} />
              <img
                src="/src/assets/images/advanced_maths_logo_1790918655644.jpg"
                alt="GenMath Logo"
                className={`relative h-32 w-32 lg:h-40 lg:w-40 rounded-2xl object-cover shadow-xl border ${
                  isLight ? 'border-slate-200 shadow-slate-300/40' : 'border-cyan-500/30 shadow-2xl'
                }`}
                referrerPolicy="no-referrer"
              />
            </div>
            <span className={`mt-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider ${
              isLight ? 'text-blue-600' : 'text-cyan-400'
            }`}>
              Advanced Maths
            </span>
          </div>
        </div>
      </div>

      {/* Quick Launch Starters */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            <Lightbulb className="h-4 w-4 text-amber-500" />
            <span>Quick Launch Activities</span>
          </div>
          <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>Jump directly into computation</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {QUICK_STARTERS.map((item, idx) => (
            <div
              key={idx}
              onClick={() => onNavigate(item.tab)}
              className={`group cursor-pointer rounded-2xl border p-4 transition flex flex-col justify-between ${
                isLight
                  ? 'border-slate-200/90 bg-white hover:border-blue-400 hover:bg-slate-50 text-slate-800 shadow-xs'
                  : 'border-slate-800 bg-slate-900/50 hover:border-indigo-500/50 hover:bg-slate-900 text-slate-200'
              }`}
            >
              <div>
                <div className={`font-semibold text-sm transition ${
                  isLight ? 'text-slate-900 group-hover:text-blue-600' : 'text-slate-200 group-hover:text-indigo-300'
                }`}>
                  {item.title}
                </div>
                <div className={`text-xs mt-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  {item.desc}
                </div>
              </div>
              <div className={`flex items-center gap-1 text-xs font-semibold mt-3 group-hover:translate-x-1 transition-transform ${
                isLight ? 'text-blue-600' : 'text-indigo-400'
              }`}>
                <span>Open Tool</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Feature Navigation Modules Grid */}
      <div className="space-y-4">
        <div className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
          Core Mathematical Suites
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURE_MODULES.map(mod => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.id}
                onClick={() => onNavigate(mod.id)}
                className={`group cursor-pointer rounded-2xl border p-5 transition flex flex-col justify-between ${
                  isLight
                    ? 'border-slate-200/90 bg-white hover:border-blue-400 hover:shadow-md text-slate-800 shadow-xs'
                    : `border-slate-800 bg-gradient-to-b ${mod.gradient} bg-slate-900/50 ${mod.borderHover}`
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className={`p-2 rounded-xl ${isLight ? 'bg-slate-100 text-slate-700' : 'bg-slate-800/80 ' + mod.accent}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${mod.tagColor}`}>
                      {mod.tag}
                    </span>
                  </div>

                  <div>
                    <h3 className={`text-sm font-bold transition ${isLight ? 'text-slate-900 group-hover:text-blue-600' : 'text-slate-100 group-hover:text-white'}`}>
                      {mod.title}
                    </h3>
                    <p className={`text-xs mt-1 leading-relaxed ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      {mod.description}
                    </p>
                  </div>
                </div>

                <div className={`mt-4 flex items-center justify-between border-t pt-3 text-xs font-medium ${
                  isLight
                    ? 'border-slate-100 text-slate-500 group-hover:text-slate-800'
                    : 'border-slate-800/60 text-slate-400 group-hover:text-slate-200'
                }`}>
                  <span>Explore Suite</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent History Section */}
      {recentHistory.length > 0 && (
        <div className={`rounded-2xl border p-5 space-y-4 ${
          isLight ? 'border-slate-200/90 bg-white shadow-xs' : 'border-slate-800 bg-slate-900/40'
        }`}>
          <div className={`flex items-center justify-between border-b pb-3 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
            <div className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              <History className={`h-4 w-4 ${isLight ? 'text-blue-600' : 'text-indigo-400'}`} />
              <span>Recent Computations</span>
            </div>
            <span className={`text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
              {recentHistory.length} items logged
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentHistory.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className={`rounded-xl border p-3 text-xs space-y-1.5 flex flex-col justify-between ${
                  isLight
                    ? 'border-slate-200 bg-slate-50 hover:bg-white text-slate-800 shadow-xs'
                    : 'border-slate-800 bg-slate-950/70 text-slate-200'
                }`}
              >
                <div>
                  <div className={`font-mono truncate font-medium ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>
                    {item.expression}
                  </div>
                  <div className={`font-mono font-bold truncate mt-0.5 ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`}>
                    = {item.result}
                  </div>
                </div>
                {item.steps && item.steps.length > 0 && (
                  <button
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
                      isLight ? 'text-blue-600 hover:text-blue-700' : 'text-indigo-400 hover:text-indigo-300'
                    }`}
                  >
                    View Steps &rarr;
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
