import React, { useState } from 'react';
import { StepItem } from '../types/math';
import { MathView } from './MathView';
import { CopyLatexButton } from './CopyLatexButton';
import { useTheme } from '../context/ThemeContext';
import { X, Sparkles, CheckCircle2, ChevronRight, Copy, Check, RefreshCw, Cpu } from 'lucide-react';

interface StepByStepModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  expression: string;
  result: string;
  resultLatex?: string;
  steps: StepItem[];
  rulesApplied?: string[];
  topic?: string;
}

export const StepByStepModal: React.FC<StepByStepModalProps> = ({
  isOpen,
  onClose,
  title,
  expression,
  result,
  resultLatex,
  steps,
  rulesApplied,
  topic = 'General Mathematics',
}) => {
  const { isLight } = useTheme();
  const [copied, setCopied] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<{
    finalAnswer: string;
    summary: string;
    steps: StepItem[];
    rulesApplied?: string[];
  } | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(`${title}\nProblem: ${expression}\nResult: ${result}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAskAI = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await fetch('/api/ai-solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problem: expression,
          topic,
          mode: 'step_by_step',
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'AI service unavailable');
      }

      if (data.result) {
        setAiResult(data.result);
      }
    } catch (err: any) {
      setAiError(err.message || 'Could not connect to AI solver');
    } finally {
      setAiLoading(false);
    }
  };

  const activeSteps = aiResult ? aiResult.steps : steps;
  const activeAnswer = aiResult ? aiResult.finalAnswer : (resultLatex || result);
  const activeRules = aiResult?.rulesApplied || rulesApplied;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div
        id="step-by-step-modal-container"
        className={`relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border shadow-2xl transition-colors ${
          isLight ? 'border-slate-200 bg-white text-slate-800 shadow-slate-300/40' : 'border-slate-700/80 bg-slate-900 text-slate-100'
        }`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between border-b px-6 py-4 ${
          isLight ? 'border-slate-200 bg-slate-50/70' : 'border-slate-800 bg-slate-900'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
              isLight ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
            }`}>
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className={`text-base font-semibold ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>{title}</h2>
              <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Step-by-Step Mathematical Derivation</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <CopyLatexButton
              latex={activeAnswer}
              fallbackText={result}
              size="xs"
              variant="compact"
            />
            <button
              id="copy-step-result-btn"
              onClick={handleCopy}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                isLight
                  ? 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
                  : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
              title="Copy text summary"
            >
              {copied ? <Check className={`h-3.5 w-3.5 ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`} /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy Text'}
            </button>
            <button
              id="close-step-modal-btn"
              onClick={onClose}
              className={`rounded-lg p-1.5 transition ${
                isLight ? 'text-slate-500 hover:bg-slate-100 hover:text-slate-800' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Problem Statement Box */}
          <div className={`rounded-xl border p-4 ${
            isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-800 bg-slate-950/60'
          }`}>
            <div className={`text-xs font-semibold uppercase tracking-wider mb-2 ${
              isLight ? 'text-slate-600' : 'text-slate-400'
            }`}>
              Given Expression / Equation
            </div>
            <div className={`text-lg ${isLight ? 'text-blue-700' : 'text-indigo-300'}`}>
              <MathView math={expression} displayMode />
            </div>
          </div>

          {/* AI Assistance Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/30 bg-indigo-950/30 p-3.5">
            <div className="flex items-center gap-2.5 text-xs text-indigo-200">
              <Sparkles className="h-4 w-4 text-indigo-400 shrink-0" />
              <span>
                {aiResult
                  ? 'AI Deep Proof Active (Rigorous step-by-step verification)'
                  : 'Want deeper reasoning, alternative methods, or JEE proof?'}
              </span>
            </div>
            <button
              id="request-ai-deep-solve-btn"
              onClick={handleAskAI}
              disabled={aiLoading}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50 transition shadow-sm"
            >
              {aiLoading ? (
                <span>Analyzing...</span>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{aiResult ? 'Re-verify with AI' : 'Deep AI Breakdown'}</span>
                </>
              )}
            </button>
          </div>

          {aiError && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
              {aiError}
            </div>
          )}

          {/* AI Computation Loading Skeleton & Progress */}
          {aiLoading ? (
            <div className="space-y-4 rounded-xl border border-indigo-500/30 bg-slate-950/60 p-5 animate-in fade-in duration-300">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 animate-spin text-indigo-400" />
                  <span className="text-xs font-semibold text-slate-200">
                    Gemini AI is generating deep mathematical breakdown...
                  </span>
                </div>
                <div className="flex items-center gap-1.5 rounded-md border border-indigo-500/20 bg-indigo-950/40 px-2 py-0.5 text-[10px] font-mono text-indigo-300">
                  <Cpu className="h-3 w-3 text-indigo-400 animate-pulse" />
                  <span>Symbolic AI</span>
                </div>
              </div>

              {/* Progress bar shimmer */}
              <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div className="h-full w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400 animate-shimmer" />
              </div>

              <div className="text-[11px] text-slate-400 italic">
                Formulating step-by-step mathematical reasoning, intermediate substitutions, and KaTeX proofs...
              </div>

              {/* Step Skeletons */}
              <div className="space-y-3 pt-1">
                {[1, 2, 3].map(st => (
                  <div
                    key={st}
                    className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-4 space-y-2.5 transition"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600/30 text-[10px] font-bold text-indigo-300 animate-pulse">
                        {st}
                      </div>
                      <div className="h-3.5 w-48 rounded bg-slate-800 animate-pulse" />
                    </div>
                    {/* LaTeX formula box shimmer */}
                    <div className="h-8 w-2/3 rounded-lg bg-slate-950 border border-slate-800 animate-pulse flex items-center px-3">
                      <div className="h-2.5 w-1/2 rounded bg-indigo-500/20 animate-pulse" />
                    </div>
                    <div className="space-y-1">
                      <div className="h-2.5 w-full rounded bg-slate-800/70 animate-pulse" />
                      <div className="h-2.5 w-4/5 rounded bg-slate-800/50 animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>

              {/* Final Answer Skeleton Box */}
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 space-y-2">
                <div className="h-3 w-28 rounded bg-emerald-800/50 animate-pulse" />
                <div className="h-7 w-40 rounded-lg bg-emerald-900/30 border border-emerald-500/20 animate-pulse" />
              </div>
            </div>
          ) : (
            <>
              {/* Rules Applied Badges */}
              {activeRules && activeRules.length > 0 && (
                <div>
                  <div className="text-xs font-medium text-slate-400 mb-2">Rules Applied:</div>
                  <div className="flex flex-wrap gap-2">
                    {activeRules.map((rule, idx) => (
                      <span
                        key={idx}
                        className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs ${
                          isLight
                            ? 'border-slate-300 bg-slate-100 text-slate-700'
                            : 'border-slate-700 bg-slate-800/80 text-slate-300'
                        }`}
                      >
                        {rule}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Step list */}
              <div className="space-y-4">
                <div className={`text-xs font-semibold uppercase tracking-wider ${
                  isLight ? 'text-slate-600' : 'text-slate-400'
                }`}>
                  Solution Steps ({activeSteps.length})
                </div>

                {activeSteps.length === 0 ? (
                  <p className={`text-sm italic ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Direct evaluation produced the result below.</p>
                ) : (
                  activeSteps.map((s, idx) => (
                    <div
                      key={idx}
                      className={`relative rounded-xl border p-4 transition ${
                        isLight
                          ? 'border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
                          : 'border-slate-800/90 bg-slate-950/40 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold border ${
                          isLight
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                        }`}>
                          {s.step || idx + 1}
                        </div>
                        <div className="flex-1 space-y-2">
                          <h4 className={`text-sm font-semibold ${isLight ? 'text-slate-900' : 'text-slate-200'}`}>{s.title}</h4>
                          {s.latex && (
                            <div className={`my-2 rounded-lg p-3 overflow-x-auto ${
                              isLight ? 'bg-slate-50 border border-slate-200 text-slate-900' : 'bg-slate-900/90 text-slate-100'
                            }`}>
                              <MathView math={s.latex} displayMode />
                            </div>
                          )}
                          <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>{s.explanation}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Final Answer Banner */}
              <div className={`rounded-xl border p-4 ${
                isLight ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-emerald-500/30 bg-emerald-950/30 text-emerald-300'
              }`}>
                <div className={`flex items-center justify-between text-xs font-semibold uppercase tracking-wider mb-1.5 ${
                  isLight ? 'text-emerald-700' : 'text-emerald-400'
                }`}>
                  <span>Final Answer</span>
                  <CopyLatexButton
                    latex={activeAnswer}
                    fallbackText={result}
                    size="xs"
                    variant="compact"
                  />
                </div>
                <div className={`text-xl font-bold ${isLight ? 'text-emerald-800' : 'text-emerald-300'}`}>
                  <MathView math={activeAnswer} displayMode />
                </div>
                {aiResult?.summary && (
                  <p className={`mt-2 text-xs ${isLight ? 'text-emerald-800/80' : 'text-emerald-200/80'}`}>{aiResult.summary}</p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className={`flex justify-end border-t px-6 py-3.5 ${
          isLight ? 'border-slate-200 bg-slate-50/70' : 'border-slate-800'
        }`}>
          <button
            id="close-step-modal-footer-btn"
            onClick={onClose}
            className={`rounded-lg px-4 py-2 text-xs font-medium transition ${
              isLight ? 'bg-slate-200 text-slate-800 hover:bg-slate-300' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
