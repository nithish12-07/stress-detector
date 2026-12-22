import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Calendar,
  ClipboardPlus,
  HeartPulse,
  History,
  User,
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
import { useAuth } from '../context/AuthContext';
import { analyticsAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import StressBadge from '../components/StressBadge';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    analyticsAPI
      .getStudent()
      .then((res) => setData(res.data))
      .catch((err) => {
        setError(
          err.response?.data?.detail ||
            err.response?.data?.error ||
            'Unable to load dashboard analytics. Ensure the Django backend is running.'
        );
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;

  const latest = data?.latest_assessment;
  const dist = data?.category_distribution || [];
  const recent = data?.recent_history || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="gradient-hero rounded-3xl border border-indigo-100/70 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Student Wellness Dashboard
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Welcome back, {user?.full_name || 'Student'}
          </h1>
          <p className="text-sm text-slate-600 mt-1.5">
            Track your assessments, review screening estimates, and explore healthy study habits.
          </p>
        </div>
        <Link
          to="/assessment"
          className="inline-flex items-center justify-center gap-2 rounded-xl gradient-primary px-6 py-3 text-sm font-semibold text-white shadow-md hover:opacity-95 transition shrink-0"
        >
          <ClipboardPlus className="h-4 w-4" /> Start New Assessment
        </Link>
      </div>

      {error && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
          {error}
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Total Assessments</span>
            <Activity className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{data?.total_assessments ?? 0}</p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Latest Prediction</span>
            <HeartPulse className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2.5">
            {latest ? (
              <StressBadge category={latest.predicted_category} />
            ) : (
              <span className="text-sm font-medium text-slate-400">No assessment yet</span>
            )}
          </div>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Last Check-In</span>
            <Calendar className="h-4 w-4 text-purple-600" />
          </div>
          <p className="text-lg font-bold text-slate-900 mt-2">
            {latest?.assessment_date
              ? new Date(latest.assessment_date).toLocaleDateString()
              : '—'}
          </p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Profile</span>
            <User className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-sm font-semibold text-slate-900 mt-2 truncate">
            {user?.department || 'Student'}
          </p>
          <p className="text-xs text-slate-500 truncate">{user?.year_of_study || user?.email}</p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-indigo-600" />
              Predicted Category Distribution
            </h2>
          </div>
          {dist.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dist}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="category" tickFormatter={(v) => `Cat ${v}`} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#6366F1" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="py-16 text-center text-sm text-slate-500">
              Complete your first assessment to see your personal distribution chart.
            </div>
          )}
        </div>

        <div className="lg:col-span-5 glass-card p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <History className="h-5 w-5 text-teal-600" />
              Recent Assessments
            </h2>
            <Link to="/history" className="text-xs font-semibold text-indigo-600 hover:underline">
              View All
            </Link>
          </div>
          {recent.length > 0 ? (
            <div className="space-y-3 flex-1">
              {recent.slice(0, 5).map((item) => (
                <Link
                  key={item.id}
                  to={`/results/${item.id}`}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3 hover:border-indigo-200 hover:bg-indigo-50/40 transition"
                >
                  <div>
                    <p className="text-xs text-slate-500">
                      {new Date(item.assessment_date).toLocaleString()}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">{item.model_used}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StressBadge category={item.predicted_category} />
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="py-16 text-center text-sm text-slate-500 flex-1 flex flex-col items-center justify-center">
              <p>No previous assessments recorded yet.</p>
              <Link
                to="/assessment"
                className="mt-3 text-sm font-semibold text-indigo-600 hover:underline"
              >
                Take your first assessment &rarr;
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Recommendations */}
      <div className="glass-card p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-3">General Student Wellness Tips</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-slate-600">
          <div className="rounded-xl bg-blue-50/60 p-4 border border-blue-100">
            <p className="font-semibold text-slate-900 mb-1">Restorative Sleep</p>
            Aim for consistent sleep and wake times, especially during exam weeks.
          </div>
          <div className="rounded-xl bg-teal-50/60 p-4 border border-teal-100">
            <p className="font-semibold text-slate-900 mb-1">Structured Study Blocks</p>
            Break coursework into manageable sessions with short breaks to stay focused.
          </div>
          <div className="rounded-xl bg-purple-50/60 p-4 border border-purple-100">
            <p className="font-semibold text-slate-900 mb-1">Support Network</p>
            Reach out to peers, mentors, or campus counseling services whenever needed.
          </div>
        </div>
      </div>
    </div>
  );
}
