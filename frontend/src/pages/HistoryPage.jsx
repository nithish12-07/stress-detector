import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardPlus, History } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { assessmentAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import StressBadge from '../components/StressBadge';

export default function HistoryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    assessmentAPI
      .getHistory()
      .then((res) => setItems(res.data.assessments || []))
      .catch((err) => {
        setError(err.response?.data?.detail || err.response?.data?.error || 'Could not load history.');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading assessment history..." />;

  const chartData = [...items]
    .reverse()
    .map((item, idx) => ({
      index: `#${idx + 1}`,
      date: new Date(item.assessment_date).toLocaleDateString(),
      category: Number.isNaN(Number(item.predicted_category))
        ? idx + 1
        : Number(item.predicted_category),
      rawCategory: item.predicted_category,
    }));

  const hasNumericClasses = items.every((i) => !Number.isNaN(Number(i.predicted_category)));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2.5">
            <History className="h-7 w-7 text-indigo-600" />
            Assessment History
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review and compare your previous assessment results stored in SQLite.
          </p>
        </div>
        <Link
          to="/assessment"
          className="inline-flex items-center justify-center gap-2 rounded-xl gradient-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition"
        >
          <ClipboardPlus className="h-4 w-4" /> New Assessment
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {error}
        </div>
      )}

      {items.length === 0 ? (
        <div className="glass-card p-14 text-center">
          <p className="text-slate-600 font-medium">No assessments recorded yet.</p>
          <p className="text-sm text-slate-500 mt-1">
            Complete your first questionnaire to start tracking your results.
          </p>
          <Link
            to="/assessment"
            className="mt-5 inline-flex items-center gap-2 rounded-xl gradient-primary px-5 py-2.5 text-sm font-semibold text-white"
          >
            Start Assessment
          </Link>
        </div>
      ) : (
        <>
          {hasNumericClasses && chartData.length > 1 && (
            <div className="glass-card p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Result Trend Over Time</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="category"
                      stroke="#6366F1"
                      strokeWidth={2.5}
                      dot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="py-3.5 px-6">Date</th>
                    <th className="py-3.5 px-6">Predicted Category</th>
                    <th className="py-3.5 px-6">Model Used</th>
                    <th className="py-3.5 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition">
                      <td className="py-3.5 px-6 text-slate-700">
                        {new Date(item.assessment_date).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-6">
                        <StressBadge category={item.predicted_category} />
                      </td>
                      <td className="py-3.5 px-6 text-slate-500">{item.model_used}</td>
                      <td className="py-3.5 px-6 text-right">
                        <Link
                          to={`/results/${item.id}`}
                          className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                        >
                          Open Report <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
