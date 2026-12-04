import React, { useState } from 'react';
import { GeometryShape, GeometryType, LineInputMode } from '../types/geometry';
import { getGeometryEquationString } from '../engine/geometryEngine';
import { useTheme } from '../context/ThemeContext';
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Shapes,
  Circle as CircleIcon,
  Minus,
  Spline,
  Compass,
} from 'lucide-react';

const PRESET_GEOM_COLORS = [
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#10b981', // Emerald
  '#8b5cf6', // Violet
  '#f97316', // Orange
];

interface GeometryControlsProps {
  shapes: GeometryShape[];
  onAddShape: (shape: GeometryShape) => void;
  onUpdateShape: (id: string, updates: Partial<GeometryShape>) => void;
  onRemoveShape: (id: string) => void;
  onLoadPreset?: (presetId: string) => void;
}

export const GeometryControls: React.FC<GeometryControlsProps> = ({
  shapes,
  onAddShape,
  onUpdateShape,
  onRemoveShape,
}) => {
  const { isLight } = useTheme();
  const [selectedType, setSelectedType] = useState<GeometryType>('line');
  const [isAdding, setIsAdding] = useState(false);

  // Line form state
  const [lineMode, setLineMode] = useState<LineInputMode>('standard');
  const [lineA, setLineA] = useState('3');
  const [lineB, setLineB] = useState('4');
  const [lineC, setLineC] = useState('25');
  const [lineSlope, setLineSlope] = useState('1');
  const [lineIntercept, setLineIntercept] = useState('0');
  const [lineXIntercept, setLineXIntercept] = useState('3');

  // Curve form state
  const [h, setH] = useState('0');
  const [k, setK] = useState('0');
  const [r, setR] = useState('5');
  const [a, setA] = useState('5');
  const [b, setB] = useState('3');
  const [orientation, setOrientation] = useState<'horizontal' | 'vertical'>('horizontal');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `geom-${Date.now()}`;
    const nextColor = PRESET_GEOM_COLORS[shapes.length % PRESET_GEOM_COLORS.length];

    let newShape: GeometryShape;

    if (selectedType === 'line') {
      const mode = lineMode;
      const count = shapes.filter(s => s.type === 'line').length + 1;
      newShape = {
        id,
        name: `L_${count}`,
        type: 'line',
        color: nextColor,
        visible: true,
        lineMode: mode,
        lineA: parseFloat(lineA) || 1,
        lineB: parseFloat(lineB) || -1,
        lineC: parseFloat(lineC) || 0,
        lineSlope: parseFloat(lineSlope) || 1,
        lineIntercept: parseFloat(lineIntercept) || 0,
        lineXIntercept: parseFloat(lineXIntercept) || 0,
        h: 0,
        k: 0,
      };
    } else if (selectedType === 'circle') {
      const count = shapes.filter(s => s.type === 'circle').length + 1;
      newShape = {
        id,
        name: `C_${count}`,
        type: 'circle',
        color: nextColor,
        visible: true,
        h: parseFloat(h) || 0,
        k: parseFloat(k) || 0,
        r: Math.abs(parseFloat(r)) || 5,
      };
    } else if (selectedType === 'ellipse') {
      const count = shapes.filter(s => s.type === 'ellipse').length + 1;
      newShape = {
        id,
        name: `E_${count}`,
        type: 'ellipse',
        color: nextColor,
        visible: true,
        h: parseFloat(h) || 0,
        k: parseFloat(k) || 0,
        a: Math.abs(parseFloat(a)) || 5,
        b: Math.abs(parseFloat(b)) || 3,
      };
    } else if (selectedType === 'parabola') {
      const count = shapes.filter(s => s.type === 'parabola').length + 1;
      newShape = {
        id,
        name: `P_${count}`,
        type: 'parabola',
        color: nextColor,
        visible: true,
        h: parseFloat(h) || 0,
        k: parseFloat(k) || 0,
        a: parseFloat(a) || 1,
        orientation,
      };
    } else {
      // Hyperbola
      const count = shapes.filter(s => s.type === 'hyperbola').length + 1;
      newShape = {
        id,
        name: `H_${count}`,
        type: 'hyperbola',
        color: nextColor,
        visible: true,
        h: parseFloat(h) || 0,
        k: parseFloat(k) || 0,
        a: Math.abs(parseFloat(a)) || 4,
        b: Math.abs(parseFloat(b)) || 3,
      };
    }

    onAddShape(newShape);
    setIsAdding(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-amber-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Geometric Shapes ({shapes.length})
          </span>
        </div>
        <button
          id="toggle-add-shape-btn"
          onClick={() => setIsAdding(!isAdding)}
          className="flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-amber-500 transition shadow-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{isAdding ? 'Cancel' : 'Add Shape'}</span>
        </button>
      </div>

      {/* Add Shape Form */}
      {isAdding && (
        <form
          onSubmit={handleCreate}
          className={`rounded-xl border p-3.5 space-y-3 ${
            isLight ? 'border-amber-400 bg-white shadow-md' : 'border-amber-500/30 bg-slate-950'
          }`}
        >
          <div className={`flex items-center justify-between border-b pb-2 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
            <span className={`text-xs font-bold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>New Geometric Entity</span>
            <div className="flex gap-1">
              {(['line', 'circle', 'ellipse', 'parabola', 'hyperbola'] as GeometryType[]).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedType(t)}
                  className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase transition ${
                    selectedType === t
                      ? 'bg-amber-600 text-white'
                      : isLight ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Line Inputs */}
          {selectedType === 'line' && (
            <div className="space-y-2.5 text-xs">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setLineMode('standard')}
                  className={`flex-1 rounded-lg border py-1 text-[11px] font-medium transition ${
                    lineMode === 'standard'
                      ? 'border-amber-500 bg-amber-500/10 text-amber-300'
                      : 'border-slate-800 text-slate-400'
                  }`}
                >
                  Ax + By = C
                </button>
                <button
                  type="button"
                  onClick={() => setLineMode('slope-intercept')}
                  className={`flex-1 rounded-lg border py-1 text-[11px] font-medium transition ${
                    lineMode === 'slope-intercept'
                      ? 'border-amber-500 bg-amber-500/10 text-amber-300'
                      : 'border-slate-800 text-slate-400'
                  }`}
                >
                  y = mx + c
                </button>
                <button
                  type="button"
                  onClick={() => setLineMode('vertical')}
                  className={`flex-1 rounded-lg border py-1 text-[11px] font-medium transition ${
                    lineMode === 'vertical'
                      ? 'border-amber-500 bg-amber-500/10 text-amber-300'
                      : 'border-slate-800 text-slate-400'
                  }`}
                >
                  x = k
                </button>
              </div>

              {lineMode === 'standard' && (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">A</label>
                    <input
                      type="number"
                      step="any"
                      value={lineA}
                      onChange={e => setLineA(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">B</label>
                    <input
                      type="number"
                      step="any"
                      value={lineB}
                      onChange={e => setLineB(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">C</label>
                    <input
                      type="number"
                      step="any"
                      value={lineC}
                      onChange={e => setLineC(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                    />
                  </div>
                </div>
              )}

              {lineMode === 'slope-intercept' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Slope m</label>
                    <input
                      type="number"
                      step="any"
                      value={lineSlope}
                      onChange={e => setLineSlope(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Intercept c</label>
                    <input
                      type="number"
                      step="any"
                      value={lineIntercept}
                      onChange={e => setLineIntercept(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                    />
                  </div>
                </div>
              )}

              {lineMode === 'vertical' && (
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Vertical x = k</label>
                  <input
                    type="number"
                    step="any"
                    value={lineXIntercept}
                    onChange={e => setLineXIntercept(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                  />
                </div>
              )}
            </div>
          )}

          {/* Circle Inputs */}
          {selectedType === 'circle' && (
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Center h</label>
                <input
                  type="number"
                  step="any"
                  value={h}
                  onChange={e => setH(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Center k</label>
                <input
                  type="number"
                  step="any"
                  value={k}
                  onChange={e => setK(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Radius r</label>
                <input
                  type="number"
                  min="0.1"
                  step="any"
                  value={r}
                  onChange={e => setR(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                />
              </div>
            </div>
          )}

          {/* Ellipse Inputs */}
          {selectedType === 'ellipse' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Center h</label>
                <input
                  type="number"
                  step="any"
                  value={h}
                  onChange={e => setH(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Center k</label>
                <input
                  type="number"
                  step="any"
                  value={k}
                  onChange={e => setK(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Semi-axis a</label>
                <input
                  type="number"
                  min="0.1"
                  step="any"
                  value={a}
                  onChange={e => setA(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Semi-axis b</label>
                <input
                  type="number"
                  min="0.1"
                  step="any"
                  value={b}
                  onChange={e => setB(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                />
              </div>
            </div>
          )}

          {/* Parabola Inputs */}
          {selectedType === 'parabola' && (
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Vertex h</label>
                  <input
                    type="number"
                    step="any"
                    value={h}
                    onChange={e => setH(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Vertex k</label>
                  <input
                    type="number"
                    step="any"
                    value={k}
                    onChange={e => setK(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Param a (4a)</label>
                  <input
                    type="number"
                    step="any"
                    value={a}
                    onChange={e => setA(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setOrientation('horizontal')}
                  className={`flex-1 rounded-lg border py-1 text-[11px] font-medium transition ${
                    orientation === 'horizontal'
                      ? 'border-amber-500 bg-amber-500/10 text-amber-300'
                      : 'border-slate-800 text-slate-400'
                  }`}
                >
                  (y - k)² = 4a(x - h)
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation('vertical')}
                  className={`flex-1 rounded-lg border py-1 text-[11px] font-medium transition ${
                    orientation === 'vertical'
                      ? 'border-amber-500 bg-amber-500/10 text-amber-300'
                      : 'border-slate-800 text-slate-400'
                  }`}
                >
                  (x - h)² = 4a(y - k)
                </button>
              </div>
            </div>
          )}

          {/* Hyperbola Inputs */}
          {selectedType === 'hyperbola' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Center h</label>
                <input
                  type="number"
                  step="any"
                  value={h}
                  onChange={e => setH(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Center k</label>
                <input
                  type="number"
                  step="any"
                  value={k}
                  onChange={e => setK(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Semi-axis a</label>
                <input
                  type="number"
                  min="0.1"
                  step="any"
                  value={a}
                  onChange={e => setA(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Semi-axis b</label>
                <input
                  type="number"
                  min="0.1"
                  step="any"
                  value={b}
                  onChange={e => setB(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 p-1.5 font-mono text-slate-100"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="rounded-lg border border-slate-800 px-3 py-1 text-xs text-slate-400 hover:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-amber-600 px-4 py-1 text-xs font-semibold text-white hover:bg-amber-500 shadow-md"
            >
              Add to Graph
            </button>
          </div>
        </form>
      )}

      {/* Shapes List */}
      <div className="space-y-2">
        {shapes.map(shape => {
          const eq = getGeometryEquationString(shape).text;
          return (
            <div
              key={shape.id}
              className={`group flex items-center justify-between rounded-xl border p-2.5 transition ${
                isLight ? 'border-slate-200 bg-white shadow-xs hover:border-slate-300' : 'border-slate-800/80 bg-slate-950/60 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="h-3 w-3 rounded-full shrink-0"
                  style={{ backgroundColor: shape.color }}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className={`font-semibold text-xs ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>{shape.name}</span>
                    <span className={`rounded-md px-1.5 py-0.2 text-[9px] uppercase font-bold ${
                      isLight ? 'bg-slate-100 text-slate-600 border border-slate-200' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {shape.type}
                    </span>
                  </div>
                  <div className={`text-[11px] font-mono truncate mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    {eq}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onUpdateShape(shape.id, { visible: !shape.visible })}
                  className={`rounded-md p-1 transition ${
                    isLight ? 'text-slate-500 hover:bg-slate-100 hover:text-slate-800' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                  title={shape.visible ? 'Hide geometry' : 'Show geometry'}
                >
                  {shape.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 text-slate-400" />}
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveShape(shape.id)}
                  className="rounded-md p-1 text-slate-400 hover:bg-red-500/10 hover:text-red-500 transition"
                  title="Remove geometry"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
