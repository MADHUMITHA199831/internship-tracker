import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import api from '../../services/api.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { toastSuccess, toastError, getApiErrorMessage } from '../../utils/alerts.js';

function ChangePasswordForm() {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm();

  const onSubmit = async (values) => {
    try {
      await api.put('/auth/change-password', values);
      toastSuccess('Password changed.');
      reset();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <div>
        <label className="label">Current Password</label>
        <input type="password" className="input-field" {...register('currentPassword', { required: true })} />
      </div>
      <div>
        <label className="label">New Password</label>
        <input
          type="password"
          className="input-field"
          {...register('newPassword', {
            required: true,
            minLength: { value: 8, message: 'At least 8 characters' },
            pattern: { value: /\d/, message: 'Must contain a number' }
          })}
        />
        {errors.newPassword && <p className="text-xs text-red-400 mt-1">{errors.newPassword.message}</p>}
      </div>
      <button type="submit" disabled={isSubmitting} className="btn-secondary">
        {isSubmitting ? 'Updating...' : 'Change Password'}
      </button>
    </form>
  );
}

export default function FacultyProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/faculty/me')
      .then(({ data }) => setProfile(data.data))
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading profile..." />;
  if (!profile) return null;

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-xl font-semibold text-slate-100">My Profile</h1>

      <div className="card p-5">
        <div className="flex items-center gap-4 mb-2">
          <div className="h-16 w-16 rounded-full bg-brand-600 flex items-center justify-center text-xl font-semibold">
            {profile.name?.charAt(0)?.toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-slate-100">{profile.name}</p>
            <p className="text-sm text-slate-400">{profile.email}</p>
            <p className="text-xs text-slate-500">{profile.employee_code} · {profile.department_name} · {profile.designation}</p>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-slate-100 mb-3">Change Password</h3>
        <ChangePasswordForm />
      </div>
    </div>
  );
}
