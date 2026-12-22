import { useEffect, useState } from 'react';
import { Activity, BrainCircuit, Shield, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    analyticsAPI
      .getAdmin()
      .then((res) => setData(res.data))
      .catch((err) => {
        setError(
          err.response?.data?.detail ||
            err.response?.data?.error ||
            'Failed to load admin analytics.'
        );
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading admin dashboard..." />;

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
          <h2 className="text-lg font-bold">Admin Dashboard Error</h2>
          <p className="mt-2 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  const model = data?.model_info;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-1">
          <Shield className="h-3.5 w-3.5" /> Administrator Console
        </div>
        <h1 className="text-3xl font-bold text-slate-900">Admin Analytics Dashboard</h1>
        <p className="text-sm text-slate-500 mt-1">
          Platform-level statistics and model performance metrics. Individual survey responses remain protected.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Registered Students</span>
            <Users className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{data.total_students}</p>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Assessments</span>
            <Activity className="h-4 w-4 text-teal-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{data.total_assessments}</p>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Active ML Model</span>
            <BrainCircuit className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="text-base font-bold text-slate-900 mt-2 truncate">
            {model?.selected_model || 'Unavailable'}
          </p>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Model Test Accuracy</span>
            <BrainCircuit className="h-4 w-4 text-purple-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">
            {model?.selected_model_metrics?.accuracy
              ? `${(model.selected_model_metrics.accuracy * 100).toFixed(2)}%`
              : '—'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Predicted Category Distribution</h2>
          {data.category_distribution?.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.category_distribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="category" tickFormatter={(v) => `Cat ${v}`} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0D9488" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-slate-500">No assessment data yet.</p>
          )}
        </div>

        <div className="glass-card p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Assessment Activity (Last 30 Days)</h2>
          {data.assessment_activity?.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.assessment_activity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#6366F1" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-slate-500">No activity recorded yet.</p>
          )}
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">Registered Student Records</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="py-3 px-6">Name</th>
                <th className="py-3 px-6">Email</th>
                <th className="py-3 px-6">Department</th>
                <th className="py-3 px-6">Year</th>
                <th className="py-3 px-6 text-right">Assessments</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data.student_records || []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No students registered yet.
                  </td>
                </tr>
              ) : (
                data.student_records.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-6 font-medium text-slate-900">{s.full_name}</td>
                    <td className="py-3 px-6 text-slate-600">{s.email}</td>
                    <td className="py-3 px-6 text-slate-600">{s.department || '—'}</td>
                    <td className="py-3 px-6 text-slate-600">{s.year_of_study || '—'}</td>
                    <td className="py-3 px-6 text-right font-semibold text-indigo-700">
                      {s.assessment_count}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
