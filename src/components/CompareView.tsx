import { ArrowRight, Download, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  predictPerformance,
  type SavedScenario,
  type StudentProfile,
} from '../lib/predictor';
import { StandingStatus } from './StandingStatus';

interface CompareViewProps {
  currentProfile: StudentProfile;
  scenarios: SavedScenario[];
  onLoadScenario: (profile: StudentProfile) => void;
  onDeleteScenario: (id: string) => void;
  onSaveCurrent: () => void;
}

export function CompareView({
  currentProfile,
  scenarios,
  onLoadScenario,
  onDeleteScenario,
  onSaveCurrent,
}: CompareViewProps) {
  const [selectedA, setSelectedA] = useState<string>('current');
  const [selectedB, setSelectedB] = useState<string>(
    scenarios[0]?.id ?? 'current'
  );

  const resolveEntry = (id: string) => {
    if (id === 'current') {
      const pred = predictPerformance(currentProfile);
      return {
        label: currentProfile.name
          ? `${currentProfile.name} (Active)`
          : 'Active Simulator',
        profile: currentProfile,
        prediction: pred,
      };
    }
    const found = scenarios.find((s) => s.id === id);
    if (!found) {
      const pred = predictPerformance(currentProfile);
      return {
        label: 'Active Simulator',
        profile: currentProfile,
        prediction: pred,
      };
    }
    return {
      label: found.title,
      profile: found.profile,
      prediction: predictPerformance(found.profile),
    };
  };

  const entryA = resolveEntry(selectedA);
  const entryB = resolveEntry(selectedB);

  const scoreDelta =
    Math.round(
      (entryB.prediction.predictedScore - entryA.prediction.predictedScore) * 10
    ) / 10;

  const comparisonRows: {
    label: string;
    valA: string;
    valB: string;
    delta?: string;
    deltaTone?: 'pos' | 'neg' | 'neutral';
  }[] = [
    {
      label: 'Predicted Final Score',
      valA: `${entryA.prediction.predictedScore.toFixed(1)}% (${entryA.prediction.letterGrade})`,
      valB: `${entryB.prediction.predictedScore.toFixed(1)}% (${entryB.prediction.letterGrade})`,
      delta: `${scoreDelta > 0 ? '+' : ''}${scoreDelta.toFixed(1)} pts`,
      deltaTone: scoreDelta > 0 ? 'pos' : scoreDelta < 0 ? 'neg' : 'neutral',
    },
    {
      label: 'Prior Academic Average',
      valA: `${Math.round(entryA.profile.priorScore)}%`,
      valB: `${Math.round(entryB.profile.priorScore)}%`,
      delta: `${entryB.profile.priorScore - entryA.profile.priorScore > 0 ? '+' : ''}${Math.round(
        entryB.profile.priorScore - entryA.profile.priorScore
      )}%`,
    },
    {
      label: 'Weekly Study Hours',
      valA: `${entryA.profile.studyHours.toFixed(1)} hrs`,
      valB: `${entryB.profile.studyHours.toFixed(1)} hrs`,
      delta: `${entryB.profile.studyHours - entryA.profile.studyHours > 0 ? '+' : ''}${(
        entryB.profile.studyHours - entryA.profile.studyHours
      ).toFixed(1)} hrs`,
    },
    {
      label: 'Class Attendance',
      valA: `${Math.round(entryA.profile.attendance)}%`,
      valB: `${Math.round(entryB.profile.attendance)}%`,
      delta: `${entryB.profile.attendance - entryA.profile.attendance > 0 ? '+' : ''}${Math.round(
        entryB.profile.attendance - entryA.profile.attendance
      )}%`,
    },
    {
      label: 'Assignment Completion',
      valA: `${Math.round(entryA.profile.assignmentCompletion)}%`,
      valB: `${Math.round(entryB.profile.assignmentCompletion)}%`,
      delta: `${
        entryB.profile.assignmentCompletion - entryA.profile.assignmentCompletion > 0 ? '+' : ''
      }${Math.round(
        entryB.profile.assignmentCompletion - entryA.profile.assignmentCompletion
      )}%`,
    },
    {
      label: 'Nightly Sleep',
      valA: `${entryA.profile.sleepHours.toFixed(1)} hrs`,
      valB: `${entryB.profile.sleepHours.toFixed(1)} hrs`,
      delta: `${entryB.profile.sleepHours - entryA.profile.sleepHours > 0 ? '+' : ''}${(
        entryB.profile.sleepHours - entryA.profile.sleepHours
      ).toFixed(1)} hrs`,
    },
    {
      label: 'Practice Exams / Mo',
      valA: `${Math.round(entryA.profile.practiceTests)}`,
      valB: `${Math.round(entryB.profile.practiceTests)}`,
      delta: `${entryB.profile.practiceTests - entryA.profile.practiceTests > 0 ? '+' : ''}${Math.round(
        entryB.profile.practiceTests - entryA.profile.practiceTests
      )}`,
    },
    {
      label: 'Support Tier',
      valA:
        entryA.profile.tutoringSupport === 'faculty'
          ? 'Faculty 1-on-1'
          : entryA.profile.tutoringSupport === 'peer'
          ? 'Peer Group'
          : 'Self-Directed',
      valB:
        entryB.profile.tutoringSupport === 'faculty'
          ? 'Faculty 1-on-1'
          : entryB.profile.tutoringSupport === 'peer'
          ? 'Peer Group'
          : 'Self-Directed',
    },
    {
      label: 'Extracurricular Load',
      valA: `${Math.round(entryA.profile.extracurricularHours)} hrs/wk`,
      valB: `${Math.round(entryB.profile.extracurricularHours)} hrs/wk`,
      delta: `${
        entryB.profile.extracurricularHours - entryA.profile.extracurricularHours > 0 ? '+' : ''
      }${Math.round(
        entryB.profile.extracurricularHours - entryA.profile.extracurricularHours
      )} hrs`,
    },
  ];

  const handleExportScenarios = () => {
    const headers = [
      'Title',
      'SavedAt',
      'PredictedScore',
      'LetterGrade',
      'Standing',
      'PriorScore',
      'StudyHours',
      'Attendance',
      'Assignments',
      'SleepHours',
      'PracticeTests',
      'Tutoring',
      'ExtracurricularHours',
    ];
    const rows = scenarios.map((s) => [
      `"${s.title.replace(/"/g, '""')}"`,
      s.savedAt,
      s.predictedScore.toFixed(1),
      s.letterGrade,
      s.standingLabel,
      s.profile.priorScore,
      s.profile.studyHours,
      s.profile.attendance,
      s.profile.assignmentCompletion,
      s.profile.sleepHours,
      s.profile.practiceTests,
      s.profile.tutoringSupport,
      s.profile.extracurricularHours,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'scholarcast-scenarios.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Scenario Comparison & Saved Snapshots
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5">
            Compare saved academic plans side-by-side against your active simulator state to evaluate habit trade-offs.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {scenarios.length > 0 && (
            <button
              type="button"
              onClick={handleExportScenarios}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CSV
            </button>
          )}
          <button
            type="button"
            onClick={onSaveCurrent}
            className="px-4 py-2 text-xs font-medium text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Save Active Snapshot
          </button>
        </div>
      </div>

      {/* Side-by-Side Comparison Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-6 border-b border-slate-100">
          <div>
            <label
              htmlFor="compare-select-a"
              className="block text-xs font-medium text-slate-500 mb-1.5"
            >
              Baseline Scenario (A)
            </label>
            <select
              id="compare-select-a"
              value={selectedA}
              onChange={(e) => setSelectedA(e.target.value)}
              className="w-full px-3 py-2 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
            >
              <option value="current">
                Active Simulator ({currentProfile.name || 'Unnamed'})
              </option>
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} — {s.predictedScore.toFixed(1)}% ({s.letterGrade})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="compare-select-b"
              className="block text-xs font-medium text-slate-500 mb-1.5"
            >
              Comparison Scenario (B)
            </label>
            <select
              id="compare-select-b"
              value={selectedB}
              onChange={(e) => setSelectedB(e.target.value)}
              className="w-full px-3 py-2 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
            >
              <option value="current">
                Active Simulator ({currentProfile.name || 'Unnamed'})
              </option>
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} — {s.predictedScore.toFixed(1)}% ({s.letterGrade})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 pr-4">Parameter / Outcome</th>
                <th className="py-2.5 px-4 text-right">{entryA.label}</th>
                <th className="py-2.5 px-4 text-right">{entryB.label}</th>
                <th className="py-2.5 pl-4 text-right">Delta (B − A)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {comparisonRows.map((row, idx) => (
                <tr
                  key={row.label}
                  className={idx === 0 ? 'bg-slate-50/70 font-semibold' : 'hover:bg-slate-50/50'}
                >
                  <td className="py-3 pr-4 text-slate-800">{row.label}</td>
                  <td className="py-3 px-4 text-right font-mono text-slate-700">
                    {row.valA}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-900">
                    {row.valB}
                  </td>
                  <td
                    className={`py-3 pl-4 text-right font-mono ${
                      row.deltaTone === 'pos'
                        ? 'text-emerald-700 font-semibold'
                        : row.deltaTone === 'neg'
                        ? 'text-rose-700 font-semibold'
                        : 'text-slate-500'
                    }`}
                  >
                    {row.delta ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Saved Scenarios List */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Saved Scenario Library
          </h2>
          <span className="text-xs font-mono text-slate-500">
            {scenarios.length} saved
          </span>
        </div>

        {scenarios.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              No saved snapshots yet. Save your active simulator settings to benchmark study plans across the semester.
            </p>
            <button
              type="button"
              onClick={onSaveCurrent}
              className="px-4 py-2 text-xs font-medium text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors cursor-pointer"
            >
              Save First Scenario
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {scenarios.map((scenario) => {
              const pred = predictPerformance(scenario.profile);
              return (
                <div
                  key={scenario.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-sm font-semibold text-slate-900">
                        {scenario.title}
                      </span>
                      <StandingStatus
                        standing={pred.standing}
                        label={pred.standingLabel}
                        compact
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono">
                      <span>Saved {scenario.savedAt}</span>
                      <span aria-hidden="true">·</span>
                      <span>Study {scenario.profile.studyHours}h/wk</span>
                      <span aria-hidden="true">·</span>
                      <span>Attend {scenario.profile.attendance}%</span>
                      <span aria-hidden="true">·</span>
                      <span>Sleep {scenario.profile.sleepHours}h</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <div className="font-mono text-base font-bold text-slate-900">
                        {pred.predictedScore.toFixed(1)}%
                      </div>
                      <div className="font-mono text-xs text-slate-500">
                        Grade {pred.letterGrade}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onLoadScenario(scenario.profile)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Open in Simulator
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteScenario(scenario.id)}
                      aria-label={`Delete ${scenario.title}`}
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
