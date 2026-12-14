// TestSlots.jsx  (put it in src/pages/ManageAccount/)
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Plus, Pencil, Trash2, X, Calendar, Clock, Users, RefreshCw } from 'lucide-react';
import { API_BASE_URL } from '../../config';
import './TestSlots.css';

const EMPTY = { date: '', startTime: '', endTime: '', capacity: 50, active: true };

const todayStr = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const fmtDate = (s) =>
  s
    ? new Date(`${s}T00:00:00`).toLocaleDateString('en-IN', {
        weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
      })
    : '—';

const fmtTime = (t) => {
  if (!t) return '—';
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};

const api = async (path = '', opts = {}) => {
  const res = await fetch(`${API_BASE_URL}/test-slots${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed (HTTP ${res.status})`);
  return data;
};

const TestSlots = () => {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [view, setView] = useState('upcoming');   // upcoming | past | all
  const [dateFilter, setDateFilter] = useState('');

  const [editing, setEditing] = useState(null);   // null = closed, {} = new, slot = edit
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2500);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setSlots(await api(''));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const today = todayStr();

  const visible = useMemo(() => {
    let list = slots;
    if (view === 'upcoming') list = list.filter((s) => s.date >= today);
    if (view === 'past') list = list.filter((s) => s.date < today);
    if (dateFilter) list = list.filter((s) => s.date === dateFilter);
    const sorted = [...list].sort((a, b) =>
      `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
    return view === 'past' ? sorted.reverse() : sorted;
  }, [slots, view, dateFilter, today]);

  const upcoming = slots.filter((s) => s.date >= today);
  const upcomingBooked = upcoming.reduce((n, s) => n + (s.bookedCount || 0), 0);
  const upcomingSeats = upcoming.reduce((n, s) => n + (s.capacity || 0), 0);

  // ── add / edit ──
  const openAdd = () => {
    setForm({ ...EMPTY, date: today });
    setFormError('');
    setEditing({});
  };

  const openEdit = (s) => {
    setForm({
      date: s.date, startTime: s.startTime, endTime: s.endTime,
      capacity: s.capacity, active: s.active,
    });
    setFormError('');
    setEditing(s);
  };

  const closeForm = () => { setEditing(null); setFormError(''); };

  const save = async (e) => {
    e.preventDefault();
    setFormError('');

    const capacity = Math.floor(Number(form.capacity));
    if (!form.date) return setFormError('Please choose a date');
    if (!form.startTime || !form.endTime) return setFormError('Please set the start and end time');
    if (form.endTime <= form.startTime) return setFormError('End time must be after the start time');
    if (!(capacity >= 1)) return setFormError('Capacity must be at least 1');

    const body = JSON.stringify({
      date: form.date, startTime: form.startTime, endTime: form.endTime,
      capacity, active: form.active,
    });

    setSaving(true);
    try {
      if (editing && editing.id) {
        await api(`/${editing.id}`, { method: 'PUT', body });
        flash('Slot updated');
      } else {
        await api('', { method: 'POST', body });
        flash('Slot added');
      }
      closeForm();
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // ── delete ──
  const remove = async (s) => {
    const booked = s.bookedCount || 0;
    const msg = booked > 0
      ? `This slot (${fmtDate(s.date)}, ${fmtTime(s.startTime)}) already has ${booked} booking(s).\n\nDeleting it will NOT cancel or notify those students. Delete anyway?`
      : `Delete the slot on ${fmtDate(s.date)}, ${fmtTime(s.startTime)} – ${fmtTime(s.endTime)}?`;
    if (!window.confirm(msg)) return;

    setError('');
    try {
      await api(`/${s.id}?force=${booked > 0}`, { method: 'DELETE' });
      flash('Slot deleted');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  // ── quick on/off ──
  const toggleActive = async (s) => {
    setError('');
    try {
      await api(`/${s.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          date: s.date, startTime: s.startTime, endTime: s.endTime,
          capacity: s.capacity, active: !s.active,
        }),
      });
      flash(s.active ? 'Slot switched off' : 'Slot switched on');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const statusOf = (s) => {
    if (s.date < today) return ['Past', 'past'];
    if (!s.active) return ['Inactive', 'inactive'];
    if (s.bookedCount >= s.capacity) return ['Full', 'full'];
    return ['Open', 'open'];
  };

  return (
    <div className="manage-container">
      <h2>Test Slots</h2>

      <div className="ts-panel">
        <div className="ts-toolbar">
          <div className="ts-tabs">
            {[['upcoming', 'Upcoming'], ['past', 'Past'], ['all', 'All']].map(([id, label]) => (
              <button key={id} type="button"
                className={`ts-tab ${view === id ? 'on' : ''}`}
                onClick={() => setView(id)}>
                {label}
              </button>
            ))}
          </div>

          <div className="ts-toolbar-right">
            <label className="ts-date-filter">
              <Calendar size={14} />
              <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
              {dateFilter && (
                <button type="button" className="ts-clear" onClick={() => setDateFilter('')} title="Clear date">
                  <X size={12} />
                </button>
              )}
            </label>
            <button type="button" className="ts-btn ghost" onClick={load} title="Reload">
              <RefreshCw size={14} /> Refresh
            </button>
            <button type="button" className="ts-btn primary" onClick={openAdd}>
              <Plus size={14} /> Add slot
            </button>
          </div>
        </div>

        <div className="ts-summary">
          <span><strong>{upcoming.length}</strong> upcoming slot{upcoming.length === 1 ? '' : 's'}</span>
          <span><Users size={13} /> <strong>{upcomingBooked}</strong> of <strong>{upcomingSeats}</strong> seats booked</span>
        </div>

        {error && <div className="ts-alert error">{error}</div>}
        {notice && <div className="ts-alert ok">{notice}</div>}

        <div className="ts-table-wrap">
          <table className="ts-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Time</th>
                <th>Capacity</th>
                <th>Booked</th>
                <th>Seats left</th>
                <th>Status</th>
                <th>Active</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan="8" className="ts-empty">Loading slots…</td></tr>
              )}
              {!loading && visible.length === 0 && (
                <tr><td colSpan="8" className="ts-empty">
                  {slots.length === 0
                    ? 'No test slots yet. Click “Add slot” to create one.'
                    : 'No slots match this view.'}
                </td></tr>
              )}
              {!loading && visible.map((s) => {
                const [label, cls] = statusOf(s);
                const left = Math.max(0, s.capacity - s.bookedCount);
                const pct = s.capacity ? Math.min(100, Math.round((s.bookedCount / s.capacity) * 100)) : 0;
                return (
                  <tr key={s.id} className={s.date < today ? 'ts-row-past' : ''}>
                    <td><strong>{fmtDate(s.date)}</strong></td>
                    <td><Clock size={12} /> {fmtTime(s.startTime)} – {fmtTime(s.endTime)}</td>
                    <td>{s.capacity}</td>
                    <td>
                      {s.bookedCount}
                      <div className="ts-bar"><div className="ts-bar-fill" style={{ width: `${pct}%` }} /></div>
                    </td>
                    <td>{left}</td>
                    <td><span className={`ts-badge ${cls}`}>{label}</span></td>
                    <td>
                      <label className="ts-switch" title={s.active ? 'Switch off' : 'Switch on'}>
                        <input type="checkbox" checked={s.active} onChange={() => toggleActive(s)} />
                        <span />
                      </label>
                    </td>
                    <td>
                      <div className="ts-actions">
                        <button type="button" className="ts-btn small" onClick={() => openEdit(s)}>
                          <Pencil size={12} /> Edit
                        </button>
                        <button type="button" className="ts-btn small danger" onClick={() => remove(s)}>
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Add / Edit modal ── */}
      {editing && (
        <div className="ts-modal-bg" onClick={closeForm}>
          <form className="ts-modal" onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <div className="ts-modal-head">
              <h3>{editing.id ? 'Edit slot' : 'Add slot'}</h3>
              <button type="button" className="ts-clear" onClick={closeForm}><X size={18} /></button>
            </div>

            {formError && <div className="ts-alert error">{formError}</div>}

            <label className="ts-field">
              <span>Date *</span>
              <input type="date" required value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </label>

            <div className="ts-two">
              <label className="ts-field">
                <span>Start time *</span>
                <input type="time" required value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
              </label>
              <label className="ts-field">
                <span>End time *</span>
                <input type="time" required value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
              </label>
            </div>

            <label className="ts-field">
              <span>Capacity (seats) *</span>
              <input type="number" min="1" step="1" required value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
              {editing.id && (
                <small>{editing.bookedCount || 0} seat(s) already booked. Capacity cannot go below that.</small>
              )}
            </label>

            <label className="ts-check">
              <input type="checkbox" checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })} />
              Active (students can book this slot)
            </label>

            <div className="ts-modal-foot">
              <button type="button" className="ts-btn ghost" onClick={closeForm} disabled={saving}>Cancel</button>
              <button type="submit" className="ts-btn primary" disabled={saving}>
                {saving ? 'Saving…' : editing.id ? 'Update slot' : 'Add slot'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default TestSlots;