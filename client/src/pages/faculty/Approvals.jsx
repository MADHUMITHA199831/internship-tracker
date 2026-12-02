import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import api from '../../services/api.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { toastSuccess, toastError, getApiErrorMessage, confirmDialog } from '../../utils/alerts.js';

function RejectForm({ internship, onDone }) {
  const [open, setOpen] = useState(false);
  const { register, handleSubmit, formState: { isSubmitting } } = useForm();

  const onSubmit = async ({ reason }) => {
    try {
      await api.patch(`/faculty/internships/${internship.id}/reject`, { reason });
      toastSuccess('Internship rejected.');
      onDone();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn-secondary text-red-400">
        Reject
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex items-center gap-2">
      <input className="input-field" placeholder="Reason (optional)" {...register('reason')} />
      <button type="submit" disabled={isSubmitting} className="btn-secondary text-red-400 shrink-0">
        Confirm
      </button>
    </form>
  );
}

export default function FacultyApprovals() {
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/faculty/internships', { params: { status: 'pending' } })
      .then(({ data }) => setInternships(data.data))
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleApprove = async (internship) => {
    const confirmed = await confirmDialog({
      title: 'Approve this internship?',
      text: `${internship.student_name} — ${internship.company_name}`,
      confirmButtonText: 'Approve'
    });
    if (!confirmed) return;

    try {
      await api.patch(`/faculty/internships/${internship.id}/approve`);
      toastSuccess('Internship approved.');
      load();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading pending approvals..." />;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-slate-100">Pending Approvals</h1>

      {internships.length === 0 ? (
        <p className="text-sm text-slate-400">No pending applications from your students.</p>
      ) : (
        <div className="space-y-4">
          {internships.map((i) => (
            <div key={i.id} className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-slate-100">{i.student_name} ({i.roll_no})</p>
                <p className="text-sm text-slate-400">{i.role_title} at {i.company_name}</p>
                <p className="text-xs text-slate-500 mt-1">{i.mode} · {i.department_name}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => handleApprove(i)} className="btn-primary">
                  Approve
                </button>
                <RejectForm internship={i} onDone={load} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
