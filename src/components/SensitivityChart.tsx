import { useMemo, useState } from 'react';
import {
  generateSensitivityCurve,
  SWEEP_AXES,
  type StudentProfile,
  type SweepAxisKey,
} from '../lib/predictor';

interface SensitivityChartProps {
  profile: StudentProfile;
  onSelectValue: (field: SweepAxisKey, value: number) => void;
}

export function SensitivityChart({ profile, onSelectValue }: SensitivityChartProps) {
  const [activeAxisKey, setActiveAxisKey] = useState<SweepAxisKey>('studyHours');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const axis = useMemo(
    () => SWEEP_AXES.find((a) => a.key === activeAxisKey) ?? SWEEP_AXES[0],
    [activeAxisKey]
  );

  const curve = useMemo(
    () => generateSensitivityCurve(profile, axis),
    [profile, axis]
  );

  const width = 640;
  const height = 250;
  const pad = { top: 20, right: 24, bottom: 38, left: 44 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const yMin = 30;
  const yMax = 100;

  const scaleX = (x: number) =>
    pad.left + ((x - axis.min) / (axis.max - axis.min)) * plotW;
  const scaleY = (y: number) =>
    pad.top + plotH - ((Math.min(yMax, Math.max(yMin, y)) - yMin) / (yMax - yMin)) * plotH;

  const linePath = curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${scaleX(pt.x).toFixed(1)} ${scaleY(pt.score).toFixed(1)}`)
    .join(' ');

  const areaUpper = curve.map((pt) => `${scaleX(pt.x).toFixed(1)},${scaleY(pt.upper).toFixed(1)}`);
  const areaLower = [...curve]
    .reverse()
    .map((pt) => `${scaleX(pt.x).toFixed(1)},${scaleY(pt.lower).toFixed(1)}`);
  const bandPolygon = `M ${areaUpper.join(' L ')} L ${areaLower.join(' L ')} Z`;

  const currentVal = profile[axis.key];
  // Interpolate exact score at currentVal from nearest curve points or exact predict
  const currentClosest = curve.reduce((prev, curr) =>
    Math.abs(curr.x - currentVal) < Math.abs(prev.x - currentVal) ? curr : prev
  );

  const activePoint = hoveredIdx !== null ? curve[hoveredIdx] : currentClosest;
  const activeCx = scaleX(hoveredIdx !== null ? activePoint.x : currentVal);
  const activeCy = scaleY(activePoint.score);

  const yTicks = [40, 60, 75, 87, 100];
  const xTickCount = 5;
  const xTicks = Array.from({ length: xTickCount + 1 }, (_, i) => {
    const val = axis.min + ((axis.max - axis.min) * i) / xTickCount;
    return Math.round(val * 10) / 10;
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Sensitivity Trajectory
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any point along the curve to jump {axis.label.toLowerCase()} to that value.
          </p>
        </div>

        <div
          className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
          role="tablist"
          aria-label="Sensitivity axis selector"
        >
          {SWEEP_AXES.map((item) => {
            const selected = item.key === activeAxisKey;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setActiveAxisKey(item.key);
                  setHoveredIdx(null);
                }}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selected
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.key === 'studyHours'
                  ? 'Study'
                  : item.key === 'attendance'
                  ? 'Attendance'
                  : item.key === 'sleepHours'
                  ? 'Sleep'
                  : item.key === 'practiceTests'
                  ? 'Practice'
                  : 'Assignments'}
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative bg-slate-50/60 border border-slate-200 rounded-xl p-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {/* Horizontal gridlines */}
          {yTicks.map((tick) => {
            const y = scaleY(tick);
            const isPass = tick === 60;
            const isHonors = tick === 87;
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke={isHonors ? '#bae6fd' : isPass ? '#fecaca' : '#e2e8f0'}
                  strokeDasharray={isPass || isHonors ? '4 4' : undefined}
                  strokeWidth={1}
                />
                <text
                  x={pad.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className={`font-mono text-[10px] ${
                    isHonors ? 'fill-sky-700' : isPass ? 'fill-rose-600' : 'fill-slate-400'
                  }`}
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {/* Threshold annotations */}
          <text
            x={width - pad.right - 2}
            y={scaleY(87) - 5}
            textAnchor="end"
            className="fill-sky-700 font-mono text-[9.5px]"
          >
            Honors (87%)
          </text>
          <text
            x={width - pad.right - 2}
            y={scaleY(60) - 5}
            textAnchor="end"
            className="fill-rose-600 font-mono text-[9.5px]"
          >
            Pass Floor (60%)
          </text>

          {/* Confidence interval band */}
          <path d={bandPolygon} fill="#0284c7" fillOpacity={0.1} />

          {/* Main predicted score curve */}
          <path
            d={linePath}
            fill="none"
            stroke="#0284c7"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Current operating vertical guide */}
          <line
            x1={scaleX(currentVal)}
            y1={pad.top}
            x2={scaleX(currentVal)}
            y2={height - pad.bottom}
            stroke="#0f172a"
            strokeWidth={1}
            strokeDasharray="3 3"
            opacity={0.4}
          />

          {/* Hover crosshair & interactive hit zones */}
          {hoveredIdx !== null && (
            <line
              x1={activeCx}
              y1={pad.top}
              x2={activeCx}
              y2={height - pad.bottom}
              stroke="#0284c7"
              strokeWidth={1}
              opacity={0.45}
            />
          )}

          {/* Current student point */}
          <circle
            cx={scaleX(currentVal)}
            cy={scaleY(currentClosest.score)}
            r={5.5}
            fill="#0284c7"
            stroke="#ffffff"
            strokeWidth={2}
          />

          {/* Hovered preview point */}
          {hoveredIdx !== null && (
            <circle
              cx={activeCx}
              cy={activeCy}
              r={5}
              fill="#0f172a"
              stroke="#ffffff"
              strokeWidth={2}
            />
          )}

          {/* X-axis ticks */}
          {xTicks.map((tick, idx) => (
            <text
              key={idx}
              x={scaleX(tick)}
              y={height - pad.bottom + 18}
              textAnchor="middle"
              className="fill-slate-500 font-mono text-[10px]"
            >
              {tick}
            </text>
          ))}
          <text
            x={pad.left + plotW / 2}
            y={height - 4}
            textAnchor="middle"
            className="fill-slate-500 text-[11px] font-medium"
          >
            {axis.label} ({axis.unit})
          </text>

          {/* Interactive hit rectangles for smooth hover + click */}
          {curve.map((pt, idx) => {
            const sliceW = plotW / curve.length;
            const rectX = scaleX(pt.x) - sliceW / 2;
            return (
              <rect
                key={pt.x}
                x={Math.max(pad.left, rectX)}
                y={pad.top}
                width={sliceW}
                height={plotH}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onClick={() => onSelectValue(axis.key, pt.x)}
              />
            );
          })}
        </svg>

        {/* Live numeric readout strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 mt-1 border-t border-slate-200/80 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-800">
              {hoveredIdx !== null ? 'Preview Point:' : 'Current Point:'}
            </span>
            <span className="font-mono text-slate-900">
              {hoveredIdx !== null ? activePoint.x : currentVal} {axis.unit}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Predicted{' '}
              <strong className="font-mono text-sky-700">
                {activePoint.score.toFixed(1)}%
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-500">
              CI {activePoint.lower.toFixed(1)}–{activePoint.upper.toFixed(1)}%
            </span>
          </div>
          <span className="text-slate-400">Shaded region = 95% interval</span>
        </div>
      </div>
    </div>
  );
}
