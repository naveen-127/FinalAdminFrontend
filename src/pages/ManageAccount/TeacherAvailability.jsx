import React, { useCallback, useEffect, useMemo, useState } from 'react';
import './Blogs.css';               // reuses the blog-* button/field/table styles
import './TeacherAvailability.css';
import { API_BASE_URL } from '../../config';

const API = `${API_BASE_URL}/admin/teacher-availability`;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SUBJECT_SUGGESTIONS = ['Physics', 'Chemistry', 'Maths', 'Biology', 'Botany', 'Zoology', 'English', 'Tamil', 'Science', 'Social Science', 'Computer Science'];

const toMin = (t) => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m; };
const hoursOf = (slots) =>
  Math.round(slots.reduce((sum, s) => sum + Math.max(0, toMin(s.endTime) - toMin(s.startTime)), 0) / 6) / 10;

const apiFetch = async (url, options = {}) => {
  const res = await fetch(url, { credentials: 'include', ...options });
  let body = null;
  try { body = await res.json(); } catch { /* empty */ }
  if (!res.ok) throw new Error(body?.message || `Request failed (${res.status})`);
  return body;
};

const MAX_RESUME = 5 * 1024 * 1024;
const fmtSize = (b) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

// Fetch with the login cookie, then open the PDF in a new tab
const openResume = async (id) => {
  const w = window.open('', '_blank');
  try {
    const res = await fetch(`${API}/${id}/resume`, { credentials: 'include' });
    if (!res.ok) throw new Error(`Could not open the resume (${res.status})`);
    const blob = await res.blob();
    if (w) w.location.href = URL.createObjectURL(blob);
  } catch (e) {
    if (w) w.close();
    throw e;
  }
};

/* ───────── Form: add / edit availability ─────────
   teacher.standalone = true  -> teacher added on THIS page (name/phone/email are editable)
   teacher.id === null        -> brand-new standalone teacher (POST)
   otherwise                  -> existing staff teacher from Manage Staff (PUT) */
const AvailabilityForm = ({ teacher, existing, onCancel, onSaved }) => {
  const isNew = teacher.id === null;
  const standalone = !!teacher.standalone;

  const [name, setName] = useState(teacher.name || '');
  const [phone, setPhone] = useState(existing?.phone || '');
  const [email, setEmail] = useState(existing?.email || '');
  const [subjects, setSubjects] = useState(existing?.subjects || []);
  const [slots, setSlots] = useState(existing?.slots || []);
  const [notes, setNotes] = useState(existing?.notes || '');
  const [resumeFile, setResumeFile] = useState(null);
  const [removeResume, setRemoveResume] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const suggestions = useMemo(() => {
    const own = Array.isArray(teacher.subjects) ? teacher.subjects : [];
    return [...new Set([...own, ...SUBJECT_SUGGESTIONS])].filter(
      (s) => !subjects.some((x) => x.toLowerCase() === s.toLowerCase())
    );
  }, [teacher, subjects]);

  const addSubject = (raw) => {
    const v = raw.trim();
    if (v && !subjects.some((x) => x.toLowerCase() === v.toLowerCase())) setSubjects([...subjects, v]);
    setDraft('');
  };

  const addSlot = (day) => setSlots([...slots, { day, startTime: '09:00', endTime: '10:00' }]);
  const updateSlot = (i, patch) => setSlots(slots.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  const removeSlot = (i) => setSlots(slots.filter((_, idx) => idx !== i));

  const onPickResume = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) { setError('Resume must be a PDF file.'); return; }
    if (f.size > MAX_RESUME) { setError('Resume must be 5 MB or smaller.'); return; }
    setError('');
    setResumeFile(f);
    setRemoveResume(false);
  };

  const validate = () => {
    if (standalone && !name.trim()) return 'Enter the teacher name.';
    if (subjects.length === 0) return 'Add at least one subject.';
    if (slots.length === 0) return 'Add at least one available day and time.';
    for (const s of slots) {
      if (!s.startTime || !s.endTime) return `${s.day}: fill both times.`;
      if (toMin(s.endTime) <= toMin(s.startTime)) return `${s.day}: end time must be after start time.`;
    }
    for (const d of DAYS) {
      const list = slots.filter((s) => s.day === d).sort((a, b) => toMin(a.startTime) - toMin(b.startTime));
      for (let i = 1; i < list.length; i++)
        if (toMin(list[i].startTime) < toMin(list[i - 1].endTime)) return `${d}: time slots overlap.`;
    }
    return '';
  };

  const save = async () => {
    const msg = validate();
    setError(msg);
    if (msg) return;
    setSaving(true);
    try {
      const payload = {
        teacherName: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        subjects,
        slots,
        notes: notes.trim(),
      };
      const saved = await apiFetch(isNew ? API : `${API}/${teacher.id}`, {
        method: isNew ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const id = saved?.teacherId || teacher.id;
      const okMsg = isNew ? 'Teacher added.' : 'Availability saved.';
      try {
        if (removeResume && existing?.resumeName && !resumeFile) {
          await apiFetch(`${API}/${id}/resume`, { method: 'DELETE' });
        }
        if (resumeFile) {
          const fd = new FormData();
          fd.append('file', resumeFile);
          await apiFetch(`${API}/${id}/resume`, { method: 'POST', body: fd });
        }
      } catch (e) {
        onSaved(`${okMsg} But the resume upload failed: ${e.message}`);
        return;
      }
      onSaved(okMsg);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="manage-container blog-container">
      <div className="blog-head">
        <h2>{isNew ? 'Add teacher' : `Availability — ${name}`}</h2>
        <button type="button" className="blog-btn" onClick={onCancel}>Back to list</button>
      </div>
      {error && <div className="blog-banner" role="alert">{error}</div>}

      <div className="blog-form">
        {standalone && (
          <>
            <div className="blog-field">
              <label htmlFor="ta-name">Teacher name *</label>
              <input id="ta-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="blog-row">
              <div className="blog-field">
                <label htmlFor="ta-phone">Phone</label>
                <input id="ta-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="blog-field">
                <label htmlFor="ta-email">Email</label>
                <input id="ta-email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>
          </>
        )}

        <div className="blog-field">
          <label>Subjects taught</label>
          <div className="blog-tags">
            {subjects.map((s) => (
              <span className="blog-tag" key={s}>
                {s}
                <button type="button" aria-label={`Remove ${s}`} onClick={() => setSubjects(subjects.filter((x) => x !== s))}>×</button>
              </span>
            ))}
            <input
              value={draft}
              placeholder={subjects.length ? '' : 'Type a subject and press Enter'}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addSubject(draft); }
              }}
              onBlur={() => addSubject(draft)}
            />
          </div>
          <div className="ta-suggest">
            {suggestions.slice(0, 10).map((s) => (
              <button type="button" key={s} className="ta-chip" onClick={() => addSubject(s)}>+ {s}</button>
            ))}
          </div>
        </div>

        <div className="blog-field">
          <label>
            Available days &amp; time
            <span className="blog-counter">Total: {hoursOf(slots)} hrs / week</span>
          </label>
          {DAYS.map((day) => {
            const rows = slots.map((s, i) => ({ s, i })).filter((r) => r.s.day === day);
            return (
              <div className="ta-day" key={day}>
                <div className="ta-day-name">{day}</div>
                <div className="ta-day-slots">
                  {rows.length === 0 && <span className="blog-hint">Not available</span>}
                  {rows.map(({ s, i }) => (
                    <div className="ta-slot" key={i}>
                      <input type="time" value={s.startTime} onChange={(e) => updateSlot(i, { startTime: e.target.value })} />
                      <span>to</span>
                      <input type="time" value={s.endTime} onChange={(e) => updateSlot(i, { endTime: e.target.value })} />
                      <button type="button" className="blog-link danger" onClick={() => removeSlot(i)}>Remove</button>
                    </div>
                  ))}
                </div>
                <button type="button" className="blog-link" onClick={() => addSlot(day)}>+ Add time</button>
              </div>
            );
          })}
        </div>

        <div className="blog-field">
          <label>Resume (PDF, max 5 MB)</label>
          <div className="ta-resume">
            {resumeFile ? (
              <span>New file: <strong>{resumeFile.name}</strong> ({fmtSize(resumeFile.size)})</span>
            ) : existing?.resumeName && !removeResume ? (
              <span>
                <strong>{existing.resumeName}</strong> ({fmtSize(existing.resumeSize)}){' '}
                <button type="button" className="blog-link"
                        onClick={() => openResume(existing.teacherId).catch((e) => setError(e.message))}>View</button>
              </span>
            ) : (
              <span className="blog-hint">No resume uploaded.</span>
            )}
            <label className="blog-btn">
              {existing?.resumeName || resumeFile ? 'Replace PDF' : 'Choose PDF'}
              <input type="file" accept="application/pdf,.pdf" hidden onChange={onPickResume} />
            </label>
            {(resumeFile || (existing?.resumeName && !removeResume)) && (
              <button type="button" className="blog-link danger"
                      onClick={() => { setResumeFile(null); setRemoveResume(true); }}>Remove</button>
            )}
          </div>
        </div>

        <div className="blog-field">
          <label htmlFor="ta-notes">Notes (optional)</label>
          <textarea id="ta-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        <div className="blog-actions">
          <button type="button" className="blog-btn" disabled={saving} onClick={onCancel}>Cancel</button>
          <button type="button" className="blog-btn blog-btn-primary" disabled={saving} onClick={save}>
            {saving ? 'Saving…' : isNew ? 'Add teacher' : 'Save availability'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ───────── List ───────── */
const TeacherAvailability = ({ teachers = [] }) => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [dayFilter, setDayFilter] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await apiFetch(API);
      setRecords(Array.isArray(data) ? data : []);
    } catch (e) {
      setLoadError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const byTeacher = useMemo(() => Object.fromEntries(records.map((r) => [String(r.teacherId), r])), [records]);

  // staff teachers (from Manage Staff) + teachers added on this page
  const allRows = useMemo(() => {
    const staff = teachers
      .filter((t) => t.role === 'teacher')
      .map((t) => ({
        id: t.id, name: t.name, email: t.email, standalone: false,
        subjects: Array.isArray(t.access?.subjects) ? t.access.subjects : [],
      }));
    const added = records
      .filter((r) => r.standalone)
      .map((r) => ({
        id: r.teacherId, name: r.teacherName || '', email: r.email || r.phone || '',
        standalone: true, subjects: [],
      }));
    return [...staff, ...added];
  }, [teachers, records]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRows
      .filter((t) => !q || t.name.toLowerCase().includes(q) ||
        (byTeacher[String(t.id)]?.subjects || []).some((s) => s.toLowerCase().includes(q)))
      .filter((t) => !dayFilter || (byTeacher[String(t.id)]?.slots || []).some((s) => s.day === dayFilter));
  }, [allRows, byTeacher, search, dayFilter]);

  const remove = async (t) => {
    const msg = t.standalone
      ? `Delete ${t.name} from this list?`
      : `Clear availability for ${t.name}?`;
    if (!window.confirm(msg)) return;
    try {
      await apiFetch(`${API}/${t.id}`, { method: 'DELETE' });
      setNotice(t.standalone ? 'Teacher deleted.' : 'Availability cleared.');
      load();
    } catch (e) { setNotice(e.message); }
  };

  if (editing) {
    return (
      <AvailabilityForm
        key={editing.id ?? 'new'}
        teacher={editing}
        existing={editing.id ? byTeacher[String(editing.id)] : undefined}
        onCancel={() => setEditing(null)}
        onSaved={(m) => { setEditing(null); setNotice(m); load(); }}
      />
    );
  }

  const summarise = (slots = []) =>
    DAYS.filter((d) => slots.some((s) => s.day === d)).map((d) => {
      const times = slots.filter((s) => s.day === d).map((s) => `${s.startTime}–${s.endTime}`).join(', ');
      return `${d.slice(0, 3)} ${times}`;
    });

  return (
    <div className="manage-container blog-container">
      <div className="blog-head">
        <h2>Teacher Availability</h2>
        <button
          type="button"
          className="blog-btn blog-btn-primary"
          onClick={() => setEditing({ id: null, name: '', standalone: true, subjects: [] })}
        >
          + Add teacher
        </button>
      </div>
      {notice && <div className="blog-banner" role="status">{notice}</div>}

      <div className="search-filter-bar">
        <div className="search-box">
          <input type="text" placeholder="Search teacher or subject" value={search}
                 onChange={(e) => setSearch(e.target.value)} aria-label="Search" />
        </div>
        <div className="filter-controls">
          <div className="filter-group">
            <label htmlFor="ta-f-day">Available on</label>
            <select id="ta-f-day" value={dayFilter} onChange={(e) => setDayFilter(e.target.value)}>
              <option value="">Any day</option>
              {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <p className="blog-hint blog-pad">Loading…</p>
      ) : loadError ? (
        <div className="empty-state">
          <h4>Could not load availability</h4><p>{loadError}</p>
          <button type="button" className="blog-btn blog-btn-primary" onClick={load}>Try again</button>
        </div>
      ) : rows.length === 0 ? (
        <div className="empty-state"><h4>No teachers found</h4></div>
      ) : (
        <div className="blog-table-wrap">
          <table className="blog-table">
            <thead>
              <tr><th>Teacher</th><th>Subjects</th><th>Days &amp; time</th><th>Hours / week</th><th>Resume</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {rows.map((t) => {
                const r = byTeacher[String(t.id)];
                return (
                  <tr key={t.id}>
                    <td className="blog-title-cell">
                      <strong>{t.name}</strong>
                      <span>{t.email}{t.standalone ? ' · added here' : ''}</span>
                    </td>
                    <td>{r?.subjects?.length ? r.subjects.join(', ') : <span className="blog-hint">Not set</span>}</td>
                    <td>{r?.slots?.length
                      ? summarise(r.slots).map((l) => <div key={l}>{l}</div>)
                      : <span className="blog-hint">Not set</span>}</td>
                    <td>{r ? r.weeklyHours : '—'}</td>
                    <td>
                      {r?.resumeName
                        ? <button type="button" className="blog-link"
                                  onClick={() => openResume(t.id).catch((e) => setNotice(e.message))}>View PDF</button>
                        : <span className="blog-hint">—</span>}
                    </td>
                    <td>
                      <div className="blog-row-actions">
                        <button type="button" className="blog-link" onClick={() => setEditing(t)}>{r ? 'Edit' : 'Add'}</button>
                        {(r || t.standalone) && (
                          <button type="button" className="blog-link danger" onClick={() => remove(t)}>
                            {t.standalone ? 'Delete' : 'Clear'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TeacherAvailability;