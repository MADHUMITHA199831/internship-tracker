import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-surface-900 text-center px-4">
      <h1 className="text-5xl font-bold text-brand-400 mb-2">404</h1>
      <p className="text-slate-400 mb-6">Page not found.</p>
      <Link to="/login" className="btn-primary">
        Go to Login
      </Link>
    </div>
  );
}
