import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import api from '../../services/api.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { toastSuccess, toastError, getApiErrorMessage } from '../../utils/alerts.js';

const STATUS_STYLES = {
  pending: 'bg-amber-500/20 text-amber-300',
  approved: 'bg-blue-500/20 text-blue-300',
  rejected: 'bg-red-500/20 text-red-300',
  ongoing: 'bg-purple-500/20 text-purple-300',
  completed: 'bg-emerald-500/20 text-emerald-300'
};

function DailyLogForm({ internshipId, onLogged }) {
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const onSubmit = async (values) => {
    try {
      await api.post(`/students/internships/${internshipId}/logs`, values);
      toastSuccess('Log recorded.');
      reset();
      onLogged();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Date</label>
          <input type="date" className="input-field" {...register('logDate', { required: true })} />
        </div>
        <div>
          <label className="label">Hours</label>
          <input type="number" step="0.5" defaultValue={8} className="input-field" {...register('hoursSpent')} />
        </div>
      </div>
      <div>
        <label className="label">Work Description</label>
        <textarea rows={3} className="input-field" {...register('workDescription', { required: true })} />
      </div>
      <button type="submit" disabled={isSubmitting} className="btn-secondary">
        {isSubmitting ? 'Saving...' : 'Add Log'}
      </button>
    </form>
  );
}

function WeeklyReportForm({ internshipId, onSubmitted }) {
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const onSubmit = async (values) => {
    try {
      const formData = new FormData();
      formData.append('weekNumber', values.weekNumber);
      formData.append('summary', values.summary);
      if (values.report?.[0]) formData.append('report', values.report[0]);
      await api.post(`/students/internships/${internshipId}/weekly-reports`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toastSuccess('Weekly report submitted.');
      reset();
      onSubmitted();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Week Number</label>
          <input type="number" min="1" className="input-field" {...register('weekNumber', { required: true })} />
        </div>
        <div>
          <label className="label">Report File (optional)</label>
          <input type="file" accept=".pdf,.doc,.docx" className="input-field" {...register('report')} />
        </div>
      </div>
      <div>
        <label className="label">Summary</label>
        <textarea rows={3} className="input-field" {...register('summary', { required: true })} />
      </div>
      <button type="submit" disabled={isSubmitting} className="btn-secondary">
        {isSubmitting ? 'Submitting...' : 'Submit Weekly Report'}
      </button>
    </form>
  );
}

function InternshipCard({ internship }) {
  const [expanded, setExpanded] = useState(false);
  const [logs, setLogs] = useState([]);
  const [reports, setReports] = useState([]);
  const [attendance, setAttendance] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const canLog = ['approved', 'ongoing'].includes(internship.status);

  const loadDetails = () => {
    setLoadingDetails(true);
    Promise.all([
      api.get(`/students/internships/${internship.id}/logs`),
      api.get(`/students/internships/${internship.id}/weekly-reports`),
      api.get(`/students/internships/${internship.id}/attendance`)
    ])
      .then(([l, r, a]) => {
        setLogs(l.data.data);
        setReports(r.data.data);
        setAttendance(a.data.data);
      })
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoadingDetails(false));
  };

  const toggle = () => {
    const next = !expanded;
    setExpanded(next);
    if (next && logs.length === 0) loadDetails();
  };

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between cursor-pointer" onClick={toggle}>
        <div>
          <h3 className="font-semibold text-slate-100">{internship.role_title}</h3>
          <p className="text-sm text-slate-400">{internship.company_name}</p>
        </div>
        <span className={`badge ${STATUS_STYLES[internship.status] || 'bg-surface-700 text-slate-300'}`}>{internship.status}</span>
      </div>
      {internship.status === 'rejected' && internship.rejection_reason && (
        <p className="text-xs text-red-400 mt-2">Reason: {internship.rejection_reason}</p>
      )}

      {expanded && (
        <div className="mt-5 pt-5 border-t border-surface-700 space-y-6">
          {loadingDetails ? (
            <LoadingSpinner label="Loading details..." />
          ) : (
            <>
              {canLog && (
                <div>
                  <h4 className="text-sm font-semibold text-slate-200 mb-2">Log Today's Work</h4>
                  <DailyLogForm internshipId={internship.id} onLogged={loadDetails} />
                </div>
              )}

              <div>
                <h4 className="text-sm font-semibold text-slate-200 mb-2">Recent Logs ({logs.length})</h4>
                {logs.length === 0 ? (
                  <p className="text-xs text-slate-500">No logs yet.</p>
                ) : (
                  <ul className="space-y-2 max-h-40 overflow-y-auto">
                    {logs.slice(0, 5).map((l) => (
                      <li key={l.id} className="text-xs text-slate-400 border-l-2 border-surface-700 pl-3">
                        <span className="text-slate-300">{l.log_date}</span> ({l.hours_spent}h) — {l.work_description}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {canLog && (
                <div>
                  <h4 className="text-sm font-semibold text-slate-200 mb-2">Submit Weekly Report</h4>
                  <WeeklyReportForm internshipId={internship.id} onSubmitted={loadDetails} />
                </div>
              )}

              <div>
                <h4 className="text-sm font-semibold text-slate-200 mb-2">Weekly Reports</h4>
                {reports.length === 0 ? (
                  <p className="text-xs text-slate-500">No reports submitted yet.</p>
                ) : (
                  <ul className="space-y-1">
                    {reports.map((r) => (
                      <li key={r.id} className="text-xs text-slate-400 flex justify-between border-b border-surface-700/60 py-1.5">
                        <span>Week {r.week_number}</span>
                        <span className="text-slate-300">{r.status}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {attendance && (
                <div>
                  <h4 className="text-sm font-semibold text-slate-200 mb-2">Attendance Summary</h4>
                  <div className="flex gap-3 text-xs">
                    {attendance.summary.map((s) => (
                      <span key={s.status} className="badge bg-surface-700 text-slate-300">
                        {s.status}: {s.count}
                      </span>
                    ))}
                    {attendance.summary.length === 0 && <p className="text-slate-500">No attendance marked yet.</p>}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function StudentInternships() {
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/students/internships')
      .then(({ data }) => setInternships(data.data))
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your internships..." />;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-slate-100">My Internships</h1>
      {internships.length === 0 ? (
        <p className="text-sm text-slate-400">You haven't applied to any internship drives yet.</p>
      ) : (
        <div className="space-y-4">
          {internships.map((i) => (
            <InternshipCard key={i.id} internship={i} />
          ))}
        </div>
      )}
    </div>
  );
}
