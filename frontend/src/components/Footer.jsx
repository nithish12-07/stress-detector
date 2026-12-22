import { Link } from 'react-router-dom';
import { BrainCircuit } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-100 bg-slate-50/70">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-md">
            <div className="flex items-center gap-2.5 mb-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-primary text-white">
                <BrainCircuit className="h-4 w-4" />
              </div>
              <span className="font-bold text-slate-900">Student Stress Level Prediction System</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              An AI &amp; Data Science educational screening tool powered by Django, SQLite, Scikit-learn, and React. Predictions are dataset-based estimates and do not constitute a medical or psychological diagnosis.
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-sm text-slate-600">
            <Link to="/" className="hover:text-indigo-600 transition">Home</Link>
            <Link to="/about" className="hover:text-indigo-600 transition">About Project</Link>
            <Link to="/assessment" className="hover:text-indigo-600 transition">Assessment</Link>
            <Link to="/dashboard" className="hover:text-indigo-600 transition">Dashboard</Link>
          </div>
        </div>
        <div className="mt-8 border-t border-slate-200/70 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>&copy; {new Date().getFullYear()} StressSense AI. Built for educational demonstration.</span>
          <span>Always consult a qualified professional for clinical concerns.</span>
        </div>
      </div>
    </footer>
  );
}
