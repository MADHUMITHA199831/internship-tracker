import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import api from '../../services/api.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { toastSuccess, toastError, getApiErrorMessage } from '../../utils/alerts.js';

const STATUS_COLORS = {
  present: 'bg-emerald-500/20 text-emerald-300',
  absent: 'bg-red-500/20 text-red-300',
  leave: 'bg-amber-500/20 text-amber-300'
};

const formatDate = (dateVal) => {
  if (!dateVal) return '-';
  if (typeof dateVal === 'string') return dateVal.split('T')[0];
  try {
    return new Date(dateVal).toISOString().split('T')[0];
  } catch {
    return String(dateVal);
  }
};

function MarkAttendanceForm({ internshipId, onMarked }) {
  const today = new Date().toISOString().split('T')[0];
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    defaultValues: {
      attendanceDate: today,
      status: 'present'
    }
  });

  const onSubmit = async (values) => {
    try {
      await api.post(`/faculty/internships/${internshipId}/attendance`, values);
      toastSuccess('Attendance marked successfully.');
      onMarked();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex items-end gap-3 flex-wrap">
      <div>
        <label className="label">Attendance Date</label>
        <input type="date" className="input-field" {...register('attendanceDate', { required: true })} />
      </div>
      <div>
        <label className="label">Status</label>
        <select className="input-field min-w-[130px]" {...register('status', { required: true })}>
          <option value="present">Present</option>
          <option value="absent">Absent</option>
          <option value="leave">Leave</option>
        </select>
      </div>
      <button type="submit" disabled={isSubmitting} className="btn-primary h-fit">
        {isSubmitting ? 'Saving...' : 'Mark Attendance'}
      </button>
    </form>
  );
}

export default function FacultyAttendance() {
  const [internships, setInternships] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/faculty/internships')
      .then(({ data }) => {
        const list = data.data || [];
        const active = list.filter((i) => ['approved', 'ongoing', 'completed'].includes(i.status));
        const toShow = active.length > 0 ? active : list;
        setInternships(toShow);
        if (toShow.length > 0) setSelectedId(toShow[0].id);
      })
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const loadAttendance = () => {
    if (!selectedId) return;
    api
      .get(`/faculty/internships/${selectedId}/attendance`)
      .then(({ data }) => setAttendance(data.data))
      .catch((err) => toastError(getApiErrorMessage(err)));
  };

  useEffect(loadAttendance, [selectedId]);

  if (loading) return <LoadingSpinner label="Loading attendance data..." />;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-slate-100">Attendance</h1>

      {internships.length === 0 ? (
        <div className="card p-6 text-center text-slate-400">
          <p>No approved or ongoing internships from your assigned students to track attendance for right now.</p>
          <p className="text-xs text-slate-500 mt-2">Internships will appear here once approved in the Approvals section.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <label className="text-sm font-medium text-slate-300">Select Student Internship:</label>
            <select
              className="input-field max-w-md"
              value={selectedId || ''}
              onChange={(e) => setSelectedId(Number(e.target.value))}
            >
              {internships.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.student_name} ({i.roll_no}) — {i.company_name} ({i.role_title}) [{i.status}]
                </option>
              ))}
            </select>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-semibold text-slate-200 mb-3">Mark Daily Attendance</h3>
            <MarkAttendanceForm internshipId={selectedId} onMarked={loadAttendance} />
          </div>

          {attendance && (
            <div className="card p-5 space-y-4">
              <h3 className="text-sm font-semibold text-slate-200">Attendance History & Summary</h3>
              <div className="flex flex-wrap gap-3 text-sm">
                {(!attendance.summary || attendance.summary.length === 0) ? (
                  <p className="text-xs text-slate-500">No attendance marked yet for this internship.</p>
                ) : (
                  attendance.summary.map((s) => (
                    <span key={s.status} className={`badge ${STATUS_COLORS[s.status] || 'bg-surface-700'}`}>
                      {s.status.toUpperCase()}: {s.count}
                    </span>
                  ))
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendance.rows && attendance.rows.length > 0 ? (
                      attendance.rows.map((r) => (
                        <tr key={r.id}>
                          <td>{formatDate(r.attendance_date)}</td>
                          <td>
                            <span className={`badge ${STATUS_COLORS[r.status] || 'bg-surface-700'}`}>
                              {r.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={2} className="text-center text-slate-500 py-4">
                          No attendance records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

