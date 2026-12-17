export type TutoringTier = 'none' | 'peer' | 'faculty';

export interface StudentProfile {
  name?: string;
  priorScore: number; // 30 - 100 (%)
  studyHours: number; // 0 - 35 (hrs/wk)
  attendance: number; // 40 - 100 (%)
  assignmentCompletion: number; // 0 - 100 (%)
  sleepHours: number; // 4.0 - 10.0 (hrs/night)
  practiceTests: number; // 0 - 10 (sessions/month)
  tutoringSupport: TutoringTier;
  extracurricularHours: number; // 0 - 20 (hrs/wk)
}

export type StandingLevel = 'honors' | 'nominal' | 'watch' | 'at-risk';

export interface FactorContribution {
  key: keyof StudentProfile | 'fatigue_interaction';
  label: string;
  currentValue: string;
  points: number;
  direction: 'positive' | 'negative' | 'neutral';
}

export interface ActionRecommendation {
  id: string;
  title: string;
  changeLabel: string;
  projectedGain: number;
  targetField: keyof StudentProfile;
  targetValue: number | TutoringTier;
}

export interface PredictionResult {
  predictedScore: number;
  confidenceMargin: number;
  lowerBound: number;
  upperBound: number;
  letterGrade: string;
  gpa: number;
  standing: StandingLevel;
  standingLabel: string;
  passProbability: number;
  honorsProbability: number;
  baselineScore: number;
  contributions: FactorContribution[];
  recommendations: ActionRecommendation[];
}

export interface SavedScenario {
  id: string;
  title: string;
  savedAt: string;
  profile: StudentProfile;
  predictedScore: number;
  letterGrade: string;
  standingLabel: string;
}

export const COHORT_BASELINE_SCORE = 68.5;

export const DEFAULT_PROFILE: StudentProfile = {
  name: 'Jordan Alvarez',
  priorScore: 76,
  studyHours: 14,
  attendance: 88,
  assignmentCompletion: 84,
  sleepHours: 7.2,
  practiceTests: 4,
  tutoringSupport: 'peer',
  extracurricularHours: 6,
};

export interface ArchetypePreset {
  id: string;
  label: string;
  summary: string;
  profile: StudentProfile;
}

export const ARCHETYPE_PRESETS: ArchetypePreset[] = [
  {
    id: 'balanced',
    label: 'Balanced Achiever',
    summary: 'Consistent attendance, healthy sleep, steady active recall.',
    profile: { ...DEFAULT_PROFILE },
  },
  {
    id: 'crammer',
    label: 'Sleep-Deprived Crammer',
    summary: 'High study volume offset by 5.2h sleep and skipped classes.',
    profile: {
      name: 'Alex Chen',
      priorScore: 79,
      studyHours: 28,
      attendance: 74,
      assignmentCompletion: 82,
      sleepHours: 5.2,
      practiceTests: 2,
      tutoringSupport: 'none',
      extracurricularHours: 4,
    },
  },
  {
    id: 'at-risk',
    label: 'Early Intervention Needed',
    summary: 'Low attendance and missed coursework pulling down solid potential.',
    profile: {
      name: 'Maya Patel',
      priorScore: 68,
      studyHours: 5,
      attendance: 61,
      assignmentCompletion: 54,
      sleepHours: 6.3,
      practiceTests: 1,
      tutoringSupport: 'none',
      extracurricularHours: 15,
    },
  },
  {
    id: 'honors',
    label: 'Dean’s List Trajectory',
    summary: 'High prior foundation reinforced with practice exams and faculty mentoring.',
    profile: {
      name: 'Soren Lindqvist',
      priorScore: 91,
      studyHours: 19,
      attendance: 96,
      assignmentCompletion: 97,
      sleepHours: 7.9,
      practiceTests: 7,
      tutoringSupport: 'faculty',
      extracurricularHours: 5,
    },
  },
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

export function getLetterGrade(score: number): { letter: string; gpa: number } {
  if (score >= 93) return { letter: 'A', gpa: 4.0 };
  if (score >= 90) return { letter: 'A-', gpa: 3.7 };
  if (score >= 87) return { letter: 'B+', gpa: 3.3 };
  if (score >= 83) return { letter: 'B', gpa: 3.0 };
  if (score >= 80) return { letter: 'B-', gpa: 2.7 };
  if (score >= 77) return { letter: 'C+', gpa: 2.3 };
  if (score >= 73) return { letter: 'C', gpa: 2.0 };
  if (score >= 70) return { letter: 'C-', gpa: 1.7 };
  if (score >= 65) return { letter: 'D+', gpa: 1.3 };
  if (score >= 60) return { letter: 'D', gpa: 1.0 };
  return { letter: 'F', gpa: 0.0 };
}

export function getStanding(score: number): { standing: StandingLevel; label: string } {
  if (score >= 87) return { standing: 'honors', label: 'Honors Track' };
  if (score >= 73) return { standing: 'nominal', label: 'Nominal Standing' };
  if (score >= 62) return { standing: 'watch', label: 'Needs Attention' };
  return { standing: 'at-risk', label: 'At Risk' };
}

export function predictPerformance(rawProfile: StudentProfile): PredictionResult {
  const p: StudentProfile = {
    ...rawProfile,
    priorScore: clamp(rawProfile.priorScore, 30, 100),
    studyHours: clamp(rawProfile.studyHours, 0, 35),
    attendance: clamp(rawProfile.attendance, 40, 100),
    assignmentCompletion: clamp(rawProfile.assignmentCompletion, 0, 100),
    sleepHours: clamp(rawProfile.sleepHours, 4, 10),
    practiceTests: clamp(rawProfile.practiceTests, 0, 10),
    extracurricularHours: clamp(rawProfile.extracurricularHours, 0, 20),
  };

  // 1. Prior academic foundation centered at 72%
  const priorPts = (p.priorScore - 72) * 0.42;

  // 2. Weekly study hours with logarithmic diminishing returns (centered at 10 hrs/wk)
  const studyLog = Math.log1p(p.studyHours * 0.55) / Math.log1p(10 * 0.55);
  const studyPts = (studyLog - 1) * 9.8 + (p.studyHours > 26 ? -(p.studyHours - 26) * 0.18 : 0);

  // 3. Attendance rate centered at 82% with steeper penalty below 72%
  const attendanceLinear = (p.attendance - 82) * 0.21;
  const attendanceGapPenalty = p.attendance < 72 ? -(72 - p.attendance) * 0.14 : 0;
  const attendancePts = attendanceLinear + attendanceGapPenalty;

  // 4. Assignment completion centered at 78%
  const assignmentPts = (p.assignmentCompletion - 78) * 0.155;

  // 5. Sleep quality & duration: optimal ~7.85 hrs, quadratic penalty for sleep debt
  const sleepDelta = p.sleepHours - 7.85;
  const sleepPts =
    sleepDelta < 0
      ? 2.2 - 1.15 * sleepDelta * sleepDelta
      : 2.2 - 0.55 * sleepDelta * sleepDelta;
  // Center sleep around ~7.0 hrs baseline (where value is ~1.37)
  const centeredSleepPts = sleepPts - 1.37;

  // 6. Active recall / practice exams (centered at 3/month, diminishing returns)
  const practicePts = (Math.sqrt(p.practiceTests) - Math.sqrt(3)) * 2.75;

  // 7. Tutoring / mentoring tier (slightly higher lift when priorScore < 75)
  const needMultiplier = p.priorScore < 75 ? 1.2 : 1.0;
  const tutoringBase =
    p.tutoringSupport === 'faculty' ? 3.8 : p.tutoringSupport === 'peer' ? 2.1 : 0;
  const tutoringPts = tutoringBase * needMultiplier - 0.9; // centered relative to light support

  // 8. Extracurricular balance: mild engagement lift up to 6h, overload drag above 11h
  const extraPts =
    p.extracurricularHours <= 6
      ? (p.extracurricularHours / 6) * 1.1 - 0.4
      : p.extracurricularHours <= 11
      ? 0.7 - (p.extracurricularHours - 6) * 0.14
      : -(p.extracurricularHours - 11) * 0.34;

  // 9. Sleep-Study cognitive fatigue interaction
  const fatigueInteraction =
    p.studyHours > 18 && p.sleepHours < 6.4
      ? -((p.studyHours - 18) * (6.4 - p.sleepHours)) * 0.22
      : 0;

  const rawScore =
    COHORT_BASELINE_SCORE +
    priorPts +
    studyPts +
    attendancePts +
    assignmentPts +
    centeredSleepPts +
    practicePts +
    tutoringPts +
    extraPts +
    fatigueInteraction;

  const predictedScore = round1(clamp(rawScore, 15, 99.6));

  // Prediction interval half-width (95% CI): wider with low attendance, sleep deficit, or extremes
  const volatility =
    2.7 +
    (p.attendance < 75 ? (75 - p.attendance) * 0.065 : 0) +
    (p.sleepHours < 6.2 ? (6.2 - p.sleepHours) * 0.7 : 0) +
    (p.studyHours > 25 ? (p.studyHours - 25) * 0.08 : 0);
  const confidenceMargin = round1(clamp(volatility, 2.5, 7.2));
  const lowerBound = round1(clamp(predictedScore - confidenceMargin, 0, 100));
  const upperBound = round1(clamp(predictedScore + confidenceMargin, 0, 100));

  const { letter, gpa } = getLetterGrade(predictedScore);
  const { standing, label: standingLabel } = getStanding(predictedScore);

  const passProbability = round1(clamp(sigmoid((predictedScore - 60) / 4.2) * 100, 1, 99.5));
  const honorsProbability = round1(clamp(sigmoid((predictedScore - 87) / 3.8) * 100, 0.5, 99));

  const contributions: FactorContribution[] = [
    {
      key: 'priorScore',
      label: 'Prior Academic Average',
      currentValue: `${Math.round(p.priorScore)}%`,
      points: round1(priorPts),
      direction: priorPts > 0.15 ? 'positive' : priorPts < -0.15 ? 'negative' : 'neutral',
    },
    {
      key: 'studyHours',
      label: 'Weekly Study Hours',
      currentValue: `${round1(p.studyHours)} hrs/wk`,
      points: round1(studyPts),
      direction: studyPts > 0.15 ? 'positive' : studyPts < -0.15 ? 'negative' : 'neutral',
    },
    {
      key: 'attendance',
      label: 'Class Attendance',
      currentValue: `${Math.round(p.attendance)}%`,
      points: round1(attendancePts),
      direction: attendancePts > 0.15 ? 'positive' : attendancePts < -0.15 ? 'negative' : 'neutral',
    },
    {
      key: 'assignmentCompletion',
      label: 'Assignment Completion',
      currentValue: `${Math.round(p.assignmentCompletion)}%`,
      points: round1(assignmentPts),
      direction: assignmentPts > 0.15 ? 'positive' : assignmentPts < -0.15 ? 'negative' : 'neutral',
    },
    {
      key: 'practiceTests',
      label: 'Practice Exams / Recall',
      currentValue: `${Math.round(p.practiceTests)} / mo`,
      points: round1(practicePts),
      direction: practicePts > 0.15 ? 'positive' : practicePts < -0.15 ? 'negative' : 'neutral',
    },
    {
      key: 'sleepHours',
      label: 'Sleep Duration',
      currentValue: `${round1(p.sleepHours)} hrs/nt`,
      points: round1(centeredSleepPts),
      direction: centeredSleepPts > 0.15 ? 'positive' : centeredSleepPts < -0.15 ? 'negative' : 'neutral',
    },
    {
      key: 'tutoringSupport',
      label: 'Mentoring & Support',
      currentValue:
        p.tutoringSupport === 'faculty'
          ? 'Faculty 1-on-1'
          : p.tutoringSupport === 'peer'
          ? 'Peer Group'
          : 'Self-Directed',
      points: round1(tutoringPts),
      direction: tutoringPts > 0.15 ? 'positive' : tutoringPts < -0.15 ? 'negative' : 'neutral',
    },
    {
      key: 'extracurricularHours',
      label: 'Extracurricular Load',
      currentValue: `${Math.round(p.extracurricularHours)} hrs/wk`,
      points: round1(extraPts),
      direction: extraPts > 0.15 ? 'positive' : extraPts < -0.15 ? 'negative' : 'neutral',
    },
  ];

  if (fatigueInteraction < -0.2) {
    contributions.push({
      key: 'fatigue_interaction',
      label: 'Sleep-Study Fatigue Drag',
      currentValue: `${round1(p.studyHours)}h study / ${round1(p.sleepHours)}h sleep`,
      points: round1(fatigueInteraction),
      direction: 'negative',
    });
  }

  contributions.sort((a, b) => Math.abs(b.points) - Math.abs(a.points));

  const recommendations = computeRecommendations(p, predictedScore);

  return {
    predictedScore,
    confidenceMargin,
    lowerBound,
    upperBound,
    letterGrade: letter,
    gpa: round2(gpa),
    standing,
    standingLabel,
    passProbability,
    honorsProbability,
    baselineScore: COHORT_BASELINE_SCORE,
    contributions,
    recommendations,
  };
}

function quickRawPredict(p: StudentProfile): number {
  const priorPts = (p.priorScore - 72) * 0.42;
  const studyLog = Math.log1p(p.studyHours * 0.55) / Math.log1p(10 * 0.55);
  const studyPts = (studyLog - 1) * 9.8 + (p.studyHours > 26 ? -(p.studyHours - 26) * 0.18 : 0);
  const attendanceLinear = (p.attendance - 82) * 0.21;
  const attendanceGapPenalty = p.attendance < 72 ? -(72 - p.attendance) * 0.14 : 0;
  const attendancePts = attendanceLinear + attendanceGapPenalty;
  const assignmentPts = (p.assignmentCompletion - 78) * 0.155;
  const sleepDelta = p.sleepHours - 7.85;
  const sleepPts =
    (sleepDelta < 0
      ? 2.2 - 1.15 * sleepDelta * sleepDelta
      : 2.2 - 0.55 * sleepDelta * sleepDelta) - 1.37;
  const practicePts = (Math.sqrt(p.practiceTests) - Math.sqrt(3)) * 2.75;
  const needMultiplier = p.priorScore < 75 ? 1.2 : 1.0;
  const tutoringBase =
    p.tutoringSupport === 'faculty' ? 3.8 : p.tutoringSupport === 'peer' ? 2.1 : 0;
  const tutoringPts = tutoringBase * needMultiplier - 0.9;
  const extraPts =
    p.extracurricularHours <= 6
      ? (p.extracurricularHours / 6) * 1.1 - 0.4
      : p.extracurricularHours <= 11
      ? 0.7 - (p.extracurricularHours - 6) * 0.14
      : -(p.extracurricularHours - 11) * 0.34;
  const fatigueInteraction =
    p.studyHours > 18 && p.sleepHours < 6.4
      ? -((p.studyHours - 18) * (6.4 - p.sleepHours)) * 0.22
      : 0;

  return clamp(
    COHORT_BASELINE_SCORE +
      priorPts +
      studyPts +
      attendancePts +
      assignmentPts +
      sleepPts +
      practicePts +
      tutoringPts +
      extraPts +
      fatigueInteraction,
    15,
    99.6
  );
}

function computeRecommendations(
  profile: StudentProfile,
  currentScore: number
): ActionRecommendation[] {
  const candidates: ActionRecommendation[] = [];

  if (profile.attendance < 95) {
    const nextAtt = Math.min(96, Math.round(profile.attendance + 10));
    const gain = round1(quickRawPredict({ ...profile, attendance: nextAtt }) - currentScore);
    if (gain > 0.3) {
      candidates.push({
        id: 'rec-attendance',
        title: 'Raise Class Attendance',
        changeLabel: `${Math.round(profile.attendance)}% → ${nextAtt}%`,
        projectedGain: gain,
        targetField: 'attendance',
        targetValue: nextAtt,
      });
    }
  }

  if (profile.studyHours < 22) {
    const nextStudy = Math.min(24, round1(profile.studyHours + 4));
    const gain = round1(quickRawPredict({ ...profile, studyHours: nextStudy }) - currentScore);
    if (gain > 0.3) {
      candidates.push({
        id: 'rec-study',
        title: 'Add Focused Study Blocks',
        changeLabel: `${round1(profile.studyHours)}h → ${nextStudy}h / wk`,
        projectedGain: gain,
        targetField: 'studyHours',
        targetValue: nextStudy,
      });
    }
  }

  if (profile.sleepHours < 7.4) {
    const nextSleep = 7.6;
    const gain = round1(quickRawPredict({ ...profile, sleepHours: nextSleep }) - currentScore);
    if (gain > 0.3) {
      candidates.push({
        id: 'rec-sleep',
        title: 'Restore Sleep Window',
        changeLabel: `${round1(profile.sleepHours)}h → ${nextSleep}h / night`,
        projectedGain: gain,
        targetField: 'sleepHours',
        targetValue: nextSleep,
      });
    }
  }

  if (profile.practiceTests < 8) {
    const nextTests = Math.min(8, Math.round(profile.practiceTests + 3));
    const gain = round1(quickRawPredict({ ...profile, practiceTests: nextTests }) - currentScore);
    if (gain > 0.3) {
      candidates.push({
        id: 'rec-practice',
        title: 'Increase Active Recall Exams',
        changeLabel: `${Math.round(profile.practiceTests)} → ${nextTests} / mo`,
        projectedGain: gain,
        targetField: 'practiceTests',
        targetValue: nextTests,
      });
    }
  }

  if (profile.assignmentCompletion < 96) {
    const nextAssign = Math.min(98, Math.round(profile.assignmentCompletion + 12));
    const gain = round1(
      quickRawPredict({ ...profile, assignmentCompletion: nextAssign }) - currentScore
    );
    if (gain > 0.3) {
      candidates.push({
        id: 'rec-assignments',
        title: 'Close Assignment Gaps',
        changeLabel: `${Math.round(profile.assignmentCompletion)}% → ${nextAssign}%`,
        projectedGain: gain,
        targetField: 'assignmentCompletion',
        targetValue: nextAssign,
      });
    }
  }

  if (profile.tutoringSupport !== 'faculty') {
    const nextTier: TutoringTier = profile.tutoringSupport === 'none' ? 'peer' : 'faculty';
    const gain = round1(
      quickRawPredict({ ...profile, tutoringSupport: nextTier }) - currentScore
    );
    if (gain > 0.3) {
      candidates.push({
        id: 'rec-tutoring',
        title: nextTier === 'faculty' ? 'Upgrade to Faculty Office Hours' : 'Join Peer Study Group',
        changeLabel:
          nextTier === 'faculty' ? 'Peer Group → Faculty 1-on-1' : 'Self-Directed → Peer Group',
        projectedGain: gain,
        targetField: 'tutoringSupport',
        targetValue: nextTier,
      });
    }
  }

  if (profile.extracurricularHours > 13) {
    const nextExtra = 9;
    const gain = round1(
      quickRawPredict({ ...profile, extracurricularHours: nextExtra }) - currentScore
    );
    if (gain > 0.3) {
      candidates.push({
        id: 'rec-extra',
        title: 'Rebalance Extracurricular Load',
        changeLabel: `${Math.round(profile.extracurricularHours)}h → ${nextExtra}h / wk`,
        projectedGain: gain,
        targetField: 'extracurricularHours',
        targetValue: nextExtra,
      });
    }
  }

  return candidates.sort((a, b) => b.projectedGain - a.projectedGain).slice(0, 3);
}

export interface SweepPoint {
  x: number;
  score: number;
  lower: number;
  upper: number;
}

export type SweepAxisKey = 'studyHours' | 'attendance' | 'sleepHours' | 'practiceTests' | 'assignmentCompletion';

export interface SweepAxisConfig {
  key: SweepAxisKey;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
}

export const SWEEP_AXES: SweepAxisConfig[] = [
  { key: 'studyHours', label: 'Weekly Study Hours', unit: 'hrs/wk', min: 0, max: 35, step: 1 },
  { key: 'attendance', label: 'Class Attendance', unit: '%', min: 40, max: 100, step: 2 },
  { key: 'sleepHours', label: 'Sleep Duration', unit: 'hrs/nt', min: 4, max: 10, step: 0.25 },
  { key: 'practiceTests', label: 'Practice Exams', unit: '/mo', min: 0, max: 10, step: 1 },
  { key: 'assignmentCompletion', label: 'Assignment Completion', unit: '%', min: 20, max: 100, step: 4 },
];

export function generateSensitivityCurve(
  profile: StudentProfile,
  axis: SweepAxisConfig
): SweepPoint[] {
  const points: SweepPoint[] = [];
  for (let val = axis.min; val <= axis.max + 1e-6; val += axis.step) {
    const x = Math.round(val * 100) / 100;
    const res = predictPerformance({ ...profile, [axis.key]: x });
    points.push({
      x,
      score: res.predictedScore,
      lower: res.lowerBound,
      upper: res.upperBound,
    });
  }
  return points;
}
