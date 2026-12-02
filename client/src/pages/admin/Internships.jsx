import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';
import { toastSuccess, toastError, getApiErrorMessage, confirmDialog } from '../../utils/alerts.js';

const STATUS_STYLES = {
  pending: 'bg-amber-500/20 text-amber-300',
  approved: 'bg-blue-500/20 text-blue-300',
  rejected: 'bg-red-500/20 text-red-300',
  ongoing: 'bg-purple-500/20 text-purple-300',
  completed: 'bg-emerald-500/20 text-emerald-300'
};

export default function AdminInternships() {
  const [internships, setInternships] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const limit = 10;

  const load = () => {
    setLoading(true);
    api
      .get('/admin/internships', { params: { page, limit, status: status || undefined } })
      .then(({ data }) => { setInternships(data.data); setTotal(data.meta.total); })
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(load, [page, status]);

  const handleApprove = async (i) => {
    const confirmed = await confirmDialog({ title: 'Approve this internship?', text: `${i.student_name} — ${i.company_name}`, confirmButtonText: 'Approve' });
    if (!confirmed) return;
    try {
      await api.patch(`/admin/internships/${i.id}/approve`);
      toastSuccess('Approved.');
      load();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  const handleReject = async (i) => {
    const confirmed = await confirmDialog({ title: 'Reject this internship?', text: `${i.student_name} — ${i.company_name}`, confirmButtonText: 'Reject' });
    if (!confirmed) return;
    try {
      await api.patch(`/admin/internships/${i.id}/reject`, {});
      toastSuccess('Rejected.');
      load();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-semibold text-slate-100">All Internships</h1>
        <select className="input-field max-w-xs" value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="ongoing">Ongoing</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Student</th>
                <th>Company</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {internships.map((i) => (
                <tr key={i.id}>
                  <td>{i.student_name} <span className="text-slate-500">({i.roll_no})</span></td>
                  <td>{i.company_name}</td>
                  <td>{i.role_title}</td>
                  <td><span className={`badge ${STATUS_STYLES[i.status] || 'bg-surface-700'}`}>{i.status}</span></td>
                  <td className="space-x-2 whitespace-nowrap">
                    {i.status === 'pending' && (
                      <>
                        <button onClick={() => handleApprove(i)} className="text-emerald-400 hover:underline text-xs">Approve</button>
                        <button onClick={() => handleReject(i)} className="text-red-400 hover:underline text-xs">Reject</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {internships.length === 0 && (
                <tr><td colSpan={5} className="text-center text-slate-500 py-6">No internships found.</td></tr>
              )}
            </tbody>
          </table>
          <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
