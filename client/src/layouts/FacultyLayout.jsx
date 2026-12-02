import { Outlet } from 'react-router-dom';
import { FiGrid, FiUsers, FiCheckSquare, FiFileText, FiCalendar, FiSettings } from 'react-icons/fi';
import Sidebar from '../components/Sidebar.jsx';
import Navbar from '../components/Navbar.jsx';

const LINKS = [
  { to: '/faculty/dashboard', label: 'Dashboard', icon: FiGrid },
  { to: '/faculty/students', label: 'Assigned Students', icon: FiUsers },
  { to: '/faculty/approvals', label: 'Approvals', icon: FiCheckSquare },
  { to: '/faculty/reports', label: 'Report Review', icon: FiFileText },
  { to: '/faculty/attendance', label: 'Attendance', icon: FiCalendar },
  { to: '/faculty/profile', label: 'Settings', icon: FiSettings }
];

export default function FacultyLayout() {
  return (
    <div className="flex min-h-screen bg-surface-900">
      <Sidebar title="Faculty Portal" links={LINKS} />
      <div className="flex-1 min-w-0">
        <Navbar />
        <main className="p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
