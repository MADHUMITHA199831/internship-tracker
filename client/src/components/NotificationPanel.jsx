import { useEffect, useRef, useState } from 'react';
import { FiBell, FiCheck } from 'react-icons/fi';
import api from '../services/api.js';
import { toastError, getApiErrorMessage } from '../utils/alerts.js';

function timeAgo(dateStr) {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

const TYPE_DOT = {
  info: 'bg-brand-400',
  success: 'bg-green-400',
  warning: 'bg-amber-400',
  error: 'bg-red-400'
};

export default function NotificationPanel() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);

  const fetchNotifications = async (showToastOnError = false) => {
    setLoading(true);
    try {
      const { data } = await api.get('/notifications', { params: { limit: 10 } });
      setNotifications(data.data);
      setUnreadCount(data.meta?.unreadCount || 0);
    } catch (err) {
      if (showToastOnError) toastError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Poll for the unread badge count even while the panel is closed
  useEffect(() => {
    fetchNotifications(false);
    const interval = setInterval(() => fetchNotifications(false), 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggle = () => {
    setOpen((o) => !o);
    if (!open) fetchNotifications();
  };

  const markRead = async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    try {
      await api.patch(`/notifications/${id}/read`);
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  const markAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    setUnreadCount(0);
    try {
      await api.patch('/notifications/read-all');
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button onClick={handleToggle} className="relative p-2 rounded-lg hover:bg-surface-700 text-slate-300">
        <FiBell size={20} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 card shadow-lg overflow-hidden z-20">
          <div className="flex items-center justify-between px-4 py-3 border-b border-surface-700">
            <h4 className="text-sm font-semibold text-slate-100">Notifications</h4>
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1">
                <FiCheck size={12} /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading && notifications.length === 0 && (
              <p className="text-sm text-slate-400 px-4 py-6 text-center">Loading...</p>
            )}
            {!loading && notifications.length === 0 && (
              <p className="text-sm text-slate-400 px-4 py-6 text-center">No notifications yet.</p>
            )}
            {notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => !n.is_read && markRead(n.id)}
                className={`w-full text-left px-4 py-3 border-b border-surface-700/60 hover:bg-surface-700/40 flex gap-3 ${
                  n.is_read ? 'opacity-60' : ''
                }`}
              >
                <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${TYPE_DOT[n.type] || TYPE_DOT.info}`} />
                <span className="min-w-0">
                  <p className="text-sm font-medium text-slate-100 truncate">{n.title}</p>
                  <p className="text-xs text-slate-400 line-clamp-2">{n.message}</p>
                  <p className="text-[11px] text-slate-500 mt-1">{timeAgo(n.created_at)}</p>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
