import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FiSend } from 'react-icons/fi';
import api from '../../services/api.js';
import { toastSuccess, toastError, getApiErrorMessage } from '../../utils/alerts.js';

export default function AdminNotifications() {
  const { register, handleSubmit, watch, reset, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { scope: 'all', role: 'student', userId: '', title: '', message: '', type: 'info' }
  });
  const scope = watch('scope');
  const [sentLog, setSentLog] = useState([]);

  const onSubmit = async (values) => {
    try {
      const payload = { scope: values.scope, title: values.title, message: values.message, type: values.type };
      if (values.scope === 'role') payload.role = values.role;
      if (values.scope === 'user') payload.userId = Number(values.userId);

      await api.post('/admin/notifications', payload);
      toastSuccess('Notification sent.');
      setSentLog((prev) => [{ ...values, sentAt: new Date().toLocaleString() }, ...prev].slice(0, 10));
      reset({ scope: values.scope, role: values.role, userId: '', title: '', message: '', type: 'info' });
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-semibold text-slate-100">Send Notification</h1>
        <p className="text-sm text-slate-400 mt-1">Push an in-app notification to a specific user, an entire role, or everyone.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="label">Send to</label>
            <select className="input-field" {...register('scope')}>
              <option value="all">Everyone</option>
              <option value="role">A specific role</option>
              <option value="user">A specific user (by ID)</option>
            </select>
          </div>

          {scope === 'role' && (
            <div>
              <label className="label">Role</label>
              <select className="input-field" {...register('role')}>
                <option value="student">Student</option>
                <option value="faculty">Faculty</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          )}

          {scope === 'user' && (
            <div>
              <label className="label">User ID</label>
              <input
                type="number"
                className="input-field"
                placeholder="e.g. 4"
                {...register('userId', { required: scope === 'user' ? 'User ID is required.' : false })}
              />
              {errors.userId && <p className="text-xs text-red-400 mt-1">{errors.userId.message}</p>}
            </div>
          )}

          <div>
            <label className="label">Type</label>
            <select className="input-field" {...register('type')}>
              <option value="info">Info</option>
              <option value="success">Success</option>
              <option value="warning">Warning</option>
              <option value="error">Error</option>
            </select>
          </div>
        </div>

        <div>
          <label className="label">Title</label>
          <input
            className="input-field"
            placeholder="e.g. Placement Drive Reminder"
            {...register('title', { required: 'Title is required.' })}
          />
          {errors.title && <p className="text-xs text-red-400 mt-1">{errors.title.message}</p>}
        </div>

        <div>
          <label className="label">Message</label>
          <textarea
            className="input-field min-h-[100px]"
            placeholder="Write the notification message..."
            {...register('message', { required: 'Message is required.' })}
          />
          {errors.message && <p className="text-xs text-red-400 mt-1">{errors.message.message}</p>}
        </div>

        <button type="submit" disabled={isSubmitting} className="btn-primary flex items-center gap-2">
          <FiSend size={16} /> {isSubmitting ? 'Sending...' : 'Send Notification'}
        </button>
      </form>

      {sentLog.length > 0 && (
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-3">Recently sent (this session)</h3>
          <ul className="space-y-2">
            {sentLog.map((item, i) => (
              <li key={i} className="text-sm text-slate-300 border-b border-surface-700/60 pb-2 last:border-0">
                <span className="font-medium">{item.title}</span>
                <span className="text-slate-500"> — {item.scope === 'all' ? 'everyone' : item.scope === 'role' ? item.role : `user #${item.userId}`} · {item.sentAt}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
