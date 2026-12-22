import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  CheckCircle2,
  ClipboardList,
  Database,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { analyticsAPI } from '../services/api';

export default function LandingPage() {
  const [modelInfo, setModelInfo] = useState(null);

  useEffect(() => {
    analyticsAPI
      .getModelInfo()
      .then((res) => setModelInfo(res.data.model_info))
      .catch(() => {});
  }, []);

  const selectedAcc = modelInfo?.selected_model_metrics?.accuracy
    ? `${(modelInfo.selected_model_metrics.accuracy * 100).toFixed(2)}%`
    : 'Real-time ML';

  return (
    <div>
      {/* Hero */}
      <section className="gradient-hero border-b border-slate-100">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/80 px-4 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm mb-6">
                <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                AI &amp; Data Science Student Wellness Platform
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-tight">
                Student Stress Level{' '}
                <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-teal-600 bg-clip-text text-transparent">
                  Prediction System
                </span>
              </h1>
              <p className="mt-6 text-lg text-slate-600 leading-relaxed max-w-2xl">
                Complete a structured, dataset-aligned wellness questionnaire and receive an
                educational machine-learning screening estimate, interactive analytics, and
                practical student wellness guidance.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  to="/assessment"
                  className="inline-flex items-center gap-2 rounded-xl gradient-primary px-6 py-3.5 text-sm font-semibold text-white shadow-md hover:opacity-95 transition"
                >
                  Start Assessment <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 shadow-sm hover:border-indigo-200 hover:bg-indigo-50/40 transition"
                >
                  How the ML Model Works
                </Link>
              </div>
              <p className="mt-5 text-xs text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-teal-600 shrink-0" />
                Educational screening estimate based on dataset patterns — not a clinical diagnosis.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="glass-card p-6 sm:p-8 space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                    Active Pipeline
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-700">
                    <span className="h-2 w-2 rounded-full bg-teal-500" /> Ready
                  </span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">
                    {modelInfo?.selected_model || 'Support Vector Machine (SVM)'}
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    {modelInfo
                      ? `Trained on ${modelInfo.dataset.total_records} records across ${modelInfo.dataset.feature_count} features`
                      : 'Compare Logistic Regression, Decision Tree, Random Forest, and SVM'}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="rounded-xl bg-blue-50/70 p-4 border border-blue-100">
                    <p className="text-xs text-blue-700 font-medium">Test Accuracy</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{selectedAcc}</p>
                  </div>
                  <div className="rounded-xl bg-purple-50/70 p-4 border border-purple-100">
                    <p className="text-xs text-purple-700 font-medium">Algorithms</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">4</p>
                  </div>
                </div>
                <div className="space-y-2.5 pt-2 text-sm text-slate-600">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                    Reusable Joblib preprocessing + classifier pipeline
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                    Exact dataset feature order &amp; validation
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                    Secure JWT authentication &amp; SQLite database storage
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-3xl font-bold text-slate-900">How It Works</h2>
          <p className="mt-3 text-slate-600">
            Four simple steps from sign-up to personalized analytics and history tracking.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              step: '01',
              title: 'Create Account',
              desc: 'Register securely with hashed passwords and JWT-protected sessions.',
              icon: Lock,
              color: 'bg-blue-50 text-blue-600',
            },
            {
              step: '02',
              title: 'Complete Survey',
              desc: 'Answer the multi-section questionnaire built directly from the original dataset schema.',
              icon: ClipboardList,
              color: 'bg-indigo-50 text-indigo-600',
            },
            {
              step: '03',
              title: 'ML Prediction',
              desc: 'The Django API validates inputs and runs the saved scikit-learn pipeline for instant screening.',
              icon: BrainCircuit,
              color: 'bg-purple-50 text-purple-600',
            },
            {
              step: '04',
              title: 'Track History',
              desc: 'Save reports to SQLite and visualize your progress across assessments.',
              icon: BarChart3,
              color: 'bg-teal-50 text-teal-600',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="glass-card p-6 hover:shadow-card transition">
                <div className="flex items-center justify-between mb-4">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-bold text-slate-300">{item.step}</span>
                </div>
                <h3 className="text-lg font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Key Features */}
      <section className="bg-slate-50/70 border-y border-slate-100">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="glass-card p-7">
              <BrainCircuit className="h-7 w-7 text-indigo-600 mb-4" />
              <h3 className="text-lg font-bold text-slate-900">Evaluated ML Models</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Trains and compares Logistic Regression, Decision Tree, Random Forest, and Support
                Vector Machine using accuracy, precision, recall, F1-score, and confusion matrices.
              </p>
            </div>
            <div className="glass-card p-7">
              <Database className="h-7 w-7 text-teal-600 mb-4" />
              <h3 className="text-lg font-bold text-slate-900">SQLite &amp; Django ORM</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Stores student accounts, assessment submissions, predictions, and model metadata cleanly in a local SQLite database through Django ORM with role-based permissions.
              </p>
            </div>
            <div className="glass-card p-7">
              <BarChart3 className="h-7 w-7 text-purple-600 mb-4" />
              <h3 className="text-lg font-bold text-slate-900">Student &amp; Admin Analytics</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Dedicated dashboards with Recharts visualizations for individual assessment history
                and authorized administrator monitoring across the platform.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
