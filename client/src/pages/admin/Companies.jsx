import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import api from '../../services/api.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';
import Modal from '../../components/Modal.jsx';
import { toastSuccess, toastError, getApiErrorMessage, confirmDialog } from '../../utils/alerts.js';

function CompanyModal({ company, onClose, onDone }) {
  const { register, handleSubmit, formState: { isSubmitting } } = useForm({ defaultValues: company || {} });
  const isEdit = Boolean(company);

  const onSubmit = async (values) => {
    try {
      if (isEdit) {
        await api.put(`/admin/companies/${company.id}`, values);
        toastSuccess('Company updated.');
      } else {
        await api.post('/admin/companies', values);
        toastSuccess('Company added.');
      }
      onDone();
      onClose();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <Modal title={isEdit ? 'Edit Company' : 'Add Company'} onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        <div>
          <label className="label">Company Name</label>
          <input className="input-field" {...register('name', { required: true })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">HR Name</label>
            <input className="input-field" {...register('hrName')} />
          </div>
          <div>
            <label className="label">HR Email</label>
            <input type="email" className="input-field" {...register('hrEmail')} />
          </div>
          <div>
            <label className="label">Location</label>
            <input className="input-field" {...register('location')} />
          </div>
          <div>
            <label className="label">Industry</label>
            <input className="input-field" {...register('industry')} />
          </div>
        </div>
        <div>
          <label className="label">Status</label>
          <select className="input-field" {...register('status')}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Company'}
        </button>
      </form>
    </Modal>
  );
}

export default function AdminCompanies() {
  const [companies, setCompanies] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalState, setModalState] = useState(null); // null | 'create' | company object
  const limit = 10;

  const load = () => {
    setLoading(true);
    api
      .get('/admin/companies', { params: { page, limit, search } })
      .then(({ data }) => { setCompanies(data.data); setTotal(data.meta.total); })
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(load, [page, search]);

  const handleDelete = async (c) => {
    const confirmed = await confirmDialog({ title: `Delete ${c.name}?`, text: 'This cannot be undone.' });
    if (!confirmed) return;
    try {
      await api.delete(`/admin/companies/${c.id}`);
      toastSuccess('Company deleted.');
      load();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-semibold text-slate-100">Manage Companies</h1>
        <div className="flex gap-2">
          <input className="input-field max-w-xs" placeholder="Search..." value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} />
          <button onClick={() => setModalState('create')} className="btn-primary shrink-0">Add Company</button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Name</th>
                <th>HR Contact</th>
                <th>Location</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.hr_name} <span className="text-slate-500">({c.hr_email})</span></td>
                  <td>{c.location}</td>
                  <td><span className="badge bg-surface-700 text-slate-300">{c.status}</span></td>
                  <td className="space-x-2 whitespace-nowrap">
                    <button onClick={() => setModalState(c)} className="text-brand-400 hover:underline text-xs">Edit</button>
                    <button onClick={() => handleDelete(c)} className="text-red-400 hover:underline text-xs">Delete</button>
                  </td>
                </tr>
              ))}
              {companies.length === 0 && (
                <tr><td colSpan={5} className="text-center text-slate-500 py-6">No companies found.</td></tr>
              )}
            </tbody>
          </table>
          <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
        </div>
      )}

      {modalState && (
        <CompanyModal company={modalState === 'create' ? null : modalState} onClose={() => setModalState(null)} onDone={load} />
      )}
    </div>
  );
}
