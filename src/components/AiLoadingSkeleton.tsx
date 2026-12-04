import React, { useState, useEffect } from 'react';
import { Sparkles, Cpu, Clock, RefreshCw, CheckCircle2 } from 'lucide-react';
import { AssistantMode } from './AiAssistantTab';
import { useTheme } from '../context/ThemeContext';

interface AiLoadingSkeletonProps {
  mode?: AssistantMode;
  topic?: string;
  userPrompt?: string;
}

const COMPUTATION_STAGES = [
  {
    stage: 1,
    title: 'Decomposing mathematical problem',
    desc: 'Parsing mathematical notation, constraints, and variables',
    progress: 25,
  },
  {
    stage: 2,
    title: 'Applying mathematical theorems',
    desc: 'Executing algebraic identities, calculus rules, and solver logic',
    progress: 55,
  },
  {
    stage: 3,
    title: 'Generating step-by-step derivation',
    desc: 'Structuring rigorous intermediate mathematical steps & explanations',
    progress: 80,
  },
  {
    stage: 4,
    title: 'Verifying & rendering LaTeX proof',
    desc: 'Formatting KaTeX expressions and finalizing solution',
    progress: 95,
  },
];

export const AiLoadingSkeleton: React.FC<AiLoadingSkeletonProps> = ({
  mode = 'solve',
  topic = 'General Mathematics',
  userPrompt,
}) => {
  const { isLight } = useTheme();
  const [currentStageIdx, setCurrentStageIdx] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Timer for elapsed seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds(prev => +(prev + 0.1).toFixed(1));
    }, 100);
    return () => clearInterval(timer);
  }, []);

  // Stage advancement simulation
  useEffect(() => {
    const stage1 = setTimeout(() => setCurrentStageIdx(1), 900);
    const stage2 = setTimeout(() => setCurrentStageIdx(2), 2200);
    const stage3 = setTimeout(() => setCurrentStageIdx(3), 4000);

    return () => {
      clearTimeout(stage1);
      clearTimeout(stage2);
      clearTimeout(stage3);
    };
  }, []);

  const activeStage = COMPUTATION_STAGES[currentStageIdx];
  const progressPercent = activeStage.progress;

  const modeBadge = {
    solve: {
      label: 'Full Solver',
      color: isLight ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-indigo-600/30 text-indigo-300 border-indigo-500/40',
    },
    hint: {
      label: 'Guided Hints',
      color: isLight ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-amber-600/30 text-amber-300 border-amber-500/40',
    },
    concept: {
      label: 'Concept & Proof',
      color: isLight ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-emerald-600/30 text-emerald-300 border-emerald-500/40',
    },
    practice: {
      label: 'Practice Generator',
      color: isLight ? 'bg-cyan-50 text-cyan-700 border-cyan-200' : 'bg-cyan-600/30 text-cyan-300 border-cyan-500/40',
    },
  }[mode] || {
    label: 'AI Solver',
    color: isLight ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-indigo-600/30 text-indigo-300 border-indigo-500/40',
  };

  return (
    <div
      id="ai-computation-skeleton"
      className={`flex flex-col gap-3 rounded-2xl border p-4 sm:p-5 shadow-xl backdrop-blur-md transition-all animate-in fade-in duration-300 ${
        isLight
          ? 'border-blue-200 bg-white/95 text-slate-800 shadow-blue-500/5'
          : 'border-indigo-500/30 bg-slate-900/90 text-slate-100 shadow-indigo-950/20'
      }`}
    >
      {/* Header status bar */}
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${
        isLight ? 'border-slate-200' : 'border-slate-800'
      }`}>
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-cyan-500 text-white shadow-md shadow-indigo-500/25">
            <Sparkles className="h-4 w-4 animate-spin text-white" />
            <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyan-500"></span>
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-bold flex items-center gap-1.5 ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
                <Cpu className={`h-3.5 w-3.5 ${isLight ? 'text-blue-600' : 'text-indigo-400'}`} />
                <span>Gemini Math Engine</span>
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${modeBadge.color}`}
              >
                {modeBadge.label}
              </span>
            </div>
            <span className={`text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              Topic: {topic}
            </span>
          </div>
        </div>

        {/* Live Elapsed Computation Time */}
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 ${
            isLight
              ? 'border-slate-200 bg-slate-100 text-blue-700'
              : 'border-slate-800 bg-slate-950/80 text-indigo-300'
          }`}>
            <Clock className={`h-3 w-3 animate-pulse ${isLight ? 'text-blue-600' : 'text-indigo-400'}`} />
            <span>{elapsedSeconds.toFixed(1)}s elapsed</span>
          </span>
        </div>
      </div>

      {/* Dynamic Progress Bar & Computation Stages */}
      <div className={`space-y-2 rounded-xl border p-3 ${
        isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-800/80 bg-slate-950/60'
      }`}>
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <RefreshCw className={`h-3.5 w-3.5 animate-spin ${isLight ? 'text-blue-600' : 'text-indigo-400'}`} />
            <span className={`font-semibold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
              {activeStage.title}...
            </span>
          </div>
          <span className="font-mono text-xs font-bold text-indigo-400">
            {progressPercent}%
          </span>
        </div>

        {/* Shimmering Progress Bar */}
        <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400 transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
        </div>

        <p className="text-[11px] text-slate-400 italic">
          {activeStage.desc}
        </p>

        {/* Stage Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
          {COMPUTATION_STAGES.map((stg, i) => {
            const isCompleted = i < currentStageIdx;
            const isCurrent = i === currentStageIdx;
            return (
              <div
                key={stg.stage}
                className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] transition ${
                  isCompleted
                    ? 'border border-emerald-500/30 bg-emerald-950/20 text-emerald-300'
                    : isCurrent
                    ? 'border border-indigo-500/40 bg-indigo-950/40 text-indigo-200 font-semibold'
                    : 'border border-slate-800 bg-slate-900/40 text-slate-500'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-3 w-3 text-emerald-400 shrink-0" />
                ) : (
                  <span
                    className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full text-[9px] ${
                      isCurrent
                        ? 'bg-indigo-600 text-white animate-pulse'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {stg.stage}
                  </span>
                )}
                <span className="truncate">{stg.title.split(' ')[0]} {stg.title.split(' ')[1]}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Shimmering Math Derivation Skeletons */}
      <div className="space-y-3 pt-1">
        {/* Expression Summary Skeleton */}
        <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <div className="h-3.5 w-32 rounded-md bg-slate-800 animate-pulse" />
            <div className="h-3 w-16 rounded-md bg-slate-800 animate-pulse" />
          </div>
          <div className="h-6 w-3/4 rounded-lg bg-indigo-950/40 border border-indigo-500/20 animate-pulse" />
          <div className="h-3 w-5/6 rounded-md bg-slate-800/80 animate-pulse" />
        </div>

        {/* Step-by-Step Derivation Skeletons */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <div className="h-3 w-40 rounded-md bg-slate-800 animate-pulse" />
            <div className="h-3 w-20 rounded-md bg-slate-800/60 animate-pulse" />
          </div>

          {[1, 2, 3].map(stepNum => (
            <div
              key={stepNum}
              className="relative overflow-hidden rounded-xl border border-slate-800/70 bg-slate-950/50 p-3.5 transition"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600/30 text-[10px] font-bold text-indigo-300 border border-indigo-500/30 animate-pulse">
                  {stepNum}
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="h-3.5 w-44 rounded-md bg-slate-800 animate-pulse" />
                    <div className="h-3 w-12 rounded-md bg-slate-800/60 animate-pulse" />
                  </div>
                  {/* Math Formula line shimmer */}
                  <div className="h-7 w-2/3 rounded-lg bg-slate-900 border border-slate-800/90 animate-pulse flex items-center px-3">
                    <div className="h-2 w-1/2 rounded bg-indigo-500/30 animate-pulse" />
                  </div>
                  <div className="space-y-1 pt-0.5">
                    <div className="h-2.5 w-full rounded bg-slate-800/70 animate-pulse" />
                    <div className="h-2.5 w-4/5 rounded bg-slate-800/50 animate-pulse" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Final Solution Banner Skeleton */}
        <div className="relative overflow-hidden rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="h-3.5 w-24 rounded-md bg-emerald-800/50 animate-pulse" />
            <div className="h-5 w-16 rounded-md bg-emerald-900/40 animate-pulse" />
          </div>
          <div className="h-8 w-1/2 rounded-lg bg-emerald-900/30 border border-emerald-500/20 animate-pulse" />
          <div className="h-2.5 w-2/3 rounded bg-emerald-800/30 animate-pulse" />
        </div>
      </div>
    </div>
  );
};
