import { ArrowDownRight, ArrowUpRight, Pin, PinOff, RotateCcw } from 'lucide-react';
import {
  ARCHETYPE_PRESETS,
  type PredictionResult,
  type StudentProfile,
  type SweepAxisKey,
  type TutoringTier,
} from '../lib/predictor';
import { ScoreArcGauge } from './ScoreArcGauge';
import { SensitivityChart } from './SensitivityChart';
import { StandingStatus } from './StandingStatus';

interface SimulatorViewProps {
  profile: StudentProfile;
  prediction: PredictionResult;
  pinnedBaseline: { profile: StudentProfile; prediction: PredictionResult } | null;
  onUpdateProfile: (next: StudentProfile) => void;
  onReset: () => void;
  onTogglePinBaseline: () => void;
}

interface SliderControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  hint?: string;
  onChange: (value: number) => void;
}

function SliderControl({
  id,
  label,
  value,
  min,
  max,
  step,
  unit,
  hint,
  onChange,
}: SliderControlProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-slate-800">
          {label}
        </label>
        <span className="font-mono text-sm font-semibold text-slate-900 whitespace-nowrap">
          {step < 1 ? value.toFixed(1) : Math.round(value)} {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="scholar-slider"
      />
      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
        <span>
          {min} {unit}
        </span>
        {hint && <span className="font-sans text-slate-400">{hint}</span>}
        <span>
          {max} {unit}
        </span>
      </div>
    </div>
  );
}

export function SimulatorView({
  profile,
  prediction,
  pinnedBaseline,
  onUpdateProfile,
  onReset,
  onTogglePinBaseline,
}: SimulatorViewProps) {
  const updateField = <K extends keyof StudentProfile>(
    field: K,
    value: StudentProfile[K]
  ) => {
    onUpdateProfile({ ...profile, [field]: value });
  };

  const handleSelectAxisValue = (field: SweepAxisKey, value: number) => {
    updateField(field, value);
  };

  const maxAbsContribution = Math.max(
    4,
    ...prediction.contributions.map((c) => Math.abs(c.points))
  );

  const deltaFromPin = pinnedBaseline
    ? Math.round((prediction.predictedScore - pinnedBaseline.prediction.predictedScore) * 10) / 10
    : null;

  return (
    <div className="space-y-6">
      {/* Page lead + Quick Archetypes */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Student Performance Simulator
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5">
            Adjust study habits, attendance, sleep, and prior academic foundation to forecast final exam outcomes and test targeted interventions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">
            Load Archetype:
          </span>
          {ARCHETYPE_PRESETS.map((preset) => {
            const isSelected = profile.name === preset.profile.name &&
              profile.priorScore === preset.profile.priorScore &&
              profile.studyHours === preset.profile.studyHours;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onUpdateProfile({ ...preset.profile })}
                title={preset.summary}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-sky-50 border-sky-200 text-sky-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-Zone Sandbox Layout: Control Deck (left) + Interactive Stage (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Parameter Control Deck */}
        <section
          aria-label="Student input parameters"
          className="lg:col-span-5 xl:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-6"
        >
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="min-w-0 flex-1">
              <label
                htmlFor="student-name-input"
                className="block text-xs font-medium text-slate-500 mb-1"
              >
                Student Profile Label
              </label>
              <input
                id="student-name-input"
                type="text"
                value={profile.name ?? ''}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="Enter student name"
                className="w-full px-3 py-1.5 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600 focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={onReset}
              className="mt-5 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>

          <div className="space-y-5">
            <SliderControl
              id="prior-score"
              label="Prior Academic Average"
              value={profile.priorScore}
              min={30}
              max={100}
              step={1}
              unit="%"
              hint="Baseline GPA signal"
              onChange={(v) => updateField('priorScore', v)}
            />

            <SliderControl
              id="study-hours"
              label="Weekly Study Hours"
              value={profile.studyHours}
              min={0}
              max={35}
              step={0.5}
              unit="hrs/wk"
              hint="Diminishing return >24h"
              onChange={(v) => updateField('studyHours', v)}
            />

            <SliderControl
              id="attendance-rate"
              label="Class Attendance Rate"
              value={profile.attendance}
              min={40}
              max={100}
              step={1}
              unit="%"
              hint="Steep drop below 72%"
              onChange={(v) => updateField('attendance', v)}
            />

            <SliderControl
              id="assignment-completion"
              label="Assignment Completion"
              value={profile.assignmentCompletion}
              min={0}
              max={100}
              step={1}
              unit="%"
              onChange={(v) => updateField('assignmentCompletion', v)}
            />

            <SliderControl
              id="sleep-hours"
              label="Average Nightly Sleep"
              value={profile.sleepHours}
              min={4}
              max={10}
              step={0.1}
              unit="hrs/nt"
              hint="Optimal 7.5–8.2 hrs"
              onChange={(v) => updateField('sleepHours', v)}
            />

            <SliderControl
              id="practice-tests"
              label="Practice Exams / Recall"
              value={profile.practiceTests}
              min={0}
              max={10}
              step={1}
              unit="sessions/mo"
              onChange={(v) => updateField('practiceTests', v)}
            />

            <SliderControl
              id="extracurricular-hours"
              label="Extracurricular Commitments"
              value={profile.extracurricularHours}
              min={0}
              max={20}
              step={1}
              unit="hrs/wk"
              hint="Balanced 4–8 hrs"
              onChange={(v) => updateField('extracurricularHours', v)}
            />
          </div>

          <div className="pt-4 border-t border-slate-100">
            <span className="block text-sm font-medium text-slate-800 mb-2">
              Academic Support Tier
            </span>
            <div
              className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg"
              role="group"
              aria-label="Academic support tier"
            >
              {(
                [
                  { id: 'none', label: 'Self-Directed' },
                  { id: 'peer', label: 'Peer Group' },
                  { id: 'faculty', label: 'Faculty 1-on-1' },
                ] as { id: TutoringTier; label: string }[]
              ).map((tier) => {
                const active = profile.tutoringSupport === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => updateField('tutoringSupport', tier.id)}
                    className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right Zone: Interactive Prediction Stage */}
        <section
          aria-label="Prediction results and interactive analysis"
          className="lg:col-span-7 xl:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-8"
        >
          {/* Top Outcome Stage */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-8 pb-6 border-b border-slate-200">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <ScoreArcGauge
                score={prediction.predictedScore}
                lowerBound={prediction.lowerBound}
                upperBound={prediction.upperBound}
                standing={prediction.standing}
              />

              <div className="space-y-3 text-center sm:text-left">
                <div>
                  <div className="text-xs font-medium text-slate-500">
                    Projected Final Outcome
                    {profile.name ? ` · ${profile.name}` : ''}
                  </div>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-1">
                    <span className="font-display text-2xl font-bold text-slate-900 font-mono">
                      Grade {prediction.letterGrade}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      /
                    </span>
                    <span className="font-mono text-base font-medium text-slate-700">
                      {prediction.gpa.toFixed(2)} GPA
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
                  <StandingStatus
                    standing={prediction.standing}
                    label={prediction.standingLabel}
                  />
                  {deltaFromPin !== null && (
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-xs font-semibold ${
                        deltaFromPin > 0
                          ? 'text-emerald-700'
                          : deltaFromPin < 0
                          ? 'text-rose-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {deltaFromPin > 0 ? (
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : deltaFromPin < 0 ? (
                        <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : null}
                      {deltaFromPin > 0 ? `+${deltaFromPin.toFixed(1)}` : deltaFromPin.toFixed(1)} pts vs. pinned
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-1 text-xs text-slate-600">
                  <span>
                    Pass Probability:{' '}
                    <strong className="font-mono text-slate-900">
                      {prediction.passProbability.toFixed(1)}%
                    </strong>
                  </span>
                  <span>
                    Honors Probability:{' '}
                    <strong className="font-mono text-slate-900">
                      {prediction.honorsProbability.toFixed(1)}%
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
              <button
                type="button"
                onClick={onTogglePinBaseline}
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  pinnedBaseline
                    ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                {pinnedBaseline ? (
                  <>
                    <PinOff className="w-3.5 h-3.5" aria-hidden="true" />
                    Clear Pinned Baseline
                  </>
                ) : (
                  <>
                    <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                    Pin Baseline for What-If
                  </>
                )}
              </button>
              {pinnedBaseline && (
                <span className="text-[11px] font-mono text-slate-500 text-center sm:text-right">
                  Pinned: {pinnedBaseline.prediction.predictedScore.toFixed(1)}% (
                  {pinnedBaseline.prediction.letterGrade})
                </span>
              )}
            </div>
          </div>

          {/* Interactive Sensitivity Curve */}
          <SensitivityChart
            profile={profile}
            onSelectValue={handleSelectAxisValue}
          />

          {/* Factor Contribution Attribution & Highest-ROI Interventions */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 pt-6 border-t border-slate-200">
            {/* Diverging Contribution Bars */}
            <div className="xl:col-span-7 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Score Attribution vs. Cohort Mean
                </h3>
                <span className="text-xs font-mono text-slate-500">
                  Baseline {prediction.baselineScore.toFixed(1)}%
                </span>
              </div>

              <div className="space-y-2.5">
                {prediction.contributions.map((item) => {
                  const pctWidth = Math.min(
                    100,
                    (Math.abs(item.points) / maxAbsContribution) * 100
                  );
                  const isPos = item.points > 0;
                  const isNeg = item.points < 0;

                  return (
                    <div
                      key={item.key}
                      className="grid grid-cols-12 items-center gap-3 text-xs"
                    >
                      <div className="col-span-5 min-w-0">
                        <div className="font-medium text-slate-800 truncate">
                          {item.label}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 truncate">
                          {item.currentValue}
                        </div>
                      </div>

                      <div className="col-span-5 flex items-center h-5">
                        <div className="relative w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="absolute top-0 bottom-0 left-1/2 w-px bg-slate-300 z-10"
                            aria-hidden="true"
                          />
                          {isPos && (
                            <div
                              className="absolute top-0 bottom-0 left-1/2 bg-emerald-600 rounded-r-full transition-all duration-150"
                              style={{ width: `${pctWidth / 2}%` }}
                            />
                          )}
                          {isNeg && (
                            <div
                              className="absolute top-0 bottom-0 right-1/2 bg-rose-600 rounded-l-full transition-all duration-150"
                              style={{ width: `${pctWidth / 2}%` }}
                            />
                          )}
                        </div>
                      </div>

                      <div
                        className={`col-span-2 text-right font-mono font-semibold tabular-nums ${
                          isPos
                            ? 'text-emerald-700'
                            : isNeg
                            ? 'text-rose-700'
                            : 'text-slate-500'
                        }`}
                      >
                        {item.points > 0 ? `+${item.points.toFixed(1)}` : item.points.toFixed(1)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Actionable Next Best Interventions */}
            <div className="xl:col-span-5 space-y-3 xl:pl-6 xl:border-l xl:border-slate-200">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Highest-Leverage Adjustments
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Simulated incremental gains from your current profile.
                </p>
              </div>

              {prediction.recommendations.length === 0 ? (
                <div className="py-6 text-xs text-slate-600">
                  All primary behavioral drivers are already operating near optimal capacity.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {prediction.recommendations.map((rec) => (
                    <div
                      key={rec.id}
                      className="py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {rec.title}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                          {rec.changeLabel} ·{' '}
                          <span className="text-emerald-700 font-semibold">
                            +{rec.projectedGain.toFixed(1)} pts
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            rec.targetField,
                            rec.targetValue as StudentProfile[typeof rec.targetField]
                          )
                        }
                        className="px-3 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
