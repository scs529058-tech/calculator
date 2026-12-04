import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AngleMode, HistoryItem, StepItem } from '../types/math';
import { evaluateExpression, isPrime, primeFactorization } from '../engine/mathCore';
import { MathView } from './MathView';
import { CopyLatexButton } from './CopyLatexButton';
import {
  Delete,
  RotateCcw,
  RotateCw,
  Copy,
  Check,
  ArrowRight,
  ArrowLeft,
  HelpCircle,
  Keyboard,
  Info,
  X,
  Smartphone,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface CalculatorTabProps {
  angleMode: AngleMode;
  onAddHistory: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => void;
  onOpenSteps: (title: string, expression: string, result: string, steps: StepItem[]) => void;
}

export const CalculatorTab: React.FC<CalculatorTabProps> = ({
  angleMode,
  onAddHistory,
  onOpenSteps,
}) => {
  const { isLight } = useTheme();
  const [input, setInput] = useState('2 * pi * 5');
  const [lastCommittedAnswer, setLastCommittedAnswer] = useState<string>('31.41592654');
  const [resultText, setResultText] = useState('31.41592654');
  const [resultLatex, setResultLatex] = useState('31.41592654');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [justCalculated, setJustCalculated] = useState(false);
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  const [scientificMode, setScientificMode] = useState<'basic' | 'trig' | 'advanced'>('trig');
  const [showKeyboardHelp, setShowKeyboardHelp] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const keyTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-focus the expression input when the tab loads
  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => clearTimeout(timer);
  }, []);

  // Evaluate whenever input, angleMode, or lastCommittedAnswer changes
  useEffect(() => {
    if (!input.trim()) {
      setResultText('');
      setResultLatex('');
      setErrorText(null);
      return;
    }

    const evalResult = evaluateExpression(input, angleMode, lastCommittedAnswer);
    if (evalResult.error) {
      setErrorText(evalResult.error);
      setResultText(evalResult.text);
      setResultLatex('');
    } else {
      setErrorText(null);
      setResultText(evalResult.text);
      setResultLatex(evalResult.latex || evalResult.text);
    }
  }, [input, angleMode, lastCommittedAnswer]);

  // Flash virtual key on physical keypress
  const flashKey = useCallback((key: string) => {
    let normalized = key;
    if (key === 'Enter' || key === '=') normalized = '=';
    else if (key === 'Escape') normalized = 'AC';
    else if (key === 'Backspace') normalized = 'DEL';
    else if (key === '*') normalized = '*';
    else if (key === '/') normalized = '/';

    setActiveKey(normalized);
    if (keyTimerRef.current) clearTimeout(keyTimerRef.current);
    keyTimerRef.current = setTimeout(() => {
      setActiveKey(null);
    }, 220);
  }, []);

  // Mobile haptic vibration feedback
  const triggerHaptic = useCallback((pattern: number = 8) => {
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(pattern);
      }
    } catch {
      // Ignore unsupported platforms
    }
  }, []);

  const updateInput = useCallback((newVal: string) => {
    setUndoStack(prev => [...prev.slice(-30), input]);
    setRedoStack([]);
    setInput(newVal);
  }, [input]);

  // Mobile cursor navigation helper
  const handleMoveCursor = useCallback((direction: 'left' | 'right') => {
    triggerHaptic(6);
    const inputEl = inputRef.current;
    if (!inputEl) return;
    const cur = inputEl.selectionStart ?? input.length;
    const newPos = direction === 'left' ? Math.max(0, cur - 1) : Math.min(input.length, cur + 1);
    inputEl.focus();
    inputEl.setSelectionRange(newPos, newPos);
  }, [input, triggerHaptic]);

  // Insert token directly at current cursor position
  const handleInsertToken = useCallback((token: string) => {
    triggerHaptic(8);
    const inputEl = inputRef.current;
    if (!inputEl) {
      updateInput(input + token);
      return;
    }

    // If input is empty and an operator like +, *, /, ^ is pressed, auto-chain from last answer
    let insertedToken = token;
    let baseInput = input;
    if (baseInput.trim() === '' && ['+', '*', '/', '^', '%'].includes(token.trim())) {
      if (lastCommittedAnswer && lastCommittedAnswer !== '0') {
        baseInput = 'ans ';
      }
    }

    const start = inputEl.selectionStart ?? baseInput.length;
    const end = inputEl.selectionEnd ?? baseInput.length;
    const before = baseInput.substring(0, start);
    const after = baseInput.substring(end);
    const updated = before + insertedToken + after;

    setUndoStack(prev => [...prev.slice(-30), input]);
    setRedoStack([]);
    setInput(updated);

    // Keep cursor in proper position after insertion
    setTimeout(() => {
      inputEl.focus();
      const newPos = start + insertedToken.length;
      inputEl.setSelectionRange(newPos, newPos);
    }, 0);
  }, [input, lastCommittedAnswer, triggerHaptic, updateInput]);

  const handleClear = useCallback(() => {
    triggerHaptic(12);
    setUndoStack(prev => [...prev.slice(-30), input]);
    setRedoStack([]);
    setInput('');
    setTimeout(() => inputRef.current?.focus(), 0);
  }, [input, triggerHaptic]);

  const handleDelete = useCallback(() => {
    triggerHaptic(8);
    const inputEl = inputRef.current;
    if (!inputEl) {
      setUndoStack(prev => [...prev.slice(-30), input]);
      setInput(input.slice(0, -1));
      return;
    }

    const start = inputEl.selectionStart ?? input.length;
    const end = inputEl.selectionEnd ?? input.length;

    if (start !== end) {
      // Delete selection
      const updated = input.substring(0, start) + input.substring(end);
      setUndoStack(prev => [...prev.slice(-30), input]);
      setRedoStack([]);
      setInput(updated);
      setTimeout(() => {
        inputEl.focus();
        inputEl.setSelectionRange(start, start);
      }, 0);
    } else if (start > 0) {
      // Delete character immediately preceding cursor
      const updated = input.substring(0, start - 1) + input.substring(start);
      setUndoStack(prev => [...prev.slice(-30), input]);
      setRedoStack([]);
      setInput(updated);
      setTimeout(() => {
        inputEl.focus();
        inputEl.setSelectionRange(start - 1, start - 1);
      }, 0);
    }
  }, [input, triggerHaptic]);

  const handleUndo = useCallback(() => {
    triggerHaptic(6);
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack(prevStack => prevStack.slice(0, -1));
    setRedoStack(prevRedo => [...prevRedo, input]);
    setInput(prev);
    setTimeout(() => inputRef.current?.focus(), 0);
  }, [undoStack, input, triggerHaptic]);

  const handleRedo = useCallback(() => {
    triggerHaptic(6);
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack(prevRedo => prevRedo.slice(0, -1));
    setUndoStack(prevStack => [...prevStack, input]);
    setInput(next);
    setTimeout(() => inputRef.current?.focus(), 0);
  }, [redoStack, input, triggerHaptic]);

  const handleCalculateCommit = useCallback(() => {
    triggerHaptic(15);
    if (!input.trim() || errorText) return;
    onAddHistory({
      expression: input,
      result: resultText,
      latex: resultLatex,
      category: 'calc',
    });
    setLastCommittedAnswer(resultText);
    setJustCalculated(true);
    setTimeout(() => setJustCalculated(false), 1400);
    inputRef.current?.focus();
  }, [input, errorText, onAddHistory, resultText, resultLatex]);

  const handleCopy = () => {
    if (!resultText) return;
    navigator.clipboard.writeText(resultText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Physical Keyboard listener (supports both inside input and global interception)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Do not intercept if focus is inside another modal/input/textarea
      const activeEl = document.activeElement;
      if (
        activeEl &&
        activeEl !== inputRef.current &&
        (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')
      ) {
        return;
      }

      // Ignore browser command combos (except Ctrl+Z / Ctrl+Y / Cmd+Z)
      if (e.metaKey && e.key.toLowerCase() !== 'z') return;
      if (e.ctrlKey && e.key.toLowerCase() !== 'z' && e.key.toLowerCase() !== 'y') return;

      // 1. Undo: Ctrl+Z / Cmd+Z (or Shift+Ctrl+Z for redo)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }

      // 2. Redo: Ctrl+Y
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      // 3. Calculate & Commit: Enter or = key
      if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        flashKey('=');
        handleCalculateCommit();
        return;
      }

      // 4. Clear: Escape
      if (e.key === 'Escape') {
        e.preventDefault();
        flashKey('AC');
        handleClear();
        return;
      }

      // If user is currently focused on the input field:
      if (activeEl === inputRef.current) {
        // Highlight button on virtual keypad for feedback
        flashKey(e.key);
        return;
      }

      // 5. If user is NOT focused on input field (clicked elsewhere on calculator):
      if (e.key === 'Backspace') {
        e.preventDefault();
        flashKey('DEL');
        handleDelete();
        return;
      }

      if (e.key === 'Delete') {
        e.preventDefault();
        flashKey('AC');
        handleClear();
        return;
      }

      // Route numbers, operators, parentheses and math characters directly into expression
      const isDigit = /^[0-9]$/.test(e.key);
      const isOperator = ['+', '-', '*', '/', '^', '%', '!', '(', ')', '.', ',', '[', ']'].includes(e.key);
      const isMathLetter = /^[a-zA-Z]$/.test(e.key);

      if (isDigit || isOperator || isMathLetter) {
        e.preventDefault();
        flashKey(e.key);
        handleInsertToken(e.key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    input,
    resultText,
    errorText,
    undoStack,
    redoStack,
    flashKey,
    handleCalculateCommit,
    handleClear,
    handleDelete,
    handleInsertToken,
    handleUndo,
    handleRedo,
  ]);

  // Special utilities
  const handleCheckPrime = () => {
    const num = parseFloat(resultText || input);
    if (isNaN(num)) return;
    const prime = isPrime(num);
    const factors = primeFactorization(num);
    const factorStr = factors.map(f => `${f.factor}^${f.power}`).join(' × ');

    onOpenSteps(
      `Prime Analysis for ${num}`,
      `${num}`,
      prime ? `${num} is PRIME` : `${num} is COMPOSITE (${factorStr})`,
      [
        {
          step: 1,
          title: 'Prime Test',
          latex: `n = ${num}`,
          explanation: prime
            ? `${num} has no positive divisors other than 1 and itself.`
            : `${num} is divisible by composite factors.`,
        },
        {
          step: 2,
          title: 'Prime Factorization',
          latex: factors.length > 0 ? `${num} = ${factors.map(f => `${f.factor}^{${f.power}}`).join(' \\cdot ')}` : 'N/A',
          explanation: 'Unique prime factor decomposition by Fundamental Theorem of Arithmetic.',
        },
      ]
    );
  };

  const isKeyActive = (keyStr: string) => {
    if (!activeKey) return '';
    return activeKey === keyStr
      ? 'ring-2 ring-indigo-400 bg-indigo-600/40 text-white transform scale-95 shadow-md shadow-indigo-500/30'
      : '';
  };

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6 space-y-6">
      {/* Top Status Bar: Angle Mode, Physical Keyboard Active indicator & Shortcuts */}
      <div className={`flex flex-wrap items-center justify-between gap-2 text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
        <div className="flex items-center gap-2">
          <span className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold border ${
            isLight ? 'bg-slate-100 text-blue-700 border-slate-200' : 'bg-slate-800 text-indigo-300 border-slate-700/60'
          }`}>
            {angleMode}
          </span>
          <div className={`hidden sm:flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] border ${
            isLight ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-emerald-950/40 border-emerald-800/40 text-emerald-400'
          }`}>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Physical Keyboard Ready</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowKeyboardHelp(!showKeyboardHelp)}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs transition border ${
              showKeyboardHelp
                ? isLight ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-indigo-500 bg-indigo-950/60 text-indigo-300'
                : isLight ? 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50' : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-200'
            }`}
            title="View keyboard shortcut guide"
          >
            <Keyboard className="h-3.5 w-3.5" />
            <span>Keyboard Shortcuts</span>
          </button>

          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className={`rounded-lg p-1.5 disabled:opacity-30 transition border border-transparent ${
              isLight ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
            title="Undo (Ctrl+Z)"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className={`rounded-lg p-1.5 disabled:opacity-30 transition border border-transparent ${
              isLight ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
            title="Redo (Ctrl+Y)"
          >
            <RotateCw className="h-4 w-4" />
          </button>
          <button
            onClick={handleCopy}
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs transition ${
              isLight ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100' : 'border-slate-800 bg-slate-800/80 text-slate-300 hover:bg-slate-700'
            }`}
            title="Copy plain text result"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <CopyLatexButton
            latex={resultLatex || resultText}
            fallbackText={resultText}
            size="xs"
            variant="compact"
          />
        </div>
      </div>

      {/* Keyboard Shortcuts Guide Drawer */}
      {showKeyboardHelp && (
        <div className={`relative rounded-xl border p-4 text-xs shadow-xl backdrop-blur-sm animate-in fade-in slide-in-from-top-2 duration-150 ${
          isLight ? 'border-blue-200 bg-white/95 text-slate-700 shadow-slate-300/40' : 'border-indigo-500/30 bg-slate-900/95 text-slate-300'
        }`}>
          <div className={`flex items-center justify-between pb-2 border-b ${
            isLight ? 'border-slate-200' : 'border-slate-800'
          }`}>
            <div className={`flex items-center gap-2 font-semibold ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
              <Keyboard className={`h-4 w-4 ${isLight ? 'text-blue-600' : 'text-indigo-400'}`} />
              <span>Physical Keyboard Input Guide</span>
            </div>
            <button
              onClick={() => setShowKeyboardHelp(false)}
              className={`rounded p-1 transition ${
                isLight ? 'text-slate-500 hover:bg-slate-100 hover:text-slate-900' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3">
            <div className="space-y-1.5">
              <span className="font-semibold text-indigo-300 uppercase tracking-wider text-[10px]">Numbers & Operators</span>
              <ul className="space-y-1 text-slate-400">
                <li><kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">0</kbd>–<kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">9</kbd>, <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">.</kbd> Type numbers directly</li>
                <li><kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">+</kbd> <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">-</kbd> <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">*</kbd> <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">/</kbd> Arithmetic operators</li>
                <li><kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">^</kbd> Exponent (<code className="text-slate-300">x^2</code>, <code className="text-slate-300">2^10</code>)</li>
                <li><kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">(</kbd> <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">)</kbd> Parentheses grouping</li>
              </ul>
            </div>

            <div className="space-y-1.5">
              <span className="font-semibold text-indigo-300 uppercase tracking-wider text-[10px]">Action Controls</span>
              <ul className="space-y-1 text-slate-400">
                <li><kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">Enter</kbd> or <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">=</kbd> Calculate & save to history</li>
                <li><kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">Esc</kbd> Clear expression (AC)</li>
                <li><kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">Backspace</kbd> Delete character</li>
                <li><kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">Ctrl+Z</kbd> / <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-200">Ctrl+Y</kbd> Undo / Redo</li>
              </ul>
            </div>

            <div className="space-y-1.5">
              <span className="font-semibold text-indigo-300 uppercase tracking-wider text-[10px]">Constants & Functions</span>
              <ul className="space-y-1 text-slate-400">
                <li><code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-indigo-300">pi</code> / <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-indigo-300">e</code> Pi & Euler constant</li>
                <li><code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-indigo-300">ans</code> Reference previous answer</li>
                <li><code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-indigo-300">sqrt(x)</code>, <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-indigo-300">sin(x)</code>, <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-indigo-300">ln(x)</code></li>
                <li><code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-indigo-300">mod</code>, <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-indigo-300">abs(x)</code>, <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-indigo-300">floor(x)</code></li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Calculator Display Screen */}
      <div
        onClick={() => inputRef.current?.focus()}
        className={`relative rounded-2xl border p-6 transition cursor-text ${
          isLight
            ? justCalculated
              ? 'border-emerald-500 bg-white shadow-lg shadow-emerald-500/10'
              : 'border-slate-200 bg-white hover:border-slate-300 shadow-sm'
            : justCalculated
              ? 'border-emerald-500/60 bg-gradient-to-b from-slate-900 to-slate-950 shadow-emerald-500/10 shadow-xl'
              : 'border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 hover:border-slate-700/80 shadow-xl'
        }`}
      >
        {/* Input Field with Live Typing */}
        <div className="relative">
          <input
            ref={inputRef}
            id="calculator-expression-input"
            type="text"
            value={input}
            onChange={e => updateInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === '=') {
                e.preventDefault();
                flashKey('=');
                handleCalculateCommit();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                flashKey('AC');
                handleClear();
              }
            }}
            placeholder="Type expression with keyboard (e.g., 25 * 4 + sqrt(16))..."
            className={`w-full bg-transparent font-mono text-2xl sm:text-3xl focus:outline-hidden ${
              isLight ? 'text-slate-900 placeholder-slate-400' : 'text-slate-100 placeholder-slate-600'
            }`}
          />
        </div>

        {/* KaTeX Live Formula Preview */}
        {input.trim() && (
          <div className={`mt-2 text-xs font-mono overflow-x-auto select-none ${isLight ? 'text-blue-600' : 'text-indigo-400/90'}`}>
            <MathView math={input} />
          </div>
        )}

        {/* Result Area */}
        <div className={`mt-4 flex flex-wrap items-baseline justify-between border-t pt-4 gap-2 ${isLight ? 'border-slate-200' : 'border-slate-800/80'}`}>
          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
              {errorText ? (
                <span className="text-red-500 font-medium">{errorText}</span>
              ) : justCalculated ? (
                <span className="flex items-center gap-1.5 text-emerald-600 font-semibold animate-pulse">
                  <Check className="h-3.5 w-3.5" />
                  <span>Calculated & Saved to History</span>
                </span>
              ) : (
                <span>Evaluated Result</span>
              )}
            </div>
            {!errorText && resultText && (
              <CopyLatexButton
                latex={resultLatex || resultText}
                fallbackText={resultText}
                size="xs"
                variant="pill"
              />
            )}
          </div>
          <div className={`font-mono text-3xl sm:text-4xl font-bold overflow-x-auto ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`}>
            {errorText ? (
              <span className="text-amber-500 text-xl font-normal">{resultText}</span>
            ) : (
              <MathView math={resultLatex || resultText} fallback={resultText || '0'} />
            )}
          </div>
        </div>
      </div>

      {/* Mode Tabs and Mobile Cursor Toolbar */}
      <div className={`flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-b pb-2.5 gap-2 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
        {/* Mode Switcher */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          <button
            onClick={() => setScientificMode('basic')}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition touch-manipulation min-h-[34px] ${
              scientificMode === 'basic'
                ? isLight ? 'bg-blue-600 text-white shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                : isLight ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900' : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>Basic (4×5)</span>
          </button>
          <button
            onClick={() => setScientificMode('trig')}
            className={`rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition touch-manipulation min-h-[34px] ${
              scientificMode === 'trig'
                ? isLight ? 'bg-blue-600 text-white shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                : isLight ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900' : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            Trig & Logs
          </button>
          <button
            onClick={() => setScientificMode('advanced')}
            className={`rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition touch-manipulation min-h-[34px] ${
              scientificMode === 'advanced'
                ? isLight ? 'bg-blue-600 text-white shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                : isLight ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900' : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            Advanced
          </button>
        </div>

        {/* Mobile Fast-Cursor and Actions Bar */}
        <div className="flex items-center justify-between sm:justify-end gap-1.5 text-xs">
          <div className={`flex items-center gap-1 p-1 rounded-xl border ${
            isLight ? 'bg-slate-100 border-slate-200' : 'bg-slate-900/90 border border-slate-800'
          }`}>
            <button
              onClick={() => handleMoveCursor('left')}
              className={`flex items-center gap-1 rounded-lg px-2 py-1 active:scale-95 transition touch-manipulation min-h-[28px] ${
                isLight ? 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
              title="Move cursor left"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="text-[11px] font-mono">←</span>
            </button>
            <button
              onClick={() => handleMoveCursor('right')}
              className={`flex items-center gap-1 rounded-lg px-2 py-1 active:scale-95 transition touch-manipulation min-h-[28px] ${
                isLight ? 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
              title="Move cursor right"
            >
              <span className="text-[11px] font-mono">→</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <div className={`h-3 w-px mx-0.5 ${isLight ? 'bg-slate-300' : 'bg-slate-700'}`} />
            <button
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className={`rounded-lg p-1.5 disabled:opacity-40 transition touch-manipulation ${
                isLight ? 'text-slate-600 hover:bg-slate-200' : 'text-slate-400 hover:bg-slate-800'
              }`}
              title="Undo"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className={`rounded-lg p-1.5 disabled:opacity-40 transition touch-manipulation ${
                isLight ? 'text-slate-600 hover:bg-slate-200' : 'text-slate-400 hover:bg-slate-800'
              }`}
              title="Redo"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            onClick={handleCheckPrime}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-indigo-400 transition touch-manipulation px-2 py-1"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Prime</span>
          </button>
        </div>
      </div>

      {/* Dynamic Keypad Layout */}
      {scientificMode === 'basic' ? (
        /* 4-Column Mobile Friendly Keypad */
        <div className="grid grid-cols-4 gap-2">
          {/* Quick Constants & Powers */}
          <button onClick={() => handleInsertToken('pi')} className="calc-btn-util">π</button>
          <button onClick={() => handleInsertToken('e')} className="calc-btn-util">e</button>
          <button onClick={() => handleInsertToken('^2')} className="calc-btn-util">x²</button>
          <button onClick={() => handleInsertToken('sqrt(')} className="calc-btn-util">√x</button>

          {/* Row 1 */}
          <button onClick={handleClear} className="calc-btn-action text-amber-400 font-bold" title="Clear All">AC</button>
          <button onClick={handleDelete} className="calc-btn-action text-red-400 flex items-center justify-center" title="Backspace">
            <Delete className="h-4 w-4" />
          </button>
          <button onClick={() => handleInsertToken('(')} className="calc-btn-util">(</button>
          <button onClick={() => handleInsertToken(')')} className="calc-btn-util">)</button>

          {/* Row 2 */}
          <button onClick={() => handleInsertToken('7')} className="calc-btn-num">7</button>
          <button onClick={() => handleInsertToken('8')} className="calc-btn-num">8</button>
          <button onClick={() => handleInsertToken('9')} className="calc-btn-num">9</button>
          <button onClick={() => handleInsertToken(' / ')} className="calc-btn-op">÷</button>

          {/* Row 3 */}
          <button onClick={() => handleInsertToken('4')} className="calc-btn-num">4</button>
          <button onClick={() => handleInsertToken('5')} className="calc-btn-num">5</button>
          <button onClick={() => handleInsertToken('6')} className="calc-btn-num">6</button>
          <button onClick={() => handleInsertToken(' * ')} className="calc-btn-op">×</button>

          {/* Row 4 */}
          <button onClick={() => handleInsertToken('1')} className="calc-btn-num">1</button>
          <button onClick={() => handleInsertToken('2')} className="calc-btn-num">2</button>
          <button onClick={() => handleInsertToken('3')} className="calc-btn-num">3</button>
          <button onClick={() => handleInsertToken(' - ')} className="calc-btn-op">−</button>

          {/* Row 5 */}
          <button onClick={() => handleInsertToken('0')} className="calc-btn-num">0</button>
          <button onClick={() => handleInsertToken('.')} className="calc-btn-num">.</button>
          <button onClick={() => handleInsertToken('%')} className="calc-btn-util">%</button>
          <button onClick={() => handleInsertToken(' + ')} className="calc-btn-op">+</button>

          {/* Row 6: Actions */}
          <button onClick={() => handleInsertToken('ans')} className="calc-btn-util font-mono text-indigo-300">ans</button>
          <button onClick={() => handleInsertToken('^')} className="calc-btn-util">xʸ</button>
          <button
            onClick={handleCalculateCommit}
            className="col-span-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 min-h-[46px] py-2.5 text-lg font-bold text-white shadow-lg shadow-indigo-600/30 hover:from-indigo-500 hover:to-indigo-400 active:scale-95 transition flex items-center justify-center gap-2 touch-manipulation"
            title="Calculate & Commit to History"
          >
            <span>=</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        /* 6-Column Scientific Matrix (Strictly aligned across all rows) */
        <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
          {/* Row 1 & 2: Specialized Scientific Functions */}
          {scientificMode === 'trig' && (
            <>
              <button onClick={() => handleInsertToken('sin(')} className="calc-btn-fn">sin</button>
              <button onClick={() => handleInsertToken('cos(')} className="calc-btn-fn">cos</button>
              <button onClick={() => handleInsertToken('tan(')} className="calc-btn-fn">tan</button>
              <button onClick={() => handleInsertToken('asin(')} className="calc-btn-fn">sin⁻¹</button>
              <button onClick={() => handleInsertToken('acos(')} className="calc-btn-fn">cos⁻¹</button>
              <button onClick={() => handleInsertToken('atan(')} className="calc-btn-fn">tan⁻¹</button>

              <button onClick={() => handleInsertToken('sinh(')} className="calc-btn-fn">sinh</button>
              <button onClick={() => handleInsertToken('cosh(')} className="calc-btn-fn">cosh</button>
              <button onClick={() => handleInsertToken('tanh(')} className="calc-btn-fn">tanh</button>
              <button onClick={() => handleInsertToken('ln(')} className="calc-btn-fn">ln</button>
              <button onClick={() => handleInsertToken('log10(')} className="calc-btn-fn">log₁₀</button>
              <button onClick={() => handleInsertToken('exp(')} className="calc-btn-fn">eˣ</button>
            </>
          )}

          {scientificMode === 'advanced' && (
            <>
              <button onClick={() => handleInsertToken('abs(')} className="calc-btn-fn">|x|</button>
              <button onClick={() => handleInsertToken('floor(')} className="calc-btn-fn">floor</button>
              <button onClick={() => handleInsertToken('ceil(')} className="calc-btn-fn">ceil</button>
              <button onClick={() => handleInsertToken('mod(')} className="calc-btn-fn">mod</button>
              <button onClick={() => handleInsertToken('gcd(')} className="calc-btn-fn">gcd</button>
              <button onClick={() => handleInsertToken('lcm(')} className="calc-btn-fn">lcm</button>

              <button onClick={() => handleInsertToken('!')} className={`calc-btn-fn ${isKeyActive('!')}`}>n!</button>
              <button onClick={() => handleInsertToken('combinations(')} className="calc-btn-fn">nCr</button>
              <button onClick={() => handleInsertToken('permutations(')} className="calc-btn-fn">nPr</button>
              <button onClick={() => handleInsertToken('cot(')} className="calc-btn-fn">cot</button>
              <button onClick={() => handleInsertToken('sec(')} className="calc-btn-fn">sec</button>
              <button onClick={() => handleInsertToken('csc(')} className="calc-btn-fn">csc</button>
            </>
          )}

          {/* Row 3: Constants & Core Control (6 items) */}
          <button onClick={() => handleInsertToken('pi')} className="calc-btn-util">π</button>
          <button onClick={() => handleInsertToken('e')} className={`calc-btn-util ${isKeyActive('e')}`}>e</button>
          <button onClick={() => handleInsertToken('(')} className={`calc-btn-util ${isKeyActive('(')}`}> ( </button>
          <button onClick={() => handleInsertToken(')')} className={`calc-btn-util ${isKeyActive(')')}`}> ) </button>
          <button onClick={handleDelete} className={`calc-btn-action flex items-center justify-center text-red-400 ${isKeyActive('DEL')}`} title="Backspace">
            <Delete className="h-4 w-4" />
          </button>
          <button onClick={handleClear} className={`calc-btn-action text-amber-400 ${isKeyActive('AC')}`} title="Clear All">
            AC
          </button>

          {/* Row 4: Powers & High-Priority Ops (6 items) */}
          <button onClick={() => handleInsertToken('^2')} className="calc-btn-util">x²</button>
          <button onClick={() => handleInsertToken('^')} className={`calc-btn-util ${isKeyActive('^')}`}>xʸ</button>
          <button onClick={() => handleInsertToken('sqrt(')} className="calc-btn-util">√x</button>
          <button onClick={() => handleInsertToken('%')} className={`calc-btn-util ${isKeyActive('%')}`}>%</button>
          <button onClick={() => handleInsertToken(' / ')} className={`calc-btn-op ${isKeyActive('/')}`}>÷</button>
          <button onClick={() => handleInsertToken(' * ')} className={`calc-btn-op ${isKeyActive('*')}`}>×</button>

          {/* Row 5: 7 8 9 - i 1/x (6 items) */}
          <button onClick={() => handleInsertToken('7')} className={`calc-btn-num ${isKeyActive('7')}`}>7</button>
          <button onClick={() => handleInsertToken('8')} className={`calc-btn-num ${isKeyActive('8')}`}>8</button>
          <button onClick={() => handleInsertToken('9')} className={`calc-btn-num ${isKeyActive('9')}`}>9</button>
          <button onClick={() => handleInsertToken(' - ')} className={`calc-btn-op ${isKeyActive('-')}`}>−</button>
          <button onClick={() => handleInsertToken('i')} className={`calc-btn-util ${isKeyActive('i')}`}>i</button>
          <button onClick={() => handleInsertToken('1/(')} className="calc-btn-util">1/x</button>

          {/* Row 6: 4 5 6 + ∛x ans (6 items) */}
          <button onClick={() => handleInsertToken('4')} className={`calc-btn-num ${isKeyActive('4')}`}>4</button>
          <button onClick={() => handleInsertToken('5')} className={`calc-btn-num ${isKeyActive('5')}`}>5</button>
          <button onClick={() => handleInsertToken('6')} className={`calc-btn-num ${isKeyActive('6')}`}>6</button>
          <button onClick={() => handleInsertToken(' + ')} className={`calc-btn-op ${isKeyActive('+')}`}>+</button>
          <button onClick={() => handleInsertToken('cbrt(')} className="calc-btn-util">∛x</button>
          <button onClick={() => handleInsertToken('ans')} className="calc-btn-util text-indigo-300 font-mono" title="Previous Answer">ans</button>

          {/* Row 7: 1 2 3 . 00 EXP (6 items) */}
          <button onClick={() => handleInsertToken('1')} className={`calc-btn-num ${isKeyActive('1')}`}>1</button>
          <button onClick={() => handleInsertToken('2')} className={`calc-btn-num ${isKeyActive('2')}`}>2</button>
          <button onClick={() => handleInsertToken('3')} className={`calc-btn-num ${isKeyActive('3')}`}>3</button>
          <button onClick={() => handleInsertToken('.')} className={`calc-btn-num ${isKeyActive('.')}`}>.</button>
          <button onClick={() => handleInsertToken('00')} className="calc-btn-num">00</button>
          <button onClick={() => handleInsertToken('e')} className={`calc-btn-util ${isKeyActive('e')}`}>EXP</button>

          {/* Row 8: 0 (span 2), ← (span 1), → (span 1), = (span 2) = exactly 6 columns */}
          <button onClick={() => handleInsertToken('0')} className={`col-span-2 calc-btn-num ${isKeyActive('0')}`}>0</button>
          <button onClick={() => handleMoveCursor('left')} className="calc-btn-util flex items-center justify-center" title="Cursor Left">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button onClick={() => handleMoveCursor('right')} className="calc-btn-util flex items-center justify-center" title="Cursor Right">
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            onClick={handleCalculateCommit}
            className={`col-span-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 min-h-[46px] py-2.5 text-base font-bold text-white shadow-lg shadow-indigo-600/30 hover:from-indigo-500 hover:to-indigo-400 active:scale-95 transition flex items-center justify-center gap-2 touch-manipulation ${isKeyActive('=')}`}
            title="Calculate & Commit to History (Enter or =)"
          >
            <span>=</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};
