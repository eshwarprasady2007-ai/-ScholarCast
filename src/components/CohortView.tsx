import { ArrowRight, Download, Plus, Search, Upload, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { CohortStudent } from '../data/cohort';
import {
  predictPerformance,
  type StandingLevel,
  type StudentProfile,
  type TutoringTier,
} from '../lib/predictor';
import { StandingStatus } from './StandingStatus';

interface CohortViewProps {
  cohort: CohortStudent[];
  onAddStudent: (student: CohortStudent) => void;
  onImportStudents: (students: CohortStudent[]) => void;
  onInspectInSimulator: (profile: StudentProfile) => void;
}

type FilterStanding = 'all' | StandingLevel;
type SortField = 'score' | 'attendance' | 'studyHours' | 'name';

export function CohortView({
  cohort,
  onAddStudent,
  onImportStudents,
  onInspectInSimulator,
}: CohortViewProps) {
  const [search, setSearch] = useState('');
  const [filterStanding, setFilterStanding] = useState<FilterStanding>('all');
  const [sortBy, setSortBy] = useState<SortField>('score');
  const [showAddForm, setShowAddForm] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Add Student Form State
  const [newName, setNewName] = useState('');
  const [newProgram, setNewProgram] = useState('Computer Science');
  const [newPrior, setNewPrior] = useState(75);
  const [newStudy, setNewStudy] = useState(12);
  const [newAttendance, setNewAttendance] = useState(85);
  const [newAssignments, setNewAssignments] = useState(80);
  const [newSleep, setNewSleep] = useState(7.0);

  const enrichedCohort = useMemo(() => {
    return cohort.map((student) => ({
      ...student,
      prediction: predictPerformance(student.profile),
    }));
  }, [cohort]);

  const stats = useMemo(() => {
    const total = enrichedCohort.length;
    if (total === 0) {
      return { avgScore: 0, honorsCount: 0, atRiskCount: 0, avgAttendance: 0 };
    }
    const avgScore =
      enrichedCohort.reduce((acc, s) => acc + s.prediction.predictedScore, 0) / total;
    const honorsCount = enrichedCohort.filter(
      (s) => s.prediction.standing === 'honors'
    ).length;
    const atRiskCount = enrichedCohort.filter(
      (s) => s.prediction.standing === 'at-risk' || s.prediction.standing === 'watch'
    ).length;
    const avgAttendance =
      enrichedCohort.reduce((acc, s) => acc + s.profile.attendance, 0) / total;
    return { avgScore, honorsCount, atRiskCount, avgAttendance };
  }, [enrichedCohort]);

  const histogramBuckets = useMemo(() => {
    const buckets = [
      { label: '<60%', min: 0, max: 59.99, count: 0, color: '#dc2626' },
      { label: '60–69%', min: 60, max: 69.99, count: 0, color: '#d97706' },
      { label: '70–79%', min: 70, max: 79.99, count: 0, color: '#64748b' },
      { label: '80–86%', min: 80, max: 86.99, count: 0, color: '#059669' },
      { label: '87–100%', min: 87, max: 100, count: 0, color: '#0284c7' },
    ];
    enrichedCohort.forEach((s) => {
      const score = s.prediction.predictedScore;
      const b = buckets.find((item) => score >= item.min && score <= item.max);
      if (b) b.count += 1;
    });
    return buckets;
  }, [enrichedCohort]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedCohort
      .filter((item) => {
        if (filterStanding !== 'all' && item.prediction.standing !== filterStanding) {
          return false;
        }
        if (
          q &&
          !item.name.toLowerCase().includes(q) &&
          !item.studentId.toLowerCase().includes(q) &&
          !item.program.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'score') {
          return b.prediction.predictedScore - a.prediction.predictedScore;
        }
        if (sortBy === 'attendance') {
          return b.profile.attendance - a.profile.attendance;
        }
        if (sortBy === 'studyHours') {
          return b.profile.studyHours - a.profile.studyHours;
        }
        return a.name.localeCompare(b.name);
      });
  }, [enrichedCohort, filterStanding, search, sortBy]);

  const handleCreateStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const nextNum = 2041 + cohort.length;
    onAddStudent({
      id: `stu-${Date.now()}`,
      studentId: `SC-${nextNum}`,
      name: newName.trim(),
      program: newProgram.trim() || 'General Studies',
      profile: {
        name: newName.trim(),
        priorScore: newPrior,
        studyHours: newStudy,
        attendance: newAttendance,
        assignmentCompletion: newAssignments,
        sleepHours: newSleep,
        practiceTests: 4,
        tutoringSupport: 'peer',
        extracurricularHours: 6,
      },
    });
    setNewName('');
    setShowAddForm(false);
  };

  const handleExportCohortCsv = () => {
    const headers = [
      'StudentID',
      'Name',
      'Program',
      'PriorScore',
      'StudyHours',
      'Attendance',
      'AssignmentCompletion',
      'SleepHours',
      'PracticeTests',
      'TutoringSupport',
      'ExtracurricularHours',
      'PredictedScore',
      'LetterGrade',
      'Standing',
    ];
    const rows = enrichedCohort.map((s) => [
      s.studentId,
      `"${s.name.replace(/"/g, '""')}"`,
      `"${s.program.replace(/"/g, '""')}"`,
      s.profile.priorScore,
      s.profile.studyHours,
      s.profile.attendance,
      s.profile.assignmentCompletion,
      s.profile.sleepHours,
      s.profile.practiceTests,
      s.profile.tutoringSupport,
      s.profile.extracurricularHours,
      s.prediction.predictedScore.toFixed(1),
      s.prediction.letterGrade,
      s.prediction.standingLabel,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'scholarcast-cohort-predictions.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        setImportFeedback('CSV requires a header row and at least one student record.');
        return;
      }
      const parsed: CohortStudent[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map((c) => c.replace(/^"|"$/g, '').trim());
        if (cols.length < 6) continue;
        const name = cols[0] || `Student ${i}`;
        const program = cols[1] || 'General Studies';
        const priorScore = Number(cols[2]) || 75;
        const studyHours = Number(cols[3]) || 12;
        const attendance = Number(cols[4]) || 85;
        const assignmentCompletion = Number(cols[5]) || 80;
        const sleepHours = Number(cols[6]) || 7.2;
        const practiceTests = Number(cols[7]) || 3;
        const tutoringRaw = (cols[8] || 'none').toLowerCase();
        const tutoringSupport: TutoringTier =
          tutoringRaw === 'faculty'
            ? 'faculty'
            : tutoringRaw === 'peer'
            ? 'peer'
            : 'none';

        parsed.push({
          id: `imp-${Date.now()}-${i}`,
          studentId: `SC-${3000 + i}`,
          name,
          program,
          profile: {
            name,
            priorScore,
            studyHours,
            attendance,
            assignmentCompletion,
            sleepHours,
            practiceTests,
            tutoringSupport,
            extracurricularHours: 6,
          },
        });
      }
      if (parsed.length === 0) {
        setImportFeedback(
          'No valid rows found. Expected columns: Name, Program, PriorScore, StudyHours, Attendance, AssignmentCompletion.'
        );
      } else {
        onImportStudents(parsed);
        setImportFeedback(`Imported ${parsed.length} student records and ran batch predictions.`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const maxBucketCount = Math.max(1, ...histogramBuckets.map((b) => b.count));

  return (
    <div className="space-y-6">
      {/* Header & Batch Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Cohort Batch Predictor
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5">
            Evaluate an entire class roster, surface early-intervention students, and open any profile directly in the interactive simulator.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={handleExportCohortCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export Predictions
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add Student
          </button>
        </div>
      </div>

      {importFeedback && (
        <div className="flex items-center justify-between gap-4 px-4 py-3 bg-sky-50 border border-sky-200 rounded-lg text-xs text-sky-900">
          <span>{importFeedback}</span>
          <button
            type="button"
            onClick={() => setImportFeedback(null)}
            aria-label="Dismiss notification"
            className="text-sky-700 hover:text-sky-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Cohort KPI Strip + Score Distribution Histogram */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-2 sm:grid-cols-4 gap-6 items-center">
          <div>
            <div className="text-xs font-medium text-slate-500">Cohort Mean</div>
            <div className="font-mono text-2xl font-bold text-slate-900 mt-1">
              {stats.avgScore.toFixed(1)}%
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {cohort.length} students
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500">Honors Track</div>
            <div className="font-mono text-2xl font-bold text-sky-700 mt-1">
              {stats.honorsCount}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Predicted ≥ 87%
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500">Support Flagged</div>
            <div className="font-mono text-2xl font-bold text-amber-700 mt-1">
              {stats.atRiskCount}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Watch or At Risk
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500">Mean Attendance</div>
            <div className="font-mono text-2xl font-bold text-slate-900 mt-1">
              {stats.avgAttendance.toFixed(0)}%
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Roster average
            </div>
          </div>
        </div>

        {/* Distribution Bar Visual */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Predicted Grade Distribution
            </h2>
            <span className="text-xs font-mono text-slate-400">Count by band</span>
          </div>
          <div className="grid grid-cols-5 gap-3 items-end h-20 pt-2">
            {histogramBuckets.map((bucket) => {
              const heightPct = Math.max(8, (bucket.count / maxBucketCount) * 100);
              return (
                <div
                  key={bucket.label}
                  className="flex flex-col items-center justify-end h-full gap-1.5"
                >
                  <span className="font-mono text-[11px] font-semibold text-slate-700">
                    {bucket.count}
                  </span>
                  <div
                    className="w-full rounded-t-md transition-all duration-200"
                    style={{
                      height: `${heightPct}%`,
                      backgroundColor: bucket.color,
                      opacity: bucket.count === 0 ? 0.2 : 0.88,
                    }}
                  />
                  <span className="font-mono text-[10px] text-slate-500 whitespace-nowrap">
                    {bucket.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Inline Add Student Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateStudent}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">
              Add Student to Cohort Evaluation
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Student Name
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Nadia Kowalski"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Program / Course
              </label>
              <input
                type="text"
                value={newProgram}
                onChange={(e) => setNewProgram(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Prior Score (%)
              </label>
              <input
                type="number"
                min={30}
                max={100}
                value={newPrior}
                onChange={(e) => setNewPrior(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Weekly Study (hrs)
              </label>
              <input
                type="number"
                min={0}
                max={35}
                step={0.5}
                value={newStudy}
                onChange={(e) => setNewStudy(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Attendance (%)
              </label>
              <input
                type="number"
                min={40}
                max={100}
                value={newAttendance}
                onChange={(e) => setNewAttendance(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Assignments (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={newAssignments}
                onChange={(e) => setNewAssignments(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nightly Sleep (hrs)
              </label>
              <input
                type="number"
                min={4}
                max={10}
                step={0.1}
                value={newSleep}
                onChange={(e) => setNewSleep(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full px-4 py-2 text-sm font-medium text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors cursor-pointer"
              >
                Compute & Add
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search, Filter & High-Density Cohort Table */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative w-full md:w-72">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID, or program..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
              role="group"
              aria-label="Filter by academic standing"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'honors', label: 'Honors' },
                  { id: 'nominal', label: 'Nominal' },
                  { id: 'watch', label: 'Attention' },
                  { id: 'at-risk', label: 'At Risk' },
                ] as { id: FilterStanding; label: string }[]
              ).map((tab) => {
                const active = filterStanding === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterStanding(tab.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <select
              aria-label="Sort cohort table"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
            >
              <option value="score">Sort: Predicted Score</option>
              <option value="attendance">Sort: Attendance</option>
              <option value="studyHours">Sort: Study Hours</option>
              <option value="name">Sort: Name (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 pr-4">ID</th>
                <th className="py-2.5 px-3">Student</th>
                <th className="py-2.5 px-3">Program</th>
                <th className="py-2.5 px-3 text-right">Prior</th>
                <th className="py-2.5 px-3 text-right">Study</th>
                <th className="py-2.5 px-3 text-right">Attend</th>
                <th className="py-2.5 px-3 text-right">Sleep</th>
                <th className="py-2.5 px-3 text-right">Predicted</th>
                <th className="py-2.5 px-3">Standing</th>
                <th className="py-2.5 pl-3 text-right">Simulate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="py-10 text-center text-sm text-slate-500"
                  >
                    No students match your current search or standing filter.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {row.studentId}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900 whitespace-nowrap">
                      {row.name}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 text-xs whitespace-nowrap">
                      {row.program}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-700">
                      {Math.round(row.profile.priorScore)}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-700">
                      {row.profile.studyHours.toFixed(1)}h
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-700">
                      {Math.round(row.profile.attendance)}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-700">
                      {row.profile.sleepHours.toFixed(1)}h
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">
                      {row.prediction.predictedScore.toFixed(1)}%{' '}
                      <span className="text-slate-400 font-normal">
                        ({row.prediction.letterGrade})
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <StandingStatus
                        standing={row.prediction.standing}
                        label={row.prediction.standingLabel}
                        compact
                      />
                    </td>
                    <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onInspectInSimulator(row.profile)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-sky-700 hover:bg-sky-50 rounded-md transition-colors cursor-pointer"
                      >
                        Inspect
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
