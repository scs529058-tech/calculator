import React, { useState, useEffect } from 'react';
import { RefreshCw, Cpu, CheckCircle2, Calculator, Layers, Binary } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export type ComputationVariant = 'matrix' | 'calculus' | 'table' | 'formula' | 'general';

interface ComputationProgressProps {
  title?: string;
  message?: string;
  variant?: ComputationVariant;
  compact?: boolean;
}

export const ComputationProgress: React.FC<ComputationProgressProps> = ({
  title = 'Computing Mathematical Algorithm',
  message = 'Executing numerical calculations & transformations...',
  variant = 'general',
  compact = false,
}) => {
  const { isLight } = useTheme();
  const [dots, setDots] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => (prev.length >= 3 ? '' : prev + '.'));
    }, 300);
    return () => clearInterval(interval);
  }, []);

  if (compact) {
    return (
      <div className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
        isLight ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-indigo-500/30 bg-indigo-950/20 text-indigo-200'
      }`}>
        <RefreshCw className={`h-3.5 w-3.5 animate-spin shrink-0 ${isLight ? 'text-blue-600' : 'text-indigo-400'}`} />
        <span>{message}{dots}</span>
      </div>
    );
  }

  return (
    <div className={`space-y-4 rounded-2xl border p-5 shadow-lg backdrop-blur-xs transition-colors ${
      isLight
        ? 'border-blue-200 bg-white/95 text-slate-800 shadow-blue-500/5'
        : 'border-indigo-500/30 bg-slate-950/90 text-slate-100 shadow-indigo-950/20'
    }`}>
      {/* Header with animated indicator */}
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${
        isLight ? 'border-slate-200' : 'border-slate-800'
      }`}>
        <div className="flex items-center gap-2.5">
          <div className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
            isLight
              ? 'bg-blue-50 border-blue-200 text-blue-600'
              : 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
          }`}>
            <RefreshCw className={`h-4 w-4 animate-spin ${isLight ? 'text-blue-600' : 'text-indigo-400'}`} />
          </div>
          <div>
            <h4 className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-slate-900' : 'text-slate-200'}`}>
              {title}
            </h4>
            <p className={`text-[11px] font-mono ${isLight ? 'text-blue-700' : 'text-indigo-300'}`}>
              {message}{dots}
            </p>
          </div>
        </div>

        <div className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-mono ${
          isLight
            ? 'border-slate-200 bg-slate-100 text-slate-600'
            : 'border-slate-800 bg-slate-900 text-slate-400'
        }`}>
          <Cpu className={`h-3 w-3 animate-pulse ${isLight ? 'text-blue-600' : 'text-cyan-400'}`} />
          <span>GenMath Engine</span>
        </div>
      </div>

      {/* Glowing Progress Track */}
      <div className={`relative h-1.5 w-full overflow-hidden rounded-full ${isLight ? 'bg-slate-200' : 'bg-slate-900'}`}>
        <div className="h-full w-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-indigo-500 animate-shimmer" />
      </div>

      {/* Variant-Specific Skeleton Previews */}
      {variant === 'matrix' && (
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-center py-4">
            <div className="flex items-center gap-2">
              <span className="text-3xl font-light text-slate-600">[</span>
              <div className="grid grid-cols-3 gap-2">
                {[...Array(9)].map((_, i) => (
                  <div
                    key={i}
                    className="h-8 w-14 rounded-md border border-slate-800 bg-slate-900/80 flex items-center justify-center animate-pulse"
                  >
                    <div className="h-2.5 w-6 rounded bg-slate-700/60" />
                  </div>
                ))}
              </div>
              <span className="text-3xl font-light text-slate-600">]</span>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-slate-800/80 pt-2 text-[11px] text-slate-400">
            <div className="h-3 w-28 rounded bg-slate-800 animate-pulse" />
            <div className="h-3 w-20 rounded bg-slate-800/60 animate-pulse" />
          </div>
        </div>
      )}

      {variant === 'table' && (
        <div className="space-y-2 pt-1">
          {/* Table Header Skeleton */}
          <div className="grid grid-cols-4 gap-2 border-b border-slate-800 pb-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-3 w-16 rounded bg-slate-800 animate-pulse" />
            ))}
          </div>
          {/* Table Rows Skeleton */}
          {[...Array(3)].map((_, rowIdx) => (
            <div key={rowIdx} className="grid grid-cols-4 gap-2 py-1.5">
              <div className="h-3 w-8 rounded bg-slate-800/80 animate-pulse" />
              <div className="h-3 w-20 rounded bg-indigo-950/60 border border-indigo-500/20 animate-pulse" />
              <div className="h-3 w-16 rounded bg-emerald-950/40 border border-emerald-500/20 animate-pulse" />
              <div className="h-3 w-14 rounded bg-slate-800/60 animate-pulse" />
            </div>
          ))}
        </div>
      )}

      {variant === 'calculus' && (
        <div className="space-y-3 pt-1">
          {/* Formula Skeleton */}
          <div className="flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900/60 py-4">
            <div className="flex items-center gap-3">
              <div className="h-5 w-8 rounded bg-indigo-500/30 animate-pulse" />
              <div className="h-6 w-36 rounded-lg bg-slate-800 animate-pulse" />
              <div className="h-4 w-4 rounded-full bg-cyan-500/30 animate-pulse" />
            </div>
          </div>
          {/* Derivation Steps Skeleton */}
          <div className="space-y-2">
            {[1, 2].map(s => (
              <div
                key={s}
                className="flex items-center gap-3 rounded-lg border border-slate-800/60 bg-slate-900/30 p-2.5"
              >
                <div className="h-5 w-5 rounded-full bg-slate-800 animate-pulse shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-40 rounded bg-slate-800 animate-pulse" />
                  <div className="h-2.5 w-28 rounded bg-slate-800/60 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {variant === 'formula' && (
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="h-7 w-48 rounded-lg bg-indigo-950/50 border border-indigo-500/20 animate-pulse" />
          </div>
          <div className="flex items-center justify-between px-1">
            <div className="h-3 w-32 rounded bg-slate-800 animate-pulse" />
            <div className="h-3 w-16 rounded bg-slate-800/60 animate-pulse" />
          </div>
        </div>
      )}

      {variant === 'general' && (
        <div className="space-y-2 pt-1">
          <div className="h-10 w-full rounded-xl border border-slate-800 bg-slate-900/60 animate-pulse" />
          <div className="h-6 w-3/4 rounded-lg bg-slate-900/40 animate-pulse" />
        </div>
      )}
    </div>
  );
};
