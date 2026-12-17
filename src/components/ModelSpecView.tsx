export function ModelSpecView() {
  const featureSpecs = [
    {
      feature: 'Prior Academic Average',
      range: '30% – 100%',
      curve: 'Linear (β = +0.42 per %)',
      rationale: 'Strongest single baseline predictor capturing foundational domain readiness.',
    },
    {
      feature: 'Weekly Study Hours',
      range: '0 – 35 hrs/wk',
      curve: 'Logarithmic diminishing returns + >26h fatigue taper',
      rationale: 'Moving from 4h to 14h yields steep gains; cramming past 26h delivers marginal fatigue returns.',
    },
    {
      feature: 'Class Attendance Rate',
      range: '40% – 100%',
      curve: 'Piecewise linear (steeper slope below 72%)',
      rationale: 'Chronic absenteeism (<72%) compounds missed instruction and lab demonstrations.',
    },
    {
      feature: 'Assignment Completion',
      range: '0% – 100%',
      curve: 'Linear (β = +0.155 per %)',
      rationale: 'Formative coursework completion directly reinforces problem-solving fluency.',
    },
    {
      feature: 'Nightly Sleep Duration',
      range: '4.0 – 10.0 hrs/nt',
      curve: 'Inverted-U quadratic centered at 7.85 hrs',
      rationale: 'Memory consolidation peaks near 7.5–8.2 hrs; sleep debt (<6h) impairs recall.',
    },
    {
      feature: 'Practice Exams / Recall',
      range: '0 – 10 sessions/mo',
      curve: 'Square-root diminishing gain',
      rationale: 'Active retrieval practice accelerates retention more efficiently than passive rereading.',
    },
    {
      feature: 'Academic Support Tier',
      range: 'Self / Peer / Faculty',
      curve: 'Tiered lift (+2.1 peer, +3.8 faculty; ×1.2 if prior <75%)',
      rationale: 'Targeted mentoring closes conceptual bottlenecks fastest for students rebuilding momentum.',
    },
    {
      feature: 'Sleep × Study Interaction',
      range: 'Study >18h & Sleep <6.4h',
      curve: 'Negative interaction penalty',
      rationale: 'High study volume combined with chronic sleep deprivation degrades cognitive encoding.',
    },
  ];

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="pb-6 border-b border-slate-200">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Predictive Model Specification
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-1.5">
          ScholarCast uses a transparent, additive non-linear regression model so every prediction can be audited down to individual habit weights.
        </p>
      </div>

      {/* Mathematical Equation Block */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">
          Core Structural Equation
        </h2>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 overflow-x-auto">
          <code className="font-mono text-xs sm:text-sm text-slate-800 whitespace-pre">
            Ŷ = 68.5 + f_prior(P) + f_study(S) + f_attend(A) + f_assign(W) + f_sleep(Z) + f_recall(R) + f_support(T, P) + f_extra(E) + f_fatigue(S, Z)
          </code>
        </div>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Predictions are centered at the reference cohort baseline (<span className="font-mono text-slate-900">68.5%</span>) and bounded between <span className="font-mono text-slate-900">15.0%</span> and <span className="font-mono text-slate-900">99.6%</span>. The 95% prediction interval widens dynamically when attendance falls below 75% or sleep drops below 6.2 hours, reflecting higher exam-day variance.
        </p>
      </section>

      {/* Feature Weights & Curves Table */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">
          Feature Functional Forms & Calibration
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 pr-4">Input Variable</th>
                <th className="py-2.5 px-3">Domain Range</th>
                <th className="py-2.5 px-3">Functional Form</th>
                <th className="py-2.5 pl-3">Educational Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {featureSpecs.map((spec) => (
                <tr key={spec.feature} className="align-top">
                  <td className="py-3 pr-4 font-medium text-slate-900 whitespace-nowrap">
                    {spec.feature}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                    {spec.range}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs text-sky-800">
                    {spec.curve}
                  </td>
                  <td className="py-3 pl-3 text-slate-600 leading-relaxed">
                    {spec.rationale}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
