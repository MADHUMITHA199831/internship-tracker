import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext.jsx';
import { toastSuccess, toastError, getApiErrorMessage } from '../../utils/alerts.js';
import api from '../../services/api.js';

export default function Register() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [departments, setDepartments] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting }
  } = useForm();

  useEffect(() => {
    api
      .get('/public/departments')
      .then(({ data }) => setDepartments(data.data))
      .catch(() => setDepartments([]));
  }, []);

  const password = watch('password');

  const onSubmit = async (formValues) => {
    try {
      const user = await registerUser({
        name: formValues.name,
        email: formValues.email,
        password: formValues.password,
        phone: formValues.phone,
        rollNo: formValues.rollNo,
        departmentId: Number(formValues.departmentId),
        yearOfStudy: formValues.yearOfStudy ? Number(formValues.yearOfStudy) : undefined,
        cgpa: formValues.cgpa ? Number(formValues.cgpa) : undefined
      });
      toastSuccess('Account created! Welcome aboard.');
      navigate(`/${user.role}/dashboard`);
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <div>
      <h2 className="text-lg font-semibold mb-4 text-slate-100">Student Registration</h2>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="label">Full Name</label>
            <input className="input-field" {...register('name', { required: 'Name is required' })} />
            {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name.message}</p>}
          </div>

          <div className="col-span-2">
            <label className="label">Email</label>
            <input type="email" className="input-field" {...register('email', { required: 'Email is required' })} />
            {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="label">Phone</label>
            <input className="input-field" {...register('phone')} />
          </div>

          <div>
            <label className="label">Roll No</label>
            <input className="input-field" {...register('rollNo', { required: 'Roll number is required' })} />
            {errors.rollNo && <p className="text-xs text-red-400 mt-1">{errors.rollNo.message}</p>}
          </div>

          <div>
            <label className="label">Department</label>
            <select className="input-field" {...register('departmentId', { required: 'Department is required' })}>
              <option value="">Select</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            {errors.departmentId && <p className="text-xs text-red-400 mt-1">{errors.departmentId.message}</p>}
          </div>

          <div>
            <label className="label">Year of Study</label>
            <input type="number" min="1" max="6" className="input-field" {...register('yearOfStudy')} />
          </div>

          <div>
            <label className="label">CGPA</label>
            <input type="number" step="0.01" min="0" max="10" className="input-field" {...register('cgpa')} />
          </div>

          <div>
            <label className="label">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                className="input-field pr-10"
                {...register('password', {
                  required: 'Password is required',
                  minLength: { value: 8, message: 'At least 8 characters' },
                  pattern: { value: /\d/, message: 'Must contain a number' }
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

          <div className="col-span-2">
            <label className="label">Confirm Password</label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                className="input-field pr-10"
                {...register('confirmPassword', {
                  required: 'Please confirm your password',
                  validate: (value) => value === password || 'Passwords do not match'
                })}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200 transition-colors focus:outline-none"
                tabIndex="-1"
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? <FiEyeOff className="w-5 h-5" /> : <FiEye className="w-5 h-5" />}
              </button>
            </div>
            {errors.confirmPassword && <p className="text-xs text-red-400 mt-1">{errors.confirmPassword.message}</p>}
          </div>
        </div>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? 'Creating account...' : 'Create Account'}
        </button>
      </form>

      <p className="text-sm text-slate-400 mt-5 text-center">
        Already have an account?{' '}
        <Link to="/login" className="text-brand-400 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
