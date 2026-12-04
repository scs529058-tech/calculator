import React from 'react';
import { IntersectionDetail } from '../types/geometry';
import { useTheme } from '../context/ThemeContext';
import { Target, CircleDot, Crosshair, Sparkles } from 'lucide-react';
import { formatPoint2D } from '../engine/graphGrid';

interface IntersectionsPanelProps {
  intersections: IntersectionDetail[];
  hoveredIntersection: IntersectionDetail | null;
  onSelectIntersection: (detail: IntersectionDetail) => void;
  showAllIntersections: boolean;
  onToggleShowAll: () => void;
  activeDecimals?: number;
}

export const IntersectionsPanel: React.FC<IntersectionsPanelProps> = ({
  intersections,
  hoveredIntersection,
  onSelectIntersection,
  showAllIntersections,
  onToggleShowAll,
  activeDecimals = 1,
}) => {
  const { isLight } = useTheme();
  const axisIntersections = intersections.filter(i => i.type === 'axis-x' || i.type === 'axis-y');
  const curveIntersections = intersections.filter(i => i.type !== 'axis-x' && i.type !== 'axis-y');

  return (
    <div className={`rounded-xl border p-3 space-y-3 ${
      isLight ? 'border-slate-200 bg-white shadow-xs' : 'border-slate-800 bg-slate-950/60'
    }`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Target className={`h-4 w-4 ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />
          <span className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>
            Detected Intersections ({intersections.length})
          </span>
        </div>
        <button
          onClick={onToggleShowAll}
          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
            showAllIntersections
              ? isLight ? 'bg-emerald-50 text-emerald-700 border border-emerald-300' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : isLight ? 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200' : 'bg-slate-800 text-slate-400'
          }`}
        >
          {showAllIntersections ? 'Pins Visible' : 'Pins Hidden'}
        </button>
      </div>

      {intersections.length === 0 ? (
        <p className="text-[11px] text-slate-500 italic">
          No axis or geometry intersections detected in current range. Add straight lines, circles, or functions.
        </p>
      ) : (
        <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1 text-xs">
          {/* Curve & Geometry intersections */}
          {curveIntersections.length > 0 && (
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                Curves & Geometries ({curveIntersections.length})
              </span>
              <div className="space-y-1">
                {curveIntersections.map((item, idx) => {
                  const isHovered =
                    hoveredIntersection &&
                    Math.hypot(
                      hoveredIntersection.point.x - item.point.x,
                      hoveredIntersection.point.y - item.point.y
                    ) < 1e-3;

                  return (
                    <button
                      key={`curve-${idx}`}
                      onClick={() => onSelectIntersection(item)}
                      className={`w-full flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left transition font-mono ${
                        isHovered
                          ? isLight ? 'border-amber-400 bg-amber-50 text-amber-900' : 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : isLight ? 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100' : 'border-slate-800/80 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Crosshair className={`h-3 w-3 shrink-0 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />
                        <span className="text-[11px] font-medium truncate">
                          {item.entityA} ∩ {item.entityB}
                        </span>
                      </div>
                      <span className={`text-[11px] font-bold shrink-0 ${isLight ? 'text-amber-700' : 'text-amber-300'}`}>
                        {formatPoint2D(item.point.x, item.point.y, activeDecimals)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Axis Intersections */}
          {axisIntersections.length > 0 && (
            <div className="space-y-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-blue-700' : 'text-cyan-400'}`}>
                Axis Intercepts ({axisIntersections.length})
              </span>
              <div className="space-y-1">
                {axisIntersections.map((item, idx) => {
                  const isHovered =
                    hoveredIntersection &&
                    Math.hypot(
                      hoveredIntersection.point.x - item.point.x,
                      hoveredIntersection.point.y - item.point.y
                    ) < 1e-3;

                  const isX = item.type === 'axis-x';

                  return (
                    <button
                      key={`axis-${idx}`}
                      onClick={() => onSelectIntersection(item)}
                      className={`w-full flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left transition font-mono ${
                        isHovered
                          ? isLight ? 'border-blue-400 bg-blue-50 text-blue-900' : 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : isLight ? 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100' : 'border-slate-800/80 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <CircleDot
                          className={`h-3 w-3 shrink-0 ${
                            isX ? 'text-emerald-400' : 'text-cyan-400'
                          }`}
                        />
                        <span className="text-[11px] font-medium truncate">
                          {item.entityA} ({isX ? 'X-axis' : 'Y-axis'})
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-bold shrink-0 ${
                          isX ? 'text-emerald-400' : 'text-cyan-400'
                        }`}
                      >
                        {formatPoint2D(item.point.x, item.point.y, activeDecimals)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
