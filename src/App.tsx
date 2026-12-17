import { useEffect, useMemo, useState } from 'react';
import { CohortView } from './components/CohortView';
import { CompareView } from './components/CompareView';
import { ModelSpecView } from './components/ModelSpecView';
import { SimulatorView } from './components/SimulatorView';
import { TopBar, type WorkspaceTab } from './components/TopBar';
import { SAMPLE_COHORT, type CohortStudent } from './data/cohort';
import {
  DEFAULT_PROFILE,
  predictPerformance,
  type PredictionResult,
  type SavedScenario,
  type StudentProfile,
} from './lib/predictor';

const SCENARIOS_STORAGE_KEY = 'scholarcast_saved_scenarios_v1';
const COHORT_STORAGE_KEY = 'scholarcast_cohort_students_v1';

function loadStoredScenarios(): SavedScenario[] {
  try {
    const raw = localStorage.getItem(SCENARIOS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredCohort(): CohortStudent[] {
  try {
    const raw = localStorage.getItem(COHORT_STORAGE_KEY);
    if (!raw) return SAMPLE_COHORT;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SAMPLE_COHORT;
  } catch {
    return SAMPLE_COHORT;
  }
}

export function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('simulator');
  const [profile, setProfile] = useState<StudentProfile>(DEFAULT_PROFILE);
  const [pinnedBaseline, setPinnedBaseline] = useState<{
    profile: StudentProfile;
    prediction: PredictionResult;
  } | null>(null);
  const [scenarios, setScenarios] = useState<SavedScenario[]>(loadStoredScenarios);
  const [cohort, setCohort] = useState<CohortStudent[]>(loadStoredCohort);
  const [justSaved, setJustSaved] = useState(false);

  const prediction = useMemo(() => predictPerformance(profile), [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(SCENARIOS_STORAGE_KEY, JSON.stringify(scenarios));
    } catch {
      // Ignore storage quota errors
    }
  }, [scenarios]);

  useEffect(() => {
    try {
      localStorage.setItem(COHORT_STORAGE_KEY, JSON.stringify(cohort));
    } catch {
      // Ignore storage quota errors
    }
  }, [cohort]);

  const handleSaveScenario = () => {
    const label =
      profile.name && profile.name.trim().length > 0
        ? profile.name.trim()
        : `Snapshot #${scenarios.length + 1}`;
    const newScenario: SavedScenario = {
      id: `sc-${Date.now()}`,
      title: label,
      savedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      profile: { ...profile },
      predictedScore: prediction.predictedScore,
      letterGrade: prediction.letterGrade,
      standingLabel: prediction.standingLabel,
    };
    setScenarios((prev) => [newScenario, ...prev]);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1800);
  };

  const handleTogglePinBaseline = () => {
    if (pinnedBaseline) {
      setPinnedBaseline(null);
    } else {
      setPinnedBaseline({
        profile: { ...profile },
        prediction,
      });
    }
  };

  const handleResetProfile = () => {
    setProfile({ ...DEFAULT_PROFILE });
  };

  const handleLoadIntoSimulator = (nextProfile: StudentProfile) => {
    setProfile({ ...nextProfile });
    setActiveTab('simulator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddCohortStudent = (student: CohortStudent) => {
    setCohort((prev) => [student, ...prev]);
  };

  const handleImportCohortStudents = (students: CohortStudent[]) => {
    setCohort((prev) => [...students, ...prev]);
  };

  const handleDeleteScenario = (id: string) => {
    setScenarios((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onSaveScenario={handleSaveScenario}
        justSaved={justSaved}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-8">
        {activeTab === 'simulator' && (
          <SimulatorView
            profile={profile}
            prediction={prediction}
            pinnedBaseline={pinnedBaseline}
            onUpdateProfile={setProfile}
            onReset={handleResetProfile}
            onTogglePinBaseline={handleTogglePinBaseline}
          />
        )}

        {activeTab === 'compare' && (
          <CompareView
            currentProfile={profile}
            scenarios={scenarios}
            onLoadScenario={handleLoadIntoSimulator}
            onDeleteScenario={handleDeleteScenario}
            onSaveCurrent={handleSaveScenario}
          />
        )}

        {activeTab === 'cohort' && (
          <CohortView
            cohort={cohort}
            onAddStudent={handleAddCohortStudent}
            onImportStudents={handleImportCohortStudents}
            onInspectInSimulator={handleLoadIntoSimulator}
          />
        )}

        {activeTab === 'model' && <ModelSpecView />}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>ScholarCast · Academic Performance Forecasting</span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('simulator')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Simulator
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cohort')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Cohort Batch
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('model')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Model Specification
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
