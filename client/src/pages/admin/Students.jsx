import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';
import Modal from '../../components/Modal.jsx';
import { toastSuccess, toastError, getApiErrorMessage, confirmDialog } from '../../utils/alerts.js';

function AssignGuideModal({ student, facultyList, onClose, onDone }) {
  const [facultyId, setFacultyId] = useState('');

  const submit = async () => {
    if (!facultyId) return;
    try {
      await api.patch(`/admin/students/${student.id}/assign-guide`, { facultyId: Number(facultyId) });
      toastSuccess('Faculty guide assigned.');
      onDone();
      onClose();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <Modal title={`Assign guide — ${student.name}`} onClose={onClose}>
      <select className="input-field mb-4" value={facultyId} onChange={(e) => setFacultyId(e.target.value)}>
        <option value="">Select faculty</option>
        {facultyList.map((f) => (
          <option key={f.id} value={f.id}>
            {f.name} ({f.department_name})
          </option>
        ))}
      </select>
      <button onClick={submit} className="btn-primary w-full">
        Assign
      </button>
    </Modal>
  );
}

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(null);
  const limit = 10;

  const load = () => {
    setLoading(true);
    api
      .get('/admin/students', { params: { page, limit, search } })
      .then(({ data }) => {
        setStudents(data.data);
        setTotal(data.meta.total);
      })
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(load, [page, search]);
  useEffect(() => {
    api.get('/admin/faculty', { params: { limit: 500 } }).then(({ data }) => setFaculty(data.data));
  }, []);

  const handleDelete = async (student) => {
    const confirmed = await confirmDialog({
      title: `Delete ${student.name}?`,
      text: 'This permanently removes the student account and all related records.'
    });
    if (!confirmed) return;
    try {
      await api.delete(`/admin/students/${student.id}`);
      toastSuccess('Student deleted.');
      load();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-semibold text-slate-100">Manage Students</h1>
        <input
          className="input-field max-w-xs"
          placeholder="Search by name or roll no..."
          value={search}
          onChange={(e) => { setPage(1); setSearch(e.target.value); }}
        />
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Roll No</th>
                <th>Name</th>
                <th>Department</th>
                <th>Faculty Guide</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}>
                  <td>{s.roll_no}</td>
                  <td>{s.name}</td>
                  <td>{s.department_name}</td>
                  <td>{s.faculty_guide_name || <span className="text-slate-500">Unassigned</span>}</td>
                  <td>
                    <span className="badge bg-surface-700 text-slate-300">{s.placement_status?.replace('_', ' ')}</span>
                  </td>
                  <td className="space-x-2 whitespace-nowrap">
                    <button onClick={() => setAssigning(s)} className="text-brand-400 hover:underline text-xs">
                      Assign Guide
                    </button>
                    <button onClick={() => handleDelete(s)} className="text-red-400 hover:underline text-xs">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {students.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center text-slate-500 py-6">No students found.</td>
                </tr>
              )}
            </tbody>
          </table>
          <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
        </div>
      )}

      {assigning && (
        <AssignGuideModal student={assigning} facultyList={faculty} onClose={() => setAssigning(null)} onDone={load} />
      )}
    </div>
  );
}
