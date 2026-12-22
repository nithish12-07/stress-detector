import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Send } from 'lucide-react';
import { assessmentAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';

export default function AssessmentPage() {
  const [schemaInfo, setSchemaInfo] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const navigate = useNavigate();
  const { showToast } = useToast();

  useEffect(() => {
    assessmentAPI
      .getSchema()
      .then((res) => {
        setSchemaInfo(res.data);
        const defaults = {};
        for (const f of res.data.feature_schema) {
          defaults[f.name] = f.default ?? '';
        }
        setAnswers(defaults);
      })
      .catch((err) => {
        setError(
          err.response?.data?.error ||
            'Failed to load assessment schema. Ensure the ML model is trained and backend is running.'
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const sections = useMemo(() => {
    if (!schemaInfo?.feature_schema) return [];
    const grouped = [];
    const indexByTitle = new Map();
    for (const field of schemaInfo.feature_schema) {
      const title = field.section || 'General Questions';
      if (!indexByTitle.has(title)) {
        indexByTitle.set(title, grouped.length);
        grouped.push({ title, fields: [] });
      }
      grouped[indexByTitle.get(title)].fields.push(field);
    }
    return grouped;
  }, [schemaInfo]);

  if (loading) return <LoadingSpinner label="Loading questionnaire schema..." />;

  if (error && !schemaInfo) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
          <h2 className="text-lg font-bold">Assessment Unavailable</h2>
          <p className="mt-2 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  const activeSection = sections[currentStep];
  const progressPct = sections.length > 0 ? Math.round(((currentStep + 1) / sections.length) * 100) : 0;

  const setFieldValue = (name, value) => {
    setAnswers((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const validateCurrentSection = () => {
    const errs = {};
    for (const f of activeSection?.fields || []) {
      const val = answers[f.name];
      if (f.required && (val === '' || val === null || val === undefined)) {
        errs[f.name] = 'This field is required.';
      }
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (!validateCurrentSection()) {
      showToast('Please complete all required fields in this section.', 'error');
      return;
    }
    setCurrentStep((s) => Math.min(s + 1, sections.length - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrev = () => {
    setCurrentStep((s) => Math.max(s - 1, 0));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateCurrentSection()) {
      showToast('Please complete all required fields before submitting.', 'error');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await assessmentAPI.predict(answers);
      const assessment = res.data.assessment;
      showToast('Assessment submitted and analyzed!', 'success');
      navigate(`/results/${assessment.id}`, { state: { assessment } });
    } catch (err) {
      const msg =
        err.response?.data?.detail ||
        err.response?.data?.error ||
        'Submission failed. Please review your answers and try again.';
      setError(msg);
      if (err.response?.data?.fields) {
        setFieldErrors(err.response.data.fields);
      }
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
          Dataset-Aligned Questionnaire
        </p>
        <h1 className="text-3xl font-bold text-slate-900 mt-1">Stress Level Assessment</h1>
        <p className="text-sm text-slate-600 mt-1.5">
          All {schemaInfo.dataset.feature_count} questions map directly to the original features in{' '}
          <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
            {schemaInfo.dataset.filename}
          </span>
          . Fields marked * are mandatory.
        </p>
      </div>

      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-2">
          <span>
            Section {currentStep + 1} of {sections.length}: {activeSection?.title}
          </span>
          <span className="text-indigo-700">{progressPct}%</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full gradient-primary transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {sections.map((sec, idx) => (
            <button
              key={sec.title}
              type="button"
              onClick={() => setCurrentStep(idx)}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition ${
                idx === currentStep
                  ? 'bg-indigo-600 text-white'
                  : idx < currentStep
                  ? 'bg-teal-50 text-teal-700 border border-teal-200'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {idx < currentStep && <CheckCircle2 className="h-3 w-3" />}
              {sec.title}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="glass-card p-6 sm:p-8 space-y-6">
        <h2 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-3">
          {activeSection?.title}
        </h2>

        <div className="space-y-6">
          {activeSection?.fields.map((field) => {
            const val = answers[field.name];
            const err = fieldErrors[field.name];

            return (
              <div key={field.name} className="space-y-2">
                <label className="block text-sm font-semibold text-slate-800">
                  {field.label} {field.required && <span className="text-rose-500">*</span>}
                </label>
                {field.description && (
                  <p className="text-xs text-slate-500">{field.description}</p>
                )}

                {field.input_type === 'radio' && Array.isArray(field.options) && (
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    {field.options.map((opt) => {
                      const selected = String(val) === String(opt);
                      return (
                        <label
                          key={String(opt)}
                          className={`cursor-pointer rounded-xl border px-4 py-2 text-sm font-medium transition ${
                            selected
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-sm'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                          }`}
                        >
                          <input
                            type="radio"
                            name={field.name}
                            value={opt}
                            checked={selected}
                            onChange={() =>
                              setFieldValue(
                                field.name,
                                field.dtype === 'category' ? String(opt) : Number(opt)
                              )
                            }
                            className="sr-only"
                          />
                          {String(opt)}
                        </label>
                      );
                    })}
                  </div>
                )}

                {field.input_type === 'slider' && (
                  <div className="pt-1 space-y-2">
                    <div className="flex items-center gap-4">
                      <input
                        type="range"
                        min={field.min}
                        max={field.max}
                        step={field.step || 1}
                        value={val ?? field.min}
                        onChange={(e) => setFieldValue(field.name, Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                      <span className="w-14 text-center rounded-lg bg-indigo-50 px-2.5 py-1 text-sm font-bold text-indigo-700">
                        {val}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>Min: {field.min}</span>
                      <span>Max: {field.max}</span>
                    </div>
                  </div>
                )}

                {field.input_type === 'number' && (
                  <input
                    type="number"
                    min={field.min}
                    max={field.max}
                    step={field.step || 1}
                    value={val}
                    onChange={(e) => setFieldValue(field.name, e.target.value)}
                    className="w-full sm:w-48 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                )}

                {field.input_type === 'select' && Array.isArray(field.options) && (
                  <select
                    value={val}
                    onChange={(e) => setFieldValue(field.name, e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  >
                    <option value="">Select an option...</option>
                    {field.options.map((opt) => (
                      <option key={String(opt)} value={String(opt)}>
                        {String(opt)}
                      </option>
                    ))}
                  </select>
                )}

                <p className="text-[11px] font-mono text-slate-400">Feature: {field.name}</p>
                {err && <p className="text-xs font-medium text-rose-600">{err}</p>}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentStep === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition"
          >
            <ArrowLeft className="h-4 w-4" /> Previous
          </button>

          {currentStep < sections.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 rounded-xl gradient-primary px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition"
            >
              Next <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl gradient-primary px-6 py-2.5 text-sm font-semibold text-white shadow-md hover:opacity-95 disabled:opacity-60 transition"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Analyzing...' : 'Submit Assessment'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
