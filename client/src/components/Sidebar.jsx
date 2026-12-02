import { NavLink } from 'react-router-dom';

export default function Sidebar({ title, links }) {
  return (
    <aside className="w-64 shrink-0 bg-surface-800 border-r border-surface-700 min-h-screen hidden md:flex flex-col">
      <div className="px-6 py-5 border-b border-surface-700">
        <h1 className="text-lg font-bold text-brand-400">Internship Tracker</h1>
        <p className="text-xs text-slate-400 mt-0.5">{title}</p>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'bg-brand-600 text-white' : 'text-slate-300 hover:bg-surface-700'
              }`
            }
          >
            {Icon && <Icon size={18} />}
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
