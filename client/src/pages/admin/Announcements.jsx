import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import api from '../../services/api.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { toastSuccess, toastError, getApiErrorMessage, confirmDialog } from '../../utils/alerts.js';

function AnnouncementForm({ onCreated }) {
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const onSubmit = async (values) => {
    try {
      await api.post('/admin/announcements', values);
      toastSuccess('Announcement posted.');
      reset();
      onCreated();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card p-5 space-y-3">
      <div>
        <label className="label">Title</label>
        <input className="input-field" {...register('title', { required: true })} />
      </div>
      <div>
        <label className="label">Content</label>
        <textarea rows={3} className="input-field" {...register('content', { required: true })} />
      </div>
      <div>
        <label className="label">Audience</label>
        <select className="input-field" {...register('targetRole')}>
          <option value="all">Everyone</option>
          <option value="student">Students only</option>
          <option value="faculty">Faculty only</option>
        </select>
      </div>
      <button type="submit" disabled={isSubmitting} className="btn-primary">
        {isSubmitting ? 'Posting...' : 'Post Announcement'}
      </button>
    </form>
  );
}

export default function AdminAnnouncements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/admin/announcements')
      .then(({ data }) => setAnnouncements(data.data))
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleDelete = async (a) => {
    const confirmed = await confirmDialog({ title: `Delete "${a.title}"?`, text: 'This cannot be undone.' });
    if (!confirmed) return;
    try {
      await api.delete(`/admin/announcements/${a.id}`);
      toastSuccess('Announcement deleted.');
      load();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-slate-100">Announcements</h1>

      <AnnouncementForm onCreated={load} />

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-3">
          {announcements.map((a) => (
            <div key={a.id} className="card p-4 flex justify-between items-start gap-4">
              <div>
                <p className="font-semibold text-slate-100">{a.title}</p>
                <p className="text-sm text-slate-400 mt-1">{a.content}</p>
                <p className="text-xs text-slate-500 mt-2">
                  {a.target_role === 'all' ? 'Everyone' : a.target_role} · by {a.created_by_name}
                </p>
              </div>
              <button onClick={() => handleDelete(a)} className="text-red-400 hover:underline text-xs shrink-0">
                Delete
              </button>
            </div>
          ))}
          {announcements.length === 0 && <p className="text-sm text-slate-400">No announcements yet.</p>}
        </div>
      )}
    </div>
  );
}
