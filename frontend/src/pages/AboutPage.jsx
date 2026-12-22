import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BrainCircuit, Database, ShieldAlert } from 'lucide-react';
import { analyticsAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

export default function AboutPage() {
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsAPI
      .getModelInfo()
      .then((res) => setInfo(res.data.model_info))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading model metadata..." />;

  const chartData = (info?.model_comparison || []).map((m) => ({
    name: m.model_name.replace('Support Vector Machine (SVM)', 'SVM'),
    Accuracy: Number((m.accuracy * 100).toFixed(2)),
    'Macro F1': Number((m.f1_macro * 100).toFixed(2)),
  }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">About the Project</h1>
        <p className="mt-2 text-slate-600 max-w-3xl">
          The Student Stress Level Prediction System combines a Scikit-learn classification pipeline, Django REST Framework API, SQLite database (Django ORM), and React analytics frontend into a complete educational wellness screening application.
        </p>
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
        <p className="text-sm text-amber-900 leading-relaxed">
          <strong>Educational Screening Disclaimer:</strong> All predictions produced by this system
          are statistical estimates based on the underlying dataset. They do not diagnose medical,
          psychiatric, or psychological conditions.
        </p>
      </div>

      {info && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-card p-6">
              <Database className="h-6 w-6 text-teal-600 mb-3" />
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Dataset</p>
              <p className="text-lg font-bold text-slate-900 mt-1">{info.dataset.filename}</p>
              <p className="text-sm text-slate-600 mt-1">
                {info.dataset.total_records} records &bull; {info.dataset.feature_count} features
              </p>
            </div>
            <div className="glass-card p-6">
              <BrainCircuit className="h-6 w-6 text-indigo-600 mb-3" />
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Active Model</p>
              <p className="text-lg font-bold text-slate-900 mt-1">{info.selected_model}</p>
              <p className="text-sm text-slate-600 mt-1">
                Accuracy: {(info.selected_model_metrics.accuracy * 100).toFixed(2)}%
              </p>
            </div>
            <div className="glass-card p-6">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Target Column</p>
              <p className="text-lg font-bold text-slate-900 mt-1 break-words">
                {info.dataset.target_column}
              </p>
              <p className="text-sm text-slate-600 mt-1">
                Classes: {info.dataset.target_classes.join(', ')}
              </p>
            </div>
          </div>

          <div className="glass-card p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Algorithm Performance Comparison</h2>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} unit="%" />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Accuracy" fill="#0D9488" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Macro F1" fill="#6366F1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-card p-6 overflow-x-auto">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Detailed Evaluation Metrics</h2>
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase text-slate-500">
                  <th className="py-3 pr-4">Model</th>
                  <th className="py-3 px-4">Accuracy</th>
                  <th className="py-3 px-4">Precision (W)</th>
                  <th className="py-3 px-4">Recall (W)</th>
                  <th className="py-3 px-4">F1 (Macro)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {info.model_comparison.map((row) => (
                  <tr key={row.model_name} className={row.model_name === info.selected_model ? 'bg-indigo-50/40' : ''}>
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      {row.model_name}{' '}
                      {row.model_name === info.selected_model && (
                        <span className="ml-2 rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">{(row.accuracy * 100).toFixed(2)}%</td>
                    <td className="py-3 px-4">{(row.precision_weighted * 100).toFixed(2)}%</td>
                    <td className="py-3 px-4">{(row.recall_weighted * 100).toFixed(2)}%</td>
                    <td className="py-3 px-4">{(row.f1_macro * 100).toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
