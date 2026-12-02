import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import api from '../../services/api.js';
import { toastSuccess, toastError, getApiErrorMessage } from '../../utils/alerts.js';

export default function ForgotPassword() {
  const [step, setStep] = useState('request'); // request -> verify -> reset -> done
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm();

  const requestOtp = async ({ email: enteredEmail }) => {
    try {
      await api.post('/auth/forgot-password', { email: enteredEmail });
      setEmail(enteredEmail);
      toastSuccess('If that email is registered, an OTP has been sent.');
      setStep('verify');
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  const verifyOtp = async ({ otp: enteredOtp }) => {
    try {
      await api.post('/auth/verify-otp', { email, otp: enteredOtp });
      setOtp(enteredOtp);
      toastSuccess('OTP verified.');
      setStep('reset');
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  const resetPassword = async ({ newPassword }) => {
    try {
      await api.post('/auth/reset-password', { email, otp, newPassword });
      toastSuccess('Password reset! Please sign in.');
      navigate('/login');
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <div>
      <h2 className="text-lg font-semibold mb-4 text-slate-100">Reset your password</h2>

      {step === 'request' && (
        <form onSubmit={handleSubmit(requestOtp)} className="space-y-4">
          <div>
            <label className="label">Email</label>
            <input type="email" className="input-field" {...register('email', { required: 'Email is required' })} />
            {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email.message}</p>}
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            {isSubmitting ? 'Sending...' : 'Send OTP'}
          </button>
        </form>
      )}

      {step === 'verify' && (
        <form onSubmit={handleSubmit(verifyOtp)} className="space-y-4">
          <p className="text-sm text-slate-400">Enter the 6-digit code sent to {email}.</p>
          <div>
            <label className="label">OTP</label>
            <input
              maxLength={6}
              className="input-field tracking-widest text-center"
              {...register('otp', { required: 'OTP is required', minLength: 6, maxLength: 6 })}
            />
            {errors.otp && <p className="text-xs text-red-400 mt-1">Enter the full 6-digit code</p>}
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            {isSubmitting ? 'Verifying...' : 'Verify OTP'}
          </button>
        </form>
      )}

      {step === 'reset' && (
        <form onSubmit={handleSubmit(resetPassword)} className="space-y-4">
          <div>
            <label className="label">New Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                className="input-field pr-10"
                {...register('newPassword', {
                  required: 'New password is required',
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
            {errors.newPassword && <p className="text-xs text-red-400 mt-1">{errors.newPassword.message}</p>}
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            {isSubmitting ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>
      )}

      <p className="text-sm text-slate-400 mt-5 text-center">
        <Link to="/login" className="text-brand-400 hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
