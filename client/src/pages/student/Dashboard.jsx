import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiBriefcase, FiClock, FiCheckCircle, FiBell } from 'react-icons/fi';
import api from '../../services/api.js';
import StatCard from '../../components/StatCard.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { toastError, getApiErrorMessage } from '../../utils/alerts.js';

const STATUS_STYLES = {
  pending: 'bg-amber-500/20 text-amber-300',
  approved: 'bg-blue-500/20 text-blue-300',
  rejected: 'bg-red-500/20 text-red-300',
  ongoing: 'bg-purple-500/20 text-purple-300',
  completed: 'bg-emerald-500/20 text-emerald-300'
};

export default function StudentDashboard() {
  const [internships, setInternships] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/students/internships'), api.get('/students/me/notifications', { params: { limit: 5 } })])
      .then(([i, n]) => {
        setInternships(i.data.data);
        setNotifications(n.data.data);
      })
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading dashboard..." />;

  const active = internships.find((i) => ['approved', 'ongoing'].includes(i.status));
  const pendingCount = internships.filter((i) => i.status === 'pending').length;
  const completedCount = internships.filter((i) => i.status === 'completed').length;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-slate-100">My Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={FiBriefcase} label="Total Applications" value={internships.length} />
        <StatCard icon={FiClock} label="Pending" value={pendingCount} accent="text-amber-400" />
        <StatCard icon={FiCheckCircle} label="Completed" value={completedCount} accent="text-emerald-400" />
        <StatCard icon={FiBell} label="Unread Notifications" value={notifications.filter((n) => !n.is_read).length} accent="text-purple-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold text-slate-200 mb-4">Current Internship</h3>
          {active ? (
            <div className="space-y-2">
              <p className="text-lg font-semibold text-slate-100">{active.role_title}</p>
              <p className="text-sm text-slate-400">{active.company_name}</p>
              <span className={`badge ${STATUS_STYLES[active.status] || 'bg-surface-700 text-slate-300'}`}>{active.status}</span>
              <div className="pt-3">
                <Link to="/student/internships" className="text-sm text-brand-400 hover:underline">
                  View details & submit logs →
                </Link>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-sm text-slate-400 mb-3">You don't have an active internship yet.</p>
              <Link to="/student/drives" className="btn-primary inline-block">
                Browse Internship Drives
              </Link>
            </div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-4">Recent Notifications</h3>
          {notifications.length === 0 ? (
            <p className="text-sm text-slate-400">No notifications yet.</p>
          ) : (
            <ul className="space-y-3">
              {notifications.map((n) => (
                <li key={n.id} className="text-sm">
                  <p className="text-slate-200">{n.title}</p>
                  <p className="text-slate-500 text-xs">{n.message}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
