import type { StandingLevel } from '../lib/predictor';

interface ScoreArcGaugeProps {
  score: number;
  lowerBound: number;
  upperBound: number;
  standing: StandingLevel;
}

export function ScoreArcGauge({
  score,
  lowerBound,
  upperBound,
  standing,
}: ScoreArcGaugeProps) {
  const radius = 84;
  const strokeWidth = 12;
  const cx = 110;
  const cy = 104;

  // Semi-circle from 180 deg to 0 deg (left to right)
  const startAngle = Math.PI;
  const endAngle = 0;

  const polarToCartesian = (angleRad: number) => ({
    x: cx + radius * Math.cos(angleRad),
    y: cy - radius * Math.sin(angleRad),
  });

  const describeArc = (pctStart: number, pctEnd: number) => {
    const a1 = startAngle - (pctStart / 100) * Math.PI;
    const a2 = startAngle - (pctEnd / 100) * Math.PI;
    const p1 = polarToCartesian(a1);
    const p2 = polarToCartesian(a2);
    const largeArc = Math.abs(pctEnd - pctStart) > 100 ? 1 : 0;
    return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  };

  const trackEnd = polarToCartesian(endAngle);
  const trackStart = polarToCartesian(startAngle);
  const trackPath = `M ${trackStart.x.toFixed(2)} ${trackStart.y.toFixed(2)} A ${radius} ${radius} 0 0 1 ${trackEnd.x.toFixed(2)} ${trackEnd.y.toFixed(2)}`;

  const strokeColor =
    standing === 'honors'
      ? '#0284c7'
      : standing === 'nominal'
      ? '#059669'
      : standing === 'watch'
      ? '#d97706'
      : '#dc2626';

  const bandColor =
    standing === 'honors'
      ? '#bae6fd'
      : standing === 'nominal'
      ? '#a7f3d0'
      : standing === 'watch'
      ? '#fde68a'
      : '#fecaca';

  const markerAngle = startAngle - (Math.min(100, Math.max(0, score)) / 100) * Math.PI;
  const markerPos = polarToCartesian(markerAngle);

  // Threshold ticks at 60% (pass) and 87% (honors)
  const passTickOuter = cx + (radius + 10) * Math.cos(startAngle - 0.6 * Math.PI);
  const passTickOuterY = cy - (radius + 10) * Math.sin(startAngle - 0.6 * Math.PI);
  const passTickInner = cx + (radius - 9) * Math.cos(startAngle - 0.6 * Math.PI);
  const passTickInnerY = cy - (radius - 9) * Math.sin(startAngle - 0.6 * Math.PI);

  const honorsTickOuter = cx + (radius + 10) * Math.cos(startAngle - 0.87 * Math.PI);
  const honorsTickOuterY = cy - (radius + 10) * Math.sin(startAngle - 0.87 * Math.PI);
  const honorsTickInner = cx + (radius - 9) * Math.cos(startAngle - 0.87 * Math.PI);
  const honorsTickInnerY = cy - (radius - 9) * Math.sin(startAngle - 0.87 * Math.PI);

  return (
    <div className="relative flex flex-col items-center">
      <svg
        viewBox="0 0 220 128"
        className="w-56 h-32 overflow-visible"
        role="img"
        aria-label={`Predicted score ${score.toFixed(1)} percent, confidence interval ${lowerBound.toFixed(1)} to ${upperBound.toFixed(1)} percent`}
      >
        {/* Background track */}
        <path
          d={trackPath}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />

        {/* 95% confidence interval highlight band */}
        <path
          d={describeArc(lowerBound, upperBound)}
          fill="none"
          stroke={bandColor}
          strokeWidth={strokeWidth + 4}
          strokeLinecap="round"
        />

        {/* Primary predicted score arc */}
        <path
          d={describeArc(0, score)}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className="transition-[stroke] duration-200"
        />

        {/* Reference threshold tick marks */}
        <line
          x1={passTickInner}
          y1={passTickInnerY}
          x2={passTickOuter}
          y2={passTickOuterY}
          stroke="#64748b"
          strokeWidth={1.5}
        />
        <line
          x1={honorsTickInner}
          y1={honorsTickInnerY}
          x2={honorsTickOuter}
          y2={honorsTickOuterY}
          stroke="#0284c7"
          strokeWidth={1.5}
        />

        {/* Active operating point dot */}
        <circle
          cx={markerPos.x}
          cy={markerPos.y}
          r={6}
          fill="#ffffff"
          stroke={strokeColor}
          strokeWidth={3}
        />

        {/* Center score readout */}
        <text
          x={cx}
          y={cy - 18}
          textAnchor="middle"
          className="fill-slate-900 font-mono text-[30px] font-semibold"
        >
          {score.toFixed(1)}%
        </text>
        <text
          x={cx}
          y={cy + 2}
          textAnchor="middle"
          className="fill-slate-500 font-mono text-[11px]"
        >
          95% CI: {lowerBound.toFixed(1)}–{upperBound.toFixed(1)}%
        </text>

        {/* Scale anchors */}
        <text x={cx - radius} y={cy + 18} textAnchor="middle" className="fill-slate-400 font-mono text-[10px]">
          0%
        </text>
        <text x={cx + radius} y={cy + 18} textAnchor="middle" className="fill-slate-400 font-mono text-[10px]">
          100%
        </text>
      </svg>
    </div>
  );
}
