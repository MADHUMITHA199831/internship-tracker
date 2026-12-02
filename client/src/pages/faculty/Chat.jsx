import { useEffect, useRef, useState } from 'react';
import api from '../../services/api.js';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { toastError, getApiErrorMessage } from '../../utils/alerts.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function FacultyChat() {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => {
    api
      .get('/faculty/students')
      .then(({ data }) => {
        setStudents(data.data);
        if (data.data.length > 0) setSelected(data.data[0]);
      })
      .catch((err) => toastError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const loadMessages = () => {
    if (!selected) return;
    api
      .get(`/faculty/chat/${selected.user_id}`)
      .then(({ data }) => setMessages(data.data))
      .catch((err) => toastError(getApiErrorMessage(err)));
  };

  useEffect(loadMessages, [selected]);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    if (!draft.trim() || !selected) return;
    try {
      await api.post(`/faculty/chat/${selected.user_id}`, { message: draft });
      setDraft('');
      loadMessages();
    } catch (err) {
      toastError(getApiErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading..." />;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-slate-100">Messages</h1>
      <div className="card grid grid-cols-1 sm:grid-cols-4 h-[32rem] overflow-hidden">
        <div className="sm:col-span-1 border-r border-surface-700 overflow-y-auto">
          {students.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelected(s)}
              className={`w-full text-left px-4 py-3 text-sm border-b border-surface-700/60 hover:bg-surface-700/40 ${
                selected?.id === s.id ? 'bg-surface-700/60' : ''
              }`}
            >
              {s.name}
            </button>
          ))}
          {students.length === 0 && <p className="text-xs text-slate-500 p-4">No students assigned.</p>}
        </div>

        <div className="sm:col-span-3 flex flex-col">
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((m) => (
              <div key={m.id} className={`max-w-[75%] ${m.sender_id === user.id ? 'ml-auto text-right' : ''}`}>
                <div
                  className={`inline-block px-3 py-2 rounded-lg text-sm ${
                    m.sender_id === user.id ? 'bg-brand-600 text-white' : 'bg-surface-700 text-slate-200'
                  }`}
                >
                  {m.message}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
          <form onSubmit={send} className="p-3 border-t border-surface-700 flex gap-2">
            <input
              className="input-field"
              placeholder="Type a message..."
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={!selected}
            />
            <button type="submit" className="btn-primary shrink-0" disabled={!selected}>
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
