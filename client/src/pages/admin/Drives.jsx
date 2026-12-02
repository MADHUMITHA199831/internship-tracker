import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import api from '../../services/api.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';
import Modal from '../../components/Modal.jsx';
import { toastSuccess, toastError, getApiErrorMessage, confirmDialog } from '../../utils/alerts.js';

function DriveModal({ companies, departments, onClose, onDone }) {
  const { register, handleSubmit, formState: { isSubmitting } } = useForm();

  const onSubmit = async (values) => {
    try {
      await api.post('/admin/drives', {
        ...values,
        companyId: Number(values.companyId),
        eligibleDepartmentId: values.eligibleDepartmentId ? Number(values.eligibleDepartmentId) : undefined,
        packageAmount: values.packageAmount ? Number(values.packageAmount) : undefined,
        durationWeeks: values.durationWeeks ? Number(values.durationWeeks) : undefined,
        openings: values.openings ? Number(values.openings) : undefined,
        minCgpa: values.minCgpa ? Number(values.minCgpa) : undefined
      });
      toastSuccess('Drive created.');
      onDone();
      onClose();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <Modal title="Create Internship Drive" onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        <div>
          <label className="label">Title</label>
          <input className="input-field" {...register('title', { required: true })} />
        </div>
        <div>
          <label className="label">Company</label>
          <select className="input-field" {...register('companyId', { required: true })}>
            <option value="">Select</option>
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Description</label>
          <textarea rows={2} className="input-field" {...register('description')} />
        </div>
        <div>
          <label className="label">Required Skills (comma-separated)</label>
          <input className="input-field" placeholder="JavaScript, React, Node.js" {...register('requiredSkills')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Package (₹/month)</label>
            <input type="number" className="input-field" {...register('packageAmount')} />
          </div>
          <div>
            <label className="label">Duration (weeks)</label>
            <input type="number" defaultValue={8} className="input-field" {...register('durationWeeks')} />
          </div>
          <div>
            <label className="label">Mode</label>
            <select className="input-field" {...register('mode')}>
              <option value="offline">Offline</option>
              <option value="online">Online</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
          <div>
            <label className="label">Openings</label>
            <input type="number" defaultValue={1} className="input-field" {...register('openings')} />
          </div>
          <div>
            <label className="label">Eligible Department</label>
            <select className="input-field" {...register('eligibleDepartmentId')}>
              <option value="">Any</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Min CGPA</label>
            <input type="number" step="0.1" defaultValue={0} className="input-field" {...register('minCgpa')} />
          </div>
          <div>
            <label className="label">Application Deadline</label>
            <input type="date" className="input-field" {...register('applicationDeadline')} />
          </div>
          <div>
            <label className="label">Start Date</label>
            <input type="date" className="input-field" {...register('startDate')} />
          </div>
        </div>
        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? 'Creating...' : 'Create Drive'}
        </button>
      </form>
    </Modal>
  );
}

const STATUS_STYLES = {
  open: 'bg-emerald-500/20 text-emerald-300',
  closed: 'bg-surface-700 text-slate-300',
  cancelled: 'bg-red-500/20 text-red-300'
};

export default function AdminDrives() {
  const [drives, setDrives] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const limit = 10;

  const load = () => {
    setLoading(true);
    api
      .get('/admin/drives', { params: { page, limit } })
      .then(({ data }) => { setDrives(data.data); setTotal(data.meta.total); })
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(load, [page]);
  useEffect(() => {
    api.get('/admin/companies', { params: { limit: 500 } }).then(({ data }) => setCompanies(data.data));
    api.get('/admin/departments').then(({ data }) => setDepartments(data.data));
  }, []);

  const handleClose = async (drive) => {
    const confirmed = await confirmDialog({ title: `Close "${drive.title}"?`, text: 'Students will no longer be able to apply.' });
    if (!confirmed) return;
    try {
      await api.put(`/admin/drives/${drive.id}`, { status: 'closed' });
      toastSuccess('Drive closed.');
      load();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (drive) => {
    const confirmed = await confirmDialog({ title: `Delete "${drive.title}"?`, text: 'This cannot be undone.' });
    if (!confirmed) return;
    try {
      await api.delete(`/admin/drives/${drive.id}`);
      toastSuccess('Drive deleted.');
      load();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-100">Internship Drives</h1>
        <button onClick={() => setCreating(true)} className="btn-primary">Create Drive</button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Title</th>
                <th>Company</th>
                <th>Mode</th>
                <th>Openings</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {drives.map((d) => (
                <tr key={d.id}>
                  <td>{d.title}</td>
                  <td>{d.company_name}</td>
                  <td>{d.mode}</td>
                  <td>{d.openings}</td>
                  <td><span className={`badge ${STATUS_STYLES[d.status] || 'bg-surface-700'}`}>{d.status}</span></td>
                  <td className="space-x-2 whitespace-nowrap">
                    {d.status === 'open' && (
                      <button onClick={() => handleClose(d)} className="text-amber-400 hover:underline text-xs">Close</button>
                    )}
                    <button onClick={() => handleDelete(d)} className="text-red-400 hover:underline text-xs">Delete</button>
                  </td>
                </tr>
              ))}
              {drives.length === 0 && (
                <tr><td colSpan={6} className="text-center text-slate-500 py-6">No drives found.</td></tr>
              )}
            </tbody>
          </table>
          <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
        </div>
      )}

      {creating && (
        <DriveModal companies={companies} departments={departments} onClose={() => setCreating(false)} onDone={load} />
      )}
    </div>
  );
}
