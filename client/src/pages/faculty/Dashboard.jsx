import { useEffect, useState } from 'react';
import { Doughnut } from 'react-chartjs-2';
import { FiUsers, FiClock, FiFileText, FiCheckCircle } from 'react-icons/fi';
import api from '../../services/api.js';
import StatCard from '../../components/StatCard.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { toastError, getApiErrorMessage } from '../../utils/alerts.js';
import { defaultChartOptions } from '../../utils/chartSetup.js';
import '../../utils/chartSetup.js';

export default function FacultyDashboard() {
  const [students, setStudents] = useState([]);
  const [pendingInternships, setPendingInternships] = useState([]);
  const [pendingWeekly, setPendingWeekly] = useState([]);
  const [pendingFinal, setPendingFinal] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/faculty/students'),
      api.get('/faculty/internships', { params: { status: 'pending' } }),
      api.get('/faculty/weekly-reports/pending'),
      api.get('/faculty/final-reports/pending')
    ])
      .then(([s, i, w, f]) => {
        setStudents(s.data.data);
        setPendingInternships(i.data.data);
        setPendingWeekly(w.data.data);
        setPendingFinal(f.data.data);
      })
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading dashboard..." />;

  const statusCounts = students.reduce((acc, s) => {
    acc[s.placement_status] = (acc[s.placement_status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-slate-100">Faculty Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={FiUsers} label="Assigned Students" value={students.length} />
        <StatCard icon={FiClock} label="Pending Approvals" value={pendingInternships.length} accent="text-amber-400" />
        <StatCard icon={FiFileText} label="Reports to Review" value={pendingWeekly.length + pendingFinal.length} accent="text-purple-400" />
        <StatCard
          icon={FiCheckCircle}
          label="Ongoing Internships"
          value={statusCounts.ongoing || 0}
          accent="text-emerald-400"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-4">Placement Status of Your Students</h3>
          <div className="h-56">
            <Doughnut
              data={{
                labels: Object.keys(statusCounts),
                datasets: [{ data: Object.values(statusCounts), backgroundColor: ['#f59e0b', '#3b82f6', '#8b5cf6', '#22c55e', '#ef4444'] }]
              }}
              options={{ ...defaultChartOptions, scales: undefined }}
            />
          </div>
        </div>

        <div className="card p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold text-slate-200 mb-4">Awaiting Your Review</h3>
          {pendingWeekly.length === 0 && pendingFinal.length === 0 ? (
            <p className="text-sm text-slate-400">You're all caught up — nothing pending review.</p>
          ) : (
            <ul className="divide-y divide-surface-700">
              {pendingWeekly.map((r) => (
                <li key={`w-${r.id}`} className="py-2.5 flex justify-between text-sm">
                  <span className="text-slate-200">{r.student_name} — Weekly Report #{r.week_number}</span>
                  <span className="badge bg-amber-500/20 text-amber-300">pending</span>
                </li>
              ))}
              {pendingFinal.map((r) => (
                <li key={`f-${r.id}`} className="py-2.5 flex justify-between text-sm">
                  <span className="text-slate-200">{r.student_name} — Final Report</span>
                  <span className="badge bg-amber-500/20 text-amber-300">pending</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
