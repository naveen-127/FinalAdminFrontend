// LessonAccess.jsx  (put it in src/pages/ManageAccount/)
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Lock, Unlock, Search, RefreshCw } from 'lucide-react';
import { API_BASE_URL } from '../../config';
import './LessonAccess.css';

const PAGE = 50;

const api = async (path = '', opts = {}) => {
  const res = await fetch(`${API_BASE_URL}/lesson-access${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed (HTTP ${res.status})`);
  return data;
};

const LessonAccess = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [view, setView] = useState('all');          // all | unlocked | locked
  const [busyId, setBusyId] = useState('');
  const [shown, setShown] = useState(PAGE);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2500);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setStudents(await api(''));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setShown(PAGE); }, [search, view]);

  const unlockedCount = students.filter((s) => s.unlocked).length;

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (view === 'unlocked' && !s.unlocked) return false;
      if (view === 'locked' && s.unlocked) return false;
      if (!q) return true;
      return [s.name, s.email, s.mobile].some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [students, search, view]);

  const toggle = async (s) => {
    const next = !s.unlocked;
    const who = s.name || s.email;
    const msg = next
      ? `Unlock ALL lessons for ${who}?\n\nThis gives the student full access to every lesson (tester access), whatever their plan.`
      : `Lock the lessons again for ${who}?\n\nThey go back to the access their plan gives.`;
    if (!window.confirm(msg)) return;

    setBusyId(s.id);
    setError('');
    try {
      const updated = await api(`/${s.id}`, { method: 'PUT', body: JSON.stringify({ unlocked: next }) });
      setStudents((list) => list.map((x) => (x.id === s.id ? { ...x, ...updated } : x)));
      flash(next ? `Lessons unlocked for ${who}` : `Lessons locked for ${who}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="manage-container">
      <h2>Unlock Lessons</h2>

      <div className="la-panel">
        <div className="la-toolbar">
          <div className="la-tabs">
            {[['all', 'All'], ['unlocked', 'Unlocked'], ['locked', 'Locked']].map(([id, label]) => (
              <button key={id} type="button"
                className={`la-tab ${view === id ? 'on' : ''}`}
                onClick={() => setView(id)}>
                {label}
              </button>
            ))}
          </div>

          <div className="la-toolbar-right">
            <label className="la-search">
              <Search size={14} />
              <input value={search} placeholder="Search name, email or mobile"
                onChange={(e) => setSearch(e.target.value)} />
            </label>
            <button type="button" className="la-btn ghost" onClick={load}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
        </div>

        <div className="la-summary">
          <span><strong>{students.length}</strong> students</span>
          <span><Unlock size={13} /> <strong>{unlockedCount}</strong> unlocked</span>
          <span><Lock size={13} /> <strong>{students.length - unlockedCount}</strong> locked</span>
        </div>

        {error && <div className="la-alert error">{error}</div>}
        {notice && <div className="la-alert ok">{notice}</div>}

        <div className="la-table-wrap">
          <table className="la-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Mobile</th>
                <th>Plan</th>
                <th>Lessons</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan="5" className="la-empty">Loading students…</td></tr>
              )}
              {!loading && rows.length === 0 && (
                <tr><td colSpan="5" className="la-empty">
                  {students.length === 0 ? 'No students found.' : 'No students match your search.'}
                </td></tr>
              )}
              {!loading && rows.slice(0, shown).map((s) => {
                // only the "tester" role is toggled here; a student with any other role is left alone
                const canToggle = !s.role || s.unlocked;
                return (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.name || '—'}</strong>
                      <br /><small>{s.email}</small>
                    </td>
                    <td>{s.mobile || '—'}</td>
                    <td>{s.planLabel || s.plan || '—'}</td>
                    <td>
                      {s.unlocked
                        ? <span className="la-badge open"><Unlock size={11} /> Unlocked</span>
                        : s.role
                          ? <span className="la-badge other">Role: {s.role}</span>
                          : <span className="la-badge locked"><Lock size={11} /> Locked</span>}
                    </td>
                    <td>
                      {s.unlocked ? (
                        <button type="button" className="la-btn small danger"
                          disabled={busyId === s.id} onClick={() => toggle(s)}>
                          <Lock size={12} /> {busyId === s.id ? 'Locking…' : 'Lock'}
                        </button>
                      ) : (
                        <button type="button" className="la-btn small primary"
                          disabled={!canToggle || busyId === s.id}
                          title={canToggle ? 'Unlock all lessons for this student' : `This student already has the role "${s.role}"`}
                          onClick={() => toggle(s)}>
                          <Unlock size={12} /> {busyId === s.id ? 'Unlocking…' : 'Unlock'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {rows.length > shown && (
          <div className="la-more">
            <button type="button" className="la-btn" onClick={() => setShown((n) => n + PAGE)}>
              Show more ({rows.length - shown} left)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default LessonAccess;