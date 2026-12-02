import { useState } from 'react';
import { FiLogOut, FiUser } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';
import NotificationPanel from './NotificationPanel.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="h-16 border-b border-surface-700 bg-surface-800/60 backdrop-blur flex items-center justify-between px-4 md:px-6 sticky top-0 z-10">
      <div className="md:hidden font-bold text-brand-400">Internship Tracker</div>
      <div className="hidden md:block" />

      <div className="flex items-center gap-4">
        <NotificationPanel />

        <div className="relative">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-surface-700"
          >
            <div className="h-8 w-8 rounded-full bg-brand-600 flex items-center justify-center text-sm font-semibold">
              {user?.name?.charAt(0)?.toUpperCase() || <FiUser />}
            </div>
            <span className="hidden sm:block text-sm text-slate-200">{user?.name}</span>
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-48 card p-1 shadow-lg">
              <button
                onClick={() => { setMenuOpen(false); navigate(`/${user.role}/profile`); }}
                className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-surface-700 flex items-center gap-2"
              >
                <FiUser size={16} /> Profile
              </button>
              <button
                onClick={handleLogout}
                className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-surface-700 flex items-center gap-2 text-red-400"
              >
                <FiLogOut size={16} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
