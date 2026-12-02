import { useState } from 'react';
import { FiDownload } from 'react-icons/fi';
import api from '../../services/api.js';
import { toastError, toastSuccess, getApiErrorMessage } from '../../utils/alerts.js';

const REPORTS = [
  { type: 'student', label: 'Student Report' },
  { type: 'faculty', label: 'Faculty Report' },
  { type: 'company', label: 'Company Report' },
  { type: 'department', label: 'Department Report' },
  { type: 'internship', label: 'Internship Report' }
];

export default function AdminReports() {
  const [downloading, setDownloading] = useState(null);

  const download = async (type, format) => {
    const key = `${type}-${format}`;
    setDownloading(key);
    try {
      const { data } = await api.get(`/admin/reports/${type}/${format}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${type}-report.${format === 'excel' ? 'xlsx' : 'pdf'}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toastSuccess('Download started.');
    } catch (err) {
      toastError(getApiErrorMessage(err));
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-100">Reports</h1>
        <p className="text-sm text-slate-400 mt-1">Export data as Excel or PDF for record-keeping and accreditation.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {REPORTS.map((r) => (
          <div key={r.type} className="card p-5">
            <h3 className="font-semibold text-slate-100 mb-4">{r.label}</h3>
            <div className="flex gap-2">
              <button
                onClick={() => download(r.type, 'excel')}
                disabled={downloading === `${r.type}-excel`}
                className="btn-secondary flex items-center gap-2 flex-1 justify-center"
              >
                <FiDownload size={14} /> Excel
              </button>
              <button
                onClick={() => download(r.type, 'pdf')}
                disabled={downloading === `${r.type}-pdf`}
                className="btn-secondary flex items-center gap-2 flex-1 justify-center"
              >
                <FiDownload size={14} /> PDF
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
