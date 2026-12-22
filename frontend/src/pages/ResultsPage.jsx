import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardPlus,
  History,
  Info,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { assessmentAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import StressBadge from '../components/StressBadge';

export default function ResultsPage() {
  const { id } = useParams();
  const location = useLocation();
  const [assessment, setAssessment] = useState(location.state?.assessment || null);
  const [loading, setLoading] = useState(!location.state?.assessment);
  const [error, setError] = useState('');

  useEffect(() => {
    if (assessment && (!id || assessment.id === id)) return;
    if (!id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    assessmentAPI
      .getDetail(id)
      .then((res) => setAssessment(res.data.assessment))
      .catch((err) => {
        setError(err.response?.data?.error || 'Could not load this assessment report.');
      })
      .finally(() => setLoading(false));
  }, [id, assessment]);

  if (loading) return <LoadingSpinner label="Loading prediction report..." />;

  if (error || !assessment) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-slate-900">Report Not Found</h2>
        <p className="mt-2 text-sm text-slate-600">{error || 'No assessment data available.'}</p>
        <Link
          to="/history"
          className="mt-5 inline-flex items-center gap-2 rounded-xl gradient-primary px-5 py-2.5 text-sm font-semibold text-white"
        >
          Go to History
        </Link>
      </div>
    );
  }

  const probData = Object.entries(assessment.probabilities || {}).map(([cls, prob]) => ({
    category: `Cat ${cls}`,
    probability: Number((prob * 100).toFixed(2)),
  }));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="gradient-hero rounded-3xl border border-indigo-100 p-6 sm:p-10 text-center">
        <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-semibold text-teal-700 shadow-sm">
          <Sparkles className="h-3.5 w-3.5" /> Assessment Complete
        </div>
        <h1 className="text-3xl font-bold text-slate-900">Predicted Screening Result</h1>
        <p className="text-sm text-slate-500 mt-1">
          Assessed on {new Date(assessment.assessment_date).toLocaleString()} &bull; Model:{' '}
          {assessment.model_used}
        </p>

        <div className="mt-6 flex justify-center">
          <StressBadge category={assessment.predicted_category} size="lg" />
        </div>

        <p className="mt-4 text-xs text-slate-500 max-w-2xl mx-auto">
          Target column: <span className="font-mono">{assessment.target_column}</span>. Raw dataset
          class value is preserved without assuming unverified clinical labels.
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            to="/assessment"
            className="inline-flex items-center gap-2 rounded-xl gradient-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition"
          >
            <ClipboardPlus className="h-4 w-4" /> Take Another Assessment
          </Link>
          <Link
            to="/history"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <History className="h-4 w-4" /> View History
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 flex items-start gap-3">
        <Info className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
        <p className="text-sm text-amber-900 leading-relaxed">{assessment.disclaimer}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {probData.length > 0 && (
          <div className="glass-card p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Model Class Probabilities</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={probData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="category" />
                  <YAxis domain={[0, 100]} unit="%" />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Bar dataKey="probability" fill="#0D9488" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        <div className="glass-card p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">General Wellness Suggestions</h2>
          <ul className="space-y-3">
            {(assessment.wellness_suggestions || []).map((tip, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-slate-600">
                <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="glass-card p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Submitted Answers Summary</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {Object.entries(assessment.answers || {}).map(([key, value]) => (
            <div key={key} className="rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
              <p className="text-[11px] font-mono text-slate-500 truncate">{key}</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">{String(value)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
