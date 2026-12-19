import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Search,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { ActiveTab } from '../types/math';
import {
  MATH_GUIDES,
  GUIDE_CATEGORIES,
  GuideCategory,
  MathGuide,
} from '../data/mathGuides';
import { MathView } from './MathView';
import { useTheme } from '../context/ThemeContext';

interface GuidesTabProps {
  selectedSlug: string | null;
  onSelectGuide: (slug: string | null) => void;
  onNavigateTab: (tab: ActiveTab) => void;
}

export const GuidesTab: React.FC<GuidesTabProps> = ({
  selectedSlug,
  onSelectGuide,
  onNavigateTab,
}) => {
  const { isLight } = useTheme();
  const [category, setCategory] = useState<'All' | GuideCategory>('All');
  const [query, setQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const activeGuide: MathGuide | undefined = useMemo(
    () => (selectedSlug ? MATH_GUIDES.find(g => g.slug === selectedSlug) : undefined),
    [selectedSlug]
  );

  const filteredGuides = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MATH_GUIDES.filter(g => {
      const matchesCat = category === 'All' || g.category === category;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const relatedGuides = useMemo(() => {
    if (!activeGuide) return [];
    return MATH_GUIDES.filter(g => g.slug !== activeGuide.slug)
      .sort((a, b) => (a.category === activeGuide.category ? -1 : b.category === activeGuide.category ? 1 : 0))
      .slice(0, 3);
  }, [activeGuide]);

  // Article Reader View
  if (activeGuide) {
    return (
      <article className="mx-auto w-full max-w-4xl px-4 sm:px-6 py-10 sm:py-14 space-y-10">
        {/* Back Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setOpenFaq(0);
              onSelectGuide(null);
            }}
            className={`inline-flex items-center gap-2 text-xs font-semibold transition ${
              isLight ? 'text-slate-600 hover:text-blue-700' : 'text-slate-400 hover:text-sky-300'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to All Math Guides</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab(activeGuide.targetTab)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition whitespace-nowrap ${
              isLight
                ? 'bg-blue-600 text-white hover:bg-blue-500'
                : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
            }`}
          >
            <span>{activeGuide.targetTabLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Article Header */}
        <header className={`space-y-4 border-b pb-8 ${isLight ? 'border-slate-200' : 'border-white/[0.08]'}`}>
          <div className={`flex flex-wrap items-center gap-2 text-xs font-medium ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
            <span className={isLight ? 'text-blue-700 font-semibold' : 'text-sky-300 font-semibold'}>
              {activeGuide.category}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeGuide.level}</span>
            <span aria-hidden="true">·</span>
            <span>{activeGuide.readTime}</span>
            <span aria-hidden="true">·</span>
            <span>Updated {activeGuide.updated}</span>
          </div>

          <h1
            className={`font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-balance ${
              isLight ? 'text-slate-900' : 'text-white'
            }`}
          >
            {activeGuide.title}
          </h1>

          <p className={`text-base leading-relaxed max-w-2xl ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
            {activeGuide.summary}
          </p>
        </header>

        {/* Introduction Prose */}
        <section className="space-y-4">
          {activeGuide.intro.map((para, i) => (
            <p
              key={i}
              className={`text-[15px] sm:text-base leading-relaxed max-w-[72ch] ${
                isLight ? 'text-slate-700' : 'text-slate-300'
              }`}
            >
              {para}
            </p>
          ))}
        </section>

        {/* Key Formula Highlight */}
        <section
          className={`rounded-2xl border p-6 text-center space-y-2 ${
            isLight
              ? 'border-blue-200/80 bg-blue-50/50'
              : 'border-sky-400/20 bg-sky-500/[0.06]'
          }`}
        >
          <div className={`text-xs font-semibold tracking-wide ${isLight ? 'text-blue-700' : 'text-sky-300'}`}>
            {activeGuide.keyFormulaLabel}
          </div>
          <div className="overflow-x-auto py-2">
            <MathView math={activeGuide.keyFormula} displayMode className={isLight ? 'text-slate-900' : 'text-white'} />
          </div>
        </section>

        {/* Main Educational Sections */}
        <div className="space-y-8">
          {activeGuide.sections.map((sec, idx) => (
            <section key={idx} className="space-y-3">
              <h2
                className={`font-display text-xl sm:text-2xl font-bold tracking-tight ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                {sec.heading}
              </h2>
              {sec.paragraphs.map((p, pIdx) => (
                <p
                  key={pIdx}
                  className={`text-[15px] leading-relaxed max-w-[72ch] ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}
                >
                  {p}
                </p>
              ))}
              {sec.formula && (
                <div
                  className={`mt-4 rounded-xl border p-4 sm:p-5 overflow-x-auto ${
                    isLight
                      ? 'border-slate-200 bg-white'
                      : 'border-white/[0.08] bg-white/[0.03]'
                  }`}
                >
                  <div className="text-center">
                    <MathView math={sec.formula} displayMode className={isLight ? 'text-slate-900' : 'text-slate-100'} />
                  </div>
                  {sec.formulaCaption && (
                    <p className={`mt-2 text-center text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      {sec.formulaCaption}
                    </p>
                  )}
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Worked Example */}
        <section
          className={`rounded-3xl border p-6 sm:p-8 space-y-6 ${
            isLight
              ? 'border-slate-200 bg-white shadow-xs'
              : 'border-white/[0.1] bg-[#0a1021]/90'
          }`}
        >
          <div className="space-y-2">
            <div className={`text-xs font-semibold tracking-wide ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`}>
              Worked Example
            </div>
            <h2 className={`font-display text-xl font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
              {activeGuide.workedExample.problemText}
            </h2>
            <div className="pt-2 overflow-x-auto">
              <MathView math={activeGuide.workedExample.problemLatex} displayMode className={isLight ? 'text-slate-900' : 'text-white'} />
            </div>
          </div>

          <div className="space-y-4">
            {activeGuide.workedExample.steps.map((step, i) => (
              <div
                key={i}
                className={`rounded-xl border p-4 space-y-2 ${
                  isLight
                    ? 'border-slate-200/80 bg-slate-50/70'
                    : 'border-white/[0.07] bg-white/[0.02]'
                }`}
              >
                <div className={`text-xs font-semibold ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
                  Step {i + 1}. {step.title}
                </div>
                <div className="overflow-x-auto py-1">
                  <MathView math={step.latex} displayMode className={`text-sm ${isLight ? 'text-blue-900' : 'text-sky-200'}`} />
                </div>
                <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  {step.explanation}
                </p>
              </div>
            ))}
          </div>

          <div
            className={`flex items-start gap-2.5 rounded-xl border p-4 text-sm ${
              isLight
                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                : 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
            <p className="leading-relaxed">{activeGuide.workedExample.conclusion}</p>
          </div>
        </section>

        {/* Common Pitfalls */}
        <section className="space-y-4">
          <h2 className={`font-display text-xl font-bold flex items-center gap-2 ${isLight ? 'text-slate-900' : 'text-white'}`}>
            <AlertTriangle className={`h-5 w-5 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />
            <span>Common Mistakes to Avoid</span>
          </h2>
          <ul className="space-y-2.5">
            {activeGuide.pitfalls.map((pit, idx) => (
              <li
                key={idx}
                className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${
                  isLight
                    ? 'border-amber-200/80 bg-amber-50/50 text-slate-700'
                    : 'border-amber-400/20 bg-amber-500/[0.05] text-slate-300'
                }`}
              >
                {pit}
              </li>
            ))}
          </ul>
        </section>

        {/* FAQ Accordion */}
        <section className="space-y-4">
          <h2 className={`font-display text-xl font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
            Frequently Asked Questions
          </h2>
          <div className="space-y-2.5">
            {activeGuide.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className={`rounded-xl border transition-colors ${
                    isLight
                      ? 'border-slate-200 bg-white'
                      : 'border-white/[0.08] bg-white/[0.02]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold"
                  >
                    <span className={isLight ? 'text-slate-900' : 'text-slate-100'}>{faq.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''} ${
                        isLight ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <p className={`px-5 pb-4 text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                          {faq.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        {/* Practice Callout */}
        <section
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-6 ${
            isLight
              ? 'border-slate-200 bg-slate-50'
              : 'border-white/[0.1] bg-white/[0.03]'
          }`}
        >
          <div className="space-y-1">
            <h3 className={`font-display text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
              Try these formulas interactively
            </h3>
            <p className={`text-xs sm:text-sm ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              Test your own expressions and inspect step-by-step derivations inside GenMath.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab(activeGuide.targetTab)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              isLight
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-white text-slate-950 hover:bg-slate-200'
            }`}
          >
            <span>{activeGuide.targetTabLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>

        {/* Related Guides */}
        <section className={`pt-6 border-t space-y-4 ${isLight ? 'border-slate-200' : 'border-white/[0.08]'}`}>
          <h3 className={`font-display text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
            Continue Reading
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {relatedGuides.map(g => (
              <button
                key={g.slug}
                type="button"
                onClick={() => {
                  setOpenFaq(0);
                  onSelectGuide(g.slug);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`text-left rounded-2xl border p-4 space-y-2 transition hover:-translate-y-0.5 ${
                  isLight
                    ? 'border-slate-200 bg-white hover:border-blue-400'
                    : 'border-white/[0.08] bg-white/[0.02] hover:border-white/[0.2]'
                }`}
              >
                <div className={`text-[11px] font-medium ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  {g.category} · {g.readTime}
                </div>
                <div className={`font-display text-sm font-semibold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  {g.shortTitle}
                </div>
              </button>
            ))}
          </div>
        </section>
      </article>
    );
  }

  // Guides Directory Index View
  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-10 sm:py-16 space-y-10">
      <header className="space-y-4 max-w-3xl">
        <div className={`flex items-center gap-2 text-xs font-semibold tracking-wide ${isLight ? 'text-blue-700' : 'text-sky-300'}`}>
          <BookOpen className="h-4 w-4" />
          <span>Mathematics Reference Library</span>
        </div>
        <h1
          className={`font-display text-3xl sm:text-5xl font-bold tracking-tight leading-tight text-balance ${
            isLight ? 'text-slate-900' : 'text-white'
          }`}
        >
          Clear, step-by-step{' '}
          <span className={`font-serif-accent italic font-normal ${isLight ? 'text-blue-700' : 'text-sky-300'}`}>
            math guides
          </span>
          .
        </h1>
        <p className={`text-sm sm:text-base leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
          Original tutorials covering polynomial division, orthogonal projections, complex roots, calculus, matrices, numerical root finding, and statistics—each paired with worked examples and interactive tools.
        </p>
      </header>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          className={`inline-flex items-center gap-1 rounded-full border p-1 overflow-x-auto max-w-full scrollbar-none ${
            isLight ? 'border-slate-200 bg-white' : 'border-white/[0.1] bg-[#0b1224]/85'
          }`}
        >
          {GUIDE_CATEGORIES.map(cat => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition whitespace-nowrap shrink-0 ${
                  active
                    ? isLight
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-950 font-semibold'
                    : isLight
                      ? 'text-slate-600 hover:text-slate-900'
                      : 'text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 ${isLight ? 'text-slate-400' : 'text-slate-500'}`} />
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search guides..."
            className={`w-full rounded-full border pl-10 pr-4 py-2 text-xs focus:outline-hidden ${
              isLight
                ? 'border-slate-200 bg-white text-slate-900 placeholder-slate-400 focus:border-blue-400'
                : 'border-white/[0.1] bg-white/[0.04] text-slate-100 placeholder-slate-500 focus:border-sky-400/50'
            }`}
          />
        </div>
      </div>

      {/* Guides Grid */}
      {filteredGuides.length === 0 ? (
        <div
          className={`rounded-2xl border p-10 text-center space-y-3 ${
            isLight ? 'border-slate-200 bg-white' : 'border-white/[0.08] bg-white/[0.02]'
          }`}
        >
          <p className={`text-sm ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            No guides match "{query}".
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
            }}
            className={`text-xs font-semibold ${isLight ? 'text-blue-600 hover:underline' : 'text-sky-400 hover:underline'}`}
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredGuides.map(guide => (
            <button
              key={guide.slug}
              type="button"
              onClick={() => {
                setOpenFaq(0);
                onSelectGuide(guide.slug);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`group text-left rounded-2xl border p-6 flex flex-col justify-between gap-5 transition-all duration-200 hover:-translate-y-0.5 ${
                isLight
                  ? 'border-slate-200/90 bg-white hover:border-blue-400 hover:shadow-md'
                  : 'border-white/[0.08] bg-[#0a1021]/80 hover:border-white/[0.2] hover:bg-[#0e162c]/95'
              }`}
            >
              <div className="space-y-3">
                <div className={`flex flex-wrap items-center gap-2 text-[11px] font-medium ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  <span className={isLight ? 'text-blue-700 font-semibold' : 'text-sky-300 font-semibold'}>
                    {guide.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{guide.level}</span>
                  <span aria-hidden="true">·</span>
                  <span>{guide.readTime}</span>
                </div>

                <h2
                  className={`font-display text-lg font-bold tracking-tight transition-colors ${
                    isLight
                      ? 'text-slate-900 group-hover:text-blue-700'
                      : 'text-white group-hover:text-sky-200'
                  }`}
                >
                  {guide.title}
                </h2>

                <p className={`text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  {guide.summary}
                </p>
              </div>

              <div
                className={`pt-4 border-t flex items-center justify-between text-xs font-semibold ${
                  isLight
                    ? 'border-slate-100 text-blue-700'
                    : 'border-white/[0.06] text-sky-300'
                }`}
              >
                <span>Read Tutorial & Worked Example</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
