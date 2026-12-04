import React, { useState } from 'react';
import { CheckCircle2, XCircle, HelpCircle, ArrowRight, RotateCcw, Lightbulb, Sparkles } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { AiMathResponse } from './AiMathResponse';

export interface InteractiveQuizData {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface AiQuizCardProps {
  quiz: InteractiveQuizData;
  onAskFollowUp?: (prompt: string) => void;
  onTryAnother?: () => void;
}

export const AiQuizCard: React.FC<AiQuizCardProps> = ({
  quiz,
  onAskFollowUp,
  onTryAnother,
}) => {
  const { isLight } = useTheme();
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState<boolean>(false);

  const hasAnswered = selectedOption !== null;
  const isCorrect = selectedOption === quiz.correctIndex;

  const handleSelect = (idx: number) => {
    if (hasAnswered) return;
    setSelectedOption(idx);
    setShowExplanation(true);
  };

  const handleReset = () => {
    setSelectedOption(null);
    setShowExplanation(false);
  };

  return (
    <div
      className={`rounded-2xl border p-4 space-y-3.5 transition-all ${
        isLight
          ? hasAnswered
            ? isCorrect
              ? 'border-emerald-200 bg-emerald-50/50 text-slate-800'
              : 'border-rose-200 bg-rose-50/40 text-slate-800'
            : 'border-slate-200 bg-slate-50/60 text-slate-800'
          : hasAnswered
          ? isCorrect
            ? 'border-emerald-500/40 bg-emerald-950/20 text-slate-100'
            : 'border-rose-500/40 bg-rose-950/20 text-slate-100'
          : 'border-slate-800/80 bg-slate-900/60 text-slate-100'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-current/10 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-indigo-600 dark:text-indigo-400">
            <HelpCircle className="h-4 w-4 shrink-0" />
            <span>Knowledge Check</span>
          </div>
          {hasAnswered && (
            <span
              className={`flex items-center gap-1 text-xs font-semibold ${
                isCorrect ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'
              }`}
            >
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              {isCorrect ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Correct</span>
                </>
              ) : (
                <>
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Not quite</span>
                </>
              )}
            </span>
          )}
        </div>

        {hasAnswered && (
          <button
            onClick={handleReset}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition cursor-pointer active:scale-95 ${
              isLight
                ? 'text-slate-600 hover:bg-slate-200/60'
                : 'text-slate-400 hover:bg-slate-800'
            }`}
            title="Retry this quiz question"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        )}
      </div>

      {/* Question Prompt */}
      <div className="text-sm font-semibold leading-relaxed">
        <AiMathResponse content={quiz.question} />
      </div>

      {/* Multiple-Choice Option Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
        {quiz.options.map((option, idx) => {
          const letter = String.fromCharCode(65 + idx); // A, B, C, D
          const isThisSelected = selectedOption === idx;
          const isThisCorrect = idx === quiz.correctIndex;

          let optionStyle = '';
          if (isLight) {
            if (!hasAnswered) {
              optionStyle = 'border-slate-200 bg-white text-slate-800 hover:border-blue-400 hover:bg-blue-50/50 shadow-xs cursor-pointer';
            } else if (isThisCorrect) {
              optionStyle = 'border-emerald-500 bg-emerald-100 text-emerald-950 font-semibold ring-1 ring-emerald-500 shadow-xs';
            } else if (isThisSelected && !isThisCorrect) {
              optionStyle = 'border-rose-400 bg-rose-100 text-rose-950 ring-1 ring-rose-400';
            } else {
              optionStyle = 'border-slate-200 bg-white/70 text-slate-400 opacity-60';
            }
          } else {
            if (!hasAnswered) {
              optionStyle = 'border-slate-800 bg-slate-950/80 text-slate-200 hover:border-indigo-400 hover:bg-slate-900 shadow-sm cursor-pointer';
            } else if (isThisCorrect) {
              optionStyle = 'border-emerald-500 bg-emerald-950/70 text-emerald-200 font-semibold ring-1 ring-emerald-500 shadow-md';
            } else if (isThisSelected && !isThisCorrect) {
              optionStyle = 'border-rose-500 bg-rose-950/70 text-rose-200 ring-1 ring-rose-500';
            } else {
              optionStyle = 'border-slate-800 bg-slate-950/40 text-slate-500 opacity-50';
            }
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={hasAnswered}
              onClick={() => handleSelect(idx)}
              className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left text-xs transition duration-150 active:scale-98 ${optionStyle}`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold ${
                  hasAnswered
                    ? isThisCorrect
                      ? 'bg-emerald-600 text-white'
                      : isThisSelected
                      ? 'bg-rose-600 text-white'
                      : isLight
                      ? 'bg-slate-200 text-slate-600'
                      : 'bg-slate-800 text-slate-400'
                    : isLight
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-slate-800 text-indigo-300'
                }`}
              >
                {hasAnswered && isThisCorrect ? '✓' : hasAnswered && isThisSelected ? '✕' : letter}
              </span>
              <div className="flex-1 leading-snug break-words">
                <AiMathResponse content={option} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Explanation Banner when answered */}
      {showExplanation && (
        <div
          className={`rounded-xl border p-3 text-xs space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-200 ${
            isLight
              ? isCorrect
                ? 'border-emerald-200 bg-emerald-100/60 text-emerald-950'
                : 'border-amber-200 bg-amber-50 text-amber-950'
              : isCorrect
              ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
              : 'border-amber-500/40 bg-amber-950/40 text-amber-200'
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold">
            <Lightbulb className="h-4 w-4 shrink-0" />
            <span>Explanation & Concept Breakdown</span>
          </div>
          <div className="leading-relaxed pl-1">
            <AiMathResponse content={quiz.explanation} />
          </div>

          {/* Interactive Next Steps */}
          <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-current/15">
            {onTryAnother && (
              <button
                type="button"
                onClick={onTryAnother}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer active:scale-95 ${
                  isLight
                    ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-xs'
                    : 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-sm'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>Drill Another Variation</span>
              </button>
            )}

            {onAskFollowUp && (
              <button
                type="button"
                onClick={() =>
                  onAskFollowUp(
                    `Can you explain why Option ${String.fromCharCode(65 + quiz.correctIndex)} ("${quiz.options[quiz.correctIndex]}") is the correct mathematical answer, and how to avoid the common errors in other options?`
                  )
                }
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition cursor-pointer active:scale-95 ${
                  isLight
                    ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span>Deep Dive on This Concept</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
