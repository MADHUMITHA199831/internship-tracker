import { Outlet } from 'react-router-dom';
import { FiGrid, FiBriefcase, FiClipboard, FiFileText, FiCalendar, FiSettings } from 'react-icons/fi';
import Sidebar from '../components/Sidebar.jsx';
import Navbar from '../components/Navbar.jsx';

const LINKS = [
  { to: '/student/dashboard', label: 'Dashboard', icon: FiGrid },
  { to: '/student/drives', label: 'Internship Drives', icon: FiBriefcase },
  { to: '/student/internships', label: 'My Internships', icon: FiClipboard },
  { to: '/student/reports', label: 'Logs & Reports', icon: FiFileText },
  { to: '/student/attendance', label: 'Attendance', icon: FiCalendar },
  { to: '/student/profile', label: 'Profile', icon: FiSettings }
];

export default function StudentLayout() {
  return (
    <div className="flex min-h-screen bg-surface-900">
      <Sidebar title="Student Portal" links={LINKS} />
      <div className="flex-1 min-w-0">
        <Navbar />
        <main className="p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
