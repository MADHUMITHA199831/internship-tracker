import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import api from '../../services/api.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { toastSuccess, toastError, getApiErrorMessage } from '../../utils/alerts.js';

function ReviewForm({ kind, report, onDone }) {
  const { register, handleSubmit, formState: { isSubmitting } } = useForm();

  const onSubmit = async (values) => {
    try {
      const endpoint = kind === 'weekly' ? `/faculty/weekly-reports/${report.id}/review` : `/faculty/final-reports/${report.id}/review`;
      const payload = { status: values.status, facultyRemarks: values.facultyRemarks };
      if (kind === 'final' && values.marks !== '') payload.marks = Number(values.marks);
      await api.patch(endpoint, payload);
      toastSuccess('Review submitted.');
      onDone();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
      <div className="sm:col-span-2">
        <label className="label">Remarks</label>
        <input className="input-field" {...register('facultyRemarks')} />
      </div>
      {kind === 'final' && (
        <div>
          <label className="label">Marks (0-100)</label>
          <input type="number" min="0" max="100" className="input-field" {...register('marks')} />
        </div>
      )}
      <div>
        <label className="label">Decision</label>
        <select className="input-field" {...register('status', { required: true })}>
          <option value="approved">Approve</option>
          <option value="rejected">Reject</option>
          <option value="reviewed">Mark Reviewed</option>
        </select>
      </div>
      <button type="submit" disabled={isSubmitting} className="btn-primary h-fit">
        Submit
      </button>
    </form>
  );
}

export default function FacultyReports() {
  const [weekly, setWeekly] = useState([]);
  const [final, setFinal] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([api.get('/faculty/weekly-reports/pending'), api.get('/faculty/final-reports/pending')])
      .then(([w, f]) => {
        setWeekly(w.data.data);
        setFinal(f.data.data);
      })
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  if (loading) return <LoadingSpinner label="Loading reports..." />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold text-slate-100 mb-4">Weekly Reports</h1>
        {weekly.length === 0 ? (
          <p className="text-sm text-slate-400">Nothing pending.</p>
        ) : (
          <div className="space-y-3">
            {weekly.map((r) => (
              <div key={r.id} className="card p-4">
                <p className="text-sm font-semibold text-slate-100">{r.student_name} — Week {r.week_number}</p>
                <p className="text-xs text-slate-400 mb-3">{r.role_title}</p>
                <ReviewForm kind="weekly" report={r} onDone={load} />
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h1 className="text-xl font-semibold text-slate-100 mb-4">Final Reports</h1>
        {final.length === 0 ? (
          <p className="text-sm text-slate-400">Nothing pending.</p>
        ) : (
          <div className="space-y-3">
            {final.map((r) => (
              <div key={r.id} className="card p-4">
                <p className="text-sm font-semibold text-slate-100">{r.student_name}</p>
                <p className="text-xs text-slate-400 mb-3">{r.role_title} — {r.title}</p>
                <ReviewForm kind="final" report={r} onDone={load} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
