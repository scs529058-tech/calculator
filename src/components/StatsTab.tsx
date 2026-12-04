import React, { useState, useEffect } from 'react';
import {
  computeDescriptiveStats,
  binomialProbability,
  normalCDF,
  normalPDF,
  poissonProbability,
  zScore,
  DescriptiveStats,
} from '../engine/statsEngine';
import { StepItem, HistoryItem } from '../types/math';
import { MathView } from './MathView';
import { CopyLatexButton } from './CopyLatexButton';
import { BarChart2, FileText, ArrowRight, Activity, Percent } from 'lucide-react';

interface StatsTabProps {
  onAddHistory: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => void;
  onOpenSteps: (title: string, expression: string, result: string, steps: StepItem[], topic?: string) => void;
}

export const StatsTab: React.FC<StatsTabProps> = ({
  onAddHistory,
  onOpenSteps,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'descriptive' | 'distributions'>('descriptive');

  // Descriptive stats input
  const [dataInput, setDataInput] = useState('12, 15, 18, 22, 22, 25, 30, 35, 40');
  const [stats, setStats] = useState<DescriptiveStats | null>(null);

  // Distribution states
  // Binomial
  const [binN, setBinN] = useState(10);
  const [binP, setBinP] = useState(0.5);
  const [binK, setBinK] = useState(5);
  const [binProb, setBinProb] = useState<number | null>(null);

  // Normal Distribution
  const [normMean, setNormMean] = useState(0);
  const [normSd, setNormSd] = useState(1);
  const [normX, setNormX] = useState(1.96);
  const [normCdfVal, setNormCdfVal] = useState<number | null>(null);

  // Poisson
  const [poiLambda, setPoiLambda] = useState(4);
  const [poiK, setPoiK] = useState(3);
  const [poiProb, setPoiProb] = useState<number | null>(null);

  // Run descriptive stats
  useEffect(() => {
    const raw = dataInput
      .split(/[\s,]+/)
      .map(s => parseFloat(s))
      .filter(n => !isNaN(n));

    if (raw.length > 0) {
      const computed = computeDescriptiveStats(raw);
      setStats(computed);
    } else {
      setStats(null);
    }
  }, [dataInput]);

  // Compute Binomial
  useEffect(() => {
    try {
      const p = binomialProbability(binN, binK, binP);
      setBinProb(Math.round(p * 1e6) / 1e6);
    } catch {
      setBinProb(null);
    }
  }, [binN, binP, binK]);

  // Compute Normal
  useEffect(() => {
    try {
      const cdf = normalCDF(normX, normMean, normSd);
      setNormCdfVal(Math.round(cdf * 1e5) / 1e5);
    } catch {
      setNormCdfVal(null);
    }
  }, [normX, normMean, normSd]);

  // Compute Poisson
  useEffect(() => {
    try {
      const p = poissonProbability(poiLambda, poiK);
      setPoiProb(Math.round(p * 1e6) / 1e6);
    } catch {
      setPoiProb(null);
    }
  }, [poiLambda, poiK]);

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <BarChart2 className="h-5 w-5 text-indigo-400" />
            <span>Statistics & Probability Engine</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Descriptive analysis, Box-plot metrics, Binomial, Poisson, and Normal distributions
          </p>
        </div>

        <div className="flex rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-xs font-semibold">
          <button
            onClick={() => setActiveSubTab('descriptive')}
            className={`rounded-md px-3 py-1.5 transition ${
              activeSubTab === 'descriptive' ? 'bg-indigo-600 text-white' : 'text-slate-400'
            }`}
          >
            Descriptive Statistics
          </button>
          <button
            onClick={() => setActiveSubTab('distributions')}
            className={`rounded-md px-3 py-1.5 transition ${
              activeSubTab === 'distributions' ? 'bg-indigo-600 text-white' : 'text-slate-400'
            }`}
          >
            Probability Distributions
          </button>
        </div>
      </div>

      {/* DESCRIPTIVE STATS */}
      {activeSubTab === 'descriptive' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Dataset (Separate with commas or spaces)
              </label>
              <span className="text-xs text-indigo-400 font-mono">
                {stats ? `${stats.count} elements` : '0 elements'}
              </span>
            </div>
            <textarea
              rows={2}
              value={dataInput}
              onChange={e => setDataInput(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-sm text-slate-100 focus:border-indigo-500 focus:outline-hidden"
              placeholder="e.g. 5, 8, 12, 14, 15, 18, 21"
            />
          </div>

          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="text-xs text-slate-400 mb-1">Mean (μ)</div>
                <div className="text-xl font-bold font-mono text-emerald-400">{stats.mean}</div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="text-xs text-slate-400 mb-1">Median (Q2)</div>
                <div className="text-xl font-bold font-mono text-cyan-400">{stats.median}</div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="text-xs text-slate-400 mb-1">Mode</div>
                <div className="text-xl font-bold font-mono text-indigo-400">
                  {stats.mode.length > 0 ? stats.mode.join(', ') : 'None'}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="text-xs text-slate-400 mb-1">Sample Std Dev (s)</div>
                <div className="text-xl font-bold font-mono text-pink-400">{stats.sampleSd}</div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="text-xs text-slate-400 mb-1">Sample Variance (s²)</div>
                <div className="text-xl font-bold font-mono text-slate-200">{stats.sampleVariance}</div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="text-xs text-slate-400 mb-1">Population Std Dev (σ)</div>
                <div className="text-xl font-bold font-mono text-slate-200">{stats.popSd}</div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="text-xs text-slate-400 mb-1">Interquartile Range (IQR)</div>
                <div className="text-xl font-bold font-mono text-emerald-400">{stats.iqr}</div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="text-xs text-slate-400 mb-1">Range [Min, Max]</div>
                <div className="text-base font-bold font-mono text-slate-200">
                  {stats.range} ({stats.min} to {stats.max})
                </div>
              </div>

              <div className="col-span-2 sm:col-span-3 lg:col-span-4 rounded-xl border border-slate-800 bg-slate-950/80 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="text-xs text-slate-400">
                    Five Number Summary: <span className="font-mono text-indigo-300">Min: {stats.min} | Q1: {stats.q1} | Med: {stats.median} | Q3: {stats.q3} | Max: {stats.max}</span>
                  </div>
                  <CopyLatexButton
                    latex={`\\bar{x} = ${stats.mean}, \\; s = ${stats.sampleSd}, \\; \\text{Med} = ${stats.median}`}
                    fallbackText={`Mean = ${stats.mean}, StdDev = ${stats.sampleSd}`}
                    size="xs"
                    variant="pill"
                  />
                </div>
                <button
                  onClick={() =>
                    onOpenSteps(
                      'Descriptive Statistics',
                      dataInput,
                      `Mean = ${stats.mean}, StdDev = ${stats.sampleSd}`,
                      stats.steps,
                      'Statistics'
                    )
                  }
                  className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>View Step-by-Step Derivation</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PROBABILITY DISTRIBUTIONS */}
      {activeSubTab === 'distributions' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Binomial Distribution */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Binomial Distribution B(n, p)
            </div>
            <div className="text-[11px] text-slate-500 font-mono">
              P(X = k) = nCk · p^k · (1-p)^(n-k)
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Trials (n):</label>
                <input
                  type="number"
                  value={binN}
                  onChange={e => setBinN(parseInt(e.target.value) || 1)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Success Probability (p):</label>
                <input
                  type="number"
                  step="0.05"
                  value={binP}
                  onChange={e => setBinP(parseFloat(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Successes (k):</label>
                <input
                  type="number"
                  value={binK}
                  onChange={e => setBinK(parseInt(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-slate-100"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>P(X = {binK})</span>
                {binProb !== null && (
                  <CopyLatexButton
                    latex={`P(X = ${binK}) = ${binProb}`}
                    size="xs"
                    variant="compact"
                  />
                )}
              </div>
              <div className="text-2xl font-bold font-mono text-emerald-400">
                {binProb !== null ? binProb : '—'}
              </div>
            </div>
          </div>

          {/* Normal Gaussian Distribution */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Normal Distribution N(μ, σ²)
            </div>
            <div className="text-[11px] text-slate-500 font-mono">
              Cumulative Probability P(X ≤ x)
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Mean (μ):</label>
                <input
                  type="number"
                  value={normMean}
                  onChange={e => setNormMean(parseFloat(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Std Dev (σ):</label>
                <input
                  type="number"
                  value={normSd}
                  onChange={e => setNormSd(parseFloat(e.target.value) || 1)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Value (x):</label>
                <input
                  type="number"
                  step="0.1"
                  value={normX}
                  onChange={e => setNormX(parseFloat(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-slate-100"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>P(X ≤ {normX})</span>
                {normCdfVal !== null && (
                  <CopyLatexButton
                    latex={`P(X \\le ${normX}) = ${normCdfVal}`}
                    size="xs"
                    variant="compact"
                  />
                )}
              </div>
              <div className="text-2xl font-bold font-mono text-cyan-400">
                {normCdfVal !== null ? normCdfVal : '—'}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Z = {((normX - normMean) / normSd).toFixed(2)}
              </div>
            </div>
          </div>

          {/* Poisson Distribution */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Poisson Distribution
            </div>
            <div className="text-[11px] text-slate-500 font-mono">
              P(X = k) = (λ^k · e^-λ) / k!
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Rate Parameter (λ):</label>
                <input
                  type="number"
                  step="0.5"
                  value={poiLambda}
                  onChange={e => setPoiLambda(parseFloat(e.target.value) || 1)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Occurrences (k):</label>
                <input
                  type="number"
                  value={poiK}
                  onChange={e => setPoiK(parseInt(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-slate-100"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 mt-6">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>P(X = {poiK})</span>
                {poiProb !== null && (
                  <CopyLatexButton
                    latex={`P(X = ${poiK}) = ${poiProb}`}
                    size="xs"
                    variant="compact"
                  />
                )}
              </div>
              <div className="text-2xl font-bold font-mono text-indigo-400">
                {poiProb !== null ? poiProb : '—'}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
