import React from 'react';
import { ActiveTab } from '../types/math';
import { useTheme } from '../context/ThemeContext';

interface FooterProps {
  onNavigate: (tab: ActiveTab, slug?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { isLight } = useTheme();

  const linkClass = isLight
    ? 'text-slate-600 hover:text-blue-700 transition-colors'
    : 'text-slate-400 hover:text-sky-300 transition-colors';

  const headingClass = isLight
    ? 'text-xs font-semibold text-slate-900'
    : 'text-xs font-semibold text-slate-100';

  return (
    <footer
      className={`mt-auto border-t transition-colors ${
        isLight
          ? 'border-slate-200/90 bg-white/80 text-slate-600'
          : 'border-white/[0.08] bg-[#040712] text-slate-400'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
          <div className="col-span-2 sm:col-span-1 space-y-3">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2.5 text-left"
            >
              <img
                src="/src/assets/images/advanced_maths_logo_1790918655644.jpg"
                alt="GenMath"
                className={`h-7 w-7 rounded-full object-cover border ${
                  isLight ? 'border-slate-200' : 'border-white/15'
                }`}
                referrerPolicy="no-referrer"
              />
              <span className={`font-display text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                GenMath
              </span>
            </button>
            <p className="text-xs leading-relaxed max-w-xs">
              Interactive mathematics studio and step-by-step reference library covering algebra, calculus, geometry, linear algebra, and statistics.
            </p>
          </div>

          <div className="space-y-3">
            <div className={headingClass}>Workspaces</div>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="/calculator"
                  onClick={e => {
                    e.preventDefault();
                    onNavigate('calculator');
                  }}
                  className={linkClass}
                >
                  Scientific Calculator
                </a>
              </li>
              <li>
                <a
                  href="/graph"
                  onClick={e => {
                    e.preventDefault();
                    onNavigate('graph');
                  }}
                  className={linkClass}
                >
                  2D &amp; 3D Grapher
                </a>
              </li>
              <li>
                <a
                  href="/calculus"
                  onClick={e => {
                    e.preventDefault();
                    onNavigate('calculus');
                  }}
                  className={linkClass}
                >
                  Calculus Studio
                </a>
              </li>
              <li>
                <a
                  href="/cas"
                  onClick={e => {
                    e.preventDefault();
                    onNavigate('cas');
                  }}
                  className={linkClass}
                >
                  Symbolic CAS
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <div className={headingClass}>Math Guides</div>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="/guides"
                  onClick={e => {
                    e.preventDefault();
                    onNavigate('guides');
                  }}
                  className={linkClass}
                >
                  All Tutorials
                </a>
              </li>
              <li>
                <a
                  href="/guides/polynomial-long-division"
                  onClick={e => {
                    e.preventDefault();
                    onNavigate('guides', 'polynomial-long-division');
                  }}
                  className={linkClass}
                >
                  Polynomial Division
                </a>
              </li>
              <li>
                <a
                  href="/guides/orthogonal-projections"
                  onClick={e => {
                    e.preventDefault();
                    onNavigate('guides', 'orthogonal-projections');
                  }}
                  className={linkClass}
                >
                  Orthogonal Projections
                </a>
              </li>
              <li>
                <a
                  href="/guides/calculus-essentials"
                  onClick={e => {
                    e.preventDefault();
                    onNavigate('guides', 'calculus-essentials');
                  }}
                  className={linkClass}
                >
                  Calculus Essentials
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <div className={headingClass}>Site &amp; Policies</div>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="/about"
                  onClick={e => {
                    e.preventDefault();
                    onNavigate('about');
                  }}
                  className={linkClass}
                >
                  About
                </a>
              </li>
              <li>
                <a
                  href="/contact"
                  onClick={e => {
                    e.preventDefault();
                    onNavigate('contact');
                  }}
                  className={linkClass}
                >
                  Contact
                </a>
              </li>
              <li>
                <a
                  href="/privacy"
                  onClick={e => {
                    e.preventDefault();
                    onNavigate('privacy');
                  }}
                  className={linkClass}
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  href="/terms"
                  onClick={e => {
                    e.preventDefault();
                    onNavigate('terms');
                  }}
                  className={linkClass}
                >
                  Terms of Service
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div
          className={`mt-10 pt-6 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] ${
            isLight ? 'border-slate-200/80 text-slate-500' : 'border-white/[0.06] text-slate-500'
          }`}
        >
          <span>© 2026 GenMath. Educational Mathematics Platform.</span>
          <span>Guides · Calculators · Symbolic Reasoning</span>
        </div>
      </div>
    </footer>
  );
};
