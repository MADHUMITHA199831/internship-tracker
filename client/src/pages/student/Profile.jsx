import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import api from '../../services/api.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { toastSuccess, toastError, getApiErrorMessage } from '../../utils/alerts.js';

function ProfileForm({ profile, onUpdated }) {
  const { register, handleSubmit, formState: { isSubmitting } } = useForm({
    defaultValues: {
      phone: profile.phone || '',
      skills: profile.skills || '',
      cgpa: profile.cgpa || '',
      yearOfStudy: profile.year_of_study || ''
    }
  });

  const onSubmit = async (values) => {
    try {
      await api.put('/students/me', values);
      toastSuccess('Profile updated.');
      onUpdated();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Phone</label>
          <input className="input-field" {...register('phone')} />
        </div>
        <div>
          <label className="label">Year of Study</label>
          <input type="number" min="1" max="6" className="input-field" {...register('yearOfStudy')} />
        </div>
        <div>
          <label className="label">CGPA</label>
          <input type="number" step="0.01" min="0" max="10" className="input-field" {...register('cgpa')} />
        </div>
      </div>
      <div>
        <label className="label">Skills (comma-separated)</label>
        <input className="input-field" placeholder="JavaScript, React, Node.js" {...register('skills')} />
        <p className="text-xs text-slate-500 mt-1">Used to compute your AI skill-match score against internship drives.</p>
      </div>
      <button type="submit" disabled={isSubmitting} className="btn-primary">
        {isSubmitting ? 'Saving...' : 'Save Changes'}
      </button>
    </form>
  );
}

function UploadCard({ title, description, accept, onUpload }) {
  const [uploading, setUploading] = useState(false);

  const handleChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await onUpload(file);
      toastSuccess(`${title} uploaded.`);
    } catch (err) {
      toastError(getApiErrorMessage(err));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="card p-5">
      <h3 className="font-semibold text-slate-100">{title}</h3>
      <p className="text-xs text-slate-400 mt-1 mb-3">{description}</p>
      <input type="file" accept={accept} disabled={uploading} onChange={handleChange} className="input-field" />
    </div>
  );
}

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

export default function StudentProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api
      .get('/students/me')
      .then(({ data }) => setProfile(data.data))
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  if (loading) return <LoadingSpinner label="Loading profile..." />;
  if (!profile) return null;

  const uploadPhoto = async (file) => {
    const formData = new FormData();
    formData.append('photo', file);
    await api.post('/students/me/photo', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  };

  const uploadResume = async (file) => {
    const formData = new FormData();
    formData.append('resume', file);
    await api.post('/students/me/resume', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    load();
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-xl font-semibold text-slate-100">My Profile</h1>

      <div className="card p-5">
        <div className="flex items-center gap-4 mb-5">
          <div className="h-16 w-16 rounded-full bg-brand-600 flex items-center justify-center text-xl font-semibold">
            {profile.name?.charAt(0)?.toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-slate-100">{profile.name}</p>
            <p className="text-sm text-slate-400">{profile.email}</p>
            <p className="text-xs text-slate-500">{profile.roll_no} · {profile.department_name}</p>
          </div>
        </div>
        <ProfileForm profile={profile} onUpdated={load} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <UploadCard title="Profile Photo" description="JPG or PNG, used across the portal." accept=".jpg,.jpeg,.png" onUpload={uploadPhoto} />
        <UploadCard title="Resume" description="PDF or DOCX — required before applying to drives." accept=".pdf,.doc,.docx" onUpload={uploadResume} />
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-slate-100 mb-3">Change Password</h3>
        <ChangePasswordForm />
      </div>
    </div>
  );
}
