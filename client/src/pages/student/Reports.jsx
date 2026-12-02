import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import api from '../../services/api.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { toastSuccess, toastError, getApiErrorMessage } from '../../utils/alerts.js';

function FinalReportForm({ internship }) {
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();
  const [submitted, setSubmitted] = useState(false);

  const onSubmit = async (values) => {
    try {
      const formData = new FormData();
      formData.append('title', values.title);
      formData.append('summary', values.summary);
      if (values.report?.[0]) formData.append('report', values.report[0]);
      await api.post(`/students/internships/${internship.id}/final-report`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toastSuccess('Final report submitted.');
      setSubmitted(true);
      reset();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="card p-5">
      <h3 className="font-semibold text-slate-100 mb-1">{internship.role_title}</h3>
      <p className="text-sm text-slate-400 mb-4">{internship.company_name}</p>

      {submitted ? (
        <p className="text-sm text-emerald-400">Final report submitted — awaiting faculty review.</p>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div>
            <label className="label">Title</label>
            <input className="input-field" {...register('title', { required: true })} />
          </div>
          <div>
            <label className="label">Summary</label>
            <textarea rows={4} className="input-field" {...register('summary', { required: true })} />
          </div>
          <div>
            <label className="label">Report File (optional)</label>
            <input type="file" accept=".pdf,.doc,.docx" className="input-field" {...register('report')} />
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Submitting...' : 'Submit Final Report'}
          </button>
        </form>
      )}
    </div>
  );
}

export default function StudentReports() {
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/students/internships')
      .then(({ data }) => setInternships(data.data.filter((i) => ['approved', 'ongoing', 'completed'].includes(i.status))))
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-100">Final Reports</h1>
        <p className="text-sm text-slate-400 mt-1">
          Submit your completion report once your internship is approved. For daily logs and weekly
          reports, use the "My Internships" page.
        </p>
      </div>

      {internships.length === 0 ? (
        <p className="text-sm text-slate-400">No approved internships yet — final reports unlock once one is approved.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {internships.map((i) => (
            <FinalReportForm key={i.id} internship={i} />
          ))}
        </div>
      )}
    </div>
  );
}
