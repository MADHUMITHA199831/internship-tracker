import { useEffect, useState } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { FiUsers, FiUserCheck, FiBriefcase, FiLayers } from 'react-icons/fi';
import api from '../../services/api.js';
import StatCard from '../../components/StatCard.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { toastError, getApiErrorMessage } from '../../utils/alerts.js';
import { defaultChartOptions } from '../../utils/chartSetup.js';
import '../../utils/chartSetup.js';

const STATUS_COLORS = {
  pending: '#f59e0b',
  approved: '#3b82f6',
  rejected: '#ef4444',
  ongoing: '#8b5cf6',
  completed: '#22c55e'
};

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard/stats')
      .then(({ data }) => setStats(data.data))
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading dashboard..." />;
  if (!stats) return <p className="text-slate-400">Unable to load dashboard statistics.</p>;

  const statusLabels = stats.internshipsByStatus.map((s) => s.status);
  const statusData = stats.internshipsByStatus.map((s) => s.count);
  const monthLabels = stats.internshipsByMonth.map((m) => m.month);
  const monthData = stats.internshipsByMonth.map((m) => m.count);
  const deptLabels = stats.studentsByDepartment.map((d) => d.department);
  const deptData = stats.studentsByDepartment.map((d) => d.count);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-slate-100">Admin Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={FiUsers} label="Students" value={stats.studentCount} />
        <StatCard icon={FiUserCheck} label="Faculty" value={stats.facultyCount} accent="text-emerald-400" />
        <StatCard icon={FiBriefcase} label="Companies" value={stats.companyCount} accent="text-amber-400" />
        <StatCard icon={FiLayers} label="Open Drives" value={stats.openDrives} accent="text-purple-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card p-5 lg:col-span-1">
          <h3 className="text-sm font-semibold text-slate-200 mb-4">Internships by Status</h3>
          <div className="h-64">
            <Doughnut
              data={{
                labels: statusLabels,
                datasets: [
                  {
                    data: statusData,
                    backgroundColor: statusLabels.map((s) => STATUS_COLORS[s] || '#64748b')
                  }
                ]
              }}
              options={{ ...defaultChartOptions, scales: undefined }}
            />
          </div>
        </div>

        <div className="card p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold text-slate-200 mb-4">Internships Over Time</h3>
          <div className="h-64">
            <Line
              data={{
                labels: monthLabels,
                datasets: [
                  {
                    label: 'Internships',
                    data: monthData,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59,130,246,0.2)',
                    tension: 0.35,
                    fill: true
                  }
                ]
              }}
              options={defaultChartOptions}
            />
          </div>
        </div>

        <div className="card p-5 lg:col-span-3">
          <h3 className="text-sm font-semibold text-slate-200 mb-4">Students by Department</h3>
          <div className="h-72">
            <Bar
              data={{
                labels: deptLabels,
                datasets: [{ label: 'Students', data: deptData, backgroundColor: '#3b82f6', borderRadius: 6 }]
              }}
              options={defaultChartOptions}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
