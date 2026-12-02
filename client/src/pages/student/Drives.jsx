import { useEffect, useState } from 'react';
import { FiMapPin, FiClock, FiDollarSign } from 'react-icons/fi';
import api from '../../services/api.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import SkeletonLoader from '../../components/SkeletonLoader.jsx';
import { toastSuccess, toastError, getApiErrorMessage, confirmDialog } from '../../utils/alerts.js';

function MatchBadge({ score }) {
  const color = score >= 70 ? 'bg-emerald-500/20 text-emerald-300' : score >= 40 ? 'bg-amber-500/20 text-amber-300' : 'bg-surface-700 text-slate-400';
  return <span className={`badge ${color}`}>{score}% skill match</span>;
}

export default function StudentDrives() {
  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState(null);

  const load = () => {
    setLoading(true);
    api
      .get('/students/drives')
      .then(({ data }) => setDrives(data.data))
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleApply = async (drive) => {
    const confirmed = await confirmDialog({
      title: `Apply to ${drive.title}?`,
      text: `${drive.company_name} — ${drive.mode} — ${drive.duration_weeks} weeks`,
      confirmButtonText: 'Apply now'
    });
    if (!confirmed) return;

    try {
      setApplyingId(drive.id);
      await api.post('/students/internships/apply', { driveId: drive.id });
      toastSuccess('Application submitted!');
      load();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-100">Internship Drives</h1>
        <p className="text-sm text-slate-400 mt-1">
          Ranked by how well your listed skills match each drive's requirements.
        </p>
      </div>

      {loading ? (
        <SkeletonLoader rows={4} />
      ) : drives.length === 0 ? (
        <p className="text-sm text-slate-400">No open drives available right now — check back soon.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {drives.map((drive) => (
            <div key={drive.id} className="card p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-100">{drive.title}</h3>
                    <p className="text-sm text-slate-400">{drive.company_name}</p>
                  </div>
                  <MatchBadge score={drive.match_score} />
                </div>

                <p className="text-sm text-slate-400 mt-3">{drive.description}</p>

                <div className="flex flex-wrap gap-3 mt-4 text-xs text-slate-400">
                  <span className="flex items-center gap-1"><FiMapPin size={14} /> {drive.company_location}</span>
                  <span className="flex items-center gap-1"><FiClock size={14} /> {drive.duration_weeks} weeks · {drive.mode}</span>
                  {drive.package_amount && (
                    <span className="flex items-center gap-1"><FiDollarSign size={14} /> ₹{Number(drive.package_amount).toLocaleString()}</span>
                  )}
                </div>

                {!drive.eligible_cgpa && (
                  <p className="text-xs text-red-400 mt-2">Your CGPA is below the minimum ({drive.min_cgpa}) for this drive.</p>
                )}
              </div>

              <button
                onClick={() => handleApply(drive)}
                disabled={applyingId === drive.id || !drive.eligible_cgpa}
                className="btn-primary mt-4 w-full"
              >
                {applyingId === drive.id ? 'Applying...' : 'Apply Now'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
