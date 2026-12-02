import { Outlet } from 'react-router-dom';
import { FiGrid, FiUsers, FiUserCheck, FiBriefcase, FiLayers, FiCheckSquare, FiFileText, FiSettings } from 'react-icons/fi';
import Sidebar from '../components/Sidebar.jsx';
import Navbar from '../components/Navbar.jsx';

const LINKS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: FiGrid },
  { to: '/admin/students', label: 'Students', icon: FiUsers },
  { to: '/admin/faculty', label: 'Faculty', icon: FiUserCheck },
  { to: '/admin/companies', label: 'Companies', icon: FiBriefcase },
  { to: '/admin/drives', label: 'Internship Drives', icon: FiLayers },
  { to: '/admin/internships', label: 'Internships', icon: FiCheckSquare },
  { to: '/admin/reports', label: 'Reports', icon: FiFileText },
  { to: '/admin/profile', label: 'Settings', icon: FiSettings }
];

export default function AdminLayout() {
  return (
    <div className="flex min-h-screen bg-surface-900">
      <Sidebar title="Admin Portal" links={LINKS} />
      <div className="flex-1 min-w-0">
        <Navbar />
        <main className="p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
