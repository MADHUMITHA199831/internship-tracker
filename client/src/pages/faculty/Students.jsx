import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { toastError, getApiErrorMessage } from '../../utils/alerts.js';

const STATUS_STYLES = {
  not_started: 'bg-surface-700 text-slate-300',
  applied: 'bg-amber-500/20 text-amber-300',
  ongoing: 'bg-purple-500/20 text-purple-300',
  completed: 'bg-emerald-500/20 text-emerald-300',
  rejected: 'bg-red-500/20 text-red-300'
};

export default function FacultyStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/faculty/students')
      .then(({ data }) => setStudents(data.data))
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading students..." />;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-slate-100">Assigned Students</h1>

      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th>Roll No</th>
              <th>Name</th>
              <th>Email</th>
              <th>Department</th>
              <th>Placement Status</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id}>
                <td>{s.roll_no}</td>
                <td>{s.name}</td>
                <td>{s.email}</td>
                <td>{s.department_name}</td>
                <td>
                  <span className={`badge ${STATUS_STYLES[s.placement_status] || 'bg-surface-700'}`}>
                    {s.placement_status?.replace('_', ' ')}
                  </span>
                </td>
              </tr>
            ))}
            {students.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center text-slate-500 py-6">
                  No students assigned yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="text-sm text-slate-400">
        Need to approve an internship or review a report? Head to{' '}
        <Link to="/faculty/approvals" className="text-brand-400 hover:underline">Approvals</Link> or{' '}
        <Link to="/faculty/reports" className="text-brand-400 hover:underline">Report Review</Link>.
      </p>
    </div>
  );
}
