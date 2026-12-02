import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import api from '../../services/api.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';
import Modal from '../../components/Modal.jsx';
import { toastSuccess, toastError, getApiErrorMessage, confirmDialog } from '../../utils/alerts.js';

function CreateFacultyModal({ departments, onClose, onDone }) {
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  const onSubmit = async (values) => {
    try {
      await api.post('/admin/faculty', { ...values, departmentId: Number(values.departmentId), maxStudents: Number(values.maxStudents || 15) });
      toastSuccess('Faculty account created.');
      onDone();
      onClose();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <Modal title="Add Faculty" onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        <div>
          <label className="label">Name</label>
          <input className="input-field" {...register('name', { required: 'Name is required' })} />
          {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name.message}</p>}
        </div>
        <div>
          <label className="label">Email</label>
          <input type="email" className="input-field" {...register('email', { required: 'Email is required' })} />
          {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email.message}</p>}
        </div>
        <div>
          <label className="label">Temporary Password</label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              className="input-field pr-10"
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 8, message: 'Min 8 characters' },
                pattern: { value: /\d/, message: 'Must include a number' }
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200 transition-colors focus:outline-none"
              tabIndex="-1"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <FiEyeOff className="w-5 h-5" /> : <FiEye className="w-5 h-5" />}
            </button>
          </div>
          {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password.message}</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Employee Code</label>
            <input className="input-field" {...register('employeeCode', { required: 'Employee code is required' })} />
            {errors.employeeCode && <p className="text-xs text-red-400 mt-1">{errors.employeeCode.message}</p>}
          </div>
          <div>
            <label className="label">Department</label>
            <select className="input-field" {...register('departmentId', { required: 'Department is required' })}>
              <option value="">Select</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            {errors.departmentId && <p className="text-xs text-red-400 mt-1">{errors.departmentId.message}</p>}
          </div>
          <div>
            <label className="label">Designation</label>
            <input className="input-field" {...register('designation')} defaultValue="Assistant Professor" />
          </div>
          <div>
            <label className="label">Max Students</label>
            <input type="number" className="input-field" defaultValue={15} {...register('maxStudents')} />
          </div>
        </div>
        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? 'Creating...' : 'Create Faculty Account'}
        </button>
      </form>
    </Modal>
  );
}

function EditFacultyModal({ faculty, departments, onClose, onDone }) {
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      name: faculty.name || '',
      email: faculty.email || '',
      password: '',
      employeeCode: faculty.employee_code || '',
      departmentId: faculty.department_id || '',
      designation: faculty.designation || 'Assistant Professor',
      maxStudents: faculty.max_students || 15
    }
  });

  const onSubmit = async (values) => {
    try {
      const payload = {
        name: values.name,
        email: values.email,
        employeeCode: values.employeeCode,
        departmentId: Number(values.departmentId),
        designation: values.designation,
        maxStudents: Number(values.maxStudents || 15)
      };
      if (values.password && values.password.trim()) {
        payload.password = values.password;
      }
      await api.put(`/admin/faculty/${faculty.id}`, payload);
      toastSuccess('Faculty details updated.');
      onDone();
      onClose();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <Modal title="Edit Faculty" onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        <div>
          <label className="label">Name</label>
          <input className="input-field" {...register('name', { required: 'Name is required' })} />
          {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name.message}</p>}
        </div>
        <div>
          <label className="label">Email</label>
          <input type="email" className="input-field" {...register('email', { required: 'Email is required' })} />
          {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email.message}</p>}
        </div>
        <div>
          <label className="label">Reset Password (Optional)</label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              className="input-field pr-10"
              placeholder="Leave blank to keep unchanged"
              {...register('password', {
                minLength: { value: 8, message: 'Min 8 characters' },
                pattern: { value: /\d/, message: 'Must include a number' }
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200 transition-colors focus:outline-none"
              tabIndex="-1"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <FiEyeOff className="w-5 h-5" /> : <FiEye className="w-5 h-5" />}
            </button>
          </div>
          {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password.message}</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Employee Code</label>
            <input className="input-field" {...register('employeeCode', { required: 'Employee code is required' })} />
            {errors.employeeCode && <p className="text-xs text-red-400 mt-1">{errors.employeeCode.message}</p>}
          </div>
          <div>
            <label className="label">Department</label>
            <select className="input-field" {...register('departmentId', { required: 'Department is required' })}>
              <option value="">Select</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            {errors.departmentId && <p className="text-xs text-red-400 mt-1">{errors.departmentId.message}</p>}
          </div>
          <div>
            <label className="label">Designation</label>
            <input className="input-field" {...register('designation')} />
          </div>
          <div>
            <label className="label">Max Students</label>
            <input type="number" className="input-field" {...register('maxStudents')} />
          </div>
        </div>
        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </Modal>
  );
}

export default function AdminFaculty() {
  const [faculty, setFaculty] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState(null);
  const limit = 10;

  const load = () => {
    setLoading(true);
    api
      .get('/admin/faculty', { params: { page, limit } })
      .then(({ data }) => { setFaculty(data.data); setTotal(data.meta.total); })
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(load, [page]);
  useEffect(() => {
    api.get('/admin/departments').then(({ data }) => setDepartments(data.data));
  }, []);

  const handleDelete = async (f) => {
    const confirmed = await confirmDialog({ title: `Delete ${f.name}?`, text: 'This removes their account permanently.' });
    if (!confirmed) return;
    try {
      await api.delete(`/admin/faculty/${f.id}`);
      toastSuccess('Faculty deleted.');
      load();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-100">Manage Faculty</h1>
        <button onClick={() => setCreating(true)} className="btn-primary">Add Faculty</button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Employee Code</th>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {faculty.map((f) => (
                <tr key={f.id}>
                  <td>{f.employee_code}</td>
                  <td>{f.name}</td>
                  <td>{f.email}</td>
                  <td>{f.department_name}</td>
                  <td>{f.designation}</td>
                  <td>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setEditingFaculty(f)}
                        className="text-brand-400 hover:underline font-medium text-xs"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(f)}
                        className="text-red-400 hover:underline font-medium text-xs"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {faculty.length === 0 && (
                <tr><td colSpan={6} className="text-center text-slate-500 py-6">No faculty found.</td></tr>
              )}
            </tbody>
          </table>
          <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
        </div>
      )}

      {creating && <CreateFacultyModal departments={departments} onClose={() => setCreating(false)} onDone={load} />}
      {editingFaculty && (
        <EditFacultyModal
          faculty={editingFaculty}
          departments={departments}
          onClose={() => setEditingFaculty(null)}
          onDone={load}
        />
      )}
    </div>
  );
}

